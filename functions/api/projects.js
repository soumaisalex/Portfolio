// functions/api/projects.js
import { neon } from '@neondatabase/serverless';

export async function onRequestGet(context) {
  try {
    const sql = neon(context.env.DATABASE_URL);
    const projects = await sql`
      SELECT * FROM projects
      ORDER BY display_order ASC, created_at DESC
    `;

    return new Response(JSON.stringify(projects), {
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
    const { title, description, category, image_url, project_url, github_url, is_featured } = body;

    if (!title || !description || !image_url) {
      return new Response(JSON.stringify({ error: 'Campos obrigatórios ausentes.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Coloca o novo projeto na posição 0 (topo) e desloca os demais para baixo
    await sql`UPDATE projects SET display_order = display_order + 1`;

    const newProject = await sql`
      INSERT INTO projects (title, description, category, image_url, project_url, github_url, is_featured, display_order)
      VALUES (${title}, ${description}, ${category || 'Sistemas'}, ${image_url}, ${project_url || null}, ${github_url || null}, ${Boolean(is_featured)}, 0)
      RETURNING *
    `;

    return new Response(JSON.stringify(newProject[0]), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
