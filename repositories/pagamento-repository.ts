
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
