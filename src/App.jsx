import React, { useState, useEffect, useMemo, useRef } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import ProjectCard from './components/ProjectCard';
import AdminPanel from './components/AdminPanel';
import { trackEvent } from './lib/analytics';
import { Layers, Terminal, Palette, Globe, Folder, Loader2 } from 'lucide-react';

const CATEGORY_ICONS = {
  Todos: Layers,
  Sistemas: Terminal,
  Sites: Globe,
  Artes: Palette,
};

export default function App() {
  const [activeTab, setActiveTab] = useState('projects');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const pageViewTracked = useRef(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return (
        localStorage.getItem('theme') === 'dark' ||
        (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
      );
    }
    return false;
  });

  // Atualiza classe no HTML para o Tailwind Dark Mode
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);

  // Registra 1 visita ao carregar o portfólio
  useEffect(() => {
    if (!pageViewTracked.current) {
      pageViewTracked.current = true;
      trackEvent({ eventType: 'page_view' });
    }
  }, []);

  // Busca lista de projetos da API/Banco de Dados
  useEffect(() => {
    async function fetchProjects() {
      try {
        setLoading(true);
        const res = await fetch('/api/projects');
        if (res.ok) {
          const data = await res.json();
          setProjects(data);
        }
      } catch (err) {
        console.error("Erro ao carregar projetos:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProjects();
  }, []);

  // Deriva apenas as categorias que possuem ao menos 1 projeto cadastrado
  const availableCategories = useMemo(() => {
    const uniqueNames = Array.from(
      new Set(projects.map((p) => p.category).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    if (uniqueNames.length === 0) return [];

    return ['Todos', ...uniqueNames].map((name) => ({
      name,
      icon: CATEGORY_ICONS[name] || Folder,
    }));
  }, [projects]);

  // Se a categoria selecionada ficar sem itens após exclusão/edição, volta para 'Todos'
  useEffect(() => {
    if (
      selectedCategory !== 'Todos' &&
      !availableCategories.some((c) => c.name === selectedCategory)
    ) {
      setSelectedCategory('Todos');
    }
  }, [availableCategories, selectedCategory]);

  const handleSelectCategory = (categoryName) => {
    setSelectedCategory(categoryName);
    if (categoryName !== 'Todos') {
      trackEvent({
        eventType: 'category_filter',
        categoryName,
      });
    }
  };

  const filteredProjects = selectedCategory === 'Todos'
    ? projects
    : projects.filter((p) => p.category === selectedCategory);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans pb-24 sm:pb-12 transition-colors">
      {/* Top Header */}
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isDark={isDark} 
        toggleTheme={toggleTheme} 
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        {activeTab === 'projects' && (
          <>
            {/* Hero Section */}
            <section className="mb-8 sm:mb-12">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50 mb-3">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Disponível para novos projetos
              </span>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
                Criando soluções digitais <br className="hidden sm:inline" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-indigo-400 dark:to-violet-400">
                  com código e arte.
                </span>
              </h2>
              <p className="mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
                Abaixo estão reunidos meus principais sistemas web, sites institucionais e criações visuais desenvolvidos com foco em performance e experiência do usuário.
              </p>
            </section>

            {/* Filtros por Categoria (exibe apenas categorias com projetos) */}
            {availableCategories.length > 0 && (
              <section className="mb-8">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                  {availableCategories.map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = selectedCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        onClick={() => handleSelectCategory(cat.name)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all ${
                          isSelected
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-md'
                            : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-800/80'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Grid de Projetos */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600 dark:text-indigo-400" />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Buscando projetos no Neon Database...</p>
              </div>
            ) : filteredProjects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-white dark:bg-zinc-900/50 rounded-3xl border border-zinc-200 dark:border-zinc-800">
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                  Nenhum projeto cadastrado ainda.
                </p>
              </div>
            )}
          </>
        )}

        {/* Tab Sobre */}
        {activeTab === 'about' && (
          <section className="max-w-2xl mx-auto py-8">
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">Sobre mim</h2>
            <div className="prose dark:prose-invert text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed space-y-4">
              <p>
                Olá! Sou o <strong>Alex Passos</strong>, desenvolvedor e criador visual com experiência no desenvolvimento de sistemas web completos, páginas dinâmicas e artes digitais.
              </p>
              <p>
                Minha busca constante é por construir interfaces fluidas e limpas no frontend, unidas a arquiteturas sólidas e eficientes no backend.
              </p>
            </div>
          </section>
        )}

        {/* Tab Admin */}
        {activeTab === 'admin' && (
          <AdminPanel onProjectsUpdated={(updatedList) => setProjects(updatedList)} />
        )}
      </main>

      {/* Navegação Mobile Inferior */}
      <BottomNav 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isDark={isDark} 
        toggleTheme={toggleTheme} 
      />
    </div>
  );
}
