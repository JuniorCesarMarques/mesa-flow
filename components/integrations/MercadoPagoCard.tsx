"use client"

type Props = {
  storeSlug: string;
};

export function MercadoPagoCard({ storeSlug }: Props) {
  function handleConnect() {
    window.location.href =
      `/api/integracoes/mercado-pago/conectar?store=${encodeURIComponent(storeSlug)}`;
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#E6F6FC]">
          <span className="text-2xl font-bold text-[#009EE3]">
            MP
          </span>
        </div>

        <div className="flex-1">
          <h2 className="font-semibold text-gray-800">
            Mercado Pago
          </h2>
          <p className="text-sm text-gray-500">
            Pagamentos online
          </p>
        </div>

        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
          Disponível
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-gray-500">
        Receba pagamentos dos seus clientes diretamente
        pela sua conta Mercado Pago.
      </p>

      <div className="mt-5 rounded-xl bg-gray-50 p-4">
        <p className="font-medium text-gray-800">
          Conecte sua conta
        </p>

        <p className="mt-1 text-sm text-gray-500">
          Você será direcionado ao Mercado Pago para
          autorizar a integração.
        </p>

        <button
          onClick={handleConnect}
          className="mt-4 flex w-full items-center justify-center gap-2
            rounded-xl bg-[#009EE3] px-4 py-3 font-semibold
            text-white transition hover:bg-[#0088C9]"
        >
          Conectar Mercado Pago
          <span aria-hidden="true">↗</span>
        </button>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
        <span>🔒</span>
        Conexão segura via OAuth
      </div>
    </div>
  );
}
