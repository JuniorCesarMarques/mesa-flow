import { decrypt, encrypt } from "@/lib/crypto";
import { updatePaymentIntegrationTokens } from "@/repositories/pagamento-integracao-repository";

export async function refreshMercadoPagoToken(integration: any) {
  const refreshToken = decrypt(integration.refresh_token);

  const response = await fetch(
    "https://api.mercadopago.com/oauth/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.MERCADO_PAGO_CLIENT_ID,
        client_secret: process.env.MERCADO_PAGO_CLIENT_SECRET,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Falha ao renovar token do Mercado Pago");
  }

  const tokens = await response.json();

  const expiresAt = new Date(
    Date.now() + tokens.expires_in * 1000
  );

  await updatePaymentIntegrationTokens(integration.id, {
    access_token: encrypt(tokens.access_token),
    refresh_token: encrypt(tokens.refresh_token),
    expires_at: expiresAt,
  });

  return tokens;
}