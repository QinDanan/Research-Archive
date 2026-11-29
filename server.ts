import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import { createSeedArchive } from './src/data/seedArchive.ts';
import {
  computeProvenanceDigest,
  escapeHtml,
  generateAtomFeedXml,
  generateCitationCff,
  generateCitations,
  generateHighwireAndDublinCoreMeta,
  generateHomeHeadMeta,
  generateLlmsFullTxt,
  generateLlmsTxt,
  generateNoscriptHtml,
  generateRobotsTxt,
  generateScholarlyArticleJsonLd,
  generateSitemapXml,
  generateWorkMarkdown,
  normalizeBaseUrl,
  runIndexingAndPrivacyAudit,
  sanitizeExternalUrl,
  slugify,
} from './src/lib/archiveEngine.ts';
import type { AcademicWork, ArchiveData, Language, ScholarProfile } from './src/types/archive.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const ARCHIVE_FILE = path.resolve(DATA_DIR, 'archive.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'auth.json');
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral HMAC signing key if SESSION_SECRET is unset (never stored on disk)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const AUTHORIZED_GOOGLE_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

interface StoredAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadArchive(): ArchiveData {
  ensureDataDir();
  if (!fs.existsSync(ARCHIVE_FILE)) {
    const seed = createSeedArchive();
    fs.writeFileSync(ARCHIVE_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(ARCHIVE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as ArchiveData;
    if (!parsed || !Array.isArray(parsed.works) || !parsed.profile) {
      throw new Error('Invalid archive structure');
    }
    return parsed;
  } catch {
    const seed = createSeedArchive();
    fs.writeFileSync(ARCHIVE_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function saveArchive(data: ArchiveData): ArchiveData {
  ensureDataDir();
  const next: ArchiveData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  const tmpFile = `${ARCHIVE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpFile, ARCHIVE_FILE);
  return next;
}

function loadAuthRecord(): StoredAuthRecord | null {
  ensureDataDir();
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as StoredAuthRecord;
    return parsed?.salt && parsed?.hash ? parsed : null;
  } catch {
    return null;
  }
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function issueSessionToken(subject: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const payload = Buffer.from(JSON.stringify({ sub: subject, exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { sub: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!timingSafeHexEqual(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub: string; exp: number };
    if (!decoded?.sub || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function requireCuratorAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Curator authentication required.' });
    return;
  }
  const session = verifySessionToken(match[1].trim());
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

function resolveRequestBaseUrl(req: Request): string {
  if (process.env.APP_URL && sanitizeExternalUrl(process.env.APP_URL)) {
    return normalizeBaseUrl(process.env.APP_URL);
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = forwardedProto || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return normalizeBaseUrl(`${proto}://${host}`);
}

function sanitizeWorkInput(raw: Partial<AcademicWork>, existing?: AcademicWork): AcademicWork {
  const titleEn = String(raw.title?.en ?? existing?.title.en ?? '').trim();
  const titleZh = String(raw.title?.zh ?? existing?.title.zh ?? titleEn).trim();
  if (!titleEn) {
    throw new Error('English title is required.');
  }

  const firstPublicDate = String(raw.firstPublicDate ?? existing?.firstPublicDate ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
  const lastUpdatedDate = String(raw.lastUpdatedDate ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
  const categoryEn = String(raw.category?.en ?? existing?.category.en ?? 'Research Monograph').trim();
  const categoryZh = String(raw.category?.zh ?? existing?.category.zh ?? categoryEn).trim();
  const slug = raw.slug ? slugify(String(raw.slug)) : existing?.slug || slugify(titleEn);
  const coverImageRaw = String(raw.coverImage ?? existing?.coverImage ?? '/src/assets/images/exhibit_spectral_lattice_1795935196293.jpg').trim();
  const safeCoverImage = coverImageRaw.startsWith('/src/assets/images/')
    ? coverImageRaw
    : sanitizeExternalUrl(coverImageRaw) || '/src/assets/images/exhibit_spectral_lattice_1795935196293.jpg';

  const validStatus = ['preprint', 'published', 'working-paper', 'formalized'].includes(String(raw.status))
    ? (raw.status as AcademicWork['status'])
    : existing?.status || 'preprint';

  const validAspect = ['4:3', '3:4', '1:1', '16:9'].includes(String(raw.coverAspect))
    ? (raw.coverAspect as AcademicWork['coverAspect'])
    : existing?.coverAspect || '4:3';

  const base: Omit<AcademicWork, 'provenanceHash'> = {
    id: existing?.id || raw.id || `work-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    accessionNumber: String(raw.accessionNumber ?? existing?.accessionNumber ?? `ACC. ${firstPublicDate.slice(0, 4)}.00`).trim(),
    title: { en: titleEn, zh: titleZh },
    subtitle: {
      en: String(raw.subtitle?.en ?? existing?.subtitle.en ?? '').trim(),
      zh: String(raw.subtitle?.zh ?? existing?.subtitle.zh ?? '').trim(),
    },
    category: { en: categoryEn, zh: categoryZh },
    categorySlug: slugify(categoryEn),
    status: validStatus,
    authors: Array.isArray(raw.authors) && raw.authors.length > 0
      ? raw.authors.map((a) => String(a).trim()).filter(Boolean)
      : existing?.authors || ['M. D.'],
    authorOrcid: String(raw.authorOrcid ?? existing?.authorOrcid ?? '').trim(),
    firstPublicDate,
    lastUpdatedDate,
    version: String(raw.version ?? existing?.version ?? 'v1.0').trim(),
    license: String(raw.license ?? existing?.license ?? 'CC BY 4.0').trim(),
    coverImage: safeCoverImage,
    coverAspect: validAspect,
    coverCaption: {
      en: String(raw.coverCaption?.en ?? existing?.coverCaption.en ?? '').trim(),
      zh: String(raw.coverCaption?.zh ?? existing?.coverCaption.zh ?? '').trim(),
    },
    keywords: {
      en: Array.isArray(raw.keywords?.en) ? raw.keywords.en.map((k) => String(k).trim()).filter(Boolean) : existing?.keywords.en || [],
      zh: Array.isArray(raw.keywords?.zh) ? raw.keywords.zh.map((k) => String(k).trim()).filter(Boolean) : existing?.keywords.zh || [],
    },
    abstract: {
      en: String(raw.abstract?.en ?? existing?.abstract.en ?? '').trim(),
      zh: String(raw.abstract?.zh ?? existing?.abstract.zh ?? '').trim(),
    },
    background: {
      en: String(raw.background?.en ?? existing?.background.en ?? '').trim(),
      zh: String(raw.background?.zh ?? existing?.background.zh ?? '').trim(),
    },
    coreResults: Array.isArray(raw.coreResults)
      ? raw.coreResults
          .map((item) => ({
            en: String(item?.en ?? '').trim(),
            zh: String(item?.zh ?? item?.en ?? '').trim(),
          }))
          .filter((item) => item.en.length > 0)
      : existing?.coreResults || [],
    featuredEquationLatex: String(raw.featuredEquationLatex ?? existing?.featuredEquationLatex ?? '').trim(),
    formulas: Array.isArray(raw.formulas)
      ? raw.formulas
          .map((f, idx) => ({
            id: String(f?.id || `eq-${idx + 1}`),
            label: {
              en: String(f?.label?.en ?? `Eq. (${idx + 1})`).trim(),
              zh: String(f?.label?.zh ?? `式 (${idx + 1})`).trim(),
            },
            latex: String(f?.latex ?? '').trim(),
            explanation: {
              en: String(f?.explanation?.en ?? '').trim(),
              zh: String(f?.explanation?.zh ?? '').trim(),
            },
          }))
          .filter((f) => f.latex.length > 0)
      : existing?.formulas || [],
    proofSummary: {
      en: String(raw.proofSummary?.en ?? existing?.proofSummary.en ?? '').trim(),
      zh: String(raw.proofSummary?.zh ?? existing?.proofSummary.zh ?? '').trim(),
    },
    proofSteps: Array.isArray(raw.proofSteps)
      ? raw.proofSteps.map((s, idx) => ({
          id: String(s?.id || `ps-${idx + 1}`),
          title: { en: String(s?.title?.en ?? '').trim(), zh: String(s?.title?.zh ?? '').trim() },
          statement: { en: String(s?.statement?.en ?? '').trim(), zh: String(s?.statement?.zh ?? '').trim() },
          detail: { en: String(s?.detail?.en ?? '').trim(), zh: String(s?.detail?.zh ?? '').trim() },
        }))
      : existing?.proofSteps || [],
    codeArtifact: {
      language: String(raw.codeArtifact?.language ?? existing?.codeArtifact.language ?? 'python').trim(),
      filename: String(raw.codeArtifact?.filename ?? existing?.codeArtifact.filename ?? 'verify.py').trim(),
      description: {
        en: String(raw.codeArtifact?.description?.en ?? existing?.codeArtifact.description.en ?? '').trim(),
        zh: String(raw.codeArtifact?.description?.zh ?? existing?.codeArtifact.description.zh ?? '').trim(),
      },
      repositoryUrl: sanitizeExternalUrl(raw.codeArtifact?.repositoryUrl ?? existing?.codeArtifact.repositoryUrl),
      snippet: String(raw.codeArtifact?.snippet ?? existing?.codeArtifact.snippet ?? ''),
    },
    paperPdfUrl: sanitizeExternalUrl(raw.paperPdfUrl ?? existing?.paperPdfUrl),
    preprintUrl: sanitizeExternalUrl(raw.preprintUrl ?? existing?.preprintUrl),
    doi: String(raw.doi ?? existing?.doi ?? '').trim(),
    arxivId: String(raw.arxivId ?? existing?.arxivId ?? '').trim(),
    venue: {
      en: String(raw.venue?.en ?? existing?.venue.en ?? 'Personal Academic Archive').trim(),
      zh: String(raw.venue?.zh ?? existing?.venue.zh ?? '个人学术档案库').trim(),
    },
    driveFileId: raw.driveFileId ? String(raw.driveFileId).trim() : existing?.driveFileId,
    driveWebViewLink: sanitizeExternalUrl(raw.driveWebViewLink ?? existing?.driveWebViewLink) || undefined,
  };

  return {
    ...base,
    provenanceHash: computeProvenanceDigest(base),
  };
}

function sanitizeProfileUpdate(raw: Partial<ScholarProfile>, current: ScholarProfile): ScholarProfile {
  return {
    displayName: {
      en: String(raw.displayName?.en ?? current.displayName.en).trim() || current.displayName.en,
      zh: String(raw.displayName?.zh ?? current.displayName.zh).trim() || current.displayName.zh,
    },
    monogram: String(raw.monogram ?? current.monogram).trim().slice(0, 12) || current.monogram,
    roleTitle: {
      en: String(raw.roleTitle?.en ?? current.roleTitle.en).trim(),
      zh: String(raw.roleTitle?.zh ?? current.roleTitle.zh).trim(),
    },
    affiliation: {
      en: String(raw.affiliation?.en ?? current.affiliation.en).trim(),
      zh: String(raw.affiliation?.zh ?? current.affiliation.zh).trim(),
    },
    bio: {
      en: String(raw.bio?.en ?? current.bio.en).trim(),
      zh: String(raw.bio?.zh ?? current.bio.zh).trim(),
    },
    privacyStatement: {
      en: String(raw.privacyStatement?.en ?? current.privacyStatement.en).trim(),
      zh: String(raw.privacyStatement?.zh ?? current.privacyStatement.zh).trim(),
    },
    orcid: String(raw.orcid ?? current.orcid).trim(),
    publicContactNote: {
      en: String(raw.publicContactNote?.en ?? current.publicContactNote.en).trim(),
      zh: String(raw.publicContactNote?.zh ?? current.publicContactNote.zh).trim(),
    },
    researchDomains: {
      en: Array.isArray(raw.researchDomains?.en)
        ? raw.researchDomains.en.map((s) => String(s).trim()).filter(Boolean)
        : current.researchDomains.en,
      zh: Array.isArray(raw.researchDomains?.zh)
        ? raw.researchDomains.zh.map((s) => String(s).trim()).filter(Boolean)
        : current.researchDomains.zh,
    },
    externalProfiles: {
      orcidUrl: sanitizeExternalUrl(raw.externalProfiles?.orcidUrl ?? current.externalProfiles.orcidUrl),
      googleScholarUrl: sanitizeExternalUrl(raw.externalProfiles?.googleScholarUrl ?? current.externalProfiles.googleScholarUrl),
      openAlexUrl: sanitizeExternalUrl(raw.externalProfiles?.openAlexUrl ?? current.externalProfiles.openAlexUrl),
      semanticScholarUrl: sanitizeExternalUrl(raw.externalProfiles?.semanticScholarUrl ?? current.externalProfiles.semanticScholarUrl),
      githubUrl: sanitizeExternalUrl(raw.externalProfiles?.githubUrl ?? current.externalProfiles.githubUrl),
      zenodoUrl: sanitizeExternalUrl(raw.externalProfiles?.zenodoUrl ?? current.externalProfiles.zenodoUrl),
    },
    driveFolders: {
      worksFolderId: String(raw.driveFolders?.worksFolderId ?? current.driveFolders.worksFolderId).trim(),
      reportFolderId: String(raw.driveFolders?.reportFolderId ?? current.driveFolders.reportFolderId).trim(),
    },
    reportSummaryNotes: raw.reportSummaryNotes
      ? {
          lastSyncedAt: String(raw.reportSummaryNotes.lastSyncedAt ?? current.reportSummaryNotes.lastSyncedAt),
          sourceFileName: String(raw.reportSummaryNotes.sourceFileName ?? current.reportSummaryNotes.sourceFileName),
          excerpts: Array.isArray(raw.reportSummaryNotes.excerpts)
            ? raw.reportSummaryNotes.excerpts.map((e) => String(e).trim()).filter(Boolean).slice(0, 20)
            : current.reportSummaryNotes.excerpts,
        }
      : current.reportSummaryNotes,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Ensure archive file exists at startup
  loadArchive();

  // ===========================================================================
  // 1. Academic Crawler, Search Engine & AI Discovery Endpoints (Public Read-Only)
  // ===========================================================================
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain; charset=utf-8').send(generateRobotsTxt(resolveRequestBaseUrl(req)));
  });

  app.get('/sitemap.xml', (req, res) => {
    const archive = loadArchive();
    res.type('application/xml; charset=utf-8').send(generateSitemapXml(archive, resolveRequestBaseUrl(req)));
  });

  app.get('/llms.txt', (req, res) => {
    const archive = loadArchive();
    res.type('text/plain; charset=utf-8').send(generateLlmsTxt(archive, resolveRequestBaseUrl(req)));
  });

  app.get('/llms-full.txt', (req, res) => {
    const archive = loadArchive();
    res.type('text/plain; charset=utf-8').send(generateLlmsFullTxt(archive, resolveRequestBaseUrl(req)));
  });

  app.get('/feed.xml', (req, res) => {
    const archive = loadArchive();
    res.type('application/atom+xml; charset=utf-8').send(generateAtomFeedXml(archive, resolveRequestBaseUrl(req)));
  });

  app.get(['/CITATION.cff', '/citation.cff'], (req, res) => {
    const archive = loadArchive();
    res.type('text/yaml; charset=utf-8').send(generateCitationCff(archive, resolveRequestBaseUrl(req)));
  });

  app.get('/.well-known/ai-archive.json', (req, res) => {
    const archive = loadArchive();
    const baseUrl = resolveRequestBaseUrl(req);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({
      schema: 'https://schema.org',
      type: 'AcademicDigitalArchive',
      author: archive.profile.displayName.en,
      orcid: archive.profile.orcid,
      updatedAt: archive.updatedAt,
      worksCount: archive.works.length,
      endpoints: {
        llmsIndex: `${baseUrl}/llms.txt`,
        llmsFull: `${baseUrl}/llms-full.txt`,
        catalogJson: `${baseUrl}/api/works.json`,
        searchIndex: `${baseUrl}/api/search-index.json`,
        sitemap: `${baseUrl}/sitemap.xml`,
        atomFeed: `${baseUrl}/feed.xml`,
        citationCff: `${baseUrl}/CITATION.cff`,
      },
    });
  });

  // Per-work machine-readable formats (.md, .bib, .ris, .csl.json)
  app.get('/works/:slug.md', (req, res) => {
    const archive = loadArchive();
    const work = archive.works.find((w) => w.slug === req.params.slug);
    if (!work) {
      res.status(404).type('text/plain').send('Monograph not found.');
      return;
    }
    res.type('text/markdown; charset=utf-8').send(generateWorkMarkdown(work, archive.profile, resolveRequestBaseUrl(req)));
  });

  app.get('/works/:slug.bib', (req, res) => {
    const archive = loadArchive();
    const work = archive.works.find((w) => w.slug === req.params.slug);
    if (!work) {
      res.status(404).type('text/plain').send('Monograph not found.');
      return;
    }
    const citations = generateCitations(work, archive.profile, resolveRequestBaseUrl(req));
    res.setHeader('Content-Disposition', `inline; filename="${work.slug}.bib"`);
    res.type('application/x-bibtex; charset=utf-8').send(citations.bibtex + '\n');
  });

  app.get('/works/:slug.ris', (req, res) => {
    const archive = loadArchive();
    const work = archive.works.find((w) => w.slug === req.params.slug);
    if (!work) {
      res.status(404).type('text/plain').send('Monograph not found.');
      return;
    }
    const citations = generateCitations(work, archive.profile, resolveRequestBaseUrl(req));
    res.setHeader('Content-Disposition', `inline; filename="${work.slug}.ris"`);
    res.type('application/x-research-info-systems; charset=utf-8').send(citations.ris + '\n');
  });

  app.get('/works/:slug.csl.json', (req, res) => {
    const archive = loadArchive();
    const work = archive.works.find((w) => w.slug === req.params.slug);
    if (!work) {
      res.status(404).json({ error: 'Monograph not found.' });
      return;
    }
    const citations = generateCitations(work, archive.profile, resolveRequestBaseUrl(req));
    res.type('application/vnd.citationstyles.csl+json; charset=utf-8').send(citations.cslJson + '\n');
  });

  // Public Machine-Readable JSON Catalog & Bilingual Search Index
  app.get('/api/works.json', (req, res) => {
    const archive = loadArchive();
    const baseUrl = resolveRequestBaseUrl(req);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({
      schemaVersion: archive.schemaVersion,
      updatedAt: archive.updatedAt,
      scholar: {
        name: archive.profile.displayName,
        orcid: archive.profile.orcid,
        affiliation: archive.profile.affiliation,
        researchDomains: archive.profile.researchDomains,
        privacyStatement: archive.profile.privacyStatement,
      },
      works: archive.works.map((w) => ({
        ...w,
        canonicalUrl: `${baseUrl}/works/${w.slug}`,
        markdownUrl: `${baseUrl}/works/${w.slug}.md`,
        bibtexUrl: `${baseUrl}/works/${w.slug}.bib`,
        cslJsonUrl: `${baseUrl}/works/${w.slug}.csl.json`,
      })),
    });
  });

  app.get('/api/search-index.json', (req, res) => {
    const archive = loadArchive();
    const baseUrl = resolveRequestBaseUrl(req);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({
      updatedAt: archive.updatedAt,
      count: archive.works.length,
      entries: archive.works.map((w) => ({
        id: w.id,
        slug: w.slug,
        accessionNumber: w.accessionNumber,
        urlEn: `${baseUrl}/works/${w.slug}`,
        urlZh: `${baseUrl}/zh/works/${w.slug}`,
        markdownUrl: `${baseUrl}/works/${w.slug}.md`,
        title: w.title,
        category: w.category,
        status: w.status,
        firstPublicDate: w.firstPublicDate,
        keywords: w.keywords,
        abstract: w.abstract,
        provenanceHash: w.provenanceHash,
      })),
    });
  });

  // ===========================================================================
  // 2. Application Read APIs
  // ===========================================================================
  app.get('/api/archive', (_req, res) => {
    res.json(loadArchive());
  });

  app.get('/api/audit', (req, res) => {
    const archive = loadArchive();
    res.json(runIndexingAndPrivacyAudit(archive, resolveRequestBaseUrl(req)));
  });

  app.get('/api/works/:slug/crawler-preview', (req, res) => {
    const archive = loadArchive();
    const work = archive.works.find((w) => w.slug === req.params.slug);
    if (!work) {
      res.status(404).json({ error: 'Work not found.' });
      return;
    }
    const baseUrl = resolveRequestBaseUrl(req);
    const lang: Language = req.query.lang === 'zh' ? 'zh' : 'en';
    res.json({
      slug: work.slug,
      highwireMeta: generateHighwireAndDublinCoreMeta(work, archive.profile, baseUrl, lang),
      jsonLd: JSON.stringify(generateScholarlyArticleJsonLd(work, archive.profile, baseUrl, lang), null, 2),
      markdown: generateWorkMarkdown(work, archive.profile, baseUrl),
    });
  });

  // ===========================================================================
  // 3. Curator Studio Authentication (No Wildcard CORS, Server-Verified)
  // ===========================================================================
  app.get('/api/auth/status', (req, res) => {
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const stored = loadAuthRecord();
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const session = match ? verifySessionToken(match[1].trim()) : null;

    res.json({
      authenticated: Boolean(session),
      subject: session?.sub ?? null,
      needsFirstRunClaim: !envPasscodeSet && !stored,
      envPasscodeConfigured: envPasscodeSet,
    });
  });

  app.post('/api/auth/claim', (req, res) => {
    if (IS_PROD) { res.status(403).json({ error: 'Set ADMIN_PASSCODE on the server.' }); return; }
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    if (envPasscodeSet || loadAuthRecord()) {
      res.status(409).json({ error: 'Curator passcode is already configured.' });
      return;
    }
    const passcode = String(req.body?.passcode ?? '').trim();
    if (passcode.length < 8) {
      res.status(400).json({ error: 'Passcode must be at least 8 characters long.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscode(passcode, salt);
    ensureDataDir();
    fs.writeFileSync(
      AUTH_FILE,
      JSON.stringify({ salt, hash, claimedAt: new Date().toISOString() }, null, 2),
      'utf8'
    );
    const token = issueSessionToken('curator-passcode');
    res.json({ token, subject: 'curator-passcode' });
  });

  app.post('/api/auth/login', (req, res) => {
    const passcode = String(req.body?.passcode ?? '').trim();
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      const providedBuf = Buffer.from(passcode, 'utf8');
      const expectedBuf = Buffer.from(envPasscode, 'utf8');
      const ok = providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf);
      if (!ok) {
        res.status(401).json({ error: 'Invalid curator passcode.' });
        return;
      }
      res.json({ token: issueSessionToken('curator-env'), subject: 'curator-env' });
      return;
    }

    const stored = loadAuthRecord();
    if (!stored) {
      res.status(409).json({ error: 'No curator passcode claimed yet. Please complete first-run setup.' });
      return;
    }
    const computed = hashPasscode(passcode, stored.salt);
    if (!timingSafeHexEqual(computed, stored.hash)) {
      res.status(401).json({ error: 'Invalid curator passcode.' });
      return;
    }
    res.json({ token: issueSessionToken('curator-passcode'), subject: 'curator-passcode' });
  });

  // Verify Google OAuth access token obtained client-side via Firebase Auth popup
  app.post('/api/auth/google-verify', async (req, res) => {
    const accessToken = String(req.body?.accessToken ?? '').trim();
    if (!accessToken) {
      res.status(400).json({ error: 'Google access token is required.' });
      return;
    }
    try {
      const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!infoRes.ok) {
        res.status(401).json({ error: 'Unable to verify Google account token.' });
        return;
      }
      const userInfo = (await infoRes.json()) as { email?: string; email_verified?: boolean };
      const email = (userInfo.email || '').trim().toLowerCase();
      if (!email || !userInfo.email_verified) {
        res.status(403).json({ error: 'Verified Google email is required.' });
        return;
      }
      if (!AUTHORIZED_GOOGLE_EMAIL || email !== AUTHORIZED_GOOGLE_EMAIL) {
        res.status(403).json({ error: 'This Google account is not authorized to curate this archive.' });
        return;
      }
      const token = issueSessionToken(`google:${email}`);
      res.json({ token, subject: 'google-curator' });
    } catch {
      res.status(502).json({ error: 'Failed to contact Google verification service.' });
    }
  });

  // ===========================================================================
  // 4. Protected Curator CRUD & Automated Sync Endpoints
  // ===========================================================================
  app.post('/api/works', requireCuratorAuth, (req, res) => {
    try {
      const archive = loadArchive();
      const newWork = sanitizeWorkInput(req.body as Partial<AcademicWork>);
      if (archive.works.some((w) => w.slug === newWork.slug)) {
        newWork.slug = `${newWork.slug}-${Date.now().toString(36).slice(-4)}`;
        newWork.provenanceHash = computeProvenanceDigest(newWork);
      }
      archive.works.unshift(newWork);
      const saved = saveArchive(archive);
      res.status(201).json({ work: newWork, archive: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid monograph payload.' });
    }
  });

  app.put('/api/works/:id', requireCuratorAuth, (req, res) => {
    try {
      const archive = loadArchive();
      const idx = archive.works.findIndex((w) => w.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Monograph not found.' });
        return;
      }
      const updated = sanitizeWorkInput(req.body as Partial<AcademicWork>, archive.works[idx]);
      archive.works[idx] = updated;
      const saved = saveArchive(archive);
      res.json({ work: updated, archive: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid monograph update.' });
    }
  });

  app.delete('/api/works/:id', requireCuratorAuth, (req, res) => {
    const archive = loadArchive();
    const before = archive.works.length;
    archive.works = archive.works.filter((w) => w.id !== req.params.id);
    if (archive.works.length === before) {
      res.status(404).json({ error: 'Monograph not found.' });
      return;
    }
    const saved = saveArchive(archive);
    res.json({ deletedId: req.params.id, archive: saved });
  });

  app.put('/api/profile', requireCuratorAuth, (req, res) => {
    const archive = loadArchive();
    archive.profile = sanitizeProfileUpdate(req.body as Partial<ScholarProfile>, archive.profile);
    const saved = saveArchive(archive);
    res.json({ profile: saved.profile, archive: saved });
  });

  app.post('/api/sync/drive-import', requireCuratorAuth, (req, res) => {
    try {
      const archive = loadArchive();
      const mode = req.body?.mode === 'replace' ? 'replace' : 'merge';
      const incomingWorks = Array.isArray(req.body?.works) ? (req.body.works as Partial<AcademicWork>[]) : [];
      const reportNotes = req.body?.reportNotes as ScholarProfile['reportSummaryNotes'] | undefined;

      const sanitizedIncoming = incomingWorks.map((item) => sanitizeWorkInput(item));

      if (mode === 'replace' && sanitizedIncoming.length > 0) {
        archive.works = sanitizedIncoming;
      } else {
        for (const w of sanitizedIncoming) {
          const existingIdx = archive.works.findIndex(
            (existing) => (w.driveFileId && existing.driveFileId === w.driveFileId) || existing.slug === w.slug
          );
          if (existingIdx >= 0) {
            archive.works[existingIdx] = sanitizeWorkInput(w, archive.works[existingIdx]);
          } else {
            archive.works.unshift(w);
          }
        }
      }

      if (reportNotes && Array.isArray(reportNotes.excerpts) && reportNotes.excerpts.length > 0) {
        archive.profile.reportSummaryNotes = {
          lastSyncedAt: new Date().toISOString(),
          sourceFileName: String(reportNotes.sourceFileName || 'Google Drive Research Report').slice(0, 180),
          excerpts: reportNotes.excerpts.map((e) => String(e).trim()).filter(Boolean).slice(0, 20),
        };
      }

      const saved = saveArchive(archive);
      res.json({ importedCount: sanitizedIncoming.length, archive: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Drive import failed.' });
    }
  });

  // ===========================================================================
  // 5. Vite Dev / Production Static Assets + Server-Side Academic Meta Injection
  // ===========================================================================
  let vite: ViteDevServer | null = null;
  const distDir = path.resolve(__dirname, 'dist');

  if (!IS_PROD) {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { index: false }));
  }

  app.use(async (req, res, next) => {
    if (req.method !== 'GET') {
      next();
      return;
    }

    try {
      const urlPath = req.originalUrl.split('?')[0];
      const archive = loadArchive();
      const baseUrl = resolveRequestBaseUrl(req);
      const isZh = urlPath === '/zh' || urlPath.startsWith('/zh/');
      const lang: Language = isZh ? 'zh' : 'en';

      // Match /works/:slug or /zh/works/:slug
      const workMatch = urlPath.match(/^\/(?:zh\/)?works\/([^/]+)$/);
      const matchedWork = workMatch ? archive.works.find((w) => w.slug === decodeURIComponent(workMatch[1])) ?? null : null;

      let templatePath = IS_PROD ? path.resolve(distDir, 'index.html') : path.resolve(__dirname, 'index.html');
      let html = fs.readFileSync(templatePath, 'utf8');

      if (!IS_PROD && vite) {
        html = await vite.transformIndexHtml(req.originalUrl, html);
      }

      // Dynamic page title, description, Highwire Press / Dublin Core / JSON-LD, and <noscript> crawler HTML
      const pageTitle = matchedWork
        ? `${matchedWork.title[lang]} — ${archive.profile.displayName[lang]} Archive`
        : lang === 'zh'
          ? `${archive.profile.displayName.zh} — 个人学术成果数字展览馆`
          : `${archive.profile.displayName.en} — Academic Research Archive`;

      const pageDesc = matchedWork
        ? matchedWork.abstract[lang].slice(0, 180)
        : archive.profile.bio[lang].slice(0, 180);

      const ssrHead = matchedWork
        ? generateHighwireAndDublinCoreMeta(matchedWork, archive.profile, baseUrl, lang)
        : generateHomeHeadMeta(archive, baseUrl, lang);

      const ssrNoscript = generateNoscriptHtml(matchedWork, archive, baseUrl, lang);

      html = html
        .replace(/<html lang="[^"]*">/, `<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}">`)
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(pageTitle)}</title>`)
        .replace(
          /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
          `<meta name="description" content="${escapeHtml(pageDesc)}" />`
        )
        .replace('<!--SSR_HEAD-->', ssrHead)
        .replace('<!--SSR_NOSCRIPT-->', ssrNoscript);

      res.status(workMatch && !matchedWork ? 404 : 200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    } catch (err) {
      if (vite && err instanceof Error) {
        vite.ssrFixStacktrace(err);
      }
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Academic Research Archive server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start archive server:', err);
  process.exit(1);
});
