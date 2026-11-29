export type Language = 'en' | 'zh';

export type WorkStatus = 'preprint' | 'published' | 'working-paper' | 'formalized';

export type AspectRatioType = '4:3' | '3:4' | '1:1' | '16:9';

export type SortOption = 'date-desc' | 'date-asc' | 'accession' | 'title';

export interface BilingualText {
  en: string;
  zh: string;
}

export interface MathFormula {
  id: string;
  label: BilingualText;
  latex: string;
  explanation: BilingualText;
}

export interface ProofStep {
  id: string;
  title: BilingualText;
  statement: BilingualText;
  detail: BilingualText;
}

export interface CodeArtifact {
  language: string;
  filename: string;
  description: BilingualText;
  repositoryUrl: string;
  snippet: string;
}

export interface AcademicWork {
  id: string;
  slug: string;
  accessionNumber: string;
  title: BilingualText;
  subtitle: BilingualText;
  category: BilingualText;
  categorySlug: string;
  status: WorkStatus;
  authors: string[];
  authorOrcid: string;
  firstPublicDate: string; // YYYY-MM-DD (originality / priority date)
  lastUpdatedDate: string; // YYYY-MM-DD
  version: string;
  license: string;
  coverImage: string;
  coverAspect: AspectRatioType;
  coverCaption: BilingualText;
  keywords: {
    en: string[];
    zh: string[];
  };
  abstract: BilingualText;
  background: BilingualText;
  coreResults: BilingualText[];
  featuredEquationLatex: string;
  formulas: MathFormula[];
  proofSummary: BilingualText;
  proofSteps: ProofStep[];
  codeArtifact: CodeArtifact;
  paperPdfUrl: string;
  preprintUrl: string;
  doi: string;
  arxivId: string;
  venue: BilingualText;
  provenanceHash: string;
  driveFileId?: string;
  driveWebViewLink?: string;
}

export interface ScholarProfile {
  displayName: BilingualText;
  monogram: string;
  roleTitle: BilingualText;
  affiliation: BilingualText;
  bio: BilingualText;
  privacyStatement: BilingualText;
  orcid: string;
  publicContactNote: BilingualText;
  researchDomains: {
    en: string[];
    zh: string[];
  };
  externalProfiles: {
    orcidUrl: string;
    googleScholarUrl: string;
    openAlexUrl: string;
    semanticScholarUrl: string;
    githubUrl: string;
    zenodoUrl: string;
  };
  driveFolders: {
    worksFolderId: string;
    reportFolderId: string;
  };
  reportSummaryNotes: {
    lastSyncedAt: string;
    sourceFileName: string;
    excerpts: string[];
  };
}

export interface ArchiveData {
  schemaVersion: string;
  updatedAt: string;
  profile: ScholarProfile;
  works: AcademicWork[];
}

export interface CitationBundle {
  bibtex: string;
  ris: string;
  cslJson: string;
  apa: string;
  ieee: string;
  gbt7714: string;
}

export interface AuditCheckItem {
  id: string;
  category: 'scholar' | 'ai' | 'bilingual' | 'provenance' | 'privacy';
  title: BilingualText;
  status: 'pass' | 'warn' | 'fail';
  detail: BilingualText;
}

export interface AuditReport {
  generatedAt: string;
  overallScore: number;
  totalChecks: number;
  passedChecks: number;
  privacyVerified: boolean;
  privacyFindings: string[];
  checks: AuditCheckItem[];
  endpoints: {
    path: string;
    label: string;
    purpose: BilingualText;
    contentType: string;
  }[];
}

export interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  size?: string;
  webViewLink?: string;
  parentFolder: 'works' | 'report';
  folderPath?: string;
}
