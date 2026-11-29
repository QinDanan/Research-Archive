import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSeedArchive } from './data/seedArchive.ts';
import { CuratorStudio } from './components/CuratorStudio.tsx';
import { ExhibitionGallery } from './components/ExhibitionGallery.tsx';
import { HeaderAndUtilityBar, type AppRouteView } from './components/HeaderAndUtilityBar.tsx';
import { IndexingObservatory } from './components/IndexingObservatory.tsx';
import { MachineApiExplorer } from './components/MachineApiExplorer.tsx';
import { WorkDetailView } from './components/WorkDetailView.tsx';
import { UI_COPY } from './lib/i18n.ts';
import type { ArchiveData, AuditReport, Language } from './types/archive.ts';

interface ParsedRoute {
  lang: Language;
  view: AppRouteView;
  slug: string | null;
  query: string;
}

function parseLocation(pathname: string, search: string): ParsedRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const isZh = cleanPath === '/zh' || cleanPath.startsWith('/zh/');
  const lang: Language = isZh ? 'zh' : 'en';
  const stripped = isZh ? cleanPath.replace(/^\/zh/, '') || '/' : cleanPath;
  const params = new URLSearchParams(search);
  const query = params.get('q') || '';

  if (stripped.startsWith('/works/')) {
    return { lang, view: 'work', slug: decodeURIComponent(stripped.slice('/works/'.length)), query };
  }
  if (stripped === '/indexing') {
    return { lang, view: 'indexing', slug: null, query };
  }
  if (stripped === '/api-docs') {
    return { lang, view: 'api-docs', slug: null, query };
  }
  if (stripped === '/studio') {
    return { lang, view: 'studio', slug: null, query };
  }
  return { lang, view: 'home', slug: null, query };
}

export default function App() {
  const [archive, setArchive] = useState<ArchiveData>(() => createSeedArchive());
  const [audit, setAudit] = useState<AuditReport | null>(null);
  const [route, setRoute] = useState<ParsedRoute>(() =>
    parseLocation(window.location.pathname, window.location.search)
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );
  // Server-verified curator Bearer token kept strictly in React memory (never localStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  const loadServerData = useCallback(async () => {
    try {
      const [archRes, auditRes] = await Promise.all([fetch('/api/archive'), fetch('/api/audit')]);
      if (archRes.ok) {
        const archData = (await archRes.json()) as ArchiveData;
        if (archData?.works && archData?.profile) {
          setArchive(archData);
        }
      }
      if (auditRes.ok) {
        setAudit((await auditRes.json()) as AuditReport);
      }
    } catch {
      // Fall back smoothly to initial seed archive
    }
  }, []);

  useEffect(() => {
    void loadServerData();
  }, [loadServerData]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocation(window.location.pathname, window.location.search));
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.lang = route.lang === 'zh' ? 'zh-CN' : 'en';
  }, [route.lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('archive_theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const navigate = useCallback((nextPath: string) => {
    window.history.pushState({}, '', nextPath);
    setRoute(parseLocation(window.location.pathname, window.location.search));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleLang = useCallback(() => {
    const targetLang: Language = route.lang === 'en' ? 'zh' : 'en';
    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const stripped = currentPath === '/zh' || currentPath.startsWith('/zh/')
      ? currentPath.replace(/^\/zh/, '') || '/'
      : currentPath;
    const nextPath = targetLang === 'zh' ? (stripped === '/' ? '/zh' : `/zh${stripped}`) : stripped;
    navigate(nextPath);
  }, [route.lang, navigate]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const refreshAudit = useCallback(async () => {
    const res = await fetch('/api/audit');
    if (res.ok) {
      setAudit((await res.json()) as AuditReport);
    }
  }, []);

  const handleArchiveUpdated = useCallback(
    (next: ArchiveData) => {
      setArchive(next);
      void refreshAudit();
    },
    [refreshAudit]
  );

  const activeWork = useMemo(
    () => (route.slug ? archive.works.find((w) => w.slug === route.slug) ?? null : null),
    [archive.works, route.slug]
  );

  useEffect(() => {
    if (route.view === 'work' && activeWork) {
      document.title = `${activeWork.title[route.lang]} — ${archive.profile.displayName[route.lang]} Archive`;
    } else {
      document.title =
        route.lang === 'zh'
          ? `${archive.profile.displayName.zh} — 个人学术成果数字展览馆`
          : `${archive.profile.displayName.en} — Academic Research Archive`;
    }
  }, [route.view, route.lang, activeWork, archive.profile.displayName]);

  const prefix = route.lang === 'zh' ? '/zh' : '';
  const t = UI_COPY[route.lang];

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#141413] dark:bg-[#0F1012] dark:text-[#EFECE6] transition-colors duration-200">
      <HeaderAndUtilityBar
        profile={archive.profile}
        lang={route.lang}
        onToggleLang={toggleLang}
        theme={theme}
        onToggleTheme={toggleTheme}
        activeView={route.view}
        onNavigate={navigate}
      />

      <div className="flex-1">
        {route.view === 'home' && (
          <ExhibitionGallery
            archive={archive}
            audit={audit}
            lang={route.lang}
            initialQuery={route.query}
            onOpenWork={(slug) => navigate(`${prefix}/works/${slug}`)}
            onNavigate={navigate}
          />
        )}

        {route.view === 'work' && activeWork && (
          <WorkDetailView
            work={activeWork}
            profile={archive.profile}
            lang={route.lang}
            onBack={() => navigate(prefix || '/')}
          />
        )}

        {route.view === 'work' && !activeWork && (
          <main className="max-w-[780px] mx-auto px-4 sm:px-6 py-24 text-center space-y-4">
            <h1 className="font-editorial text-3xl font-semibold">
              {route.lang === 'zh' ? '未找到对应馆藏成果' : 'Monograph Not Found'}
            </h1>
            <button
              type="button"
              onClick={() => navigate(prefix || '/')}
              className="px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md cursor-pointer"
            >
              {t.returnToExhibition}
            </button>
          </main>
        )}

        {route.view === 'indexing' && (
          <IndexingObservatory
            archive={archive}
            audit={audit}
            lang={route.lang}
            onRefreshAudit={refreshAudit}
          />
        )}

        {route.view === 'api-docs' && <MachineApiExplorer lang={route.lang} />}

        {route.view === 'studio' && (
          <CuratorStudio
            archive={archive}
            lang={route.lang}
            sessionToken={sessionToken}
            onSessionChange={setSessionToken}
            onArchiveUpdated={handleArchiveUpdated}
            onOpenWork={(slug) => navigate(`${prefix}/works/${slug}`)}
          />
        )}
      </div>

      {/* Quiet Museum Footer */}
      <footer className="border-t border-[#E6E3DC] dark:border-[#26292E] py-8">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5852] dark:text-[#9E9A92]">
          <div>
            <span>© {new Date().getFullYear()} {archive.profile.displayName[route.lang]}</span>
            <span aria-hidden="true"> · </span>
            <span>{t.footerPrivacy}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular">
            <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">
              llms.txt
            </a>
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">
              sitemap.xml
            </a>
            <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">
              robots.txt
            </a>
            <a href="/feed.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">
              feed.xml
            </a>
            <a href="/CITATION.cff" target="_blank" rel="noopener noreferrer" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">
              CITATION.cff
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
