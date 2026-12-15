
import { pool } from "@/lib/db";
import { PaymentAttempt } from "@/types/payment";
import { PoolClient } from "pg";

interface CreatePaymentAttempt {
  pedidoId: string;
  valor: number;
  idempotencyKey: string;
  client: PoolClient
}

export async function createPaymentAttempt({
  pedidoId,
  valor,
  idempotencyKey,
  client
}: CreatePaymentAttempt): Promise<PaymentAttempt> {
  const result = await client.query(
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
  client: PoolClient;
  id: string;
  status: string;
  providerOrderId: string | null;
  providerResponse: unknown;
}

export async function updatePaymentAttempt({
  client,
  id,
  status,
  providerOrderId,
  providerResponse,
}: UpdatePaymentAttempt) {
  const result = await client.query(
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

export async function getIdemPotencyKeyFromAttempt(pedidoId: string){

  const res = await pool.query(`
      SELECT 
        idempotency_key
      FROM
        tentativas_pagamento
      WHERE pedido_id = $1
    `, [pedidoId])

  return res.rows[0]?.idempotency_key ?? null;
}

export async function getAttemptByOrderId(orderId: string): Promise<PaymentAttempt>{
  const res = await pool.query(`
      SELECT *
        FROM
      tentativas_pagamento
        WHERE pedido_id = $1
    `, [orderId]);

    return res.rows[0] ?? null;
}
