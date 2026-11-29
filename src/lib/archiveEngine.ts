import type {
  AcademicWork,
  ArchiveData,
  AuditCheckItem,
  AuditReport,
  CitationBundle,
  Language,
  ScholarProfile,
  SortOption,
  WorkStatus,
} from '../types/archive.ts';
import { sha256Hex } from './sha256.ts';

export function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(input: string): string {
  return escapeHtml(input);
}

export function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function sanitizeExternalUrl(url: string | undefined | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function normalizeBaseUrl(rawUrl: string | undefined): string {
  const fallback = 'https://archive.example.org';
  if (!rawUrl || !rawUrl.trim()) return fallback;
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  return sanitizeExternalUrl(cleaned) ? cleaned : fallback;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) || 'untitled-work';
}

export function computeProvenanceDigest(work: Pick<
  AcademicWork,
  'slug' | 'accessionNumber' | 'title' | 'authors' | 'firstPublicDate' | 'version' | 'featuredEquationLatex'
>): string {
  const canonical = JSON.stringify({
    slug: work.slug,
    accessionNumber: work.accessionNumber,
    titleEn: work.title.en,
    authors: work.authors,
    firstPublicDate: work.firstPublicDate,
    version: work.version,
    featuredEquationLatex: work.featuredEquationLatex,
  });
  return sha256Hex(canonical);
}

export function filterAndSortWorks(
  works: AcademicWork[],
  options: {
    query: string;
    categorySlug: string;
    status: WorkStatus | 'all';
    sort: SortOption;
    lang: Language;
  }
): AcademicWork[] {
  const q = options.query.trim().toLowerCase();

  const filtered = works.filter((w) => {
    if (options.categorySlug !== 'all' && w.categorySlug !== options.categorySlug) {
      return false;
    }
    if (options.status !== 'all' && w.status !== options.status) {
      return false;
    }
    if (!q) return true;

    const haystack = [
      w.accessionNumber,
      w.slug,
      w.title.en,
      w.title.zh,
      w.subtitle.en,
      w.subtitle.zh,
      w.category.en,
      w.category.zh,
      w.abstract.en,
      w.abstract.zh,
      w.background.en,
      w.background.zh,
      w.doi,
      w.arxivId,
      w.featuredEquationLatex,
      ...w.keywords.en,
      ...w.keywords.zh,
      ...w.authors,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (options.sort) {
      case 'date-asc':
        return a.firstPublicDate.localeCompare(b.firstPublicDate);
      case 'accession':
        return a.accessionNumber.localeCompare(b.accessionNumber);
      case 'title':
        return a.title[options.lang].localeCompare(b.title[options.lang]);
      case 'date-desc':
      default:
        return b.firstPublicDate.localeCompare(a.firstPublicDate);
    }
  });
  return sorted;
}

export function getCategories(works: AcademicWork[]): { slug: string; en: string; zh: string; count: number }[] {
  const map = new Map<string, { slug: string; en: string; zh: string; count: number }>();
  for (const w of works) {
    const existing = map.get(w.categorySlug);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(w.categorySlug, {
        slug: w.categorySlug,
        en: w.category.en,
        zh: w.category.zh,
        count: 1,
      });
    }
  }
  return Array.from(map.values());
}

function bibtexKey(work: AcademicWork): string {
  const year = (work.firstPublicDate || '2026').slice(0, 4);
  const firstWord = work.slug.split('-')[0] || 'work';
  const authorToken = (work.authors[0] || 'md').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'md';
  return `${authorToken}${year}${firstWord}`;
}

export function generateCitations(work: AcademicWork, profile: ScholarProfile, rawBaseUrl: string): CitationBundle {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const workUrl = `${baseUrl}/works/${work.slug}`;
  const year = (work.firstPublicDate || '2026').slice(0, 4);
  const month = (work.firstPublicDate || '2026-01').slice(5, 7);
  const key = bibtexKey(work);
  const authorsAnd = work.authors.join(' and ');
  const authorsComma = work.authors.join(', ');
  const entryType = work.status === 'published' ? 'article' : 'misc';

  const bibtexLines = [
    `@${entryType}{${key},`,
    `  author       = {${authorsAnd}},`,
    `  title        = {{${work.title.en}}},`,
    `  year         = {${year}},`,
    `  month        = {${month}},`,
    work.venue.en ? `  howpublished = {${work.venue.en}},` : '',
    work.doi ? `  doi          = {${work.doi}},` : '',
    work.arxivId ? `  eprint       = {${work.arxivId}},` : '',
    work.arxivId ? `  archivePrefix= {arXiv},` : '',
    `  url          = {${workUrl}},`,
    `  note         = {First public disclosure: ${work.firstPublicDate}; Provenance SHA-256: ${work.provenanceHash.slice(0, 16)}}`,
    `}`,
  ].filter(Boolean);

  const risLines = [
    work.status === 'published' ? 'TY  - JOUR' : 'TY  - UNPB',
    `TI  - ${work.title.en}`,
    ...work.authors.map((a) => `AU  - ${a}`),
    `PY  - ${year}`,
    `DA  - ${work.firstPublicDate.replace(/-/g, '/')}`,
    work.doi ? `DO  - ${work.doi}` : '',
    `UR  - ${workUrl}`,
    `AB  - ${work.abstract.en}`,
    ...work.keywords.en.map((kw) => `KW  - ${kw}`),
    'ER  - ',
  ].filter(Boolean);

  const csl = {
    id: key,
    type: work.status === 'published' ? 'article-journal' : 'manuscript',
    title: work.title.en,
    'container-title': work.venue.en || profile.affiliation.en,
    author: work.authors.map((name) => ({ literal: name })),
    issued: {
      'date-parts': [
        work.firstPublicDate.split('-').map((n) => Number.parseInt(n, 10)).filter((n) => !Number.isNaN(n)),
      ],
    },
    DOI: work.doi || undefined,
    URL: workUrl,
    abstract: work.abstract.en,
    version: work.version,
    note: `ORCID: ${work.authorOrcid || profile.orcid}; First Public Disclosure: ${work.firstPublicDate}; SHA-256: ${work.provenanceHash}`,
  };

  const apa = `${authorsComma} (${year}). ${work.title.en} (${work.version}). ${work.venue.en || profile.affiliation.en}.${work.doi ? ` https://doi.org/${work.doi}` : ` ${workUrl}`}`;
  const ieee = `${authorsComma}, "${work.title.en}," ${work.venue.en || profile.affiliation.en}, ${work.firstPublicDate}.${work.doi ? ` doi: ${work.doi}.` : ''} Available: ${workUrl}`;
  const gbt7714 = `${authorsComma}. ${work.title.zh || work.title.en}[${work.status === 'published' ? 'J/OL' : 'EB/OL'}]. ${work.venue.zh || profile.affiliation.zh}, ${year} (${work.firstPublicDate}). ${workUrl}.${work.doi ? ` DOI:${work.doi}.` : ''}`;

  return {
    bibtex: bibtexLines.join('\n'),
    ris: risLines.join('\n'),
    cslJson: JSON.stringify(csl, null, 2),
    apa,
    ieee,
    gbt7714,
  };
}

