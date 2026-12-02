// functions/api/analytics/stats.js
import { neon } from '@neondatabase/serverless';

export async function onRequestGet(context) {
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
    const url = new URL(context.request.url);
    const daysParam = parseInt(url.searchParams.get('days') || '30', 10);
    const days = [7, 30, 90, 365].includes(daysParam) ? daysParam : 30;

    // 1. Resumo geral (Total histórico + Período selecionado)
    const [summaryAll] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS total_views,
        COUNT(DISTINCT visitor_hash) FILTER (WHERE event_type = 'page_view')::int AS unique_visitors,
        COUNT(*) FILTER (WHERE event_type = 'page_view' AND created_at >= CURRENT_DATE)::int AS views_today,
        COUNT(*) FILTER (WHERE event_type = 'page_view' AND created_at >= NOW() - INTERVAL '7 days')::int AS views_7d
      FROM site_analytics
    `;

    const [clicksSummary] = await sql`
      SELECT
        COALESCE(SUM(project_clicks), 0)::int AS total_project_clicks,
        COALESCE(SUM(github_clicks), 0)::int AS total_github_clicks
      FROM projects
    `;

    // 2. Série diária de visitas e cliques nos últimos N dias
    const dailySeries = await sql`
      SELECT
        TO_CHAR(DATE_TRUNC('day', created_at), 'YYYY-MM-DD') AS day,
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS views,
        COUNT(DISTINCT visitor_hash) FILTER (WHERE event_type = 'page_view')::int AS visitors,
        COUNT(*) FILTER (WHERE event_type IN ('project_click', 'github_click'))::int AS clicks
      FROM site_analytics
      WHERE created_at >= NOW() - (${days} || ' days')::INTERVAL
      GROUP BY 1
      ORDER BY 1 ASC
    `;

    // 3. Ranking de cliques por projeto (total histórico e no período)
    const projectsRanking = await sql`
      SELECT
        p.id,
        p.title,
        p.category,
        p.image_url,
        p.project_url,
        p.github_url,
        p.project_clicks,
        p.github_clicks,
        (p.project_clicks + p.github_clicks)::int AS total_clicks,
        COUNT(sa.id) FILTER (
          WHERE sa.event_type IN ('project_click', 'github_click')
          AND sa.created_at >= NOW() - (${days} || ' days')::INTERVAL
        )::int AS period_clicks
      FROM projects p
      LEFT JOIN site_analytics sa ON sa.project_id = p.id
      GROUP BY p.id
      ORDER BY total_clicks DESC, p.display_order ASC
    `;

    // 4. Distribuição por Dispositivo
    const devices = await sql`
      SELECT
        COALESCE(device_type, 'desktop') AS name,
        COUNT(*)::int AS total
      FROM site_analytics
      WHERE event_type = 'page_view'
        AND created_at >= NOW() - (${days} || ' days')::INTERVAL
      GROUP BY 1
      ORDER BY total DESC
    `;

    // 5. Distribuição por Sistema Operacional e Navegador
    const operatingSystems = await sql`
      SELECT
        COALESCE(os_name, 'Outro') AS name,
        COUNT(*)::int AS total
      FROM site_analytics
      WHERE event_type = 'page_view'
        AND created_at >= NOW() - (${days} || ' days')::INTERVAL
      GROUP BY 1
      ORDER BY total DESC
      LIMIT 6
    `;

    const browsers = await sql`
      SELECT
        COALESCE(browser_name, 'Outro') AS name,
        COUNT(*)::int AS total
      FROM site_analytics
      WHERE event_type = 'page_view'
        AND created_at >= NOW() - (${days} || ' days')::INTERVAL
      GROUP BY 1
      ORDER BY total DESC
      LIMIT 6
    `;

    // 6. Origem de Tráfego (Referrers)
    const referrers = await sql`
      SELECT
        COALESCE(referrer, 'Acesso Direto') AS name,
        COUNT(*)::int AS total
      FROM site_analytics
      WHERE event_type = 'page_view'
        AND created_at >= NOW() - (${days} || ' days')::INTERVAL
      GROUP BY 1
      ORDER BY total DESC
      LIMIT 8
    `;

    // 7. Localização (Países e Cidades via Cloudflare Edge)
    const locations = await sql`
      SELECT
        COALESCE(country, 'Desconhecido') AS country,
        COALESCE(city, 'Não informada') AS city,
        COUNT(*)::int AS total
      FROM site_analytics
      WHERE event_type = 'page_view'
        AND created_at >= NOW() - (${days} || ' days')::INTERVAL
      GROUP BY 1, 2
      ORDER BY total DESC
      LIMIT 8
    `;

    // 8. Categorias mais filtradas pelos visitantes
    const topCategories = await sql`
      SELECT
        category_name AS name,
        COUNT(*)::int AS total
      FROM site_analytics
      WHERE event_type = 'category_filter'
        AND category_name IS NOT NULL
        AND created_at >= NOW() - (${days} || ' days')::INTERVAL
      GROUP BY 1
      ORDER BY total DESC
      LIMIT 6
    `;

    return new Response(
      JSON.stringify({
        days,
        summary: {
          totalViews: summaryAll?.total_views || 0,
          uniqueVisitors: summaryAll?.unique_visitors || 0,
          viewsToday: summaryAll?.views_today || 0,
          views7d: summaryAll?.views_7d || 0,
          totalProjectClicks: clicksSummary?.total_project_clicks || 0,
          totalGithubClicks: clicksSummary?.total_github_clicks || 0,
        },
        dailySeries,
        projectsRanking,
        devices,
        operatingSystems,
        browsers,
        referrers,
        locations,
        topCategories,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

// DELETE: Permite zerar o histórico de estatísticas caso deseje resetar após testes
export async function onRequestDelete(context) {
  try {
    const authHeader = context.request.headers.get('Authorization');
    const expectedToken = `Bearer ${context.env.ADMIN_PASSWORD}`;

    if (!context.env.ADMIN_PASSWORD || authHeader !== expectedToken) {
      return new Response(JSON.stringify({ error: 'Não autorizado.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const sql = neon(context.env.DATABASE_URL);
    await sql.transaction([
      sql`TRUNCATE TABLE site_analytics`,
      sql`UPDATE projects SET project_clicks = 0, github_clicks = 0`,
    ]);

    return new Response(JSON.stringify({ message: 'Estatísticas zeradas com sucesso.' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
