type CardPaymentData = {
  token: string;
  payment_method_id: string;
  installments: number;
  payer: {
    email: string;
    identification: {
      type: string;
      number: string;
    };
  };
};

interface CreateMercadoPagoOrder {
  accessToken: string;
  idempotencyKey: string;
  orderId: string;
  amount: string;
  formData: CardPaymentData;
}

export async function createMercadoPagoOrder({
  accessToken,
  idempotencyKey,
  orderId,
  amount,
  formData,
}: CreateMercadoPagoOrder) {
  const response = await fetch(
    "https://api.mercadopago.com/v1/orders",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        type: "online",
        processing_mode: "automatic",
        external_reference: orderId,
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
    }
  );

  const data = await response.json();

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}