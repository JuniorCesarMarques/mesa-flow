ALTER TABLE pedidos
  ALTER COLUMN status_pagamento SET NOT NULL,
  ALTER COLUMN status_pagamento SET DEFAULT 'pendente';

ALTER TABLE tentativas_pagamento
  DROP CONSTRAINT IF EXISTS check_status_tentativa;

ALTER TABLE tentativas_pagamento
  ADD CONSTRAINT check_status_tentativa
  CHECK (status IN (
    'pending',
    'created',
    'processing',
    'action_required',
    'processed',
    'failed',
    'canceled',
    'refunded',
    'uncertain',
    'validation_error',
    'auth_error'
  ));

CREATE UNIQUE INDEX IF NOT EXISTS uq_tentativas_provider_order
  ON tentativas_pagamento(provider, provider_order_id)
  WHERE provider_order_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_tentativa_ativa_por_pedido
  ON tentativas_pagamento(pedido_id)
  WHERE status IN (
    'pending',
    'created',
    'processing',
    'action_required',
    'uncertain'
  );

CREATE TABLE IF NOT EXISTS notificacoes_pagamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider varchar(32) NOT NULL DEFAULT 'mercado_pago',
  provider_event_id varchar(128) NOT NULL,
  topic varchar(64),
  resource_id varchar(128),
  payload jsonb,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_event_id)
);