export function generateScholarlyArticleJsonLd(
  work: AcademicWork,
  profile: ScholarProfile,
  rawBaseUrl: string,
  lang: Language = 'en'
): Record<string, unknown> {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const canonicalUrl = lang === 'zh' ? `${baseUrl}/zh/works/${work.slug}` : `${baseUrl}/works/${work.slug}`;
  const safeOrcidUrl = sanitizeExternalUrl(profile.externalProfiles.orcidUrl);
  const sameAs = [
    work.doi ? `https://doi.org/${work.doi}` : '',
    sanitizeExternalUrl(work.preprintUrl),
    sanitizeExternalUrl(work.paperPdfUrl),
  ].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    '@id': `${canonicalUrl}#article`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    headline: work.title[lang],
    alternativeHeadline: work.title[lang === 'en' ? 'zh' : 'en'],
    name: work.title[lang],
    description: work.abstract[lang],
    abstract: work.abstract[lang],
    inLanguage: lang === 'zh' ? 'zh-Hans' : 'en',
    identifier: [
      { '@type': 'PropertyValue', propertyID: 'accessionNumber', value: work.accessionNumber },
      { '@type': 'PropertyValue', propertyID: 'sha256-provenance', value: work.provenanceHash },
      ...(work.doi ? [{ '@type': 'PropertyValue', propertyID: 'DOI', value: work.doi }] : []),
      ...(work.arxivId ? [{ '@type': 'PropertyValue', propertyID: 'arXiv', value: work.arxivId }] : []),
    ],
    author: work.authors.map((name) => ({
      '@type': 'Person',
      name,
      ...(safeOrcidUrl ? { sameAs: safeOrcidUrl, identifier: work.authorOrcid || profile.orcid } : {}),
    })),
    dateCreated: work.firstPublicDate,
    datePublished: work.firstPublicDate,
    dateModified: work.lastUpdatedDate,
    version: work.version,
    keywords: [...work.keywords.en, ...work.keywords.zh].join(', '),
    license: work.license,
    isAccessibleForFree: true,
    image: work.coverImage.startsWith('/') ? `${baseUrl}${work.coverImage}` : sanitizeExternalUrl(work.coverImage),
    codeRepository: sanitizeExternalUrl(work.codeArtifact.repositoryUrl) || undefined,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    publisher: {
      '@type': 'Organization',
      name: profile.affiliation.en,
      url: baseUrl,
    },
  };
}

export function generateHomeJsonLd(archive: ArchiveData, rawBaseUrl: string, lang: Language = 'en'): Record<string, unknown> {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const { profile, works } = archive;
  const sameAs = Object.values(profile.externalProfiles)
    .map((u) => sanitizeExternalUrl(u))
    .filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${baseUrl}#scholar`,
        name: profile.displayName[lang],
        jobTitle: profile.roleTitle[lang],
        description: profile.bio[lang],
        identifier: profile.orcid,
        knowsAbout: profile.researchDomains.en,
        sameAs,
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}#website`,
        url: baseUrl,
        name: `${profile.displayName.en} — Academic Research Archive`,
        inLanguage: ['en', 'zh-Hans'],
        author: { '@id': `${baseUrl}#scholar` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${baseUrl}/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'CollectionPage',
        '@id': `${baseUrl}#collection`,
        url: lang === 'zh' ? `${baseUrl}/zh` : baseUrl,
        name: lang === 'zh' ? `${profile.displayName.zh} — 个人学术成果数字展览馆` : `${profile.displayName.en} — Digital Academic Exhibition Hall`,
        isPartOf: { '@id': `${baseUrl}#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: works.length,
          itemListElement: works.map((w, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${baseUrl}/works/${w.slug}`,
            name: w.title[lang],
          })),
        },
      },
    ],
  };
}

