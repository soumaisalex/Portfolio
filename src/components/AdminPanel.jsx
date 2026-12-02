import React, { useState, useEffect } from 'react';
import AdminForm from './AdminForm';
import AdminLogin from './AdminLogin';
import AdminAnalytics from './AdminAnalytics';
import {
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Loader2,
  Sparkles,
  LogOut,
  Tag,
  X,
  ArrowUp,
  ArrowDown,
  GripVertical,
  BarChart3,
  FolderKanban,
} from 'lucide-react';

export default function AdminPanel({ onProjectsUpdated }) {
  const [adminToken, setAdminToken] = useState(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('admin_token') || '';
    }
    return '';
  });
  const [adminSection, setAdminSection] = useState('manage'); // 'manage' | 'analytics'
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projRes, catRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/categories'),
      ]);

      if (projRes.ok) {
        const projData = await projRes.json();
        setProjects(projData);
        if (onProjectsUpdated) onProjectsUpdated(projData);
      }

      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData);
      }
    } catch (err) {
      console.error('Erro ao carregar dados do painel:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken) {
      fetchData();
    }
  }, [adminToken]);

  const handleLogout = () => {
    sessionStorage.removeItem('admin_token');
    setAdminToken('');
  };

  if (!adminToken) {
    return <AdminLogin onLoginSuccess={(token) => setAdminToken(token)} />;
  }

  const persistOrder = async (reorderedList, previousList) => {
    setProjects(reorderedList);
    if (onProjectsUpdated) onProjectsUpdated(reorderedList);
    setSavingOrder(true);

    try {
      const res = await fetch('/api/projects/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          orderedIds: reorderedList.map((p) => p.id),
        }),
      });

      if (res.status === 401) {
        handleLogout();
        alert('Sessão expirada. Faça login novamente.');
        return;
      }

      if (!res.ok) {
        throw new Error('Erro ao salvar nova ordem');
      }
    } catch (err) {
      setProjects(previousList);
      if (onProjectsUpdated) onProjectsUpdated(previousList);
      alert(err.message || 'Não foi possível salvar a ordem.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleMoveProject = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;

    const previousList = [...projects];
    const updatedList = [...projects];
    const [moved] = updatedList.splice(index, 1);
    updatedList.splice(targetIndex, 0, moved);

    persistOrder(updatedList, previousList);
  };

  const handleDragStart = (index) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const updatedList = [...projects];
    const [draggedItem] = updatedList.splice(draggedIndex, 1);
    updatedList.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    setProjects(updatedList);
  };

  const handleDragEnd = () => {
    if (draggedIndex === null) return;
    setDraggedIndex(null);
    persistOrder(projects, projects);
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    setCreatingCategory(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name: trimmed }),
      });

      const data = await res.json();

      if (res.status === 401) {
        handleLogout();
        alert('Sessão expirada. Faça login novamente.');
        return;
      }

      if (!res.ok) {
        alert(data.error || 'Erro ao criar categoria');
        return;
      }

      setNewCategoryName('');
      setCategories((prev) =>
        [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
      );
    } catch (err) {
      alert('Erro de conexão ao criar categoria');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    if (!confirm(`Deseja excluir a categoria "${category.name}"?`)) return;

    setDeletingCategoryId(category.id);
    try {
      const res = await fetch(`/api/categories/${category.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });

      const data = await res.json();

      if (res.status === 401) {
        handleLogout();
        alert('Sessão expirada. Faça login novamente.');
        return;
      }

      if (!res.ok) {
        alert(data.error || 'Erro ao excluir categoria');
        return;
      }

      setCategories((prev) => prev.filter((c) => c.id !== category.id));
    } catch (err) {
      alert('Erro de conexão ao excluir categoria');
    } finally {
      setDeletingCategoryId(null);
    }
  };

  const handleOpenCreate = () => {
    setProjectToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (project) => {
    setProjectToEdit(project);
    setIsModalOpen(true);
  };

  const handleDeleteProject = async (id) => {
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
        fetchData();
      } else {
        alert('Erro ao excluir projeto');
      }
    } catch (err) {
      alert('Erro de conexão ao excluir');
    }
  };

  return (
    <section className="py-6 space-y-6">
      {/* Topo do Painel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Área Administrativa
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Gerencie seus projetos, categorias e acompanhe as estatísticas de acesso.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {adminSection === 'manage' && (
            <button
              onClick={handleOpenCreate}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Projeto</span>
            </button>
          )}

          <button
            onClick={handleLogout}
            title="Sair do painel"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 font-semibold text-xs rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {/* Sub-navegação Interna: Projetos vs. Estatísticas */}
      <div className="flex items-center gap-2 p-1 bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full sm:w-fit">
        <button
          onClick={() => setAdminSection('manage')}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            adminSection === 'manage'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>Projetos e Categorias</span>
        </button>

        <button
          onClick={() => setAdminSection('analytics')}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            adminSection === 'analytics'
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Estatísticas e Visitas</span>
        </button>
      </div>

      {adminSection === 'analytics' ? (
        <AdminAnalytics adminToken={adminToken} onUnauthorized={handleLogout} />
      ) : (
        <div className="space-y-8">
          {/* Gerenciador de Categorias */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Tag className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Categorias
              </h3>
            </div>

            <form onSubmit={handleCreateCategory} className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Nova categoria (ex: Mobile, IA, Design)..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                maxLength={80}
                className="flex-1 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={creatingCategory || !newCategoryName.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-xs rounded-xl hover:bg-indigo-600 dark:hover:bg-indigo-400 dark:hover:text-zinc-950 transition-colors disabled:opacity-50"
              >
                {creatingCategory ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Adicionar</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const count = projects.filter((p) => p.category === cat.name).length;
                return (
                  <div
                    key={cat.id}
                    className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 text-xs"
                  >
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      {cat.name}
                    </span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      disabled={deletingCategoryId === cat.id}
                      title={
                        count > 0
                          ? 'Remova ou altere os projetos desta categoria antes de excluir'
                          : `Excluir ${cat.name}`
                      }
                      className="p-1 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors disabled:opacity-50"
                    >
                      {deletingCategoryId === cat.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
              {!loading && categories.length === 0 && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Nenhuma categoria cadastrada. Adicione uma acima.
                </p>
              )}
            </div>
          </div>

          {/* Lista de Projetos no CRUD com Ordenação */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Ordem de Exibição ({projects.length})
              </h3>
              {savingOrder ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                  <Loader2 className="w-3 h-3 animate-spin" /> Salvando ordem...
                </span>
              ) : (
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Use as setas ou arraste para reordenar
                </span>
              )}
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600 dark:text-indigo-400" />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Carregando painel...</p>
              </div>
            ) : projects.length > 0 ? (
              <div className="space-y-3">
                {projects.map((project, index) => (
                  <div
                    key={project.id}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white dark:bg-zinc-900 border rounded-2xl shadow-sm gap-4 transition-all ${
                      draggedIndex === index
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 opacity-80'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 text-zinc-400 dark:text-zinc-600 cursor-grab active:cursor-grabbing select-none">
                        <GripVertical className="w-4 h-4 hidden sm:block" />
                        <span className="w-5 text-center text-xs font-bold text-zinc-400 dark:text-zinc-500">
                          {index + 1}º
                        </span>
                      </div>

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

                    {/* Botões de Ordenação e Ação */}
                    <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => handleMoveProject(index, -1)}
                          disabled={index === 0 || savingOrder}
                          title="Mover para cima"
                          className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveProject(index, 1)}
                          disabled={index === projects.length - 1 || savingOrder}
                          title="Mover para baixo"
                          className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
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
                          onClick={() => handleDeleteProject(project.id)}
                          className="p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                          title="Excluir projeto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
          </div>
        </div>
      )}

      {/* Renderização condicional do Modal de Criação/Edição */}
      {isModalOpen && (
        <AdminForm
          projectToEdit={projectToEdit}
          categories={categories}
          adminToken={adminToken}
          onClose={() => setIsModalOpen(false)}
          onSuccess={fetchData}
          onUnauthorized={handleLogout}
        />
      )}
    </section>
  );
}
