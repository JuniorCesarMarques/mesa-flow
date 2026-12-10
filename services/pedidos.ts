import { pool } from "@/lib/db";
import { getOrderForUpdate, updateOrderPaymentStatus } from "@/repositories/pedidos.repository";

export default async function validateOrderForPayment(orderId: string, slug: string) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const order = await getOrderForUpdate(client, orderId, slug);

    if (!order) {
      await client.query("ROLLBACK");
      return { success: false, reason: "not_found" }
    }

    if(order.status_pagamento === "pago"){
        await client.query("ROLLBACK");
        return { success: false, reason: "already_paid" };
    }

    if(order.status_pagamento === "processando"){
        await client.query("ROLLBACK");
        return { success: false, reason: "processing" };
    }

    await updateOrderPaymentStatus(order.id, "processando");

    await client.query("COMMIT");
    return { success: true, order };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }finally{
    client.release();
  }
}
