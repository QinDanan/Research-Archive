import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { filterAndSortWorks, getCategories, sanitizeExternalUrl } from '../lib/archiveEngine.ts';
import { formatWorkStatus, UI_COPY } from '../lib/i18n.ts';
import type { ArchiveData, AuditReport, Language, SortOption, WorkStatus } from '../types/archive.ts';
import { CoverArtwork } from './CoverArtwork.tsx';
import { MathBlock } from './MathBlock.tsx';

interface ExhibitionGalleryProps {
  archive: ArchiveData;
  audit: AuditReport | null;
  lang: Language;
  initialQuery?: string;
  onOpenWork: (slug: string) => void;
  onNavigate: (path: string) => void;
}

export function ExhibitionGallery({
  archive,
  audit,
  lang,
  initialQuery = '',
  onOpenWork,
  onNavigate,
}: ExhibitionGalleryProps) {
  const [query, setQuery] = useState(initialQuery);
  const [categorySlug, setCategorySlug] = useState('all');
  const [statusFilter, setStatusFilter] = useState<WorkStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const t = UI_COPY[lang];
  const { profile, works } = archive;
  const prefix = lang === 'zh' ? '/zh' : '';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const categories = useMemo(() => getCategories(works), [works]);

  const filteredWorks = useMemo(
    () =>
      filterAndSortWorks(works, {
        query,
        categorySlug,
        status: statusFilter,
        sort: sortBy,
        lang,
      }),
    [works, query, categorySlug, statusFilter, sortBy, lang]
  );

  const disclosureSpan = useMemo(() => {
    if (works.length === 0) return '—';
    const years = works.map((w) => w.firstPublicDate.slice(0, 4)).sort();
    return years[0] === years[years.length - 1] ? years[0] : `${years[0]}–${years[years.length - 1]}`;
  }, [works]);

  const externalLinks = [
    { label: 'ORCID', url: sanitizeExternalUrl(profile.externalProfiles.orcidUrl) },
    { label: 'Google Scholar', url: sanitizeExternalUrl(profile.externalProfiles.googleScholarUrl) },
    { label: 'OpenAlex', url: sanitizeExternalUrl(profile.externalProfiles.openAlexUrl) },
    { label: 'Semantic Scholar', url: sanitizeExternalUrl(profile.externalProfiles.semanticScholarUrl) },
    { label: 'GitHub', url: sanitizeExternalUrl(profile.externalProfiles.githubUrl) },
    { label: 'Zenodo', url: sanitizeExternalUrl(profile.externalProfiles.zenodoUrl) },
  ].filter((item) => Boolean(item.url));

  const hasActiveFilters = query.trim().length > 0 || categorySlug !== 'all' || statusFilter !== 'all';

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-24">
      {/* 1. Compact Scholarly Masthead */}
      <section aria-labelledby="scholar-heading" className="pb-8 border-b border-[#E6E3DC] dark:border-[#26292E]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-medium tracking-[0.14em] text-[#1E3A5F] dark:text-[#7CA6D8]">
              {t.mastheadKicker}
            </p>
            <div className="space-y-1.5">
              <h1
                id="scholar-heading"
                className="font-editorial text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight text-[#141413] dark:text-[#EFECE6] text-balance"
              >
                {profile.displayName[lang]} — {profile.affiliation[lang]}
              </h1>
              <p className="text-sm sm:text-[15px] font-medium text-[#5C5852] dark:text-[#A4A097]">
                {profile.roleTitle[lang]}
              </p>
            </div>
            <p className="max-w-2xl text-sm sm:text-[15px] leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">
              {profile.bio[lang]}
            </p>

            {/* Unboxed scholarly profile links */}
            <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5C5852] dark:text-[#9E9A92]">
              {externalLinks.map((link, idx) => (
                <span key={link.label} className="inline-flex items-center gap-4">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#141413] dark:text-[#EFECE6] hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                  </a>
                  {idx < externalLinks.length - 1 && <span aria-hidden="true">·</span>}
                </span>
              ))}
            </div>
          </div>

          {/* Right Curatorial Ledger — clean hairline table, no boxed cards */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E6E3DC] dark:border-[#26292E] pt-5 lg:pt-0 lg:pl-8">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <dt className="text-xs text-[#5C5852] dark:text-[#9E9A92]">{t.ledgerWorks}</dt>
                <dd className="mt-1 font-editorial text-3xl font-semibold tabular-nums text-[#141413] dark:text-[#EFECE6]">
                  {String(works.length).padStart(2, '0')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C5852] dark:text-[#9E9A92]">{t.ledgerSpan}</dt>
                <dd className="mt-1 font-editorial text-3xl font-semibold tabular-nums text-[#141413] dark:text-[#EFECE6]">
                  {disclosureSpan}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C5852] dark:text-[#9E9A92]">{t.ledgerCitations}</dt>
                <dd className="mt-1 font-mono-tabular text-sm font-medium text-[#141413] dark:text-[#EFECE6]">
                  BibTeX · RIS · CSL
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C5852] dark:text-[#9E9A92]">{t.ledgerIndexing}</dt>
                <dd className="mt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(`${prefix}/indexing`)}
                    className="font-mono-tabular text-sm font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline cursor-pointer"
                  >
                    {audit ? `${audit.overallScore}% Verified` : 'Scholar & AI Ready'}
                  </button>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 2. Global Search Box & Curatorial Filters */}
      <section aria-label="Search and filter archived works" className="py-6 space-y-4">
        <div className="relative">
          <label htmlFor="archive-global-search" className="sr-only">
            {t.searchLabel}
          </label>
          <Search
            className="w-5 h-5 text-[#5C5852] dark:text-[#9E9A92] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            id="archive-global-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-12 pl-12 pr-24 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm sm:text-[15px] text-[#141413] dark:text-[#EFECE6] placeholder:text-[#7A756C] dark:placeholder:text-[#7F848E] focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7CA6D8] transition-colors"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.searchClear}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#5C5852] dark:text-[#9E9A92] hover:text-[#141413] dark:hover:text-[#EFECE6] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.searchClear}</span>
              </button>
            ) : (
              <kbd className="hidden sm:inline-block px-2 py-0.5 font-mono-tabular text-[11px] text-[#7A756C] dark:text-[#888D96] border border-[#E6E3DC] dark:border-[#2C3038] rounded">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Interactive Discipline Filter Controls (Full Wrap, Zero Clipping) */}
        <div
          role="tablist"
          aria-label="Filter by discipline"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={categorySlug === 'all'}
            onClick={() => setCategorySlug('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categorySlug === 'all'
                ? 'bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012]'
                : 'bg-[#EFECE6] dark:bg-[#17191C] text-[#4A4742] dark:text-[#B5B1A8] hover:text-[#141413] dark:hover:text-[#EFECE6]'
            }`}
          >
            {t.filterAllCategories} ({works.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              role="tab"
              aria-selected={categorySlug === cat.slug}
              onClick={() => setCategorySlug(cat.slug)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categorySlug === cat.slug
                  ? 'bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012]'
                  : 'bg-[#EFECE6] dark:bg-[#17191C] text-[#4A4742] dark:text-[#B5B1A8] hover:text-[#141413] dark:hover:text-[#EFECE6]'
              }`}
            >
              {cat[lang]} ({cat.count})
            </button>
          ))}
        </div>

        {/* Result Count + Stage Filter & Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-4 text-xs text-[#5C5852] dark:text-[#9E9A92]">
            <span className="tabular-nums" data-testid="works-count">
              {t.showingCount(filteredWorks.length, works.length)}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategorySlug('all');
                  setStatusFilter('all');
                }}
                className="text-[#1E3A5F] dark:text-[#7CA6D8] font-medium hover:underline cursor-pointer"
              >
                {t.resetFilters}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-2 text-xs text-[#5C5852] dark:text-[#9E9A92]">
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <label htmlFor="status-filter" className="sr-only">
                {t.filterAllStatus}
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as WorkStatus | 'all')}
                className="h-9 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-xs text-[#141413] dark:text-[#EFECE6] focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7CA6D8] cursor-pointer"
              >
                <option value="all">{t.filterAllStatus}</option>
                <option value="published">{formatWorkStatus('published', lang)}</option>
                <option value="preprint">{formatWorkStatus('preprint', lang)}</option>
                <option value="formalized">{formatWorkStatus('formalized', lang)}</option>
                <option value="working-paper">{formatWorkStatus('working-paper', lang)}</option>
              </select>
            </div>

            <div>
              <label htmlFor="sort-works" className="sr-only">
                Sort exhibits
              </label>
              <select
                id="sort-works"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-9 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-xs text-[#141413] dark:text-[#EFECE6] focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7CA6D8] cursor-pointer"
              >
                <option value="date-desc">{t.sortNewest}</option>
                <option value="date-asc">{t.sortOldest}</option>
                <option value="accession">{t.sortAccession}</option>
                <option value="title">{t.sortTitle}</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Responsive Masonry Waterfall Exhibition Grid */}
      {filteredWorks.length === 0 ? (
        <section className="py-20 text-center border-t border-b border-[#E6E3DC] dark:border-[#26292E]">
          <h2 className="font-editorial text-2xl font-medium text-[#141413] dark:text-[#EFECE6]">
            {t.emptySearchTitle}
          </h2>
          <p className="mt-2 text-sm text-[#5C5852] dark:text-[#9E9A92]">{t.emptySearchBody}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategorySlug('all');
              setStatusFilter('all');
            }}
            className="mt-5 px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md cursor-pointer"
          >
            {t.resetFilters}
          </button>
        </section>
      ) : (
        <section
          aria-label="Academic exhibition masonry gallery"
          data-testid="masonry-gallery"
          className="columns-1 md:columns-2 lg:columns-3 gap-8 space-y-8"
        >
          {filteredWorks.map((work, index) => (
            <article
              key={work.id}
              data-testid="exhibit-card"
              className="break-inside-avoid bg-white dark:bg-[#17191C] border border-[#E6E3DC] dark:border-[#26292E] rounded-sm overflow-hidden transition-colors duration-200 hover:border-[#BDB6A8] dark:hover:border-[#3D434E] group"
            >
              <a
                href={`${prefix}/works/${work.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenWork(work.slug);
                }}
                className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                <CoverArtwork
                  src={work.coverImage}
                  alt={work.coverCaption[lang] || work.title[lang]}
                  aspect={work.coverAspect}
                  accessionNumber={work.accessionNumber}
                  priority={index < 3}
                />

                <div className="p-6 space-y-4">
                  {/* Quiet Unboxed Metadata Kicker (Zero-Pill Discipline) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C5852] dark:text-[#9E9A92]">
                    <span className="font-mono-tabular text-[#1E3A5F] dark:text-[#7CA6D8]">
                      {work.accessionNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{work.category[lang]}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={work.firstPublicDate} className="font-mono-tabular">
                      {work.firstPublicDate}
                    </time>
                  </div>

                  {/* Exhibition Monograph Title */}
                  <h2 className="font-editorial text-[1.6rem] font-semibold leading-snug text-[#141413] dark:text-[#EFECE6] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7CA6D8] transition-colors text-balance">
                    {work.title[lang]}
                  </h2>

                  <p className="text-sm leading-relaxed text-[#4A4742] dark:text-[#B5B1A8] line-clamp-4">
                    {work.abstract[lang]}
                  </p>

                  {/* Featured Mathematical Formula Preview */}
                  {work.featuredEquationLatex && (
                    <div className="pt-1">
                      <MathBlock latex={work.featuredEquationLatex} compact />
                    </div>
                  )}

                  {/* Unboxed Footer Attribution */}
                  <div className="pt-4 border-t border-[#ECE9E2] dark:border-[#24272D] flex items-center justify-between gap-3 text-xs">
                    <div className="text-[#5C5852] dark:text-[#9E9A92] truncate">
                      <span>{work.authors.join(', ')}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatWorkStatus(work.status, lang)}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-medium text-[#1E3A5F] dark:text-[#7CA6D8] whitespace-nowrap shrink-0">
                      <span>{t.viewMonograph}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </a>
            </article>
          ))}
        </section>
      )}

      {/* 4. Provenance & Privacy Preservation Manifesto */}
      <section
        id="provenance-statement"
        aria-labelledby="provenance-heading"
        className="mt-20 pt-10 border-t border-[#E6E3DC] dark:border-[#26292E] grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        <div className="lg:col-span-4">
          <h2 id="provenance-heading" className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
            {lang === 'zh' ? '学术归属与隐私保护声明' : 'Provenance & Privacy Architecture'}
          </h2>
        </div>
        <div className="lg:col-span-8 space-y-4 text-sm leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">
          <p>{profile.privacyStatement[lang]}</p>
          <p className="text-xs text-[#5C5852] dark:text-[#9E9A92]">
            {profile.publicContactNote[lang]}
            <span aria-hidden="true"> · </span>
            <a href="/llms.txt" className="text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline font-mono-tabular">
              /llms.txt
            </a>
            <span aria-hidden="true"> · </span>
            <a href="/sitemap.xml" className="text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline font-mono-tabular">
              /sitemap.xml
            </a>
            <span aria-hidden="true"> · </span>
            <a href="/api/works.json" className="text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline font-mono-tabular">
              /api/works.json
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
