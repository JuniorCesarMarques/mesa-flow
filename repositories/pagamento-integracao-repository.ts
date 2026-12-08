import { encrypt } from "@/lib/crypto";
import { pool } from "@/lib/db";
import { Integration } from "@/types/integration";
import type { TokenData } from "@/types/payment";


type UpdatePaymentTokens = {
  access_token: string;
  refresh_token: string;
  expires_at: Date;
};

export async function savePaymentIntegration(
  storeId: string,
  tokenData: TokenData
) {
  const expiresAt = new Date(
    Date.now() + tokenData.expires_in * 1000
  );

  const query = `
    INSERT INTO integracoes_pagamento (
      loja_id,
      provider,
      access_token,
      refresh_token,
      public_key,
      mp_user_id,
      expires_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (loja_id, provider)
    DO UPDATE SET
      access_token = EXCLUDED.access_token,
      refresh_token = EXCLUDED.refresh_token,
      public_key = EXCLUDED.public_key,
      mp_user_id = EXCLUDED.mp_user_id,
      expires_at = EXCLUDED.expires_at,
      updated_at = NOW()
    RETURNING id;
  `;

  const values = [
    storeId,
    "mercado_pago",
    encrypt(tokenData.access_token),
    encrypt(tokenData.refresh_token),
    tokenData.public_key,
    tokenData.user_id,
    expiresAt,
  ];

  const { rows } = await pool.query(query, values);

  return rows[0];
}

export async function getIntegrationBySlug(slug: string): Promise<Integration | null>{

  const query = `
                  SELECT 
                    B.id,
                    B.public_key,
                    B.access_token,
                    B.refresh_token,
                    B.expires_at,
                    B.mp_user_id
                  FROM
                    lojas AS A
                  INNER JOIN
                    integracoes_pagamento AS B
                  ON 
                    A.id = B.loja_id
                  WHERE
                    A.slug = $1;
                  `

  const res = await pool.query(query, [slug]);

  return res.rows[0] ?? null;
};



export async function updatePaymentIntegrationTokens(
  integrationId: string,
  tokens: UpdatePaymentTokens
) {
  const query = `
    UPDATE integracoes_pagamento
    SET
      access_token = $1,
      refresh_token = $2,
      expires_at = $3,
      updated_at = NOW()
    WHERE id = $4
    RETURNING id;
  `;

  const values = [
    encrypt(tokens.access_token),
    encrypt(tokens.refresh_token),
    tokens.expires_at,
    integrationId,
  ];

  const { rows } = await pool.query(query, values);

  if (!rows.length) {
    throw new Error("Integração não encontrada");
  }

  return rows[0];
}


