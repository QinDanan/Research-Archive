export type Language = 'en' | 'zh';
export type Localized = Record<Language, string>;
export type Platform = 'Zenodo' | 'HAL' | 'arXiv' | 'Hexagon' | 'GitHub';

export interface Work {
  slug: string;
  title: Localized;
  cardTitle?: Localized;
  authors: string[];
  date: string;
  field: Localized;
  discipline?: Localized;
  summary: Localized;
  abstract: Localized;
  keywords: string[];
  doi?: string;
  pdf?: string;
  submittedTo?: string;
  links: Partial<Record<Platform, string>>;
  cover: string;
  coverRatio: number;
}

export const languages: Language[] = ['en', 'zh'];
export const platforms: Platform[] = ['Zenodo', 'HAL', 'arXiv', 'Hexagon', 'GitHub'];

export const works = Object.values(
  import.meta.glob<Work>('./content/works/*.json', { eager: true, import: 'default' }),
).sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export const withBase = (path = '') => `${base}/${path}`;
export const pagePath = (language: Language, work?: Work) =>
  withBase(`${language === 'zh' ? 'zh/' : ''}${work ? `works/${work.slug}/` : ''}`);
export const coverPath = (work: Work) => withBase(`assets/${work.cover}`);
export const pdfPath = (work: Work) => work.pdf ?? withBase(`works/${work.slug}/paper.pdf`);
export const absoluteUrl = (path: string, site: URL) => new URL(path, site).href;
export const platformLinks = (work: Work) =>
  platforms.flatMap((platform) => {
    const url = work.links[platform];
    return url ? [{ platform, url }] : [];
  });
export const submissionLabel = (venue: string, language: Language) =>
  language === 'zh' ? `已提交 ${venue}` : `Submitted to ${venue}`;
export const languageTag = (language: Language) => language === 'zh' ? 'zh-Hans' : 'en';

export function formatDate(date: string, language: Language) {
  return new Intl.DateTimeFormat(language === 'en' ? 'en' : 'zh-CN', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'));
}
