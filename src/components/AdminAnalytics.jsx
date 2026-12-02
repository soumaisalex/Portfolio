import React, { useState, useEffect } from 'react';
import {
  Eye,
  Users,
  ExternalLink,
  Github,
  Smartphone,
  Monitor,
  Tablet,
  Globe,
  MapPin,
  Filter,
  RefreshCw,
  Trash2,
  Loader2,
  TrendingUp,
  Laptop,
} from 'lucide-react';

export default function AdminAnalytics({ adminToken, onUnauthorized }) {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  const fetchStats = async (selectedDays = days) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/analytics/stats?days=${selectedDays}`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });

      if (res.status === 401) {
        if (onUnauthorized) onUnauthorized();
        return;
      }

      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Erro ao buscar estatísticas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(days);
  }, [days]);

  const handleResetStats = async () => {
    if (
      !confirm(
        'Tem certeza de que deseja zerar todos os contadores de visitas e cliques? Esta ação não pode ser desfeita.'
      )
    ) {
      return;
    }

    setResetting(true);
    try {
      const res = await fetch('/api/analytics/stats', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });

      if (res.status === 401) {
        if (onUnauthorized) onUnauthorized();
        return;
      }

      if (res.ok) {
        fetchStats(days);
      } else {
        alert('Erro ao zerar estatísticas');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setResetting(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Calculando métricas de acesso...</p>
      </div>
    );
  }

  const summary = stats?.summary || {
    totalViews: 0,
    uniqueVisitors: 0,
    viewsToday: 0,
    views7d: 0,
    totalProjectClicks: 0,
    totalGithubClicks: 0,
  };

  const totalClicks = summary.totalProjectClicks + summary.totalGithubClicks;
  const ctr =
    summary.totalViews > 0
      ? ((totalClicks / summary.totalViews) * 100).toFixed(1)
      : '0.0';

  const dailySeries = stats?.dailySeries || [];
  const maxDailyViews = Math.max(...dailySeries.map((d) => d.views), 1);

  const devices = stats?.devices || [];
  const totalDeviceViews = devices.reduce((acc, d) => acc + d.total, 0) || 1;

  const deviceMeta = {
    mobile: { label: 'Mobile', icon: Smartphone, color: 'bg-indigo-500' },
    desktop: { label: 'Desktop', icon: Monitor, color: 'bg-emerald-500' },
    tablet: { label: 'Tablet', icon: Tablet, color: 'bg-amber-500' },
  };

  return (
    <div className="space-y-6">
      {/* Barra de Filtro de Período e Atualização */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-3 sm:p-4">
        <div className="flex items-center gap-1.5">
          {[
            { value: 7, label: '7 dias' },
            { value: 30, label: '30 dias' },
            { value: 90, label: '90 dias' },
            { value: 365, label: '1 ano' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDays(opt.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                days === opt.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchStats(days)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            title="Atualizar dados"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>

          <button
            onClick={handleResetStats}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            title="Zerar estatísticas"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Zerar</span>
          </button>
        </div>
      </div>

      {/* Cards Principais de KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
            <span className="text-xs font-medium">Visitas Totais</span>
            <Eye className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            {summary.totalViews.toLocaleString('pt-BR')}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
            +{summary.viewsToday} hoje • {summary.views7d} nos últimos 7d
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
            <span className="text-xs font-medium">Visitantes Únicos</span>
            <Users className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            {summary.uniqueVisitors.toLocaleString('pt-BR')}
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Taxa de cliques: <strong className="text-zinc-700 dark:text-zinc-300">{ctr}%</strong>
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
            <span className="text-xs font-medium">Cliques nos Projetos</span>
            <ExternalLink className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            {summary.totalProjectClicks.toLocaleString('pt-BR')}
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Links externos abertos
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
            <span className="text-xs font-medium">Cliques no GitHub</span>
            <Github className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            {summary.totalGithubClicks.toLocaleString('pt-BR')}
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
            Repositórios acessados
          </p>
        </div>
      </div>

      {/* Gráfico de Evolução Diária */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Acessos Diários (Últimos {days} dias)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" /> Visitas
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Cliques
            </span>
          </div>
        </div>

        {dailySeries.length > 0 ? (
          <div className="h-44 flex items-end gap-1.5 pt-6 overflow-x-auto no-scrollbar">
            {dailySeries.map((item) => {
              const viewHeight = Math.max(Math.round((item.views / maxDailyViews) * 100), 6);
              const clickHeight =
                item.clicks > 0 ? Math.max(Math.round((item.clicks / maxDailyViews) * 100), 6) : 0;
              const shortDate = item.day.slice(5).split('-').reverse().join('/');

              return (
                <div
                  key={item.day}
                  className="flex-1 min-w-[28px] flex flex-col items-center gap-1.5 group"
                  title={`${shortDate}: ${item.views} visita(s), ${item.visitors} único(s), ${item.clicks} clique(s)`}
                >
                  <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.views}
                  </span>
                  <div className="w-full max-w-[24px] h-28 flex items-end justify-center gap-0.5">
                    <div
                      style={{ height: `${viewHeight}%` }}
                      className="flex-1 bg-indigo-500/85 group-hover:bg-indigo-500 rounded-t-md transition-all"
                    />
                    {clickHeight > 0 && (
                      <div
                        style={{ height: `${clickHeight}%` }}
                        className="flex-1 bg-emerald-500/85 group-hover:bg-emerald-500 rounded-t-md transition-all"
                      />
                    )}
                  </div>
                  <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                    {shortDate}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-zinc-500 dark:text-zinc-400 py-10 text-center">
            Ainda não há acessos registrados neste período.
          </p>
        )}
      </div>

      {/* Ranking de Cliques por Projeto */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-4">
          Desempenho por Projeto (Cliques nos Links)
        </h3>

        {stats?.projectsRanking?.length > 0 ? (
          <div className="space-y-3">
            {stats.projectsRanking.map((proj, idx) => (
              <div
                key={proj.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-bold text-zinc-400 w-5 text-center">
                    #{idx + 1}
                  </span>
                  <img
                    src={proj.image_url}
                    alt={proj.title}
                    className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {proj.title}
                    </p>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {proj.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 text-xs pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-200/60 dark:border-zinc-800/60">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{proj.project_clicks}</span>
                    <span className="text-[10px] font-normal opacity-80">site</span>
                  </div>

                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold">
                    <Github className="w-3.5 h-3.5" />
                    <span>{proj.github_clicks}</span>
                    <span className="text-[10px] font-normal opacity-80">github</span>
                  </div>

                  <div className="px-2.5 py-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold">
                    {proj.total_clicks} total
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Nenhum projeto cadastrado para exibir métricas.
          </p>
        )}
      </div>

      {/* Grade Secundária: Dispositivos, Origens, Localização, Sistemas/Navegadores e Categorias */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dispositivos */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Smartphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Dispositivos
            </h3>
          </div>

          {devices.length > 0 ? (
            <div className="space-y-3">
              {devices.map((d) => {
                const meta = deviceMeta[d.name] || {
                  label: d.name,
                  icon: Monitor,
                  color: 'bg-zinc-500',
                };
                const Icon = meta.icon;
                const pct = Math.round((d.total / totalDeviceViews) * 100);
                return (
                  <div key={d.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
                        <Icon className="w-3.5 h-3.5 text-zinc-400" />
                        {meta.label}
                      </span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        {d.total} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full ${meta.color}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Sem dados no período.</p>
          )}
        </div>

        {/* Origem do Tráfego (Referrers) */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Origem dos Acessos
            </h3>
          </div>

          {stats?.referrers?.length > 0 ? (
            <div className="space-y-2.5">
              {stats.referrers.map((ref) => (
                <div
                  key={ref.name}
                  className="flex items-center justify-between text-xs py-1 border-b last:border-b-0 border-zinc-100 dark:border-zinc-800"
                >
                  <span className="font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[200px]">
                    {ref.name}
                  </span>
                  <span className="font-bold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                    {ref.total}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Sem dados no período.</p>
          )}
        </div>

        {/* Localização Geográfica (Cloudflare Edge) */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-4 h-4 text-rose-500" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Localização dos Visitantes
            </h3>
          </div>

          {stats?.locations?.length > 0 ? (
            <div className="space-y-2.5">
              {stats.locations.map((loc, i) => (
                <div
                  key={`${loc.country}-${loc.city}-${i}`}
                  className="flex items-center justify-between text-xs py-1 border-b last:border-b-0 border-zinc-100 dark:border-zinc-800"
                >
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">
                    {loc.city !== 'Não informada' ? `${loc.city}, ${loc.country}` : loc.country}
                  </span>
                  <span className="font-bold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                    {loc.total}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Sem dados no período.</p>
          )}
        </div>

        {/* Sistemas, Navegadores e Categorias mais filtradas */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Laptop className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Sistemas e Navegadores
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(stats?.operatingSystems || []).map((os) => (
                <span
                  key={os.name}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                >
                  {os.name}: <strong>{os.total}</strong>
                </span>
              ))}
              {(stats?.browsers || []).map((br) => (
                <span
                  key={br.name}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                >
                  {br.name}: <strong>{br.total}</strong>
                </span>
              ))}
              {!stats?.operatingSystems?.length && !stats?.browsers?.length && (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Sem dados no período.</span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="w-4 h-4 text-violet-500" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Categorias Mais Filtradas
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(stats?.topCategories || []).map((cat) => (
                <span
                  key={cat.name}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300"
                >
                  {cat.name}: {cat.total}x
                </span>
              ))}
              {!stats?.topCategories?.length && (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Nenhum filtro de categoria usado no período.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
