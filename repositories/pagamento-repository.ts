
import { pool } from "@/lib/db";

interface CreatePaymentAttempt {
  pedidoId: string;
  valor: number;
  idempotencyKey: string;
}

export async function createPaymentAttempt({
  pedidoId,
  valor,
  idempotencyKey,
}: CreatePaymentAttempt) {
  const result = await pool.query(
    `
      INSERT INTO tentativas_pagamento (
        pedido_id,
        valor,
        idempotency_key
      )
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [pedidoId, valor, idempotencyKey]
  );

  return result.rows[0];
}

interface UpdatePaymentAttempt {
  id: string;
  status: string;
  providerOrderId: string | null;
  providerResponse: unknown;
}

export async function updatePaymentAttempt({
  id,
  status,
  providerOrderId,
  providerResponse,
}: UpdatePaymentAttempt) {
  const result = await pool.query(
    `
      UPDATE tentativas_pagamento
      SET
        status = $1,
        provider_order_id = $2,
        provider_response = $3,
        updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `,
    [
      status,
      providerOrderId,
      JSON.stringify(providerResponse),
      id,
    ]
  );

  return result.rows[0] ?? null;
}
