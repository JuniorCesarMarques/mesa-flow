import { pool } from "@/lib/db";
import { createPaymentAttempt } from "@/repositories/pagamento-repository";
import {
  getOrderForUpdate,
  getOrderTotalValue,
  updateOrderPaymentStatus,
} from "@/repositories/pedidos.repository";
import { PoolClient } from "pg";

import { randomUUID } from "node:crypto";
import { Order } from "@/types/order";
import { PaymentAttempt } from "@/types/payment";

export default async function validateOrderForPayment(
  orderId: string,
  slug: string,
  client: PoolClient,
): Promise<
| {success: false, reason: "not_found" | "already_paid"}
| {success: false, reason: "terminal_status"}
| {success: false, reason: "processing", order: Omit<Order, "items">}
| {success: true, order: Omit<Order, "items">}
>{
  const order = await getOrderForUpdate(client, orderId, slug);

  if (!order) {
    return { success: false, reason: "not_found" };
  }

  if (order.status_pagamento === "pago") {
    return { success: false, reason: "already_paid" };
  }

  if (order.status_pagamento === "processando") {
    return { success: false, reason: "processing", order};
  }

  if (
    order.status_pagamento === "cancelado" ||
    order.status_pagamento === "reembolsado"
  ) {
    return { success: false, reason: "terminal_status" };
  }

  return { success: true, order };
}

export async function reserveOrderForPayment(
  orderId: string,
  slug: string,
): Promise<
| {success: false, reason: "not_found" | "already_paid" | "terminal_status" }
| {success: false, reason: "processing", order: Omit<Order, "items"> }
| {success: true, order: Omit<Order, "items">, attempt: PaymentAttempt }
> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const validationRes = await validateOrderForPayment(orderId, slug, client);

    if (!validationRes.success && validationRes.reason !== "processing") {
      await client.query("ROLLBACK");
      return { success: false, reason: validationRes.reason };
    }

    if (!validationRes.success && validationRes.reason === "processing") {
      await client.query("ROLLBACK");
      return { success: false, reason: validationRes.reason, order: validationRes.order };
    }

    await updateOrderPaymentStatus(orderId, "processando", client);
    const orderTotalValue = await getOrderTotalValue(client, slug, orderId);


    const attempt = await createPaymentAttempt({
      pedidoId: orderId,
      valor: orderTotalValue,
      idempotencyKey: randomUUID(),
      client,
    });

    await client.query("COMMIT");

    return { success: true, order: validationRes.order, attempt };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