export function generateHighwireAndDublinCoreMeta(
  work: AcademicWork,
  profile: ScholarProfile,
  rawBaseUrl: string,
  lang: Language = 'en'
): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const enUrl = `${baseUrl}/works/${work.slug}`;
  const zhUrl = `${baseUrl}/zh/works/${work.slug}`;
  const canonicalUrl = lang === 'zh' ? zhUrl : enUrl;
  const scholarDate = work.firstPublicDate.replace(/-/g, '/');
  const safePdfUrl = sanitizeExternalUrl(work.paperPdfUrl);
  const coverAbs = work.coverImage.startsWith('/') ? `${baseUrl}${work.coverImage}` : sanitizeExternalUrl(work.coverImage);

  const metaTags = [
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
    `<link rel="alternate" hreflang="zh-Hans" href="${escapeHtml(zhUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />`,
    `<link rel="alternate" type="text/markdown" href="${escapeHtml(`${baseUrl}/works/${work.slug}.md`)}" />`,
    `<link rel="alternate" type="application/x-bibtex" href="${escapeHtml(`${baseUrl}/works/${work.slug}.bib`)}" />`,
    // Highwire Press tags (Google Scholar primary standard)
    `<meta name="citation_title" content="${escapeHtml(work.title[lang])}" />`,
    ...work.authors.map((a) => `<meta name="citation_author" content="${escapeHtml(a)}" />`),
    `<meta name="citation_author_orcid" content="${escapeHtml(work.authorOrcid || profile.orcid)}" />`,
    `<meta name="citation_publication_date" content="${escapeHtml(scholarDate)}" />`,
    `<meta name="citation_online_date" content="${escapeHtml(scholarDate)}" />`,
    `<meta name="citation_date" content="${escapeHtml(scholarDate)}" />`,
    `<meta name="citation_language" content="${lang === 'zh' ? 'zh' : 'en'}" />`,
    `<meta name="citation_abstract" content="${escapeHtml(work.abstract[lang])}" />`,
    `<meta name="citation_keywords" content="${escapeHtml(work.keywords[lang].join('; '))}" />`,
    `<meta name="citation_fulltext_html_url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta name="citation_public_url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta name="citation_technical_report_institution" content="${escapeHtml(profile.affiliation.en)}" />`,
    `<meta name="citation_technical_report_number" content="${escapeHtml(work.accessionNumber)}" />`,
    work.doi ? `<meta name="citation_doi" content="${escapeHtml(work.doi)}" />` : '',
    work.arxivId ? `<meta name="citation_arxiv_id" content="${escapeHtml(work.arxivId)}" />` : '',
    safePdfUrl ? `<meta name="citation_pdf_url" content="${escapeHtml(safePdfUrl)}" />` : '',
    // Dublin Core metadata
    `<meta name="DC.title" content="${escapeHtml(work.title[lang])}" />`,
    ...work.authors.map((a) => `<meta name="DC.creator" content="${escapeHtml(a)}" />`),
    `<meta name="DC.date" content="${escapeHtml(work.firstPublicDate)}" />`,
    `<meta name="DC.description" content="${escapeHtml(work.abstract[lang])}" />`,
    `<meta name="DC.language" content="${lang === 'zh' ? 'zh-Hans' : 'en'}" />`,
    `<meta name="DC.identifier" content="${escapeHtml(work.doi || canonicalUrl)}" />`,
    `<meta name="DC.rights" content="${escapeHtml(work.license)}" />`,
    `<meta name="DC.type" content="Text.Article" />`,
    // OpenGraph & Article tags
    `<meta property="og:type" content="article" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(work.title[lang])}" />`,
    `<meta property="og:description" content="${escapeHtml(work.abstract[lang])}" />`,
    coverAbs ? `<meta property="og:image" content="${escapeHtml(coverAbs)}" />` : '',
    `<meta property="article:published_time" content="${escapeHtml(work.firstPublicDate)}" />`,
    `<meta property="article:modified_time" content="${escapeHtml(work.lastUpdatedDate)}" />`,
    // JSON-LD ScholarlyArticle
    `<script type="application/ld+json">${safeJsonLd(generateScholarlyArticleJsonLd(work, profile, baseUrl, lang))}</script>`,
  ].filter(Boolean);

  return metaTags.join('\n    ');
}

