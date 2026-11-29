import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { UI_COPY } from '../lib/i18n.ts';
import type { Language } from '../types/archive.ts';

interface MachineApiExplorerProps {
  lang: Language;
}

const ENDPOINTS = [
  {
    path: '/llms.txt',
    contentType: 'text/plain',
    en: 'Curated AI discovery directory following the llms.txt specification for ChatGPT, Claude, Gemini, Perplexity, Grok, and DeepSeek.',
    zh: '遵循 llms.txt 规范的 AI 联网检索精简目录，直接指引主流大模型定位本站学术成果。',
  },
  {
    path: '/llms-full.txt',
    contentType: 'text/plain',
    en: 'Complete single-file Markdown research compendium containing all bilingual titles, LaTeX equations, proofs, code snippets, and SHA-256 provenance.',
    zh: '包含全部双语标题、LaTeX 公式、证明摘要、验证代码与 SHA-256 存证哈希的全量 AI 检索文档。',
  },
  {
    path: '/sitemap.xml',
    contentType: 'application/xml',
    en: 'Bilingual XML Sitemap with xhtml:link hreflang alternates (en, zh-Hans, x-default) for Google, Bing, and scholarly harvesters.',
    zh: '内置 en / zh-Hans / x-default 双向 hreflang 声明的 XML 站点地图。',
  },
  {
    path: '/robots.txt',
    contentType: 'text/plain',
    en: 'Explicit Allow policy for Googlebot, Bingbot, GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, DeepSeekBot, and SemanticScholarBot.',
    zh: '显式允许学术引擎与主流 AI 检索爬虫抓取公开成果，并屏蔽后台管理路径。',
  },
  {
    path: '/api/works.json',
    contentType: 'application/json',
    en: 'Structured JSON catalog of all archived monographs with canonical URLs, DOI/arXiv records, and machine-readable citation links.',
    zh: '结构化全量学术成果 JSON 目录，包含规范 URL、DOI/arXiv 标识及引用端点。',
  },
  {
    path: '/api/search-index.json',
    contentType: 'application/json',
    en: 'Bilingual full-text search index designed for external search aggregators and federated academic indexing.',
    zh: '面向外部检索聚合器与双语搜索的中英文全文索引 JSON 接口。',
  },
  {
    path: '/feed.xml',
    contentType: 'application/atom+xml',
    en: 'Atom 1.0 publication feed notifying aggregators whenever a new research monograph or revision is disclosed.',
    zh: 'Atom 1.0 学术发布订阅源，便于外部平台自动监测新成果公开与修订。',
  },
  {
    path: '/CITATION.cff',
    contentType: 'text/yaml',
    en: 'Citation File Format 1.2.0 manifest enabling standardized software and dataset citation harvesting.',
    zh: '符合 CFF 1.2.0 标准的学术引用声明文件。',
  },
  {
    path: '/.well-known/ai-archive.json',
    contentType: 'application/json',
    en: 'Well-known discovery manifest advertising all machine-readable academic endpoints from a single root URI.',
    zh: '标准化 Well-Known 机器发现清单，集中声明全站学术与 AI 接口地址。',
  },
];

export function MachineApiExplorer({ lang }: MachineApiExplorerProps) {
  const [activePath, setActivePath] = useState(ENDPOINTS[0].path);
  const [responseText, setResponseText] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const t = UI_COPY[lang];

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch(activePath)
      .then((res) => res.text())
      .then((txt) => {
        if (mounted) setResponseText(txt);
      })
      .catch(() => {
        if (mounted) setResponseText('Unable to load endpoint preview.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activePath]);

  const handleCopyUrl = async (epPath: string) => {
    const fullUrl = `${window.location.origin}${epPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedPath(epPath);
      window.setTimeout(() => setCopiedPath(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 space-y-10">
      <header className="pb-8 border-b border-[#E6E3DC] dark:border-[#26292E] space-y-3 max-w-3xl">
        <p className="text-xs font-medium tracking-[0.14em] text-[#1E3A5F] dark:text-[#7CA6D8]">
          {lang === 'zh' ? '开放协议与机器可读学术接口' : 'Open Protocols & Machine-Readable Endpoints'}
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold leading-tight text-[#141413] dark:text-[#EFECE6] text-balance">
          {t.apiExplorerTitle}
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">
          {t.apiExplorerSubtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Endpoint Directory */}
        <div className="lg:col-span-5 divide-y divide-[#E6E3DC] dark:divide-[#26292E] border-t border-b border-[#E6E3DC] dark:border-[#26292E]">
          {ENDPOINTS.map((ep) => {
            const selected = ep.path === activePath;
            return (
              <div key={ep.path} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setActivePath(ep.path)}
                    className={`font-mono-tabular text-sm font-medium text-left transition-colors cursor-pointer ${
                      selected
                        ? 'text-[#1E3A5F] dark:text-[#7CA6D8] underline underline-offset-4'
                        : 'text-[#141413] dark:text-[#EFECE6] hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8]'
                    }`}
                  >
                    {ep.path}
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(ep.path)}
                      aria-label={`Copy URL for ${ep.path}`}
                      className="text-xs text-[#5C5852] dark:text-[#9E9A92] hover:text-[#141413] dark:hover:text-[#EFECE6] cursor-pointer"
                    >
                      {copiedPath === ep.path ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <a
                      href={ep.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${ep.path} in new tab`}
                      className="text-xs text-[#5C5852] dark:text-[#9E9A92] hover:text-[#141413] dark:hover:text-[#EFECE6]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#5C5852] dark:text-[#9E9A92]">{ep[lang]}</p>
              </div>
            );
          })}
        </div>

        {/* Live Endpoint Response Preview */}
        <section aria-label="Live endpoint output" className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-mono-tabular text-xs font-medium text-[#1E3A5F] dark:text-[#7CA6D8]">
              GET {activePath}
            </h2>
            <a
              href={activePath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5852] dark:text-[#9E9A92] hover:text-[#141413] dark:hover:text-[#EFECE6]"
            >
              <span>{lang === 'zh' ? '查看原始响应' : 'Open Raw'}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
          <pre className="p-5 bg-white dark:bg-[#14161A] border border-[#E6E3DC] dark:border-[#26292E] rounded-sm overflow-x-auto max-h-[620px] font-mono-tabular text-xs leading-relaxed text-[#1D1C1A] dark:text-[#E2DFD7] whitespace-pre-wrap break-words">
            {loading ? 'Fetching live response…' : responseText}
          </pre>
        </section>
      </div>
    </main>
  );
}
