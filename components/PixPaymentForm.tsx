"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, Copy, ExternalLink, LoaderCircle } from "lucide-react";

type PixData = {
  qrCode: string | null;
  qrCodeBase64: string | null;
  ticketUrl: string | null;
};

type PixPaymentResponse = {
  status?: string;
  success?: boolean;
  message?: string;
  error?: string;
  pix?: PixData | null;
};

type PixPaymentFormProps = {
  orderId: string;
  slug: string;
};

export function PixPaymentForm({ orderId, slug }: PixPaymentFormProps) {
  const router = useRouter();
  const [pix, setPix] = useState<PixData | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const pollingRef = useRef(false);

  const createOrCheckPayment = useCallback(async () => {
    if (pollingRef.current) return;
    pollingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch(
        `/api/lojas/${slug}/pedidos/${orderId}/pagamentos/pix`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        },
      );

      const data = (await response.json()) as PixPaymentResponse;
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível criar o pagamento Pix.");
      }

      setStatus(data.status ?? null);
      setMessage(data.message ?? null);
      setError(null);
      console.log("pix no front", pix);
      console.log("data no front", data)
      if (data.pix) setPix(data.pix);

      if (data.status === "processed" || data.success) {
        router.push(`/${slug}/pedido/${orderId}`);
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível criar o pagamento Pix.",
      );
    } finally {
      pollingRef.current = false;
      setLoading(false);
    }
  }, [orderId, router, slug]);

  useEffect(() => {
    void createOrCheckPayment();
  }, [createOrCheckPayment]);

  useEffect(() => {
    if (!pix || status === "processed" || status === "failed") return;

    const interval = window.setInterval(() => {
      void createOrCheckPayment();
    }, 5_000);

    return () => window.clearInterval(interval);
  }, [createOrCheckPayment, pix, status]);

  const copyQrCode = async () => {
    if (!pix?.qrCode) return;

    try {
      await navigator.clipboard.writeText(pix.qrCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      setError("Não foi possível copiar o código Pix.");
    }
  };

  const qrImage =
    pix?.qrCodeBase64 &&
    (pix.qrCodeBase64.startsWith("data:")
      ? pix.qrCodeBase64
      : `data:image/png;base64,${pix.qrCodeBase64}`);


  return (
    <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4">
      {!pix ? (
        <div className="space-y-4">
          <div className="text-center">
            <h3 className="font-semibold text-gray-900">Pagamento via Pix</h3>
            <p className="mt-1 text-sm text-gray-500">
              Gerando seu QR Code automaticamente.
            </p>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-6 text-orange-600">
              <LoaderCircle className="animate-spin" size={28} />
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          {error && !loading && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError(null);
                void createOrCheckPayment().finally(() => setLoading(false));
              }}
              className="flex w-full items-center justify-center rounded-lg bg-orange-500 px-4 py-3 font-semibold text-white transition hover:bg-orange-600"
            >
              Tentar novamente
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4 text-center">
          <div>
            <h3 className="font-semibold text-gray-900">Pague com Pix</h3>
            {message && (
              <p className="mt-1 text-sm text-gray-500">{message}</p>
            )}
          </div>

          {qrImage && (
            <div className="mx-auto flex h-64 w-64 items-center justify-center rounded-xl border border-gray-200 bg-white p-3">
              <Image
                src={qrImage}
                alt="QR Code Pix"
                width={256}
                height={256}
                unoptimized
                className="h-full w-full object-contain"
              />
            </div>
          )}

          {pix.qrCode && (
            <div className="text-left">
              <p className="mb-2 text-sm font-medium text-gray-700">
                Ou copie o código Pix
              </p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={pix.qrCode}
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs text-gray-600"
                  onFocus={(event) => event.target.select()}
                />
                <button
                  type="button"
                  onClick={() => void copyQrCode()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                  aria-label="Copiar código Pix"
                >
                  {copied ? (
                    <Check size={18} className="text-green-600" />
                  ) : (
                    <Copy size={18} />
                  )}
                </button>
              </div>
            </div>
          )}

          {pix.ticketUrl && (
            <a
              href={pix.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-orange-600 hover:text-orange-700"
            >
              Abrir pagamento no Mercado Pago
              <ExternalLink size={16} />
            </a>
          )}

          {status !== "processed" && (
            <p className="flex items-center justify-center gap-2 text-xs text-gray-500">
              <LoaderCircle size={14} className="animate-spin" />
              Aguardando confirmação do pagamento
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
