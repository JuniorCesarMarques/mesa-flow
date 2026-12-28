import PaymentClientPage from "@/components/PaymentClientPage";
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
      <PaymentClientPage order={order} slug={slug} />
    </div>
  );
}
