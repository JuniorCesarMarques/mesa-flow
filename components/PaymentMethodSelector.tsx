"use client"

import { CreditCard, QrCode, Check } from "lucide-react";
import { Methods } from "./PaymentClientPage";

export default function PaymentMethodSelector({
  onChangeMethod,
  paymentMethod,
}: {

  paymentMethod: Methods;
  onChangeMethod: (method: Methods) => void;
}) {

  const methods = [
    {
      id: "pix" as Methods,
      title: "Pix",
      description: "Pague rapidamente usando o QR Code ou código Pix.",
      icon: QrCode,
      badge: "Aprovação rápida",
    },
    {
      id: "card" as Methods,
      title: "Cartão de crédito",
      description: "Pague com seu cartão de crédito com segurança.",
      icon: CreditCard,
      badge: null,
    },
  ];

  return (
    <div className="w-full space-y-4 p-4 border border-gray-200 rounded-xl my-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Forma de pagamento
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Escolha como deseja pagar seu pedido.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {methods.map((method) => {
          const isSelected = paymentMethod === method.id;
          const Icon = method.icon;

          return (
            <button
              key={method.id}
              type="button"
              onClick={() => onChangeMethod(method.id)}
              aria-pressed={isSelected}
              className={`
                relative flex min-h-[145px] flex-col rounded-xl border-2
                p-4 text-left transition-all duration-200
                hover:-translate-y-0.5 hover:shadow-md
                focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-orange-500 focus-visible:ring-offset-2
                ${
                  isSelected
                    ? "border-orange-500 bg-orange-50/60 shadow-sm"
                    : "border-gray-200 bg-white hover:border-orange-300"
                }
              `}
            >
              <div className="flex w-full items-start justify-between">
                <div
                  className={`
                    flex h-11 w-11 items-center justify-center rounded-xl
                    ${
                      isSelected
                        ? "bg-orange-100 text-orange-600"
                        : "bg-gray-100 text-gray-600"
                    }
                  `}
                >
                  <Icon size={23} strokeWidth={1.8} />
                </div>

                <div
                  className={`
                    flex h-5 w-5 items-center justify-center rounded-full border
                    ${
                      isSelected
                        ? "border-orange-500 bg-orange-500 text-white"
                        : "border-gray-300 bg-white"
                    }
                  `}
                >
                  {isSelected && <Check size={13} strokeWidth={3} />}
                </div>
              </div>

              <div className="mt-4">
                <span className="font-semibold text-gray-900">
                  {method.title}
                </span>

                <p className="mt-1 text-sm leading-relaxed text-gray-500">
                  {method.description}
                </p>
              </div>

              {method.badge && (
                <span className="mt-3 w-fit rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                  {method.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
