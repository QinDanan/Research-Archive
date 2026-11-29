import { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronUp, Copy, Download, ExternalLink, FileCode2, FileText } from 'lucide-react';
import { generateCitations, sanitizeExternalUrl } from '../lib/archiveEngine.ts';
import { formatWorkStatus, UI_COPY } from '../lib/i18n.ts';
import type { AcademicWork, Language, ScholarProfile } from '../types/archive.ts';
import { CoverArtwork } from './CoverArtwork.tsx';
import { MathBlock } from './MathBlock.tsx';

interface WorkDetailViewProps {
  work: AcademicWork;
  profile: ScholarProfile;
  lang: Language;
  onBack: () => void;
}

type CitationTab = 'bibtex' | 'apa' | 'ieee' | 'gbt7714' | 'cslJson' | 'ris';

export function WorkDetailView({ work, profile, lang, onBack }: WorkDetailViewProps) {
  const [citationTab, setCitationTab] = useState<CitationTab>('bibtex');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    work.proofSteps.forEach((s, idx) => {
      initial[s.id] = idx === 0;
    });
    return initial;
  });

  const t = UI_COPY[lang];
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://archive.example.org';

  const citations = useMemo(() => generateCitations(work, profile, baseUrl), [work, profile, baseUrl]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted sandbox
    }
  };

  const toggleStep = (id: string) => {
    setExpandedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const safePdfUrl = sanitizeExternalUrl(work.paperPdfUrl);
  const safePreprintUrl = sanitizeExternalUrl(work.preprintUrl);
  const safeRepoUrl = sanitizeExternalUrl(work.codeArtifact.repositoryUrl);

  const citationTabs: { key: CitationTab; label: string }[] = [
    { key: 'bibtex', label: 'BibTeX' },
    { key: 'apa', label: 'APA 7' },
    { key: 'ieee', label: 'IEEE' },
    { key: 'gbt7714', label: 'GB/T 7714' },
    { key: 'cslJson', label: 'CSL-JSON' },
    { key: 'ris', label: 'RIS' },
  ];

  const activeCitationText = citations[citationTab];

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24">
      {/* Return Breadcrumb */}
      <div className="mb-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#5C5852] dark:text-[#9E9A92] hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.returnToExhibition}</span>
        </button>
      </div>

      {/* Monograph Title Block */}
      <header className="pb-10 border-b border-[#E6E3DC] dark:border-[#26292E] space-y-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C5852] dark:text-[#9E9A92]">
          <span className="font-mono-tabular font-medium text-[#1E3A5F] dark:text-[#7CA6D8]">
            {work.accessionNumber}
          </span>
          <span aria-hidden="true">·</span>
          <span>{work.category[lang]}</span>
          <span aria-hidden="true">·</span>
          <span>{formatWorkStatus(work.status, lang)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{work.version}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={work.firstPublicDate} className="font-mono-tabular">
            {t.firstDisclosed}: {work.firstPublicDate}
          </time>
        </div>

        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-[1.12] tracking-tight text-[#141413] dark:text-[#EFECE6] max-w-4xl text-balance">
          {work.title[lang]}
        </h1>

        {work.subtitle[lang] && (
          <p className="text-base sm:text-lg text-[#4A4742] dark:text-[#B5B1A8] max-w-3xl leading-relaxed">
            {work.subtitle[lang]}
          </p>
        )}

        {/* Secondary language title reference for bilingual discoverability */}
        <p className="text-sm font-editorial italic text-[#5C5852] dark:text-[#9E9A92]">
          {lang === 'en' ? work.title.zh : work.title.en}
        </p>

        {/* Quiet unboxed keywords list */}
        <div className="pt-1 text-xs text-[#5C5852] dark:text-[#9E9A92]">
          <span className="font-medium text-[#141413] dark:text-[#EFECE6]">
            {lang === 'zh' ? '关键词：' : 'Keywords: '}
          </span>
          {work.keywords[lang].join(' · ')}
        </div>
      </header>

      {/* Asymmetric Museum Reading Canvas (70% Main Monograph / 30% Provenance & TOC Rail) */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Main Monograph Column */}
        <article className="lg:col-span-8 space-y-14 min-w-0">
          {/* Exhibition Plate Showcase */}
          <div className="max-w-2xl">
            <CoverArtwork
              src={work.coverImage}
              alt={work.coverCaption[lang] || work.title[lang]}
              aspect={work.coverAspect === '3:4' ? '4:3' : work.coverAspect}
              accessionNumber={work.accessionNumber}
              caption={work.coverCaption[lang]}
              priority
            />
          </div>

          {/* Abstract */}
          <section aria-label="Abstract" className="max-w-prose">
            <p className="font-editorial text-xl sm:text-[1.4rem] leading-relaxed text-[#141413] dark:text-[#EFECE6]">
              {work.abstract[lang]}
            </p>
          </section>

          {/* 01. Research Background */}
          <section id="sec-background" className="space-y-4 max-w-prose">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {t.sectionBackground}
            </h2>
            <p className="text-[15px] sm:text-base leading-[1.8] text-[#35332F] dark:text-[#C5C1B8]">
              {work.background[lang]}
            </p>
          </section>

          {/* 02. Core Results */}
          <section id="sec-results" className="space-y-5 max-w-prose">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {t.sectionResults}
            </h2>
            <ol className="space-y-4 border-t border-[#E6E3DC] dark:border-[#26292E] pt-5">
              {work.coreResults.map((result, idx) => (
                <li key={idx} className="flex gap-4 text-[15px] leading-[1.75] text-[#2B2926] dark:text-[#D5D1C8]">
                  <span className="font-mono-tabular text-xs font-medium text-[#1E3A5F] dark:text-[#7CA6D8] pt-1.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{result[lang]}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 03. Mathematical Formulas */}
          <section id="sec-formulas" className="space-y-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {t.sectionFormulas}
            </h2>
            <div>
              {work.formulas.map((formula) => (
                <MathBlock
                  key={formula.id}
                  latex={formula.latex}
                  label={formula.label[lang]}
                  explanation={formula.explanation[lang]}
                  showCopy
                  copyLabel={t.copyLatex}
                  copiedLabel={t.copied}
                />
              ))}
            </div>
          </section>

          {/* 04. Proof Architecture */}
          <section id="sec-proof" className="space-y-5">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {t.sectionProof}
            </h2>
            <p className="max-w-prose text-[15px] sm:text-base leading-[1.8] text-[#35332F] dark:text-[#C5C1B8]">
              {work.proofSummary[lang]}
            </p>

            <div className="divide-y divide-[#E6E3DC] dark:divide-[#26292E] border-t border-b border-[#E6E3DC] dark:border-[#26292E]">
              {work.proofSteps.map((step) => {
                const isOpen = Boolean(expandedSteps[step.id]);
                return (
                  <div key={step.id} className="py-4">
                    <button
                      type="button"
                      onClick={() => toggleStep(step.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
                    >
                      <div>
                        <h3 className="text-sm font-semibold text-[#141413] dark:text-[#EFECE6]">
                          {step.title[lang]}
                        </h3>
                        <p className="mt-1 text-sm text-[#4A4742] dark:text-[#B5B1A8]">
                          {step.statement[lang]}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#5C5852] dark:text-[#9E9A92] shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#5C5852] dark:text-[#9E9A92] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="mt-3 pt-3 border-t border-dashed border-[#E6E3DC] dark:border-[#26292E] text-sm leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">
                        {step.detail[lang]}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 05. Verification Code */}
          <section id="sec-code" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#EFECE6]">
                {t.sectionCode}
              </h2>
              {safeRepoUrl && (
                <a
                  href={safeRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.openRepo}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
            <p className="text-sm text-[#4A4742] dark:text-[#B5B1A8]">{work.codeArtifact.description[lang]}</p>

            <div className="border border-[#E6E3DC] dark:border-[#26292E] rounded-sm overflow-hidden bg-white dark:bg-[#14161A]">
              <div className="px-4 py-2.5 border-b border-[#E6E3DC] dark:border-[#26292E] bg-[#F3F1EC] dark:bg-[#1A1D23] flex items-center justify-between gap-4">
                <span className="font-mono-tabular text-xs text-[#4A4742] dark:text-[#B5B1A8]">
                  {work.codeArtifact.filename} · {work.codeArtifact.language}
                </span>
                <button
                  type="button"
                  onClick={() => copyText('code', work.codeArtifact.snippet)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'code' ? t.copied : t.copyCode}</span>
                </button>
              </div>
              <pre className="p-4 sm:p-5 overflow-x-auto font-mono-tabular text-xs sm:text-[13px] leading-relaxed text-[#1D1C1A] dark:text-[#E2DFD7]">
                <code>{work.codeArtifact.snippet}</code>
              </pre>
            </div>
          </section>

          {/* 06. Primary Manuscript & External Records */}
          <section id="sec-artifacts" className="space-y-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {t.sectionArtifacts}
            </h2>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {safePdfUrl && (
                <a
                  href={safePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.openPdf}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              {safePreprintUrl && (
                <a
                  href={safePreprintUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] text-[#141413] dark:text-[#EFECE6] rounded-md hover:border-[#1E3A5F] dark:hover:border-[#7CA6D8] transition-colors whitespace-nowrap"
                >
                  <span>{t.openPreprint}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              <a
                href={`/works/${work.slug}.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] text-[#141413] dark:text-[#EFECE6] rounded-md hover:border-[#1E3A5F] dark:hover:border-[#7CA6D8] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.downloadMd}</span>
              </a>
            </div>
          </section>

          {/* 07. Citation & Machine-Readable Exports */}
          <section id="sec-citations" className="space-y-5">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {t.sectionCitations}
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Citation formats" className="flex flex-wrap items-center gap-1.5">
                {citationTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={citationTab === tab.key}
                    onClick={() => setCitationTab(tab.key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      citationTab === tab.key
                        ? 'bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012]'
                        : 'bg-[#EFECE6] dark:bg-[#17191C] text-[#4A4742] dark:text-[#B5B1A8] hover:text-[#141413] dark:hover:text-[#EFECE6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => copyText('citation', activeCitationText)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline whitespace-nowrap cursor-pointer"
              >
                {copiedKey === 'citation' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'citation' ? t.copied : t.copyCitation}</span>
              </button>
            </div>

            <pre
              data-testid="citation-output"
              className="p-4 sm:p-5 bg-white dark:bg-[#14161A] border border-[#E6E3DC] dark:border-[#26292E] rounded-sm overflow-x-auto font-mono-tabular text-xs leading-relaxed text-[#1D1C1A] dark:text-[#E2DFD7] whitespace-pre-wrap break-words"
            >
              {activeCitationText}
            </pre>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <a
                href={`/works/${work.slug}.bib`}
                download={`${work.slug}.bib`}
                className="inline-flex items-center gap-1.5 font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.downloadBib}</span>
              </a>
              <a
                href={`/works/${work.slug}.ris`}
                download={`${work.slug}.ris`}
                className="inline-flex items-center gap-1.5 font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.downloadRis}</span>
              </a>
              <a
                href={`/works/${work.slug}.csl.json`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.downloadCsl}</span>
              </a>
            </div>
          </section>
        </article>

        {/* Right Sticky Provenance & Table-of-Contents Rail */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-10 border-t lg:border-t-0 lg:border-l border-[#E6E3DC] dark:border-[#26292E] pt-8 lg:pt-0 lg:pl-8">
          {/* Originality & First-Disclosure Provenance Ledger */}
          <section aria-labelledby="provenance-ledger-title" className="space-y-4">
            <h2
              id="provenance-ledger-title"
              className="font-editorial text-xl font-semibold text-[#141413] dark:text-[#EFECE6]"
            >
              {t.provenanceTitle}
            </h2>
            <dl className="divide-y divide-[#E6E3DC] dark:divide-[#26292E] text-xs">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5C5852] dark:text-[#9E9A92]">{t.provenanceAuthor}</dt>
                <dd className="font-medium text-right text-[#141413] dark:text-[#EFECE6]">
                  {work.authors.join(', ')}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5C5852] dark:text-[#9E9A92]">{t.provenanceOrcid}</dt>
                <dd className="font-mono-tabular text-right text-[#141413] dark:text-[#EFECE6]">
                  {work.authorOrcid || profile.orcid}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5C5852] dark:text-[#9E9A92]">{t.provenanceFirstDate}</dt>
                <dd className="font-mono-tabular font-medium text-right text-[#1E3A5F] dark:text-[#7CA6D8]">
                  {work.firstPublicDate}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5C5852] dark:text-[#9E9A92]">{t.provenanceUpdated}</dt>
                <dd className="font-mono-tabular text-right text-[#141413] dark:text-[#EFECE6]">
                  {work.lastUpdatedDate}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#5C5852] dark:text-[#9E9A92]">{t.provenanceVersion}</dt>
                <dd className="font-mono-tabular text-right text-[#141413] dark:text-[#EFECE6]">
                  {work.version} · {work.license}
                </dd>
              </div>
              {(work.doi || work.arxivId) && (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5C5852] dark:text-[#9E9A92]">{t.provenanceDoi}</dt>
                  <dd className="font-mono-tabular text-right text-[#141413] dark:text-[#EFECE6] break-all">
                    {work.doi || `arXiv:${work.arxivId}`}
                  </dd>
                </div>
              )}
              <div className="py-3 space-y-1.5">
                <dt className="text-[#5C5852] dark:text-[#9E9A92]">{t.provenanceHash}</dt>
                <dd className="font-mono-tabular text-[11px] leading-relaxed text-[#4A4742] dark:text-[#B5B1A8] break-all">
                  {work.provenanceHash}
                </dd>
              </div>
            </dl>
          </section>

          {/* Monograph TOC */}
          <nav aria-label="Monograph sections" className="space-y-3 pt-2 border-t border-[#E6E3DC] dark:border-[#26292E]">
            <h2 className="text-xs font-semibold tracking-wide text-[#5C5852] dark:text-[#9E9A92] pt-4">
              {t.tocTitle}
            </h2>
            <ul className="space-y-2 text-xs text-[#4A4742] dark:text-[#B5B1A8]">
              <li><a href="#sec-background" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">{t.sectionBackground}</a></li>
              <li><a href="#sec-results" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">{t.sectionResults}</a></li>
              <li><a href="#sec-formulas" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">{t.sectionFormulas}</a></li>
              <li><a href="#sec-proof" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">{t.sectionProof}</a></li>
              <li><a href="#sec-code" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">{t.sectionCode}</a></li>
              <li><a href="#sec-artifacts" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">{t.sectionArtifacts}</a></li>
              <li><a href="#sec-citations" className="hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]">{t.sectionCitations}</a></li>
            </ul>
          </nav>

          {/* Machine Endpoints for This Work */}
          <section className="space-y-3 pt-4 border-t border-[#E6E3DC] dark:border-[#26292E]">
            <h2 className="text-xs font-semibold tracking-wide text-[#5C5852] dark:text-[#9E9A92]">
              {t.crawlerEndpointsTitle}
            </h2>
            <ul className="space-y-1.5 font-mono-tabular text-xs">
              <li>
                <a href={`/works/${work.slug}.md`} target="_blank" rel="noopener noreferrer" className="text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline">
                  /works/{work.slug}.md
                </a>
              </li>
              <li>
                <a href={`/works/${work.slug}.bib`} target="_blank" rel="noopener noreferrer" className="text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline">
                  /works/{work.slug}.bib
                </a>
              </li>
              <li>
                <a href={`/works/${work.slug}.ris`} target="_blank" rel="noopener noreferrer" className="text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline">
                  /works/{work.slug}.ris
                </a>
              </li>
              <li>
                <a href={`/works/${work.slug}.csl.json`} target="_blank" rel="noopener noreferrer" className="text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline">
                  /works/{work.slug}.csl.json
                </a>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
