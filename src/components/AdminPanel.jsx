import React, { useState, useEffect } from 'react';
import AdminForm from './AdminForm';
import AdminLogin from './AdminLogin';
import { Plus, Edit2, Trash2, ExternalLink, Loader2, Sparkles, LogOut } from 'lucide-react';

export default function AdminPanel({ onProjectsUpdated }) {
  const [adminToken, setAdminToken] = useState(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('admin_token') || '';
    }
    return '';
  });
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
        if (onProjectsUpdated) onProjectsUpdated(data);
      }
    } catch (err) {
      console.error('Erro ao buscar projetos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken) {
      fetchProjects();
    }
  }, [adminToken]);

  const handleLogout = () => {
    sessionStorage.removeItem('admin_token');
    setAdminToken('');
  };

  if (!adminToken) {
    return <AdminLogin onLoginSuccess={(token) => setAdminToken(token)} />;
  }

  const handleOpenCreate = () => {
    setProjectToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (project) => {
    setProjectToEdit(project);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Tem certeza de que deseja excluir este projeto?')) return;

    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });

      if (res.status === 401) {
        handleLogout();
        alert('Sessão expirada. Faça login novamente.');
        return;
      }

      if (res.ok) {
        fetchProjects();
      } else {
        alert('Erro ao excluir projeto');
      }
    } catch (err) {
      alert('Erro de conexão ao excluir');
    }
  };

  return (
    <section className="py-6">
      {/* Topo do Painel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Painel de Gerenciamento
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Adicione, edite ou remova os projetos exibidos no seu portfólio.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreate}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Projeto</span>
          </button>

          <button
            onClick={handleLogout}
            title="Sair do painel"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 font-semibold text-xs rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Lista de Projetos no CRUD */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600 dark:text-indigo-400" />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Carregando painel...</p>
        </div>
      ) : projects.length > 0 ? (
        <div className="space-y-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm gap-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            >
              <div className="flex items-center gap-3">
                <img
                  src={project.image_url}
                  alt={project.title}
                  className="w-14 h-14 rounded-xl object-cover bg-zinc-100 dark:bg-zinc-800 flex-shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {project.category}
                    </span>
                    {project.is_featured && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                        <Sparkles className="w-3 h-3" /> Destaque
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {project.title}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 max-w-md">
                    {project.description}
                  </p>
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                {project.project_url && (
                  <a
                    href={project.project_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                    title="Ver online"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  onClick={() => handleOpenEdit(project)}
                  className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors"
                  title="Editar projeto"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(project.id)}
                  className="p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                  title="Excluir projeto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-zinc-900/50 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Nenhum projeto cadastrado no banco de dados.
          </p>
        </div>
      )}

      {/* Renderização condicional do Modal de Criação/Edição */}
      {isModalOpen && (
        <AdminForm
          projectToEdit={projectToEdit}
          adminToken={adminToken}
          onClose={() => setIsModalOpen(false)}
          onSuccess={fetchProjects}
          onUnauthorized={handleLogout}
        />
      )}
    </section>
  );
}
