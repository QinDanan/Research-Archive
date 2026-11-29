import type { APIRoute } from 'astro';
import { absoluteUrl, languages, languageTag, pagePath, works } from '../archive';

const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export const GET: APIRoute = ({ site }) => {
  const pages = [undefined, ...works].flatMap((work) => {
    const urls = Object.fromEntries(languages.map((language) =>
      [language, xml(absoluteUrl(pagePath(language, work), site!))]));
    const alternates = languages.map((language) =>
      `<xhtml:link rel="alternate" hreflang="${languageTag(language)}" href="${urls[language]}" />`);
    alternates.push(`<xhtml:link rel="alternate" hreflang="x-default" href="${urls.en}" />`);
    return languages.map((language) => `  <url>
    <loc>${urls[language]}</loc>
    ${alternates.join('\n    ')}
  </url>`);
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.join('\n')}
</urlset>\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
