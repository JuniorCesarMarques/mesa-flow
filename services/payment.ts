import { pool } from "@/lib/db";
import { updatePaymentAttempt } from "@/repositories/pagamento-repository";
import { updateOrderPaymentStatus } from "@/repositories/pedidos.repository";

export async function updatePaymentResult({
  orderId,
  attemptId,
  status,
  providerOrderId,
  providerResponse,
}: {
  orderId: string;
  attemptId: string;
  status: string;
  providerOrderId: string | null;
  providerResponse: unknown;
}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await updatePaymentAttempt({
      client,
      id: attemptId,
      status,
      providerOrderId,
      providerResponse,
    });

    if (status === "rejected") {
      await updateOrderPaymentStatus(orderId, "pendente", client);
    }

    if (status === "processed") {
      await updateOrderPaymentStatus(orderId, "pago", client);
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}