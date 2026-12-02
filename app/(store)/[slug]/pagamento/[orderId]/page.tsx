import { CardPaymentForm } from "@/components/CardPaymentForm";
import OrderSumary from "@/components/OrderSumary";
import { getIntegrationBySlug } from "@/repositories/pagamento-integracao-repository";
import { getOrderById } from "@/repositories/pedidos.repository";

export default async function Pagamento({
  params,
}: {
  params: Promise<{ orderId: string; slug: string }>;
}) {
  const { orderId, slug } = await params;

  const order = await getOrderById(orderId, slug);


  if (!order) {
    return;
  }

  return (
    <div className="w-full max-w-xl mx-auto">
      <OrderSumary order={order} />
      <CardPaymentForm
        amount={order.valor_total}
        orderId={orderId}
        slug={slug}
      />
    </div>
  );
}