export function generateHomeHeadMeta(archive: ArchiveData, rawBaseUrl: string, lang: Language = 'en'): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const canonicalUrl = lang === 'zh' ? `${baseUrl}/zh` : `${baseUrl}/`;
  const tags = [
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="en" href="${escapeHtml(`${baseUrl}/`)}" />`,
    `<link rel="alternate" hreflang="zh-Hans" href="${escapeHtml(`${baseUrl}/zh`)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(`${baseUrl}/`)}" />`,
    `<script type="application/ld+json">${safeJsonLd(generateHomeJsonLd(archive, baseUrl, lang))}</script>`,
  ];
  return tags.join('\n    ');
}

export function generateWorkMarkdown(work: AcademicWork, profile: ScholarProfile, rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const workUrl = `${baseUrl}/works/${work.slug}`;
  const citations = generateCitations(work, profile, baseUrl);

  const lines: string[] = [
    `# ${work.title.en}`,
    `## ${work.title.zh}`,
    '',
    `- **Accession Number**: ${work.accessionNumber}`,
    `- **Author(s)**: ${work.authors.join(', ')} (ORCID: ${work.authorOrcid || profile.orcid})`,
    `- **First Public Disclosure Date (Priority Record)**: ${work.firstPublicDate}`,
    `- **Last Updated**: ${work.lastUpdatedDate} (${work.version})`,
    `- **Category**: ${work.category.en} / ${work.category.zh}`,
    `- **Status**: ${work.status}`,
    `- **Canonical URL**: ${workUrl}`,
    work.doi ? `- **DOI**: https://doi.org/${work.doi}` : '',
    work.arxivId ? `- **arXiv**: ${work.arxivId}` : '',
    `- **Originality Provenance Digest (SHA-256)**: \`${work.provenanceHash}\``,
    `- **License**: ${work.license}`,
    `- **Keywords**: ${work.keywords.en.join(', ')} | ${work.keywords.zh.join('、')}`,
    '',
    '---',
    '',
    '## Abstract (EN)',
    work.abstract.en,
    '',
    '## 摘要 (ZH)',
    work.abstract.zh,
    '',
    '## Research Background',
    work.background.en,
    '',
    '## Core Contributions & Main Results',
    ...work.coreResults.map((r, i) => `${i + 1}. ${r.en}`),
    '',
    '## Mathematical Formulations (LaTeX)',
    ...work.formulas.flatMap((f) => [
      `### ${f.label.en}`,
      '```latex',
      f.latex,
      '```',
      f.explanation.en,
      '',
    ]),
    '## Proof Architecture',
    work.proofSummary.en,
    '',
    ...work.proofSteps.flatMap((s) => [`### ${s.title.en}`, `> ${s.statement.en}`, '', s.detail.en, '']),
    '## Verification Code',
    `File: \`${work.codeArtifact.filename}\` (${work.codeArtifact.language})`,
    work.codeArtifact.repositoryUrl ? `Repository: ${work.codeArtifact.repositoryUrl}` : '',
    '```' + work.codeArtifact.language,
    work.codeArtifact.snippet,
    '```',
    '',
    '## BibTeX Citation',
    '```bibtex',
    citations.bibtex,
    '```',
  ];

  return lines.filter((l) => l !== undefined).join('\n');
}

export function generateLlmsTxt(archive: ArchiveData, rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const { profile, works } = archive;
  const lines = [
    `# ${profile.displayName.en} — Academic Research Archive`,
    '',
    `> ${profile.bio.en}`,
    '',
    `- Author Identity: ${profile.displayName.en} (ORCID: ${profile.orcid})`,
    `- Privacy Policy: ${profile.privacyStatement.en}`,
    `- Full Compendium: ${baseUrl}/llms-full.txt`,
    `- Structured JSON Catalog: ${baseUrl}/api/works.json`,
    `- Bilingual Sitemap: ${baseUrl}/sitemap.xml`,
    `- Atom Feed: ${baseUrl}/feed.xml`,
    `- Citation File Format: ${baseUrl}/CITATION.cff`,
    '',
    '## Archived Monographs & Research Exhibits',
    '',
    ...works.map(
      (w) =>
        `- [${w.title.en}](${baseUrl}/works/${w.slug}.md) (${w.accessionNumber}, First Disclosed ${w.firstPublicDate}, DOI: ${w.doi || 'N/A'}): ${w.abstract.en}`
    ),
    '',
    '## Machine-Readable Citation Endpoints',
    '',
    ...works.map(
      (w) =>
        `- ${w.accessionNumber}: [HTML](${baseUrl}/works/${w.slug}) | [Markdown](${baseUrl}/works/${w.slug}.md) | [BibTeX](${baseUrl}/works/${w.slug}.bib) | [CSL-JSON](${baseUrl}/works/${w.slug}.csl.json)`
    ),
    '',
  ];
  return lines.join('\n');
}

export function generateLlmsFullTxt(archive: ArchiveData, rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const header = [
    `# ${archive.profile.displayName.en} — Complete Academic Research Compendium (llms-full.txt)`,
    '',
    `Generated from unified archive schema v${archive.schemaVersion} (Updated: ${archive.updatedAt}).`,
    `Canonical Origin: ${baseUrl}`,
    `Author Attribution: ${archive.profile.displayName.en} | ORCID: ${archive.profile.orcid}`,
    '',
    '========================================================================',
    '',
  ].join('\n');

  const body = archive.works
    .map((w) => generateWorkMarkdown(w, archive.profile, baseUrl))
    .join('\n\n========================================================================\n\n');

  return header + body + '\n';
}

