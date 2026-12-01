import { refreshMercadoPagoToken } from "@/services/mercadopago/refresh-token";
import { decrypt } from "@/lib/crypto";
import {
  getIntegrationBySlug,
  updatePaymentIntegrationTokens,
} from "@/repositories/pagamento-integracao-repository";

export async function getValidAccessToken(slug: string) {
  const integration = await getIntegrationBySlug(slug);

  if (!integration) {
    throw new Error("Integração não encontrada");
  }

  const isExpired = new Date(integration.expires_at).getTime() <= Date.now();

  if (!isExpired) {
    return decrypt(integration.access_token);
  }


  const newTokens = await refreshMercadoPagoToken(integration);

  console.log("Novos tokens:", newTokens);

  const expiresAt = new Date(
    Date.now() + newTokens.expires_in * 1000
  );


  await updatePaymentIntegrationTokens(integration.id, {
    access_token: newTokens.access_token,
    refresh_token: newTokens.refresh_token,
    expires_at: expiresAt,
  });

  return newTokens.access_token;
}