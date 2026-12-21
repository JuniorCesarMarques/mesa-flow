import { pool } from "@/lib/db";
import { PaymentAttempt } from "@/types/payment";
import { PoolClient } from "pg";
import { PaymentAttemptStatus } from "@/types/payment";

interface CreatePaymentAttempt {
  pedidoId: string;
  valor: number;
  idempotencyKey: string;
  client: PoolClient;
}

interface UpdatePaymentAttempt {
  client: PoolClient;
  id: string;
  status: PaymentAttemptStatus;
  providerOrderId: string | null;
  providerResponse: unknown;
}

export async function getMercadoPagoOrder(
  accessToken: string,
  providerOrderId: string,
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/orders/${encodeURIComponent(providerOrderId)}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        signal: controller.signal,
      },
    );
    const data = await response.json().catch(() => null);
    return {
      ok: response.ok,
      status: response.status,
      data,
      communicationError: null as "timeout" | "network" | null,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: null,
      communicationError:
        error instanceof Error && error.name === "AbortError"
          ? ("timeout" as const)
          : ("network" as const),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function findMercadoPagoOrderByAttempt(
  accessToken: string,
  attemptId: string,
  createdAt: Date | string,
) {
  const now = new Date();
  const attemptDate = new Date(createdAt);

  // A API permite um intervalo máximo de 30 dias.
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const beginDate = new Date(
    Math.max(attemptDate.getTime() - 60_000, thirtyDaysAgo.getTime()),
  );

  const params = new URLSearchParams({
    external_reference: attemptId,
    begin_date: beginDate.toISOString(),
    end_date: now.toISOString(),
    page: "1",
    page_size: "10",
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/orders?${params.toString()}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        signal: controller.signal,
      },
    );
    const data = await response.json().catch(() => null);
    return {
      ok: response.ok,
      status: response.status,
      data,
      communicationError: null as "timeout" | "network" | null,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: null,
      communicationError:
        error instanceof Error && error.name === "AbortError"
          ? ("timeout" as const)
          : ("network" as const),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function createPaymentAttempt({
  pedidoId,
  valor,
  idempotencyKey,
  client,
}: CreatePaymentAttempt): Promise<PaymentAttempt> {
  const result = await client.query<PaymentAttempt>(
    `
      INSERT INTO tentativas_pagamento (
        pedido_id,
        valor,
        idempotency_key
      )
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [pedidoId, valor, idempotencyKey],
  );

  return result.rows[0];
}

export async function updatePaymentAttempt({
  client,
  id,
  status,
  providerOrderId,
  providerResponse,
}: UpdatePaymentAttempt): Promise<PaymentAttempt | null> {
  const result = await client.query<PaymentAttempt>(
    `
      UPDATE tentativas_pagamento
      SET
        status = $1,
        provider_order_id = COALESCE($2, provider_order_id),
        provider_response = $3,
        updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `,
    [
      status,
      providerOrderId,
      providerResponse == null ? null : JSON.stringify(providerResponse),
      id,
    ],
  );

  return result.rows[0] ?? null;
}

export async function getAttemptByOrderId(
  orderId: string,
): Promise<PaymentAttempt | null> {
  const result = await pool.query<PaymentAttempt>(
    `
      SELECT *
      FROM tentativas_pagamento
      WHERE pedido_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT 1
    `,
    [orderId],
  );

  return result.rows[0] ?? null;
}
