import {
  getAttemptByOrderId,
} from "@/repositories/pagamento-repository";
import { createMercadoPagoOrder } from "@/services/mercadopago/create-order";
import { getValidAccessToken } from "@/services/mercadopago/get-valid-access-token";
import { updatePaymentResult } from "@/services/payment";

import { reserveOrderForPayment } from "@/services/pedidos.service";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string; orderId: string }> },
) {
  try {
    const { slug, orderId } = await params;

    if (!slug || !orderId) {
      return Response.json({ error: "Parametros inválidos" }, { status: 400 });
    }

    const { formData } = await req.json();

    const reservedOrder = await reserveOrderForPayment(orderId, slug);

    if (!reservedOrder.success && reservedOrder.reason !== "processing") {
      return Response.json({ error: reservedOrder.reason });
    }

    let paymentAttempt;
    if (reservedOrder.success) {
      paymentAttempt = reservedOrder.attempt;
    } else {
      paymentAttempt = await getAttemptByOrderId(orderId);
    }

    const accessToken = await getValidAccessToken(slug);

    const mpResponse = await createMercadoPagoOrder({
      accessToken,
      idempotencyKey: paymentAttempt.idempotency_key,
      orderId: orderId,
      amount: paymentAttempt.valor.toString(),
      formData,
    });

    console.log("MP HTTP status:", mpResponse.status);
    console.dir(mpResponse.data, { depth: null });

    const orderData = mpResponse.data;

    const paymentStatus =
      mpResponse.data.status ?? (mpResponse.ok ? "pending" : "error");

    await updatePaymentResult({
      orderId,
      attemptId: paymentAttempt.id,
      status: paymentStatus,
      providerOrderId: orderData.id ?? null,
      providerResponse: orderData,
    });

    if (!mpResponse.ok) {
      console.error(
        "Erro Mercado Pago:",
        JSON.stringify(mpResponse.data, null, 2),
      );

      return Response.json(
        { error: "Não foi possível processar o pagamento." },
        { status: 502 },
      );
    }

    return Response.json({
      status: paymentStatus,
      providerOrderId: orderData.id,
    });
  } catch (err) {
    console.log("Erro no catch:", err);
    return Response.json(
      { error: "Erro interno do servidor" },
      { status: 500 },
    );
  }
}
