import { decrypt } from "@/lib/crypto";
import { Integration } from "@/types/integration";
import { TokenData } from "@/types/payment";

export async function refreshMercadoPagoToken(
  integration: Integration,
): Promise<TokenData> {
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

  return await response.json();
}