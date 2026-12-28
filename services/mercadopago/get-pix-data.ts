export function getMercadoPagoPixData(order: unknown) {
  if (typeof order !== "object" || order === null) return null;

  const data = order as {
    point_of_interaction?: {
      transaction_data?: {
        qr_code?: string;
        qr_code_base64?: string;
        ticket_url?: string;
      };
    };
    transactions?: {
      payments?: Array<{
        payment_method: {
          qr_code?: string;
          qr_code_base64?: string;
          ticket_url?: string;
        };
      }>;
    };
  };

  console.dir(data.transactions, { depth: null });
  console.dir(data.point_of_interaction, { depth: null });

  const transactionData =
    data.point_of_interaction?.transaction_data ??
    data.transactions?.payments?.[0].payment_method;

  if (!transactionData) return null;

  return {
    qrCode: transactionData.qr_code ?? null,
    qrCodeBase64: transactionData.qr_code_base64 ?? null,
    ticketUrl: transactionData.ticket_url ?? null,
  };
}
