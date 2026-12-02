// functions/api/auth.js
export async function onRequestPost(context) {
  try {
    const { password } = await context.request.json();
    const adminPassword = context.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      return new Response(
        JSON.stringify({ error: 'ADMIN_PASSWORD não configurada no servidor Cloudflare.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!password || password !== adminPassword) {
      return new Response(
        JSON.stringify({ error: 'Senha incorreta.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ authenticated: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Erro ao processar autenticação.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
