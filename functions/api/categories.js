// functions/api/categories.js
import { neon } from '@neondatabase/serverless';

export async function onRequestGet(context) {
  try {
    const sql = neon(context.env.DATABASE_URL);
    const categories = await sql`SELECT id, name, created_at FROM categories ORDER BY name ASC`;

    return new Response(JSON.stringify(categories), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function onRequestPost(context) {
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
    const body = await context.request.json();
    const name = (body.name || '').trim();

    if (!name) {
      return new Response(JSON.stringify({ error: 'O nome da categoria é obrigatório.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const created = await sql`
      INSERT INTO categories (name)
      VALUES (${name})
      RETURNING id, name, created_at
    `;

    return new Response(JSON.stringify(created[0]), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const isDuplicate = error.message && error.message.toLowerCase().includes('unique');
    return new Response(
      JSON.stringify({ error: isDuplicate ? 'Essa categoria já existe.' : error.message }),
      {
        status: isDuplicate ? 409 : 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
