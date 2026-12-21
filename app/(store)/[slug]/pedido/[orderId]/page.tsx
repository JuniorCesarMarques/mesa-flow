
import { getOrderById } from "@/repositories/pedidos.repository";
import { notFound } from "next/navigation";

const currency = (value: number | string) =>
  Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const orderStatuses: Record<string, { label: string; description: string }> = {
  pendente: {
    label: "Pedido recebido",
    description: "Aguardando confirmação e preparação pela loja.",
  },
  em_preparacao: {
    label: "Em preparação",
    description: "A loja está preparando seu pedido.",
  },
  saiu_para_entrega: {
    label: "Saiu para entrega",
    description: "Seu pedido está a caminho!",
  },
  entregue: {
    label: "Entregue",
    description: "Seu pedido foi entregue. Bom apetite!",
  },
};

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ orderId: string; slug: string }>;
}) {
  const { orderId, slug } = await params;

  const pedido = await getOrderById(orderId, slug);

  if (!pedido) {
    notFound();
  }

  const paymentStatus = pedido.status_pagamento;
  const paymentApproved = paymentStatus === "pago";
  const paymentFailed = paymentStatus === "cancelado";

  const currentStatus =
    orderStatuses[pedido.status] ?? orderStatuses.pendente;

  const items = pedido.items ?? [];

  const subtotal = items.reduce(
    (total, item) => total + Number(item.preco) * item.quantidade,
    0,
  );

  const frete = Number(pedido.valor_frete ?? 0);
  const total = Number(pedido.valor_total ?? subtotal + frete);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">

        {/* Cabeçalho */}
        <header className="text-center">
          <p className="text-xl font-bold text-orange-500">MesaWay</p>
          <p className="mt-1 text-sm text-gray-500">
            Acompanhe seu pedido
          </p>
        </header>

        {/* Status do pagamento */}
        <section className="rounded-2xl border border-gray-100 bg-white p-7 text-center shadow-sm">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl ${
              paymentApproved
                ? "bg-green-100 text-green-600"
                : paymentFailed
                  ? "bg-red-100 text-red-600"
                  : "bg-orange-100 text-orange-500"
            }`}
          >
            {paymentApproved ? "✓" : paymentFailed ? "!" : "…"}
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-800">
            {paymentApproved
              ? "Pagamento aprovado!"
              : paymentFailed
                ? "Pagamento não aprovado"
                : "Pagamento em processamento"}
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            {paymentApproved
              ? "Seu pagamento foi confirmado. Agora é só acompanhar o andamento do pedido."
              : paymentFailed
                ? "Não conseguimos confirmar seu pagamento. Verifique o status antes de tentar novamente."
                : "Estamos aguardando a confirmação do pagamento. Você pode acompanhar o status por esta página."}
          </p>

          <div className="mt-6 rounded-xl bg-gray-50 px-4 py-3">
            <p className="text-xs text-gray-500">Número do pedido</p>
            <p className="mt-1 font-semibold text-gray-800">
              #{pedido.id.slice(0, 8).toUpperCase()}
            </p>
          </div>
        </section>

        {/* Andamento do pedido */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800">
            Andamento do pedido
          </h2>

          <div className="mt-5 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
              ✓
            </div>

            <div>
              <p className="font-semibold text-gray-800">
                {currentStatus.label}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {currentStatus.description}
              </p>
            </div>
          </div>
        </section>

        {/* Itens do pedido */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800">
            Resumo do pedido
          </h2>

          <div className="mt-5 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {item.quantidade}x {item.nome}
                  </p>
                  {item.descricao && (
                    <p className="mt-1 text-sm text-gray-500">
                      {item.descricao}
                    </p>
                  )}
                </div>

                <p className="whitespace-nowrap text-sm font-medium text-gray-700">
                  {currency(Number(item.preco) * item.quantidade)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-3 border-t border-gray-100 pt-5 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>{currency(subtotal)}</span>
            </div>

            <div className="flex justify-between text-gray-500">
              <span>Entrega</span>
              <span>{frete === 0 ? "Grátis" : currency(frete)}</span>
            </div>

            <div className="flex justify-between border-t border-gray-100 pt-4 text-base font-bold text-gray-800">
              <span>Total</span>
              <span>{currency(total)}</span>
            </div>
          </div>
        </section>

        {/* Endereço */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800">
            Endereço de entrega
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-gray-600">
            {pedido.rua}, {pedido.numero}
            {pedido.complemento && ` - ${pedido.complemento}`}
            <br />
            {pedido.bairro}
            <br />
            {pedido.cidade} - CEP {pedido.cep}
          </p>

          {pedido.observacao && (
            <div className="mt-4 rounded-lg bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-500">
                Observação
              </p>
              <p className="mt-1 text-sm text-gray-700">
                {pedido.observacao}
              </p>
            </div>
          )}
        </section>

        <footer className="pb-6 text-center text-xs text-gray-400">
          Pedido realizado através do MesaWay.
        </footer>
      </div>
    </main>
  );
}
