import { refreshMercadoPagoToken } from "@/services/mercadopago/refresh-token";
import { decrypt } from "@/lib/crypto";
import { getIntegrationBySlug } from "@/repositories/pagamento-integracao-repository";

export async function getValidAccessToken(slug: string) {

  const integration = await getIntegrationBySlug(slug);

  if (!integration) {
    throw new Error("Integração não encontrada");
  }

  const isExpired =
    !integration.expires_at ||
    new Date(integration.expires_at).getTime() <= Date.now();

  if (isExpired) {
    const newTokens = await refreshMercadoPagoToken(integration);

    return newTokens.access_token;
  }

  return decrypt(integration.access_token);
}


