import { pool } from "@/lib/db";
import {
  CreateOrder,
  Order,
  OrderDisplay,
  OrderItem,
  OrderPaymentStatus,
  OrderSummaryProps,
} from "@/types/order";
import { PoolClient } from "pg";

export const createOrder = async (data: CreateOrder, client: PoolClient) => {
  const res = await client.query(
    `
        INSERT INTO pedidos (
            loja_id,
            nome_cliente,
            email,
            telefone_cliente,
            cep,
            rua,
            numero,
            complemento,
            bairro,
            cidade,
            valor_frete,
            observacao
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [
      data.loja_id,
      data.nome_cliente,
      data.email,
      data.telefone_cliente,
      data.cep,
      data.rua,
      data.numero,
      data.complemento,
      data.bairro,
      data.cidade,
      10,
      data.observacao,
    ],
  );

  return res.rows[0];
};

export async function createOrderItem(data: OrderItem, client: PoolClient) {
  await client.query(
    `
    INSERT INTO itens_pedido (
      pedido_id,
      nome,
      descricao, 
      quantidade,
      preco
    ) VALUES ($1, $2, $3, $4, $5)
    `,
    [data.pedido_id, data.nome, data.descricao, data.quantidade, data.preco],
  );
}

export async function createOrderWithItems(data: CreateOrder, slug: string) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const pedido = await createOrder(data, client);

    for (const item of data.items) {

      const precoItem = await getItemPrice(client, Number(item.id), slug);

      if(precoItem === null){
        await client.query("ROLLBACK");
        return { success: false, message: "Produto inesistente ou de outra loja" } as const;
      }

      await createOrderItem({ ...item, pedido_id: pedido.id, preco: precoItem }, client);
    }

    await client.query("COMMIT");

    return { success: true, pedido } as const;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getItemPrice(client: PoolClient, productId: number, slug: string) {

  const res = await client.query(`
      SELECT
        A.preco
      FROM
        produtos AS A
      INNER JOIN
        lojas AS B
      ON
        A.loja_id = B.id
      WHERE
        A.id = $1 AND
        B.slug = $2
    `, [productId, slug])

    return res.rows[0]?.preco ?? null;
}

export async function getOrderById(id: string, slug: string) {
  const res = await pool.query(
    `
    SELECT 
      A.id,
      A.rua,
      A.numero,
      A.complemento,
      A.bairro,
      A.cidade,
      A.cep,
      A.valor_frete,
      A.observacao,
      A.status,
      A.status_pagamento,
      B.id AS item_id,
      B.nome,
      B.quantidade,
      B.preco,
      B.descricao,
      SUM(B.preco * B.quantidade) OVER (PARTITION BY A.id) + A.valor_frete AS valor_total
    FROM 
      pedidos AS A
    INNER JOIN
      itens_pedido AS B
    ON
      A.id = B.pedido_id
    INNER JOIN
      lojas AS C
    ON
      A.loja_id = C.id
    WHERE 
      A.id = $1 AND
      C.slug = $2;

    `,
    [id, slug],
  );

  const itensPedido: OrderSummaryProps[] = [];

  for (const item of res.rows) {
    let pedido = itensPedido.find((p) => p.id === item.id);

    if (!pedido) {
      pedido = {
        id: item.id,
        rua: item.rua,
        numero: item.numero,
        complemento: item.complemento,
        bairro: item.bairro,
        cidade: item.cidade,
        cep: item.cep,
        valor_frete: item.valor_frete,
        observacao: item.observacao,
        status: item.status,
        status_pagamento: item.status_pagamento,
        valor_total: item.valor_total,
        items: [],
      };

      itensPedido.push(pedido);
    }

    pedido.items.push({
      id: item.item_id,
      nome: item.nome,
      quantidade: item.quantidade,
      preco: item.preco,
      descricao: item.descricao,
    });
  }
  return itensPedido[0];
}

export async function getOrderForUpdate(
  client: PoolClient,
  orderId: string,
  slug: string,
): Promise<Omit<Order, "items"> | null> {
  const res = await client.query(
    `
    SELECT
      A.*
    FROM
      pedidos AS A
    INNER JOIN
      lojas AS C
    ON
      A.loja_id = C.id
    WHERE
      A.id = $1 AND
      C.slug = $2
    FOR UPDATE OF A;
    `,
    [orderId, slug],
  );

  return res.rows[0] ?? null;
}

export async function getOrderTotalValue(client: PoolClient, slug: string, orderId: string) {
  const res = await client.query(`
    SELECT
      SUM(B.preco * B.quantidade) OVER (PARTITION BY A.id) + A.valor_frete AS total_value
    FROM
      pedidos AS A
    INNER JOIN
      itens_pedido AS B
    ON
      A.id = B.pedido_id
    INNER JOIN
      lojas AS C
    ON
      A.loja_id = C.id
    WHERE
      A.id = $1 AND
      C.slug = $2
    `, [orderId, slug]);

    return res.rows[0]?.total_value ?? null;
}

export async function getOrdersBySlug(slug: string) {
  const res = await pool.query(
    `
    SELECT 
      A.id,
      A.nome_cliente,
      A.status,
      A.criado_em,
      B.id AS item_id,
      B.nome,
      B.preco,
      B.quantidade,
      C.slug
    FROM pedidos AS A
      INNER JOIN
    itens_pedido AS B
      ON
    A.id = B.pedido_id
      INNER JOIN lojas AS C
    ON
      A.loja_id = C.id
    WHERE C.slug = $1;
      `,
    [slug],
  );

  const orders: OrderDisplay[] = [];

  for (const row of res.rows) {
    let order = orders.find((o) => o.id === row.id);

    if (!order) {
      order = {
        id: row.id,
        nome_cliente: row.nome_cliente,
        status: row.status,
        criado_em: row.criado_em,
        items: [],
      };

      orders.push(order);
    }

    order.items.push({
      item_id: row.item_id,
      nome: row.nome,
      preco: row.preco,
      quantidade: row.quantidade,
    });
  }

  return orders;
}

export const updateOrderPaymentStatus = async (
  orderId: string,
  status: OrderPaymentStatus,
  client: PoolClient
) => {
  const res = await client.query(
    `
        UPDATE pedidos SET status_pagamento = $1 WHERE id = $2;
    `,
    [status, orderId],
  );

  if (res.rowCount === 0) {
    throw new Error("Pedido não encontrado para atualização");
  }

  return true;
};
