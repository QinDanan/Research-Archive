import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedArchive } from '../data/seedArchive.ts';
import {
  computeProvenanceDigest,
  filterAndSortWorks,
  generateAtomFeedXml,
  generateCitations,
  generateHighwireAndDublinCoreMeta,
  generateLlmsFullTxt,
  generateLlmsTxt,
  generateRobotsTxt,
  generateScholarlyArticleJsonLd,
  generateSitemapXml,
  parseDriveFileToWorkDraft,
  runIndexingAndPrivacyAudit,
  sanitizeExternalUrl,
  scanPublicArchiveForPrivacyLeaks,
} from './archiveEngine.ts';
import { sha256Hex } from './sha256.ts';

test('sha256Hex matches FIPS 180-4 standard test vector', () => {
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
});

test('sanitizeExternalUrl allows http/https and blocks javascript/data schemes', () => {
  assert.equal(sanitizeExternalUrl('https://arxiv.org/abs/2609.00001'), 'https://arxiv.org/abs/2609.00001');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalUrl('not-a-url'), '');
});

test('filterAndSortWorks searches bilingual titles, keywords, and equations and sorts accurately', () => {
  const archive = createSeedArchive();

  const zhSearch = filterAndSortWorks(archive.works, {
    query: '薛定谔',
    categorySlug: 'all',
    status: 'all',
    sort: 'date-desc',
    lang: 'zh',
  });
  assert.equal(zhSearch.length, 1);
  assert.equal(zhSearch[0].slug, 'spectral-gap-stability-aperiodic-lattices');

  const leanSearch = filterAndSortWorks(archive.works, {
    query: 'Lean 4',
    categorySlug: 'formal-verification',
    status: 'formalized',
    sort: 'date-desc',
    lang: 'en',
  });
  assert.equal(leanSearch.length, 1);
  assert.equal(leanSearch[0].accessionNumber, 'ACC. 2026.03');

  const ascSorted = filterAndSortWorks(archive.works, {
    query: '',
    categorySlug: 'all',
    status: 'all',
    sort: 'date-asc',
    lang: 'en',
  });
  assert.ok(ascSorted[0].firstPublicDate <= ascSorted[ascSorted.length - 1].firstPublicDate);
});

test('generateCitations outputs valid BibTeX, RIS, CSL-JSON, APA, IEEE, and GB/T 7714', () => {
  const archive = createSeedArchive();
  const work = archive.works[0];
  const bundle = generateCitations(work, archive.profile, 'https://scholar.archive.org');

  assert.match(bundle.bibtex, /@misc\{/);
  assert.match(bundle.bibtex, /Spectral Gap Stability/);
  assert.match(bundle.ris, /TY  - UNPB/);
  assert.match(bundle.ris, /ER  - /);

  const parsedCsl = JSON.parse(bundle.cslJson);
  assert.equal(parsedCsl.title, work.title.en);
  assert.equal(parsedCsl.URL, `https://scholar.archive.org/works/${work.slug}`);
  assert.match(bundle.apa, /2026/);
  assert.match(bundle.gbt7714, /准周期离散薛定谔算子/);
});

test('Google Scholar Highwire Press, Dublin Core, and ScholarlyArticle JSON-LD generation', () => {
  const archive = createSeedArchive();
  const work = archive.works[0];
  const metaHtml = generateHighwireAndDublinCoreMeta(work, archive.profile, 'https://scholar.archive.org', 'en');

  assert.match(metaHtml, /name="citation_title"/);
  assert.match(metaHtml, /name="citation_author"/);
  assert.match(metaHtml, /name="citation_publication_date" content="2026\/09\/18"/);
  assert.match(metaHtml, /name="DC\.title"/);
  assert.match(metaHtml, /rel="alternate" hreflang="zh-Hans"/);
  assert.match(metaHtml, /application\/ld\+json/);

  const jsonLd = generateScholarlyArticleJsonLd(work, archive.profile, 'https://scholar.archive.org', 'en');
  assert.equal(jsonLd['@type'], 'ScholarlyArticle');
  assert.equal(jsonLd.dateCreated, work.firstPublicDate);
});

test('AI discovery endpoints (llms.txt, llms-full.txt, sitemap.xml, robots.txt, feed.xml) are well-formed', () => {
  const archive = createSeedArchive();
  const baseUrl = 'https://scholar.archive.org';

  const llms = generateLlmsTxt(archive, baseUrl);
  assert.match(llms, /llms-full\.txt/);
  assert.match(llms, /spectral-gap-stability-aperiodic-lattices\.md/);

  const llmsFull = generateLlmsFullTxt(archive, baseUrl);
  assert.match(llmsFull, /## Mathematical Formulations \(LaTeX\)/);
  assert.match(llmsFull, /Provenance Digest \(SHA-256\)/);

  const sitemap = generateSitemapXml(archive, baseUrl);
  assert.match(sitemap, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  assert.match(sitemap, /hreflang="zh-Hans"/);

  const robots = generateRobotsTxt(baseUrl);
  assert.match(robots, /User-agent: GPTBot/);
  assert.match(robots, /User-agent: ClaudeBot/);
  assert.match(robots, /User-agent: PerplexityBot/);
  assert.match(robots, /Disallow: \/studio/);

  const feed = generateAtomFeedXml(archive, baseUrl);
  assert.match(feed, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
});

test('privacy leak scanner catches leaked personal emails and verifies clean archive', () => {
  const cleanArchive = createSeedArchive();
  assert.deepEqual(scanPublicArchiveForPrivacyLeaks(cleanArchive), []);

  const audit = runIndexingAndPrivacyAudit(cleanArchive, 'https://scholar.archive.org');
  assert.equal(audit.privacyVerified, true);
  assert.ok(audit.overallScore >= 85);

  const leakyArchive = createSeedArchive();
  leakyArchive.profile.bio.en += ' Contact me privately at secret.user@gmail.com';
  const leaks = scanPublicArchiveForPrivacyLeaks(leakyArchive);
  assert.equal(leaks.length, 1);
});

test('parseDriveFileToWorkDraft extracts title, LaTeX formulas, and deterministic SHA-256 hash', () => {
  const sampleMd = `# New Bounds on Spectral Entropy\n\nWe prove a sharp inequality for discrete spectral entropy on finite graphs with bounded degree.\n\n$$H(\\mu) \\le \\log |V| - \\delta$$\n\nThis work extends classical mixing bounds to non-reversible chains.`;
  const draft = parseDriveFileToWorkDraft({
    fileName: 'spectral_entropy.md',
    content: sampleMd,
    fileId: 'abc123456789',
    webViewLink: 'https://drive.google.com/file/d/abc123456789/view',
    modifiedTime: '2026-11-20T12:00:00Z',
    authorName: 'M. D.',
    authorOrcid: '0009-0000-0000-0000',
    nextAccessionIndex: 7,
    coverImage: '/src/assets/images/exhibit_spectral_lattice_1795935196293.jpg',
    coverAspect: '4:3',
  });

  assert.equal(draft.title.en, 'New Bounds on Spectral Entropy');
  assert.equal(draft.accessionNumber, 'ACC. 2026.07');
  assert.equal(draft.formulas[0].latex, 'H(\\mu) \\le \\log |V| - \\delta');
  assert.equal(draft.provenanceHash, computeProvenanceDigest(draft));
});
