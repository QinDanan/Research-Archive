import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import config from '../astro.config.mjs';

const assets = 'dist';
const content = 'src/content/works';
const origin = new URL(config.site).origin;
const base = (config.base ?? '').replace(/\/$/, '');
const address = (path) => origin + base + '/' + path;
const revision = process.env.GITHUB_SHA?.slice(0, 12);
const languageHref = (route) => base + '/' + route + (revision ? '?v=' + revision : '');
const load = (path) => readFile(join(assets, path), 'utf8');
const filenames = (await readdir(content)).filter((filename) => filename.endsWith('.json'));
const works = await Promise.all(filenames.map(async (filename) => {
  const work = JSON.parse(await readFile(join(content, filename), 'utf8'));
  assert.equal(filename, work.slug + '.json');
  return work;
}));

assert(works.length);
const sitemap = await load('sitemap.xml');
const robots = await load('robots.txt');
assert(robots.includes('Sitemap: ' + address('sitemap.xml')));
assert.equal((sitemap.match(/<loc>/g) ?? []).length, (works.length + 1) * 2);

for (const prefix of ['', 'zh/']) {
  const homepage = await load(prefix + 'index.html');
  const other = prefix ? '' : 'zh/';
  assert(homepage.includes(`<a href="${languageHref(other)}" hreflang=`));
  assert(homepage.includes('<link rel="canonical" href="' + address(prefix) + '"'));
  for (const work of works) {
    const route = prefix + 'works/' + work.slug + '/';
    const pdf = base + '/works/' + work.slug + '/paper.pdf';
    const page = await load(route + 'index.html');
    assert(page.includes(`<a href="${languageHref(other + 'works/' + work.slug + '/')}" hreflang=`));
    assert(homepage.includes('href="' + base + '/' + route + '"'), `Catalog link missing: ${route}`);
    assert(homepage.includes('src="' + base + '/assets/' + work.cover + '"'));
    assert(page.includes('<link rel="canonical" href="' + address(route) + '"'));
    assert(page.includes('ScholarlyArticle') && page.includes('<h1>'));
    assert(page.includes('href="' + (work.pdf ?? pdf) + '"'));
    assert(sitemap.includes('<loc>' + address(route) + '</loc>'));
    assert(!/name="robots" content="noindex/.test(page));
    await access(join(assets, 'assets', work.cover));

    if (!prefix) {
      assert(page.includes('name="citation_title"'));
      assert.equal((page.match(/name="citation_author"/g) ?? []).length, work.authors.length);
    }
    if (!work.pdf) {
      const bytes = await readFile(join(assets, 'works', work.slug, 'paper.pdf'));
      assert.equal(bytes.subarray(0, 4).toString(), '%PDF');
      assert(bytes.length <= 5_000_000);
      if (!prefix) assert(page.includes('name="citation_pdf_url" content="' + origin + pdf + '"'));
    }
    for (const [platform, url] of Object.entries(work.links)) {
      assert.match(url, /^https:\/\//);
      assert(page.includes('href="' + url + '"'), `Missing ${platform} link in ${route}`);
    }
  }
}
console.log(`Verified ${works.length} research records in two languages.`);
