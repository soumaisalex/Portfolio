// functions/api/projects/[id].js
import { neon } from '@neondatabase/serverless';

function isAuthorized(context) {
  const authHeader = context.request.headers.get('Authorization');
  const expectedToken = `Bearer ${context.env.ADMIN_PASSWORD}`;
  return Boolean(context.env.ADMIN_PASSWORD && authHeader === expectedToken);
}

export async function onRequestPut(context) {
  try {
    if (!isAuthorized(context)) {
      return new Response(JSON.stringify({ error: 'Não autorizado. Faça login novamente.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const sql = neon(context.env.DATABASE_URL);
    const id = context.params.id;
    const body = await context.request.json();
    const { title, description, category, image_url, project_url, github_url, is_featured } = body;

    if (!title || !description || !image_url) {
      return new Response(JSON.stringify({ error: 'Campos obrigatórios ausentes' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const updated = await sql`
      UPDATE projects
      SET 
        title = ${title},
        description = ${description},
        category = ${category || 'Sistemas'},
        image_url = ${image_url},
        project_url = ${project_url || null},
        github_url = ${github_url || null},
        is_featured = ${Boolean(is_featured)}
      WHERE id = ${id}
      RETURNING *
    `;

    if (updated.length === 0) {
      return new Response(JSON.stringify({ error: 'Projeto não encontrado' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(updated[0]), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function onRequestDelete(context) {
  try {
    if (!isAuthorized(context)) {
      return new Response(JSON.stringify({ error: 'Não autorizado. Faça login novamente.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const sql = neon(context.env.DATABASE_URL);
    const id = context.params.id;
    await sql`DELETE FROM projects WHERE id = ${id}`;

    return new Response(JSON.stringify({ message: 'Projeto excluído com sucesso' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
