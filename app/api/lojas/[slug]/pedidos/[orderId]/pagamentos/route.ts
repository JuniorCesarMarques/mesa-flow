import {
  createPaymentAttempt,
  updatePaymentAttempt,
} from "@/repositories/pagamento-repository";
import {
  updateOrderPaymentStatus,
} from "@/repositories/pedidos.repository";
import { createMercadoPagoOrder } from "@/services/mercadopago/create-order";
import { getValidAccessToken } from "@/services/mercadopago/get-valid-access-token";
import { randomUUID } from "node:crypto";

import validateOrderForPayment from "@/services/pedidos";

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

    const { order, reason } = await validateOrderForPayment(orderId, slug);

    if (reason === "not_found") {
      return Response.json(
        { error: "Pedido não pertence a loja" },
        { status: 404 },
      );
    }

    if (reason === "already_paid") {
      return Response.json(
        { error: "Este pedido não pode receber pagamento." },
        { status: 409 },
      );
    }

    const accessToken = await getValidAccessToken(slug);

    const idempotencyKey = randomUUID();

    const attempt = await createPaymentAttempt({
      pedidoId: order.id,
      valor: Number(order.valor_total),
      idempotencyKey,
    });

    const mpResponse = await createMercadoPagoOrder({
      accessToken,
      idempotencyKey,
      orderId: order.id,
      amount: order.valor_total.toString(),
      formData,
    });

    console.log("MP HTTP status:", mpResponse.status);
    console.dir(mpResponse.data, { depth: null });

    const orderData = mpResponse.data;

    const paymentStatus =
      mpResponse.data.status ?? (mpResponse.ok ? "pending" : "error");

    await updatePaymentAttempt({
      id: attempt.id,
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

    if (paymentStatus === "processed") {
      await updateOrderPaymentStatus(order.id, "pago");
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


