// functions/api/projects/reorder.js
import { neon } from '@neondatabase/serverless';

export async function onRequestPut(context) {
  try {
    const authHeader = context.request.headers.get('Authorization');
    const expectedToken = `Bearer ${context.env.ADMIN_PASSWORD}`;

    if (!context.env.ADMIN_PASSWORD || authHeader !== expectedToken) {
      return new Response(JSON.stringify({ error: 'Não autorizado. Faça login novamente.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await context.request.json();
    const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds : [];

    if (orderedIds.length === 0) {
      return new Response(JSON.stringify({ error: 'Lista de IDs inválida.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const sql = neon(context.env.DATABASE_URL);

    // Atualiza a posição (display_order) de cada projeto em transação/lote
    const queries = orderedIds.map((id, index) =>
      sql`UPDATE projects SET display_order = ${index} WHERE id = ${id}`
    );

    await sql.transaction(queries);

    return new Response(JSON.stringify({ message: 'Ordem atualizada com sucesso.' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
