import {
  findMercadoPagoOrderByAttempt,
  getAttemptByOrderId,
  getMercadoPagoOrder,
} from "@/repositories/pagamento-repository";
import { createMercadoPagoOrder } from "@/services/mercadopago/create-order";
import { getValidAccessToken } from "@/services/mercadopago/get-valid-access-token";
import {
  getMercadoPagoPaymentStatus,
  getMercadoPagoResponseId,
  getMercadoPagoResponseStatus,
  isCardPaymentData,
  updatePaymentResult,
} from "@/services/payment";
import { reserveOrderForPayment } from "@/services/pedidos.service";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string; orderId: string }> },
) {
  try {

    const { slug, orderId } = await params;
    
    if (!slug || !orderId) {
      return Response.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    const body = await req.json().catch(() => null);

    if (!isCardPaymentData(body?.formData)) {
      return Response.json(
        { error: "Dados de pagamento inválidos." },
        { status: 400 },
      );
    }
    const formData = body.formData;

    const reservedOrder = await reserveOrderForPayment(orderId, slug);

    if (!reservedOrder.success && reservedOrder.reason !== "processing") {
        return Response.json({ error: reservedOrder.reason });
    }

    const paymentAttempt = reservedOrder.success
      ? reservedOrder.attempt
      : await getAttemptByOrderId(orderId);

    if (!paymentAttempt) {
      return Response.json(
        { error: "Tentativa de pagamento não encontrada." },
        { status: 409 },
      );
    }

    const accessToken = await getValidAccessToken(slug);
    let mpOrder: unknown;

    if (!reservedOrder.success) {
      
      if (paymentAttempt.provider_order_id) {
        const result = await getMercadoPagoOrder(
          accessToken,
          paymentAttempt.provider_order_id,
        );

        if (!result.ok) {
          if (result.communicationError) {
            await updatePaymentResult({
              orderId,
              attemptId: paymentAttempt.id,
              orderStatus: "processando",
              attemptStatus: "uncertain",
              providerOrderId: paymentAttempt.provider_order_id,
              providerResponse: {
                communicationError: result.communicationError,
              },
            });
          }
          return Response.json(
            { error: "Não foi possível confirmar o pagamento." },
            { status: 502 },
          );
        }
        mpOrder = result.data;
      } else {
        const result = await findMercadoPagoOrderByAttempt(
          accessToken,
          paymentAttempt.id,
          paymentAttempt.created_at,
        );

        if (!result.ok) {
          if (result.communicationError) {
            await updatePaymentResult({
              orderId,
              attemptId: paymentAttempt.id,
              orderStatus: "processando",
              attemptStatus: "uncertain",
              providerOrderId: null,
              providerResponse: {
                communicationError: result.communicationError,
              },
            });
          }
          return Response.json(
            { error: "Não foi possível recuperar o pagamento." },
            { status: 502 },
          );
        }

        const orders = Array.isArray(result.data?.data) ? result.data.data : [];

        const matchingOrders = orders.filter(
          (order: { external_reference?: string }) =>
            order.external_reference === paymentAttempt.id,
        );
        if (matchingOrders.length === 0) {
          await updatePaymentResult({
            orderId,
            attemptId: paymentAttempt.id,
            orderStatus: "processando",
            attemptStatus: "uncertain",
            providerOrderId: null,
            providerResponse: result.data,
          });
          return Response.json(
            {
              status: "uncertain",
              message: "Pagamento ainda não confirmado. Consulte novamente.",
            },
            { status: 202 },
          );
        }

        if (matchingOrders.length > 1) {
          return Response.json(
            { error: "Múltiplas Orders encontradas para esta tentativa." },
            { status: 409 },
          );
        }

        mpOrder = matchingOrders[0];
      }

      // PRIMEIRA REQUISIÇÃO
    } else {
      const amount = Number(paymentAttempt.valor);

      if (!Number.isFinite(amount) || amount <= 0) {
        return Response.json(
          { error: "Valor do pedido inválido." },
          { status: 400 },
        );
      }

      const mpResponse = await createMercadoPagoOrder({
        accessToken,
        idempotencyKey: paymentAttempt.idempotency_key,
        attemptId: paymentAttempt.id,
        amount: amount.toFixed(2),
        formData,
      });

      if (!mpResponse.ok) {
        if (mpResponse.communicationError) {
          await updatePaymentResult({
            orderId,
            attemptId: paymentAttempt.id,
            orderStatus: "processando",
            attemptStatus: "uncertain",
            providerOrderId: null,
            providerResponse: {
              communicationError: mpResponse.communicationError,
            },
          });
        } else if (mpResponse.status === 401 || mpResponse.status === 403) {
          await updatePaymentResult({
            orderId,
            attemptId: paymentAttempt.id,
            orderStatus: "pendente",
            attemptStatus: "auth_error",
            providerOrderId: null,
            providerResponse: mpResponse.data,
          });
        } else if (mpResponse.status === 400 || mpResponse.status === 422) {
          await updatePaymentResult({
            orderId,
            attemptId: paymentAttempt.id,
            orderStatus: "pendente",
            attemptStatus: "validation_error",
            providerOrderId: null,
            providerResponse: mpResponse.data,
          });
        } else {
          await updatePaymentResult({
            orderId,
            attemptId: paymentAttempt.id,
            orderStatus: "processando",
            attemptStatus: "uncertain",
            providerOrderId: null,
            providerResponse: mpResponse.data,
          });
        }

        return Response.json(
          { error: "Não foi possível confirmar a criação do pagamento." },
          { status: 502 },
        );
      }
      mpOrder = mpResponse.data;
    }

    if (!mpOrder) {
      return Response.json(
        { error: "Não foi possível recuperar o pagamento." },
        { status: 502 },
      );
    }

    const providerStatus = getMercadoPagoResponseStatus(mpOrder);
    const paymentStatus = providerStatus
      ? getMercadoPagoPaymentStatus(providerStatus)
      : null;

    if (!paymentStatus) {
      await updatePaymentResult({
        orderId,
        attemptId: paymentAttempt.id,
        orderStatus: "processando",
        attemptStatus: "uncertain",
        providerOrderId:
          getMercadoPagoResponseId(mpOrder) ?? paymentAttempt.provider_order_id,
        providerResponse: mpOrder,
      });
      return Response.json(
        {
          status: providerStatus ?? "unknown",
          message: "Pagamento ainda não possui um status reconhecido.",
        },
        { status: 202 },
      );
    }

    await updatePaymentResult({
      orderId,
      attemptId: paymentAttempt.id,
      orderStatus: paymentStatus.orderStatus,
      attemptStatus: paymentStatus.attemptStatus,
      providerOrderId:
        getMercadoPagoResponseId(mpOrder) ?? paymentAttempt.provider_order_id,
      providerResponse: mpOrder,
    });

    return Response.json({
      success: paymentStatus.attemptStatus === "processed",
      status: providerStatus,
      providerOrderId:
        getMercadoPagoResponseId(mpOrder) ?? paymentAttempt.provider_order_id,
      message:
        paymentStatus.attemptStatus === "processed"
          ? "Pagamento aprovado com sucesso."
          : paymentStatus.attemptStatus === "failed"
            ? "Pagamento recusado. Você pode tentar novamente."
            : "Pagamento em processamento.",
    });
  } catch (error) {
    console.error("Erro na rota de pagamento:", error);
    return Response.json(
      { error: "Erro interno do servidor." },
      { status: 500 },
    );
  }
}
