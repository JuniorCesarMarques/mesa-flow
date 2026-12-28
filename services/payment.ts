import { pool } from "@/lib/db";
import { updatePaymentAttempt } from "@/repositories/pagamento-repository";
import { updateOrderPaymentStatus } from "@/repositories/pedidos.repository";
import { OrderPaymentStatus } from "@/types/order";
import {
  CardPaymentData,
  PaymentAttemptStatus,
  PixPaymentData,
} from "@/types/payment";

interface UpdatePaymentResult {
  orderId: string;
  attemptId: string;
  orderStatus: OrderPaymentStatus;
  attemptStatus: PaymentAttemptStatus;
  providerOrderId: string | null;
  providerResponse: unknown;
}

export function isCardPaymentData(value: unknown): value is CardPaymentData {
  if (typeof value !== "object" || value === null) return false;

  const data = value as Partial<CardPaymentData>;
  return (
    typeof data.token === "string" &&
    typeof data.payment_method_id === "string" &&
    typeof data.installments === "number" &&
    typeof data.payer === "object" &&
    data.payer !== null &&
    typeof data.payer.email === "string" &&
    typeof data.payer.identification === "object" &&
    data.payer.identification !== null &&
    typeof data.payer.identification.type === "string" &&
    typeof data.payer.identification.number === "string"
  );
}

export function isPixPaymentData(value: unknown): value is PixPaymentData {
  if (value === null || value === undefined) return true;
  if (typeof value !== "object" || value === null) return false;

  const payer = (value as Partial<PixPaymentData>).payer;
  if (payer === undefined) return true;
  if (typeof payer !== "object" || payer === null) return false;
  if (typeof payer.email !== "string" || payer.email.trim() === "") return false;

  if (payer.identification !== undefined) {
    if (
      typeof payer.identification !== "object" ||
      payer.identification === null ||
      typeof payer.identification.type !== "string" ||
      typeof payer.identification.number !== "string"
    ) {
      return false;
    }
  }

  return true;
}

export function getMercadoPagoPaymentStatus(status: string): {
  orderStatus: OrderPaymentStatus;
  attemptStatus: PaymentAttemptStatus;
} | null {
  switch (status) {
    case "created":
      return { orderStatus: "processando", attemptStatus: "created" };
    case "processing":
      return { orderStatus: "processando", attemptStatus: "processing" };
    case "action_required":
      return { orderStatus: "processando", attemptStatus: "action_required" };
    case "processed":
      return { orderStatus: "pago", attemptStatus: "processed" };
    case "failed":
      return { orderStatus: "pendente", attemptStatus: "failed" };
    case "canceled":
      return { orderStatus: "pendente", attemptStatus: "canceled" };
    case "refunded":
      return { orderStatus: "reembolsado", attemptStatus: "refunded" };
    default:
      return null;
  }
}

export function getMercadoPagoResponseStatus(response: unknown): string | null {
  if (typeof response !== "object" || response === null) return null;
  
  if (!("status" in response) || typeof response.status !== "string")
    return null;
  return response.status;
}

export function getMercadoPagoResponseId(response: unknown): string | null {
  if (typeof response !== "object" || response === null) return null;
  if (!("id" in response) || typeof response.id !== "string") return null;
  return response.id;
}

export async function updatePaymentResult({
  orderId,
  attemptId,
  orderStatus,
  attemptStatus,
  providerOrderId,
  providerResponse,
}: UpdatePaymentResult): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      "SELECT status_pagamento FROM pedidos WHERE id = $1 FOR UPDATE",
      [orderId],
    );
    if (orderResult.rowCount === 0) {
      throw new Error(`Pedido não encontrado: ${orderId}`);
    }

    const attemptResult = await client.query(
      `SELECT status
       FROM tentativas_pagamento
       WHERE id = $1 AND pedido_id = $2
       FOR UPDATE`,
      [attemptId, orderId],
    );
    if (attemptResult.rowCount === 0) {
      throw new Error(
        `A tentativa ${attemptId} não pertence ao pedido ${orderId}`,
      );
    }

    const currentAttemptStatus = attemptResult.rows[0]
      .status as PaymentAttemptStatus;

    if (currentAttemptStatus === "processed" && attemptStatus !== "processed") {
      await client.query("ROLLBACK");
      return;
    }

    if (
      orderResult.rows[0].status_pagamento === "pago" &&
      orderStatus !== "pago"
    ) {
      await client.query("ROLLBACK");
      return;
    }

    const updatedAttempt = await updatePaymentAttempt({
      client,
      id: attemptId,
      status: attemptStatus,
      providerOrderId,
      providerResponse,
    });

    if (!updatedAttempt) {
      throw new Error(`Tentativa de pagamento não encontrada: ${attemptId}`);
    }

    if (updatedAttempt.pedido_id !== orderId) {
      throw new Error(
        `A tentativa ${attemptId} não pertence ao pedido ${orderId}`,
      );
    }

    await updateOrderPaymentStatus(orderId, orderStatus, client);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
