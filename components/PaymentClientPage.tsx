"use client";

import { OrderSummaryProps } from "@/types/order";
import OrderSumary from "./OrderSumary";
import { CardPaymentForm } from "./CardPaymentForm";
import PaymentMethodSelector from "./PaymentMethodSelector";
import { PixPaymentForm } from "./PixPaymentForm";
import { useState } from "react";

export type Methods = "card" | "pix" | null;

export default function PaymentClientPage({
  order,
  slug,
}: {
  order: OrderSummaryProps;
  slug: string;
}) {
  const [method, setMethod] = useState<Methods>(null);

  const onChangeMethod = (method: Methods) => {
    setMethod(method);
  };

  console.log("RENDER")

  return (
    <>
      <OrderSumary order={order} />
      <PaymentMethodSelector
        paymentMethod={method}
        onChangeMethod={onChangeMethod}
      />
      {method === "card" && <CardPaymentForm
        amount={order.valor_total}
        orderId={order.id}
        slug={slug}
      />}
      {method === "pix" && (
        <PixPaymentForm orderId={order.id} slug={slug} />
      )}
    </>
  );
}
