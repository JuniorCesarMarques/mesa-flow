
interface CreateMercadoPagoPixOrder {
  accessToken: string;
  idempotencyKey: string;
  attemptId: string;
  amount: string;
  payer: Payer;
};

type Payer = {
  email: string;
}

export async function createMercadoPagoPixOrder({
  accessToken,
  idempotencyKey,
  attemptId,
  amount,
  payer
}: CreateMercadoPagoPixOrder) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {

    // const payer = formData?.payer
    //   ? formData.payer.identification !== undefined
    //     ? {
    //         email: formData.payer.email,
    //         identification: formData.payer.identification,
    //       }
    //     : { email: formData.payer.email }
    //   : undefined;

    const body = {
      type: "online",
      processing_mode: "automatic",
      external_reference: attemptId,
      total_amount: amount,
      ...(payer ? { payer } : {}),
      transactions: {
        payments: [
          {
            amount,
            payment_method: {
              id: "pix",
              type: "bank_transfer",
            },
          },
        ],
      },
    };

    const response = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(body),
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
