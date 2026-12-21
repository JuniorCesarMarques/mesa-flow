
import { CardPaymentData } from "@/types/payment";

interface CreateMercadoPagoOrder {
  accessToken: string;
  idempotencyKey: string;
  attemptId: string;
  amount: string;
  formData: CardPaymentData;
}

export async function createMercadoPagoOrder({
  accessToken,
  idempotencyKey,
  attemptId,
  amount,
  formData,
}: CreateMercadoPagoOrder) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
      type: "online",
      processing_mode: "automatic",
      external_reference: attemptId,
      total_amount: amount,
      payer: {
        email: formData.payer.email,
        identification: formData.payer.identification,
      },
      transactions: {
        payments: [
          {
            amount,
            payment_method: {
              id: formData.payment_method_id,
              type: "credit_card",
              token: formData.token,
              installments: formData.installments,
            },
          },
        ],
      },
      }),
      cache: "no-store",
      signal: controller.signal,
    });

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
