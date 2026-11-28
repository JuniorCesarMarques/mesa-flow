type OrderSummaryProps = {
  order: {
    id: string;
    rua: string;
    numero: string;
    complemento: string;
    bairro: string;
    cidade: string;
    cep: string | null;
    valor_frete: number | string | null;
    observacao: string | null;
    items: {
      id: string;
      nome: string;
      quantidade: number;
      preco: number | string | null;
      descricao: string;
    }[];
  };
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);

export default function OrderSummary({ order }: OrderSummaryProps) {
  const subtotal = order.items.reduce(
    (total, item) =>
      total + Number(item.preco ?? 0) * item.quantidade,
    0
  );

  const frete = Number(order.valor_frete ?? 0);
  const total = subtotal + frete;

  return (
    <section className="h-fit rounded-2xl border border-zinc-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-zinc-900">
        Resumo do pedido
      </h2>

      <p className="mt-1 text-sm text-zinc-500">
        Pedido #{order.id.slice(0, 8)}
      </p>

      <div className="mt-6 space-y-4">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="flex justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="font-medium text-zinc-800">
                {item.quantidade}x {item.nome}
              </p>

              {item.descricao && (
                <p className="mt-1 text-sm text-zinc-500">
                  {item.descricao}
                </p>
              )}
            </div>

            <span className="shrink-0 text-sm font-medium text-zinc-700">
              {formatCurrency(
                Number(item.preco ?? 0) * item.quantidade
              )}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-3 border-t border-zinc-100 pt-4">
        <div className="flex justify-between text-sm text-zinc-600">
          <span>Subtotal</span>
          <span>{formatCurrency(subtotal)}</span>
        </div>

        <div className="flex justify-between text-sm text-zinc-600">
          <span>Frete</span>
          <span>{formatCurrency(frete)}</span>
        </div>

        <div className="flex justify-between border-t border-zinc-100 pt-3 font-semibold text-zinc-900">
          <span>Total</span>
          <span>{formatCurrency(total)}</span>
        </div>
      </div>

      <div className="mt-6 border-t border-zinc-100 pt-4">
        <h3 className="text-sm font-semibold text-zinc-800">
          Endereço de entrega
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          {order.rua}, {order.numero}
          {order.complemento && `, ${order.complemento}`}
          <br />
          {order.bairro} - {order.cidade}
          {order.cep && ` - CEP ${order.cep}`}
        </p>
      </div>

      {order.observacao && (
        <div className="mt-5 rounded-lg bg-zinc-50 p-3">
          <p className="text-sm font-medium text-zinc-700">
            Observação
          </p>
          <p className="mt-1 text-sm text-zinc-600">
            {order.observacao}
          </p>
        </div>
      )}
    </section>
  );
}