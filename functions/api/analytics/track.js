// functions/api/analytics/track.js
import { neon } from '@neondatabase/serverless';

function detectDevice(ua) {
  const s = (ua || '').toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(s)) return 'tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(s)) return 'mobile';
  return 'desktop';
}

function detectOS(ua) {
  const s = ua || '';
  if (/Windows/i.test(s)) return 'Windows';
  if (/iPhone|iPad|iPod/i.test(s)) return 'iOS';
  if (/Android/i.test(s)) return 'Android';
  if (/Mac OS X/i.test(s)) return 'macOS';
  if (/Linux/i.test(s)) return 'Linux';
  return 'Outro';
}

function detectBrowser(ua) {
  const s = ua || '';
  if (/Edg\//i.test(s)) return 'Edge';
  if (/OPR\//i.test(s) || /Opera/i.test(s)) return 'Opera';
  if (/Chrome\//i.test(s) && !/Chromium/i.test(s)) return 'Chrome';
  if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) return 'Safari';
  if (/Firefox\//i.test(s)) return 'Firefox';
  return 'Outro';
}

function normalizeReferrer(ref, host) {
  if (!ref) return 'Acesso Direto';
  try {
    const url = new URL(ref);
    if (host && url.hostname === host) return 'Navegação Interna';
    return url.hostname.replace(/^www\./, '');
  } catch {
    return 'Acesso Direto';
  }
}

async function computeDailyVisitorHash(ip, ua) {
  const day = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const raw = `${day}|${ip}|${ua}`;
  const data = new TextEncoder().encode(raw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export async function onRequestPost(context) {
  try {
    const sql = neon(context.env.DATABASE_URL);
    const body = await context.request.json().catch(() => ({}));

    const allowedEvents = ['page_view', 'project_click', 'github_click', 'category_filter'];
    const eventType = allowedEvents.includes(body.eventType) ? body.eventType : 'page_view';
    const projectId = body.projectId || null;
    const categoryName = body.categoryName ? String(body.categoryName).slice(0, 80) : null;

    const req = context.request;
    const ua = req.headers.get('User-Agent') || '';
    const ip = req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || '0.0.0.0';
    const host = req.headers.get('Host') || '';

    // Metadados geográficos automáticos fornecidos pela rede da Cloudflare
    const cf = req.cf || {};
    const country = cf.country || req.headers.get('CF-IPCountry') || 'Desconhecido';
    const city = cf.city || null;

    const deviceType = detectDevice(ua);
    const osName = detectOS(ua);
    const browserName = detectBrowser(ua);
    const referrer = normalizeReferrer(body.referrer || req.headers.get('Referer'), host);
    const visitorHash = await computeDailyVisitorHash(ip, ua);

    // Incrementa contadores diretos na tabela projects quando for clique em link
    if (eventType === 'project_click' && projectId) {
      await sql`
        UPDATE projects
        SET project_clicks = project_clicks + 1
        WHERE id = ${projectId}
      `;
    } else if (eventType === 'github_click' && projectId) {
      await sql`
        UPDATE projects
        SET github_clicks = github_clicks + 1
        WHERE id = ${projectId}
      `;
    }

    // Registra o evento detalhado para gráficos e métricas
    await sql`
      INSERT INTO site_analytics (
        event_type,
        project_id,
        category_name,
        visitor_hash,
        device_type,
        os_name,
        browser_name,
        country,
        city,
        referrer
      )
      VALUES (
        ${eventType},
        ${projectId},
        ${categoryName},
        ${visitorHash},
        ${deviceType},
        ${osName},
        ${browserName},
        ${country},
        ${city},
        ${referrer}
      )
    `;

    return new Response(JSON.stringify({ ok: true }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    // Falha silenciosa para nunca atrapalhar a navegação do visitante
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
