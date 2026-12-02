// functions/api/categories/[id].js
import { neon } from '@neondatabase/serverless';

export async function onRequestDelete(context) {
  try {
    const authHeader = context.request.headers.get('Authorization');
    const expectedToken = `Bearer ${context.env.ADMIN_PASSWORD}`;

    if (!context.env.ADMIN_PASSWORD || authHeader !== expectedToken) {
      return new Response(JSON.stringify({ error: 'Não autorizado. Faça login novamente.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const sql = neon(context.env.DATABASE_URL);
    const id = context.params.id;

    // Verifica se a categoria existe e se há projetos vinculados a ela
    const existing = await sql`SELECT name FROM categories WHERE id = ${id}`;
    if (existing.length === 0) {
      return new Response(JSON.stringify({ error: 'Categoria não encontrada.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const categoryName = existing[0].name;
    const inUse = await sql`SELECT COUNT(*)::int AS total FROM projects WHERE category = ${categoryName}`;

    if (inUse[0].total > 0) {
      return new Response(
        JSON.stringify({
          error: `Não é possível excluir "${categoryName}" pois existem ${inUse[0].total} projeto(s) vinculado(s) a ela.`,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    await sql`DELETE FROM categories WHERE id = ${id}`;

    return new Response(JSON.stringify({ message: 'Categoria excluída com sucesso.' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
