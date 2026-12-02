// src/lib/analytics.js

export function trackEvent(payload) {
  try {
    // Não contabiliza visitas/cliques quando o próprio administrador está logado na sessão
    if (typeof window !== 'undefined' && sessionStorage.getItem('admin_token')) {
      return;
    }

    const body = JSON.stringify({
      ...payload,
      referrer: typeof document !== 'undefined' ? document.referrer : '',
    });

    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/track', blob);
      return;
    }

    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Ignora erros de telemetria
  }
}
