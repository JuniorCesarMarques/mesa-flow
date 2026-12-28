
export type OrderPaymentStatus =
  | "pendente"
  | "processando"
  | "pago"
  | "cancelado"
  | "reembolsado";

export type OrderStatusType =
  | "pendente"
  | "preparando"
  | "concluido"
  | "cancelado";

export type CreateOrder = Omit<
  Order,
  "id" | "status" | "criado_em"
>;

export type OrderDisplay = {
  id: string;
  nome_cliente: string;
  status: OrderStatusType;
  criado_em: string;
  items: {
    item_id: string;
    nome: string;
    preco: number;
    quantidade: number;
  }[];
};

export type Order = {
  id: string;
  loja_id: string;
  nome_cliente: string;
  email: string;
  telefone_cliente: string;
  cep: string | null;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  valor_frete: number | string | null;
  observacao: string | null;
  status: OrderStatusType;
  status_pagamento: OrderPaymentStatus;
  criado_em: string;
  items: OrderItem[];
};

export type OrderItem = {
  id: string;
  pedido_id: string;
  nome: string;
  descricao: string;
  preco: number;
  quantidade: number;
  criado_em: string;
};

export type OrderSummaryProps = {
  id: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  cep: string | null;
  valor_frete: number | string | null;
  observacao: string | null;
  status: OrderStatusType;
  status_pagamento: OrderPaymentStatus;
  valor_total: number;
  items: {
    id: string;
    nome: string;
    quantidade: number;
    preco: number | string | null;
    descricao: string;
  }[];
};
