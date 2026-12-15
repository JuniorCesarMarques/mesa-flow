export type TokenData = {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
  user_id: number;
  refresh_token: string;
  public_key: string;
  live_mode: boolean;
};

export type PaymentAttempt = {
  id: string;
  pedido_id: string;
  valor: number;
  idempotency_key: string;
}