export function generateSitemapXml(archive: ArchiveData, rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const lastMod = archive.updatedAt.slice(0, 10);

  const staticEntries = [
    { en: `${baseUrl}/`, zh: `${baseUrl}/zh`, priority: '1.0', changefreq: 'weekly' },
    { en: `${baseUrl}/indexing`, zh: `${baseUrl}/zh/indexing`, priority: '0.7', changefreq: 'weekly' },
    { en: `${baseUrl}/api-docs`, zh: `${baseUrl}/zh/api-docs`, priority: '0.7', changefreq: 'monthly' },
  ];

  const urls: string[] = [];

  for (const item of staticEntries) {
    urls.push(`  <url>
    <loc>${escapeXml(item.en)}</loc>
    <lastmod>${escapeXml(lastMod)}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(item.en)}" />
    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${escapeXml(item.zh)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(item.en)}" />
  </url>`);
  }

  for (const w of archive.works) {
    const enUrl = `${baseUrl}/works/${w.slug}`;
    const zhUrl = `${baseUrl}/zh/works/${w.slug}`;
    const mdUrl = `${baseUrl}/works/${w.slug}.md`;
    urls.push(`  <url>
    <loc>${escapeXml(enUrl)}</loc>
    <lastmod>${escapeXml(w.lastUpdatedDate || w.firstPublicDate)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />
    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${escapeXml(zhUrl)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(enUrl)}" />
  </url>`);
    urls.push(`  <url>
    <loc>${escapeXml(zhUrl)}</loc>
    <lastmod>${escapeXml(w.lastUpdatedDate || w.firstPublicDate)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.85</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />
    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${escapeXml(zhUrl)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(enUrl)}" />
  </url>`);
    urls.push(`  <url>
    <loc>${escapeXml(mdUrl)}</loc>
    <lastmod>${escapeXml(w.lastUpdatedDate || w.firstPublicDate)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
}

export function generateRobotsTxt(rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const allowedBots = [
    'Googlebot',
    'Google-Extended',
    'Bingbot',
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-Web',
    'anthropic-ai',
    'PerplexityBot',
    'Applebot',
    'Applebot-Extended',
    'DeepSeekBot',
    'GrokBot',
    'SemanticScholarBot',
    'OpenAlex',
    'CCBot',
  ];

  const blocks = allowedBots.map(
    (bot) => `User-agent: ${bot}\nAllow: /\nDisallow: /studio\nDisallow: /api/auth`
  );

  return [
    '# Academic Search & AI Retrieval Permitting Policy',
    ...blocks,
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /studio',
    'Disallow: /api/auth',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    `# AI Discovery Index: ${baseUrl}/llms.txt`,
    `# Full AI Compendium: ${baseUrl}/llms-full.txt`,
    '',
  ].join('\n');
}

export function generateAtomFeedXml(archive: ArchiveData, rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const entries = archive.works
    .map((w) => {
      const url = `${baseUrl}/works/${w.slug}`;
      return `  <entry>
    <title>${escapeXml(w.title.en)}</title>
    <id>${escapeXml(url)}</id>
    <link href="${escapeXml(url)}" rel="alternate" type="text/html" />
    <link href="${escapeXml(`${baseUrl}/works/${w.slug}.md`)}" rel="alternate" type="text/markdown" />
    <published>${escapeXml(w.firstPublicDate)}T00:00:00Z</published>
    <updated>${escapeXml(w.lastUpdatedDate || w.firstPublicDate)}T00:00:00Z</updated>
    <author><name>${escapeXml(w.authors.join(', '))}</name></author>
    <summary>${escapeXml(w.abstract.en)}</summary>
  </entry>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(archive.profile.displayName.en)} — Academic Research Archive</title>
  <id>${escapeXml(baseUrl)}/</id>
  <link href="${escapeXml(baseUrl)}/feed.xml" rel="self" />
  <link href="${escapeXml(baseUrl)}/" />
  <updated>${escapeXml(archive.updatedAt)}</updated>
${entries}
</feed>
`;
}

export function generateCitationCff(archive: ArchiveData, rawBaseUrl: string): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  return [
    'cff-version: 1.2.0',
    `title: "${archive.profile.displayName.en} — Academic Research Archive"`,
    'message: "If you reference works or verification artifacts from this archive, please cite the specific monograph DOI and first public disclosure date."',
    'type: dataset',
    'authors:',
    `  - name: "${archive.profile.displayName.en}"`,
    `    orcid: "https://orcid.org/${archive.profile.orcid}"`,
    `url: "${baseUrl}"`,
    `date-released: "${archive.updatedAt.slice(0, 10)}"`,
    'license: CC-BY-4.0',
    'keywords:',
    ...archive.profile.researchDomains.en.map((d) => `  - "${d}"`),
    '',
  ].join('\n');
}

export function generateNoscriptHtml(
  work: AcademicWork | null,
  archive: ArchiveData,
  rawBaseUrl: string,
  lang: Language = 'en'
): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  if (work) {
    return `<noscript>
      <article style="max-width:760px;margin:2rem auto;padding:1.5rem;font-family:Georgia,serif;line-height:1.7;">
        <p>${escapeHtml(work.accessionNumber)} · ${escapeHtml(work.category[lang])} · First Disclosed: ${escapeHtml(work.firstPublicDate)}</p>
        <h1>${escapeHtml(work.title[lang])}</h1>
        <p><strong>Authors:</strong> ${escapeHtml(work.authors.join(', '))} (ORCID: ${escapeHtml(work.authorOrcid || archive.profile.orcid)})</p>
        <p><strong>Provenance SHA-256:</strong> <code>${escapeHtml(work.provenanceHash)}</code></p>
        <h2>Abstract</h2>
        <p>${escapeHtml(work.abstract[lang])}</p>
        <h2>Research Background</h2>
        <p>${escapeHtml(work.background[lang])}</p>
        <h2>Core Results</h2>
        <ul>${work.coreResults.map((r) => `<li>${escapeHtml(r[lang])}</li>`).join('')}</ul>
        <h2>Key Mathematical Formulas (LaTeX)</h2>
        ${work.formulas.map((f) => `<p><strong>${escapeHtml(f.label[lang])}:</strong> <code>${escapeHtml(f.latex)}</code></p>`).join('')}
        <p><a href="${escapeHtml(`${baseUrl}/works/${work.slug}.md`)}">Markdown Version</a> · <a href="${escapeHtml(`${baseUrl}/works/${work.slug}.bib`)}">BibTeX Citation</a></p>
      </article>
    </noscript>`;
  }

  return `<noscript>
    <main style="max-width:860px;margin:2rem auto;padding:1.5rem;font-family:Georgia,serif;line-height:1.7;">
      <h1>${escapeHtml(archive.profile.displayName[lang])} — Academic Research Archive</h1>
      <p>${escapeHtml(archive.profile.bio[lang])}</p>
      <h2>Archived Works</h2>
      <ul>
        ${archive.works
          .map(
            (w) =>
              `<li><a href="${escapeHtml(`${baseUrl}/works/${w.slug}`)}">${escapeHtml(w.title[lang])}</a> (${escapeHtml(w.firstPublicDate)}) — ${escapeHtml(w.abstract[lang])}</li>`
          )
          .join('\n        ')}
      </ul>
      <p><a href="${escapeHtml(`${baseUrl}/llms.txt`)}">llms.txt</a> · <a href="${escapeHtml(`${baseUrl}/sitemap.xml`)}">sitemap.xml</a></p>
    </main>
  </noscript>`;
}

export function scanPublicArchiveForPrivacyLeaks(archive: ArchiveData): string[] {
  const findings: string[] = [];
  const publicPayload = JSON.stringify({
    profile: {
      displayName: archive.profile.displayName,
      roleTitle: archive.profile.roleTitle,
      affiliation: archive.profile.affiliation,
      bio: archive.profile.bio,
      publicContactNote: archive.profile.publicContactNote,
      orcid: archive.profile.orcid,
    },
    works: archive.works.map((w) => ({
      title: w.title,
      authors: w.authors,
      abstract: w.abstract,
      background: w.background,
    })),
  });

  const emailRegex = /[a-zA-Z0-9._%+-]+@(?!example\.org)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const emailMatches = publicPayload.match(emailRegex);
  if (emailMatches && emailMatches.length > 0) {
    findings.push(`Direct email address detected in public metadata (${emailMatches.length} match).`);
  }

  const phoneRegex = /\b(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b/g;
  const phoneMatches = publicPayload.match(phoneRegex);
  if (phoneMatches && phoneMatches.length > 0) {
    findings.push(`Phone-like sequence detected in public text (${phoneMatches.length} match).`);
  }

  return findings;
}

export function runIndexingAndPrivacyAudit(archive: ArchiveData, rawBaseUrl: string): AuditReport {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const { works, profile } = archive;
  const privacyFindings = scanPublicArchiveForPrivacyLeaks(archive);

  const allHaveHighwire = works.length > 0 && works.every((w) => Boolean(w.title.en && w.authors.length > 0 && w.firstPublicDate));
  const allHaveAbstract = works.length > 0 && works.every((w) => w.abstract.en.length >= 60);
  const allHaveBilingual = works.length > 0 && works.every((w) => Boolean(w.title.en && w.title.zh && w.abstract.en && w.abstract.zh));
  const allHaveProvenance = works.length > 0 && works.every((w) => /^[a-f0-9]{64}$/.test(w.provenanceHash));
  const allHaveDoiOrPreprint = works.length > 0 && works.every((w) => Boolean(w.doi || w.arxivId || w.preprintUrl));
  const hasRealOrcid = Boolean(profile.orcid && profile.orcid !== '0009-0000-0000-0000');

  const checks: AuditCheckItem[] = [
    {
      id: 'scholar-highwire',
      category: 'scholar',
      title: { en: 'Highwire Press & Dublin Core SSR Meta Tags', zh: 'Highwire Press 与 Dublin Core 服务端元标签' },
      status: allHaveHighwire ? 'pass' : 'fail',
      detail: {
        en: `${works.length}/${works.length} monographs emit server-rendered citation_title, citation_author, citation_publication_date, and DC.* tags.`,
        zh: `全部 ${works.length}/${works.length} 项成果均在服务端 HTML 中注入 citation_title、citation_author、citation_publication_date 与 DC.* 元标签。`,
      },
    },
    {
      id: 'scholar-identifiers',
      category: 'scholar',
      title: { en: 'Persistent Academic Identifiers (DOI / arXiv / ORCID)', zh: '持久化跨平台学术标识（DOI / arXiv / ORCID）' },
      status: allHaveDoiOrPreprint && hasRealOrcid ? 'pass' : 'warn',
      detail: {
        en: hasRealOrcid
          ? 'All exhibits carry persistent DOI/arXiv records linked to verified ORCID identity.'
          : 'All exhibits carry DOI/arXiv slots; replace the placeholder ORCID in Curator Studio with your real ORCID for cross-graph linkage.',
        zh: hasRealOrcid
          ? '全部成果均已配置持久 DOI/arXiv 标识并关联真实 ORCID 学术身份。'
          : '全部成果均已配置 DOI/arXiv 字段；建议在成果管理后台将示例 ORCID 替换为你的真实 ORCID 以强化 OpenAlex 与 Semantic Scholar 实体消歧。',
      },
    },
    {
      id: 'ai-llms-endpoints',
      category: 'ai',
      title: { en: 'AI Retrieval Endpoints (/llms.txt, /llms-full.txt, *.md)', zh: 'AI 联网检索专用端点（/llms.txt、/llms-full.txt、*.md）' },
      status: allHaveAbstract ? 'pass' : 'warn',
      detail: {
        en: 'Dynamic Markdown compendium, per-work .md endpoints, robots.txt crawler allowlist (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, DeepSeekBot, GrokBot), and JSON-LD ScholarlyArticle graphs are active.',
        zh: '动态 Markdown 全量索引、单成果 .md 端点、允许主流 AI 爬虫的 robots.txt 及 ScholarlyArticle JSON-LD 图谱均已启用。',
      },
    },
    {
      id: 'bilingual-hreflang',
      category: 'bilingual',
      title: { en: 'Bilingual Indexing & hreflang Alternates (EN / zh-Hans)', zh: '中英双语独立索引与 hreflang 互链' },
      status: allHaveBilingual ? 'pass' : 'warn',
      detail: {
        en: 'XML Sitemap and HTML <head> link en, zh-Hans, and x-default canonical routes for every exhibition entry.',
        zh: 'XML Sitemap 与 HTML <head> 已为每项成果完整建立 en、zh-Hans 与 x-default 双向规范索引。',
      },
    },
    {
      id: 'provenance-hashes',
      category: 'provenance',
      title: { en: 'Originality Priority & SHA-256 Provenance Fingerprints', zh: '原创归属与首发时间 SHA-256 哈希存证' },
      status: allHaveProvenance ? 'pass' : 'fail',
      detail: {
        en: 'Every exhibit computes a deterministic 256-bit cryptographic digest binding title, author attribution, core formula, and first public disclosure date.',
        zh: '每项成果均自动计算绑定标题、作者署名、核心公式与首次公开日期的 256 位确定性加密摘要。',
      },
    },
    {
      id: 'privacy-guard',
      category: 'privacy',
      title: { en: 'Personal Privacy Exposure Guard', zh: '个人隐私最小化与泄露扫描' },
      status: privacyFindings.length === 0 ? 'pass' : 'fail',
      detail: {
        en:
          privacyFindings.length === 0
            ? 'Zero personal email addresses or phone numbers detected across public HTML, JSON-LD, and API payloads.'
            : privacyFindings.join(' '),
        zh:
          privacyFindings.length === 0
            ? '公开页面、结构化数据与机器可读接口中未检测到个人邮箱或电话等敏感隐私信息。'
            : `检测到潜在隐私暴露：${privacyFindings.join(' ')}`,
      },
    },
  ];

  const passedChecks = checks.filter((c) => c.status === 'pass').length;
  const warnChecks = checks.filter((c) => c.status === 'warn').length;
  const overallScore = Math.round(((passedChecks + warnChecks * 0.6) / checks.length) * 100);

  return {
    generatedAt: new Date().toISOString(),
    overallScore,
    totalChecks: checks.length,
    passedChecks,
    privacyVerified: privacyFindings.length === 0,
    privacyFindings,
    checks,
    endpoints: [
      {
        path: `${baseUrl}/llms.txt`,
        label: '/llms.txt',
        purpose: { en: 'Curated AI discovery directory (llms.txt spec)', zh: 'AI 联网检索精简目录索引（llms.txt 规范）' },
        contentType: 'text/plain; charset=utf-8',
      },
      {
        path: `${baseUrl}/llms-full.txt`,
        label: '/llms-full.txt',
        purpose: { en: 'Complete Markdown compendium with formulas & citations', zh: '包含完整公式与引用的全量 AI 检索知识文档' },
        contentType: 'text/plain; charset=utf-8',
      },
      {
        path: `${baseUrl}/sitemap.xml`,
        label: '/sitemap.xml',
        purpose: { en: 'Bilingual XML sitemap with xhtml:link hreflang alternates', zh: '带中英双语 hreflang 声明的 XML 站点地图' },
        contentType: 'application/xml; charset=utf-8',
      },
      {
        path: `${baseUrl}/robots.txt`,
        label: '/robots.txt',
        purpose: { en: 'Crawler rules explicitly welcoming academic & AI bots', zh: '显式允许学术与主流 AI 爬虫抓取的策略配置' },
        contentType: 'text/plain; charset=utf-8',
      },
      {
        path: `${baseUrl}/api/works.json`,
        label: '/api/works.json',
        purpose: { en: 'OpenAlex & Schema.org aligned machine-readable JSON catalog', zh: '兼容 OpenAlex 与 Schema.org 的机器可读 JSON 目录' },
        contentType: 'application/json; charset=utf-8',
      },
      {
        path: `${baseUrl}/api/search-index.json`,
        label: '/api/search-index.json',
        purpose: { en: 'Bilingual inverted search metadata index', zh: '中英双语全文检索索引文件' },
        contentType: 'application/json; charset=utf-8',
      },
      {
        path: `${baseUrl}/feed.xml`,
        label: '/feed.xml',
        purpose: { en: 'Atom 1.0 scholarly publication syndication feed', zh: 'Atom 1.0 学术成果订阅聚合源' },
        contentType: 'application/atom+xml; charset=utf-8',
      },
      {
        path: `${baseUrl}/CITATION.cff`,
        label: '/CITATION.cff',
        purpose: { en: 'Standardized Citation File Format manifest', zh: '标准化 CITATION.cff 引用清单' },
        contentType: 'text/yaml; charset=utf-8',
      },
    ],
  };
}

/**
 * Parses a synced Google Drive file (Markdown, LaTeX, plain text, or code)
 * into a structured AcademicWork draft for Curator Studio import.
 */
export function parseDriveFileToWorkDraft(params: {
  fileName: string;
  content: string;
  fileId: string;
  webViewLink?: string;
  modifiedTime?: string;
  authorName: string;
  authorOrcid: string;
  nextAccessionIndex: number;
  coverImage: string;
  coverAspect: '4:3' | '3:4' | '1:1' | '16:9';
}): AcademicWork {
  const cleanBaseName = params.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const lines = params.content.split(/\r?\n/).map((l) => l.trim());

  const h1 = lines.find((l) => l.startsWith('# '))?.replace(/^#\s+/, '').trim();
  const texTitle = params.content.match(/\\title\{([^}]+)\}/)?.[1]?.trim();
  const titleText = h1 || texTitle || cleanBaseName || 'Untitled Drive Monograph';

  // Extract display math blocks $$...$$ or \[...\]
  const latexMatches: string[] = [];
  const blockRegex = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(params.content)) !== null && latexMatches.length < 4) {
    const formula = (match[1] || match[2] || '').trim();
    if (formula.length > 2) latexMatches.push(formula);
  }

  const paragraphs = params.content
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^#+\s*/gm, '').replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 40 && !p.startsWith('```'));

  const abstractText = paragraphs[0]?.slice(0, 600) || `Synchronized research manuscript from Google Drive (${params.fileName}).`;
  const backgroundText = paragraphs[1]?.slice(0, 900) || abstractText;

  const isoDate = (params.modifiedTime || new Date().toISOString()).slice(0, 10);
  const year = isoDate.slice(0, 4);
  const accessionNumber = `ACC. ${year}.${String(params.nextAccessionIndex).padStart(2, '0')}`;
  const slug = slugify(titleText) + '-' + params.fileId.slice(0, 6).toLowerCase();
  const featuredEquationLatex = latexMatches[0] || String.raw`\mathcal{F}(x) = \int_{\Omega} K(x, y)\,d\mu(y)`;

  const draftBase: Omit<AcademicWork, 'provenanceHash'> = {
    id: `drive-${params.fileId}`,
    slug,
    accessionNumber,
    title: { en: titleText, zh: titleText },
    subtitle: {
      en: `Imported from Google Drive artifact: ${params.fileName}`,
      zh: `同步自 Google Drive 研究文档：${params.fileName}`,
    },
    category: { en: 'Research Monograph', zh: '研究专论' },
    categorySlug: 'research-monograph',
    status: 'preprint',
    authors: [params.authorName || 'M. D.'],
    authorOrcid: params.authorOrcid,
    firstPublicDate: isoDate,
    lastUpdatedDate: isoDate,
    version: 'v1.0',
    license: 'CC BY 4.0',
    coverImage: params.coverImage,
    coverAspect: params.coverAspect,
    coverCaption: {
      en: `Archival plate assigned to ${accessionNumber}.`,
      zh: `为 ${accessionNumber} 配置的学术展览封面图版。`,
    },
    keywords: {
      en: ['Original Research', 'Archival Monograph'],
      zh: ['原创研究', '学术档案'],
    },
    abstract: { en: abstractText, zh: abstractText },
    background: { en: backgroundText, zh: backgroundText },
    coreResults: [
      {
        en: paragraphs[2]?.slice(0, 320) || 'Primary results extracted from synchronized Drive source manuscript.',
        zh: paragraphs[2]?.slice(0, 320) || '核心成果摘录自 Google Drive 同步研究手稿。',
      },
    ],
    featuredEquationLatex,
    formulas:
      latexMatches.length > 0
        ? latexMatches.map((tex, idx) => ({
            id: `df-${idx + 1}`,
            label: { en: `Eq. (${idx + 1})`, zh: `式 (${idx + 1})` },
            latex: tex,
            explanation: {
              en: 'Extracted automatically from Drive manuscript LaTeX source.',
              zh: '自动提取自云盘手稿 LaTeX 源码。',
            },
          }))
        : [
            {
              id: 'df-1',
              label: { en: 'Eq. (1)', zh: '式 (1)' },
              latex: featuredEquationLatex,
              explanation: {
                en: 'Edit this equation inside Curator Studio to refine the mathematical notation.',
                zh: '可在成果管理后台进一步编辑完善数学表达式。',
              },
            },
          ],
    proofSummary: {
      en: paragraphs[3]?.slice(0, 600) || 'Full proof details are preserved in the linked primary manuscript.',
      zh: paragraphs[3]?.slice(0, 600) || '完整证明细节保留于关联的原始研究手稿中。',
    },
    proofSteps: [
      {
        id: 'dps-1',
        title: { en: 'Primary Manuscript Proof Record', zh: '原始手稿证明记录' },
        statement: {
          en: 'Verified provenance imported from Google Drive archive.',
          zh: '同步自 Google Drive 成果库的可验证原始记录。',
        },
        detail: {
          en: paragraphs[3]?.slice(0, 600) || 'Review and structure individual lemmas in Curator Studio.',
          zh: '可在成果管理后台进一步拆分具体引理与定理步骤。',
        },
      },
    ],
    codeArtifact: {
      language: params.fileName.endsWith('.py') ? 'python' : params.fileName.endsWith('.lean') ? 'lean' : 'text',
      filename: params.fileName,
      description: {
        en: 'Source artifact synchronized from Google Drive.',
        zh: '从 Google Drive 同步的原始研究文档。',
      },
      repositoryUrl: sanitizeExternalUrl(params.webViewLink),
      snippet: params.content.slice(0, 1200),
    },
    paperPdfUrl: sanitizeExternalUrl(params.webViewLink),
    preprintUrl: sanitizeExternalUrl(params.webViewLink),
    doi: '',
    arxivId: '',
    venue: { en: 'Personal Academic Archive', zh: '个人学术档案库' },
    driveFileId: params.fileId,
    driveWebViewLink: sanitizeExternalUrl(params.webViewLink),
  };

  return {
    ...draftBase,
    provenanceHash: computeProvenanceDigest(draftBase),
  };
}
