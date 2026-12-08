import {
  getStoreBySlug,
} from "@/repositories/lojas.repository";
import { getIntegrationBySlug } from "@/repositories/pagamento-integracao-repository";
import { getSession } from "@/services/auth.service";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    const [session, loja] = await Promise.all([
      getSession(),
      getStoreBySlug(slug),
    ]);

    if (!session) {
      return Response.json(
        { error: "Usuário não autenticado" },
        { status: 401 },
      );
    }

    if (session?.user_id !== loja.user_id) {
      return Response.json(
        { error: "Usuário não autorizado" },
        { status: 403 },
      );
    }

    const integration = await getIntegrationBySlug(slug);

    return Response.json(integration, { status: 200 });
  } catch (err) {
    return Response.json(
      { error: "Erro ao buscar integração" },
      { status: 500 },
    );
  }
}
