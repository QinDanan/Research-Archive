import { useState } from 'react';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { UI_COPY } from '../lib/i18n.ts';
import type { Language, ScholarProfile } from '../types/archive.ts';

export type AppRouteView = 'home' | 'work' | 'indexing' | 'api-docs' | 'studio';

interface HeaderAndUtilityBarProps {
  profile: ScholarProfile;
  lang: Language;
  onToggleLang: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeView: AppRouteView;
  onNavigate: (path: string) => void;
}

export function HeaderAndUtilityBar({
  profile,
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  activeView,
  onNavigate,
}: HeaderAndUtilityBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = UI_COPY[lang];
  const prefix = lang === 'zh' ? '/zh' : '';

  const navItems: { label: string; path: string; view: AppRouteView }[] = [
    { label: t.navExhibition, path: prefix || '/', view: 'home' },
    { label: t.navIndexing, path: `${prefix}/indexing`, view: 'indexing' },
    { label: t.navApi, path: `${prefix}/api-docs`, view: 'api-docs' },
    { label: t.navProvenance, path: `${prefix || '/'}#provenance-statement`, view: 'home' },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (path.includes('#')) {
      const [base, hash] = path.split('#');
      onNavigate(base || '/');
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    onNavigate(path);
  };

  return (
    <div className="w-full">
      {/* Strict 3-Zone Top Bar Contract (Single Row) */}
      <header className="sticky top-0 z-40 w-full bg-[#F9F8F6]/95 dark:bg-[#0F1012]/95 backdrop-blur-sm border-b border-[#E6E3DC] dark:border-[#26292E]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href={prefix || '/'}
            onClick={(e) => handleLinkClick(e, prefix || '/')}
            className="font-editorial text-2xl font-semibold tracking-tight text-[#141413] dark:text-[#EFECE6] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F]"
          >
            {profile.monogram} Archive
          </a>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5852] dark:text-[#9E9A92]"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.view && !item.path.includes('#');
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 border-b ${
                    isActive
                      ? 'text-[#141413] dark:text-[#EFECE6] border-[#1E3A5F] dark:border-[#7CA6D8]'
                      : 'border-transparent hover:text-[#141413] dark:hover:text-[#EFECE6] hover:border-[#C9C4B9] dark:hover:border-[#414650]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate(`${prefix}/studio`);
              }}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium tracking-wide bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md hover:opacity-90 transition-opacity duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
            >
              {t.navCurator}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#141413] dark:text-[#EFECE6] hover:bg-[#EDEAE4] dark:hover:bg-[#1B1E24] rounded-md transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#E6E3DC] dark:border-[#26292E] bg-[#F9F8F6] dark:bg-[#0F1012] px-4 py-4 space-y-2"
          >
            {navItems.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className="block py-2.5 px-2 text-sm font-medium text-[#141413] dark:text-[#EFECE6] hover:bg-[#EDEAE4] dark:hover:bg-[#1B1E24] rounded-md"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate(`${prefix}/studio`);
              }}
              className="w-full mt-2 px-4 py-2.5 text-sm font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md text-center cursor-pointer"
            >
              {t.navCurator}
            </button>
          </nav>
        )}
      </header>

      {/* Institutional Operational Utility Ribbon (Language & Theme Toggles + Archival Identity) */}
      <div className="w-full border-b border-[#E6E3DC] dark:border-[#26292E] bg-[#F3F1EC] dark:bg-[#14161A]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs text-[#5C5852] dark:text-[#9E9A92]">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="font-mono-tabular">ORCID {profile.orcid}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{t.utilityPrivacy}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={lang === 'en' ? 'Switch language to Chinese' : '切换为英文界面'}
              className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-[#141413] dark:text-[#EFECE6] hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'en' ? '中文' : 'English'}</span>
            </button>

            <span aria-hidden="true" className="text-[#C9C4B9] dark:text-[#343840]">|</span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-[#141413] dark:text-[#EFECE6] hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.utilityDark}</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.utilityLight}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
