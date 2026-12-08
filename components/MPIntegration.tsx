"use client"

import { MercadoPagoCard } from "@/components/integrations/MercadoPagoCard";
import { Integration } from "@/types/integration";
import { CheckCircle2, CreditCard, ShieldCheck, Store } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";


export default function MPIntegration() {

  const { slug } = useParams<{slug: string}>();

  const [integration, setIntegration] = useState<Integration | null>(null);

  const [loading, setLoading] = useState(true);

  const BASE_URL = process.env.NEXT_PUBLIC_APP_URL;

  useEffect(() => {
    (async () => {
      const res = await fetch(`${BASE_URL}/api/lojas/${slug}/integracoes/mercado-pago`);

      if(!res.ok){
        toast.error("Erro ao buscar integrações");
        return
      }

      const data = await res.json();
      setLoading(false);

      setIntegration(data);
    })()
  }, [])


  return (
    <main className="mx-auto max-w-5xl p-5 md:p-8">
      {/* Cabeçalho */}
      <header className="mb-10">
        <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
          <Store size={15} />
          <span>Configurações da loja</span>
          <span>/</span>
          <span>Integrações</span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-gray-800">
          Integrações
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Conecte serviços externos para ampliar as funcionalidades da sua loja.
        </p>
      </header>

      {/* Meios de pagamento */}
      <section>
        <div className="mb-5">
          <h2 className="text-base font-semibold text-gray-800">
            Meios de pagamento
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie as contas utilizadas para receber pagamentos.
          </p>
        </div>

        {loading ? (
          <div>Carregando...</div>
        ) : !integration ? (
          <div className="max-w-xl">
            <MercadoPagoCard storeSlug={slug} />
          </div>
        ) : (
          <div className="max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            {/* Faixa superior */}
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50">
                  <CreditCard className="text-sky-600" size={23} />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-800">
                    Mercado Pago
                  </h3>
                  <p className="text-xs text-gray-500">
                    Conta de recebimento
                  </p>
                </div>
              </div>

              <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                Conectado
              </span>
            </div>

            {/* Conteúdo */}
            <div className="p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-50">
                  <CheckCircle2 className="text-green-600" size={19} />
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-gray-800">
                    Sua conta está conectada!
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-gray-500">
                    Sua loja está vinculada ao Mercado Pago e já pode utilizar
                    essa integração para processar pagamentos.
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-gray-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  Conta vinculada
                </p>

                <p className="mt-2 text-sm font-semibold text-gray-700">
                  ID {integration.mp_user_id}
                </p>
              </div>
            </div>

            {/* Rodapé */}
            <div className="flex items-center gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-3">
              <ShieldCheck size={16} className="shrink-0 text-gray-400" />
              <p className="text-xs text-gray-500">
                Conexão protegida. Suas credenciais são armazenadas com segurança.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
