import { calcularFrete } from "@/lib/calcularFrete";
import { getStoreBySlug } from "@/repositories/lojas.repository";
import {
  createOrder,
  createOrderItem,
  createOrderWithItems,
  getOrdersBySlug,
} from "@/repositories/pedidos.repository";
import { getSession } from "@/services/auth.service";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    const store = await getStoreBySlug(slug);

    const body = await req.json();

    const novoPedido = {
      ...body,
      loja_id: store.id,
    };

    const res = await createOrderWithItems(novoPedido, slug);

    if (!res.success) {
      return Response.json({ message: res.message }, { status: 400 });
    }

    return Response.json(res.pedido, { status: 200 });
  } catch (err) {
    console.log("Algo deu errado", err);
    return Response.json(
      { message: "Erro interno do servidor" },
      { status: 500 },
    );
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    const loja = await getStoreBySlug(slug);

    if (!loja) {
      console.log("Loja não encontrada");
      return Response.json({ error: "Loja não encontrada" }, { status: 404 });
    }

    const session = await getSession();

    if (!session) {
      return;
    }

    const autorizado = loja.user_id === session.user_id;

    if (!autorizado) {
      return Response.json(
        { error: "Sem permissão para acessar esta loja" },
        { status: 403 },
      );
    }

    const orders = await getOrdersBySlug(slug);

    return Response.json(orders, { status: 200 });
  } catch (err) {
    console.log("Erro ao buscar pedidos");
    return Response.json({ error: "Erro ao buscar pedidos" }, { status: 500 });
  }
}
