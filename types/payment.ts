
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

export type PaymentAttemptStatus =
  | "pending"
  | "created"
  | "processing"
  | "action_required"
  | "processed"
  | "failed"
  | "canceled"
  | "refunded"
  | "uncertain"
  | "validation_error"
  | "auth_error";

export type PaymentAttempt = {
  id: string;
  pedido_id: string;
  provider: string;
  provider_order_id: string | null;
  idempotency_key: string;
  status: PaymentAttemptStatus;
  valor: number;
  provider_response: unknown | null;
  created_at: Date;
  updated_at: Date;
};

export type CardPaymentData = {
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

export type PixPaymentData = {
  payer?: {
    email: string;
    identification?: {
      type: string;
      number: string;
    };
  };
};
