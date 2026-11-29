import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { UI_COPY } from '../lib/i18n.ts';
import type { ArchiveData, AuditReport, Language } from '../types/archive.ts';

interface IndexingObservatoryProps {
  archive: ArchiveData;
  audit: AuditReport | null;
  lang: Language;
  onRefreshAudit: () => Promise<void>;
}

type PreviewTab = 'highwire' | 'jsonld' | 'markdown';

export function IndexingObservatory({ archive, audit, lang, onRefreshAudit }: IndexingObservatoryProps) {
  const [selectedSlug, setSelectedSlug] = useState(archive.works[0]?.slug ?? '');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('highwire');
  const [previewData, setPreviewData] = useState<{ highwireMeta: string; jsonLd: string; markdown: string } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const t = UI_COPY[lang];

  useEffect(() => {
    if (!selectedSlug && archive.works[0]?.slug) {
      setSelectedSlug(archive.works[0].slug);
    }
  }, [archive.works, selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) return;
    let active = true;
    setLoadingPreview(true);
    fetch(`/api/works/${encodeURIComponent(selectedSlug)}/crawler-preview?lang=${lang}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setPreviewData(data);
      })
      .catch(() => {
        if (active) setPreviewData(null);
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSlug, lang]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshAudit();
    } finally {
      setRefreshing(false);
    }
  };

  const platforms = [
    {
      name: 'Google Scholar',
      protocol: 'Highwire Press (citation_*) + Server HTML + PDF Links',
      url: 'https://scholar.google.com/intl/en/scholar/inclusion.html',
      status: lang === 'zh' ? '服务端元标签就绪' : 'SSR Citation Tags Active',
    },
    {
      name: 'Google Search Console',
      protocol: 'Bilingual XML Sitemap (/sitemap.xml) + Schema.org @graph',
      url: 'https://search.google.com/search-console',
      status: lang === 'zh' ? 'Sitemap 与 hreflang 就绪' : 'Sitemap & hreflang Ready',
    },
    {
      name: 'Bing & ChatGPT / Perplexity Search',
      protocol: 'robots.txt Allow (OAI-SearchBot, GPTBot, PerplexityBot, Bingbot)',
      url: 'https://www.bing.com/webmasters',
      status: lang === 'zh' ? '爬虫策略已开放' : 'AI Crawlers Permitted',
    },
    {
      name: 'OpenAlex & Semantic Scholar',
      protocol: 'ORCID + DOI / arXiv Cross-Graph + /api/works.json + CITATION.cff',
      url: 'https://openalex.org/',
      status: lang === 'zh' ? '机器目录接口就绪' : 'Catalog JSON & ORCID Linked',
    },
    {
      name: 'Claude / Gemini / DeepSeek / Grok',
      protocol: '/llms.txt + /llms-full.txt + /works/:slug.md Clean Markdown',
      url: '/llms.txt',
      status: lang === 'zh' ? '全量 Markdown 索引就绪' : 'llms.txt Compendium Active',
    },
    {
      name: 'Zenodo / OSF Priority Archiving',
      protocol: 'Cryptographic SHA-256 First-Disclosure Record + DOI Minting',
      url: 'https://zenodo.org/',
      status: lang === 'zh' ? '首发时间存证就绪' : 'SHA-256 Provenance Active',
    },
  ];

  const statusLabel = (status: 'pass' | 'warn' | 'fail') => {
    if (status === 'pass') return lang === 'zh' ? '通过' : 'Passed';
    if (status === 'warn') return lang === 'zh' ? '建议完善' : 'Action Recommended';
    return lang === 'zh' ? '需修复' : 'Attention Required';
  };

  const activePreviewText =
    previewTab === 'highwire'
      ? previewData?.highwireMeta
      : previewTab === 'jsonld'
        ? previewData?.jsonLd
        : previewData?.markdown;

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 space-y-14">
      {/* Header */}
      <header className="pb-8 border-b border-[#E6E3DC] dark:border-[#26292E] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <p className="text-xs font-medium tracking-[0.14em] text-[#1E3A5F] dark:text-[#7CA6D8]">
            {lang === 'zh' ? '学术搜索引擎与 AI 检索合规体系' : 'Academic & AI Discoverability Architecture'}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold leading-tight text-[#141413] dark:text-[#EFECE6] text-balance">
            {t.indexingTitle}
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">
            {t.indexingSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          {audit && (
            <div className="text-right">
              <div className="text-xs text-[#5C5852] dark:text-[#9E9A92]">
                {lang === 'zh' ? '综合合规评分' : 'Compliance Readiness'}
              </div>
              <div className="font-editorial text-4xl font-semibold tabular-nums text-[#1E3A5F] dark:text-[#7CA6D8]">
                {audit.overallScore}%
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] rounded-md text-[#141413] dark:text-[#EFECE6] hover:border-[#1E3A5F] dark:hover:border-[#7CA6D8] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{lang === 'zh' ? '重新检测' : 'Re-run Audit'}</span>
          </button>
        </div>
      </header>

      {/* Live Compliance Checklist */}
      {audit && (
        <section aria-labelledby="audit-checks-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="audit-checks-heading" className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {lang === 'zh' ? '实时技术规范核验' : 'Live Technical Compliance Verification'}
            </h2>
            <span className="inline-flex items-center gap-2 text-xs text-[#4A4742] dark:text-[#B5B1A8]">
              <ShieldCheck className="w-4 h-4 text-[#1E3A5F] dark:text-[#7CA6D8]" aria-hidden="true" />
              <span>
                {audit.privacyVerified
                  ? lang === 'zh'
                    ? '隐私扫描：未检测到个人敏感信息泄露'
                    : 'Privacy Guard: Zero PII leaks detected'
                  : lang === 'zh'
                    ? '隐私扫描发现警告项'
                    : 'Privacy Guard flagged an issue'}
              </span>
            </span>
          </div>

          <div className="divide-y divide-[#E6E3DC] dark:divide-[#26292E] border-t border-b border-[#E6E3DC] dark:border-[#26292E]">
            {audit.checks.map((item) => (
              <div key={item.id} className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 flex items-start gap-2.5">
                  {item.status === 'pass' && (
                    <CheckCircle2 className="w-4 h-4 text-[#1F6A44] dark:text-[#66C290] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {item.status === 'warn' && (
                    <AlertTriangle className="w-4 h-4 text-[#9A5B13] dark:text-[#E0A75E] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  {item.status === 'fail' && (
                    <XCircle className="w-4 h-4 text-[#9F2A2A] dark:text-[#E57B7B] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div>
                    <h3 className="text-sm font-semibold text-[#141413] dark:text-[#EFECE6]">{item.title[lang]}</h3>
                    <span className="text-xs font-mono-tabular text-[#5C5852] dark:text-[#9E9A92]">
                      {statusLabel(item.status)}
                    </span>
                  </div>
                </div>
                <p className="md:col-span-8 text-sm leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">
                  {item.detail[lang]}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live Crawler Payload Inspector */}
      <section aria-labelledby="crawler-inspector-heading" className="space-y-5">
        <div className="space-y-2">
          <h2 id="crawler-inspector-heading" className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
            {t.crawlerPreviewTitle}
          </h2>
          <p className="text-sm text-[#4A4742] dark:text-[#B5B1A8] max-w-3xl">{t.crawlerPreviewSubtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label htmlFor="crawler-work-select" className="text-xs font-medium text-[#5C5852] dark:text-[#9E9A92] whitespace-nowrap">
              {lang === 'zh' ? '选择查验成果：' : 'Inspect Monograph:'}
            </label>
            <select
              id="crawler-work-select"
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="h-9 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-xs text-[#141413] dark:text-[#EFECE6] max-w-xs sm:max-w-md cursor-pointer"
            >
              {archive.works.map((w) => (
                <option key={w.id} value={w.slug}>
                  {w.accessionNumber} — {w.title[lang]}
                </option>
              ))}
            </select>
          </div>

          <div role="tablist" aria-label="Crawler payload format" className="flex items-center gap-1.5">
            {(
              [
                { id: 'highwire', label: 'Highwire & DC Meta' },
                { id: 'jsonld', label: 'Schema.org JSON-LD' },
                { id: 'markdown', label: 'AI Markdown (.md)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={previewTab === tab.id}
                onClick={() => setPreviewTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  previewTab === tab.id
                    ? 'bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012]'
                    : 'bg-[#EFECE6] dark:bg-[#17191C] text-[#4A4742] dark:text-[#B5B1A8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <pre className="p-5 bg-white dark:bg-[#14161A] border border-[#E6E3DC] dark:border-[#26292E] rounded-sm overflow-x-auto max-h-[420px] font-mono-tabular text-xs leading-relaxed text-[#1D1C1A] dark:text-[#E2DFD7]">
          {loadingPreview ? 'Loading live server crawler payload…' : activePreviewText || 'No payload available.'}
        </pre>
      </section>

      {/* External Academic Platform Integration Checklist */}
      <section aria-labelledby="platform-hub-heading" className="space-y-5">
        <h2 id="platform-hub-heading" className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
          {t.platformHubTitle}
        </h2>
        <div className="overflow-x-auto border-t border-b border-[#E6E3DC] dark:border-[#26292E]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E3DC] dark:border-[#26292E] text-xs text-[#5C5852] dark:text-[#9E9A92]">
                <th className="py-3.5 pr-4 font-medium">{lang === 'zh' ? '平台 / 引擎' : 'Platform / Harvester'}</th>
                <th className="py-3.5 px-4 font-medium">{lang === 'zh' ? '已部署技术协议' : 'Implemented Protocol'}</th>
                <th className="py-3.5 px-4 font-medium">{lang === 'zh' ? '状态' : 'Readiness'}</th>
                <th className="py-3.5 pl-4 font-medium text-right">{lang === 'zh' ? '入口' : 'Reference'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE9E2] dark:divide-[#24272D]">
              {platforms.map((p) => (
                <tr key={p.name}>
                  <td className="py-4 pr-4 font-medium text-[#141413] dark:text-[#EFECE6] whitespace-nowrap">{p.name}</td>
                  <td className="py-4 px-4 text-xs font-mono-tabular text-[#4A4742] dark:text-[#B5B1A8]">{p.protocol}</td>
                  <td className="py-4 px-4 text-xs text-[#1E3A5F] dark:text-[#7CA6D8] whitespace-nowrap">{p.status}</td>
                  <td className="py-4 pl-4 text-right whitespace-nowrap">
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#141413] dark:text-[#EFECE6] hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8] hover:underline"
                    >
                      <span>{lang === 'zh' ? '打开' : 'Open'}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Research Report Strategy Notes (Synced from Drive Folder 2) */}
      <section aria-labelledby="report-notes-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="report-notes-heading" className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
            {t.reportNotesTitle}
          </h2>
          <span className="font-mono-tabular text-xs text-[#5C5852] dark:text-[#9E9A92]">
            {archive.profile.reportSummaryNotes.lastSyncedAt
              ? `Synced ${archive.profile.reportSummaryNotes.lastSyncedAt.slice(0, 10)} · ${archive.profile.reportSummaryNotes.sourceFileName}`
              : `Drive Folder ID: ${archive.profile.driveFolders.reportFolderId}`}
          </span>
        </div>
        <ol className="space-y-3 border-t border-[#E6E3DC] dark:border-[#26292E] pt-5">
          {archive.profile.reportSummaryNotes.excerpts.map((note, idx) => (
            <li key={idx} className="flex gap-4 text-sm leading-relaxed text-[#35332F] dark:text-[#C5C1B8]">
              <span className="font-mono-tabular text-xs text-[#1E3A5F] dark:text-[#7CA6D8] pt-0.5 shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span>{note}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
