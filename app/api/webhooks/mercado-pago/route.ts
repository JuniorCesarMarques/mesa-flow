import { createHmac, timingSafeEqual } from "node:crypto";
import { pool } from "@/lib/db";
import { getMercadoPagoOrder } from "@/repositories/pagamento-repository";
import { getValidAccessToken } from "@/services/mercadopago/get-valid-access-token";
import { updatePaymentResult } from "@/services/payment";

type WebhookPayload = {
  id?: number | string;
  type?: string;
  topic?: string;
  data?: { id?: number | string };
};

function verifySignature(
  xSignature: string | null,
  xRequestId: string | null,
  dataId: string,
  secret: string,
) {
  if (!xSignature) return false;

  const parts = Object.fromEntries(
    xSignature
      .split(",")
      .map((part) => part.trim().split("=", 2))
      .filter((part) => part.length === 2),
  );
  const timestamp = parts.ts;
  const signature = parts.v1;
  if (!timestamp || !signature || !xRequestId) return false;

  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300) {
    return false;
  }

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${timestamp};`;
  const expected = createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");

  const received = Buffer.from(signature, "hex");
  const calculated = Buffer.from(expected, "hex");
  return (
    received.length === calculated.length &&
    timingSafeEqual(received, calculated)
  );
}

function getString(value: number | string | undefined): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return null;
}

export async function POST(req: Request) {
  try {
    const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
    if (!secret) {
      return Response.json(
        { error: "Webhook não configurado." },
        { status: 503 },
      );
    }

    const payload = (await req.json()) as WebhookPayload;
    const topic = payload.topic ?? payload.type;
    const resourceId =
      getString(payload.data?.id) ??
      getString(payload.id);

    if (
      (topic !== "orders" && topic !== "order") ||
      !resourceId
    ) {
      return new Response(null, { status: 200 });
    }

    const xSignature = req.headers.get("x-signature");
    const xRequestId = req.headers.get("x-request-id");
    if (!verifySignature(xSignature, xRequestId, resourceId, secret)) {
      return Response.json(
        { error: "Assinatura inválida." },
        { status: 401 },
      );
    }

    const eventId =
      xRequestId ??
      `${topic}:${resourceId}:${payload.id ?? ""}`;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const inserted = await client.query(
        `INSERT INTO notificacoes_pagamento (
          provider,
          provider_event_id,
          topic,
          resource_id,
          payload
        )
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (provider, provider_event_id) DO NOTHING
        RETURNING id`,
        [
          "mercado_pago",
          eventId,
          topic,
          resourceId,
          JSON.stringify(payload),
        ],
      );
      await client.query("COMMIT");

      if (inserted.rowCount === 0) {
        return new Response(null, { status: 200 });
      }
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const attemptResult = await pool.query(
      `SELECT id, pedido_id, provider_order_id
       FROM tentativas_pagamento
       WHERE provider_order_id = $1
       LIMIT 1`,
      [resourceId],
    );

    if (attemptResult.rowCount === 0) {
      await pool.query(
        `UPDATE notificacoes_pagamento
         SET processed_at = NOW()
         WHERE provider = 'mercado_pago'
           AND provider_event_id = $1`,
        [eventId],
      );
      return new Response(null, { status: 200 });
    }

    const attempt = attemptResult.rows[0] as {
      id: string;
      pedido_id: string;
      provider_order_id: string;
    };

    const integrationResult = await pool.query(
      `SELECT A.slug
       FROM lojas A
       INNER JOIN pedidos B ON B.loja_id = A.id
       WHERE B.id = $1
       LIMIT 1`,
      [attempt.pedido_id],
    );
    if (integrationResult.rowCount === 0) {
      return new Response(null, { status: 200 });
    }

    const slug = integrationResult.rows[0].slug as string;
    const accessToken = await getValidAccessToken(slug);
    const result = await getMercadoPagoOrder(accessToken, resourceId);
    if (!result.ok) {
      return new Response(null, { status: 200 });
    }

    const order = result.data as
      | { id?: string; status?: string }
      | null;
    if (!order) {
      return new Response(null, { status: 200 });
    }

    const status = order?.status;

    if (status === "processed") {
      await updatePaymentResult({
        orderId: attempt.pedido_id,
        attemptId: attempt.id,
        orderStatus: "pago",
        attemptStatus: "processed",
        providerOrderId: order.id ?? resourceId,
        providerResponse: order,
      });
    } else if (status === "failed") {
      await updatePaymentResult({
        orderId: attempt.pedido_id,
        attemptId: attempt.id,
        orderStatus: "pendente",
        attemptStatus: "failed",
        providerOrderId: order.id ?? resourceId,
        providerResponse: order,
      });
    } else if (status === "canceled") {
      await updatePaymentResult({
        orderId: attempt.pedido_id,
        attemptId: attempt.id,
        orderStatus: "pendente",
        attemptStatus: "canceled",
        providerOrderId: order.id ?? resourceId,
        providerResponse: order,
      });
    } else if (status === "refunded") {
      await updatePaymentResult({
        orderId: attempt.pedido_id,
        attemptId: attempt.id,
        orderStatus: "reembolsado",
        attemptStatus: "refunded",
        providerOrderId: order.id ?? resourceId,
        providerResponse: order,
      });
    } else if (
      status === "created" ||
      status === "processing" ||
      status === "action_required"
    ) {
      await updatePaymentResult({
        orderId: attempt.pedido_id,
        attemptId: attempt.id,
        orderStatus: "processando",
        attemptStatus: status,
        providerOrderId: order.id ?? resourceId,
        providerResponse: order,
      });
    } else {
      await updatePaymentResult({
        orderId: attempt.pedido_id,
        attemptId: attempt.id,
        orderStatus: "processando",
        attemptStatus: "uncertain",
        providerOrderId: order.id ?? resourceId,
        providerResponse: order,
      });
    }

    await pool.query(
      `UPDATE notificacoes_pagamento
       SET processed_at = NOW()
       WHERE provider = 'mercado_pago'
         AND provider_event_id = $1`,
      [eventId],
    );

    return new Response(null, { status: 200 });
  } catch (error) {
    console.error("Erro no webhook Mercado Pago:", error);
    return new Response(null, { status: 500 });
  }
}
