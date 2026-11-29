import { useEffect, useState } from 'react';
import {
  CloudDownload,
  Download,
  FolderSync,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react';
import { PRESET_COVERS } from '../data/seedArchive.ts';
import { generateCitations, parseDriveFileToWorkDraft, slugify } from '../lib/archiveEngine.ts';
import {
  getCachedDriveAccessToken,
  initGoogleAuth,
  readDriveFileText,
  scanDriveFolderRecursive,
  signInWithGoogleDrive,
  signOutGoogleDrive,
} from '../lib/googleDriveAuth.ts';
import { formatWorkStatus, UI_COPY } from '../lib/i18n.ts';
import type {
  AcademicWork,
  ArchiveData,
  DriveFileEntry,
  Language,
  ScholarProfile,
  WorkStatus,
} from '../types/archive.ts';

interface CuratorStudioProps {
  archive: ArchiveData;
  lang: Language;
  sessionToken: string | null;
  onSessionChange: (token: string | null) => void;
  onArchiveUpdated: (next: ArchiveData) => void;
  onOpenWork: (slug: string) => void;
}

type StudioTab = 'works' | 'drive' | 'profile' | 'export';

interface WorkFormState {
  id?: string;
  accessionNumber: string;
  titleEn: string;
  titleZh: string;
  subtitleEn: string;
  subtitleZh: string;
  categoryEn: string;
  categoryZh: string;
  status: WorkStatus;
  authorsText: string;
  firstPublicDate: string;
  version: string;
  license: string;
  doi: string;
  arxivId: string;
  paperPdfUrl: string;
  preprintUrl: string;
  repoUrl: string;
  coverImage: string;
  coverAspect: '4:3' | '3:4' | '1:1' | '16:9';
  keywordsEn: string;
  keywordsZh: string;
  abstractEn: string;
  abstractZh: string;
  backgroundEn: string;
  backgroundZh: string;
  coreResultEn: string;
  coreResultZh: string;
  featuredEquationLatex: string;
  proofSummaryEn: string;
  proofSummaryZh: string;
  codeLanguage: string;
  codeFilename: string;
  codeSnippet: string;
}

function workToForm(work?: AcademicWork, nextIndex = 1, defaultAuthor = 'M. D.'): WorkFormState {
  if (!work) {
    const today = new Date().toISOString().slice(0, 10);
    const preset = PRESET_COVERS[(nextIndex - 1) % PRESET_COVERS.length];
    return {
      accessionNumber: `ACC. ${today.slice(0, 4)}.${String(nextIndex).padStart(2, '0')}`,
      titleEn: '',
      titleZh: '',
      subtitleEn: '',
      subtitleZh: '',
      categoryEn: 'Pure Mathematics',
      categoryZh: '纯粹数学',
      status: 'preprint',
      authorsText: defaultAuthor,
      firstPublicDate: today,
      version: 'v1.0',
      license: 'CC BY 4.0',
      doi: '',
      arxivId: '',
      paperPdfUrl: '',
      preprintUrl: '',
      repoUrl: '',
      coverImage: preset.url,
      coverAspect: preset.aspect,
      keywordsEn: '',
      keywordsZh: '',
      abstractEn: '',
      abstractZh: '',
      backgroundEn: '',
      backgroundZh: '',
      coreResultEn: '',
      coreResultZh: '',
      featuredEquationLatex: String.raw`\mathcal{L}(\psi) = \lambda \psi`,
      proofSummaryEn: '',
      proofSummaryZh: '',
      codeLanguage: 'python',
      codeFilename: 'verify.py',
      codeSnippet: '# Verification script\n',
    };
  }
  return {
    id: work.id,
    accessionNumber: work.accessionNumber,
    titleEn: work.title.en,
    titleZh: work.title.zh,
    subtitleEn: work.subtitle.en,
    subtitleZh: work.subtitle.zh,
    categoryEn: work.category.en,
    categoryZh: work.category.zh,
    status: work.status,
    authorsText: work.authors.join(', '),
    firstPublicDate: work.firstPublicDate,
    version: work.version,
    license: work.license,
    doi: work.doi,
    arxivId: work.arxivId,
    paperPdfUrl: work.paperPdfUrl,
    preprintUrl: work.preprintUrl,
    repoUrl: work.codeArtifact.repositoryUrl,
    coverImage: work.coverImage,
    coverAspect: work.coverAspect,
    keywordsEn: work.keywords.en.join(', '),
    keywordsZh: work.keywords.zh.join(', '),
    abstractEn: work.abstract.en,
    abstractZh: work.abstract.zh,
    backgroundEn: work.background.en,
    backgroundZh: work.background.zh,
    coreResultEn: work.coreResults.map((r) => r.en).join('\n'),
    coreResultZh: work.coreResults.map((r) => r.zh).join('\n'),
    featuredEquationLatex: work.featuredEquationLatex,
    proofSummaryEn: work.proofSummary.en,
    proofSummaryZh: work.proofSummary.zh,
    codeLanguage: work.codeArtifact.language,
    codeFilename: work.codeArtifact.filename,
    codeSnippet: work.codeArtifact.snippet,
  };
}

export function CuratorStudio({
  archive,
  lang,
  sessionToken,
  onSessionChange,
  onArchiveUpdated,
  onOpenWork,
}: CuratorStudioProps) {
  const [authStatus, setAuthStatus] = useState<{
    needsFirstRunClaim: boolean;
    envPasscodeConfigured: boolean;
    loaded: boolean;
  }>({ needsFirstRunClaim: false, envPasscodeConfigured: false, loaded: false });

  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Google Drive client state (strictly in-memory token via googleDriveAuth.ts)
  const [driveConnected, setDriveConnected] = useState(() => Boolean(getCachedDriveAccessToken()));
  const [driveFiles, setDriveFiles] = useState<DriveFileEntry[]>([]);
  const [selectedDriveIds, setSelectedDriveIds] = useState<Record<string, boolean>>({});
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveNotice, setDriveNotice] = useState('');

  // Studio navigation & forms
  const [activeTab, setActiveTab] = useState<StudioTab>('works');
  const [editingForm, setEditingForm] = useState<WorkFormState | null>(null);
  const [profileForm, setProfileForm] = useState<ScholarProfile>(archive.profile);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Confirmation modal state (mandatory for destructive / overwrite actions)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const t = UI_COPY[lang];

  useEffect(() => {
    setProfileForm(archive.profile);
  }, [archive.profile]);

  useEffect(() => {
    const unsub = initGoogleAuth(
      () => setDriveConnected(true),
      () => setDriveConnected(false)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    fetch('/api/auth/status', {
      headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        setAuthStatus({
          needsFirstRunClaim: Boolean(data.needsFirstRunClaim),
          envPasscodeConfigured: Boolean(data.envPasscodeConfigured),
          loaded: true,
        });
        if (sessionToken && !data.authenticated) {
          onSessionChange(null);
        }
      })
      .catch(() => {
        setAuthStatus((prev) => ({ ...prev, loaded: true }));
      });
  }, [sessionToken, onSessionChange]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const { accessToken } = await signInWithGoogleDrive();
      setDriveConnected(true);
      const res = await fetch('/api/auth/google-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Google account verification failed.');
      }
      onSessionChange(data.token);
      setActiveTab('drive');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authStatus.needsFirstRunClaim) {
      if (passcode.trim().length < 8) {
        setAuthError(lang === 'zh' ? '管理密码长度至少为 8 位字符。' : 'Curator passcode must be at least 8 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError(lang === 'zh' ? '两次输入的密码不一致。' : 'Passcodes do not match.');
        return;
      }
    } else if (!passcode.trim()) {
      setAuthError(lang === 'zh' ? '请输入管理密码。' : 'Please enter your curator passcode.');
      return;
    }

    setAuthBusy(true);
    try {
      const endpoint = authStatus.needsFirstRunClaim ? '/api/auth/claim' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setPasscode('');
      setConfirmPasscode('');
      setAuthStatus((prev) => ({ ...prev, needsFirstRunClaim: false }));
      onSessionChange(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    onSessionChange(null);
    if (driveConnected) {
      await signOutGoogleDrive().catch(() => {});
      setDriveConnected(false);
    }
    setDriveFiles([]);
  };

  const handleConnectDriveOnly = async () => {
    setDriveNotice('');
    setDriveBusy(true);
    try {
      await signInWithGoogleDrive();
      setDriveConnected(true);
      setDriveNotice(lang === 'zh' ? '已连接 Google Drive，点击下方按钮即可扫描文件夹。' : 'Google Drive connected. Click Scan Folders to list your files.');
    } catch (err) {
      setDriveNotice(err instanceof Error ? err.message : 'Google Drive connection failed.');
    } finally {
      setDriveBusy(false);
    }
  };

  const handleScanDriveFolders = async () => {
    const token = getCachedDriveAccessToken();
    if (!token) {
      setDriveNotice(lang === 'zh' ? '请先使用 Google 账号连接 Google Drive。' : 'Please connect Google Drive first.');
      return;
    }
    setDriveBusy(true);
    setDriveNotice('');
    try {
      const [worksList, reportList] = await Promise.all([
        scanDriveFolderRecursive(profileForm.driveFolders.worksFolderId, 'works', token),
        scanDriveFolderRecursive(profileForm.driveFolders.reportFolderId, 'report', token),
      ]);
      const combined = [...worksList, ...reportList];
      setDriveFiles(combined);
      const initialSelection: Record<string, boolean> = {};
      for (const f of combined) {
        initialSelection[f.id] = true;
      }
      setSelectedDriveIds(initialSelection);
      setDriveNotice(
        lang === 'zh'
          ? `扫描完成：成果目录发现 ${worksList.length} 个文件，调研报告目录发现 ${reportList.length} 个文件。`
          : `Scan complete: ${worksList.length} file(s) in Research Works folder, ${reportList.length} file(s) in Research Report folder.`
      );
    } catch (err) {
      setDriveNotice(err instanceof Error ? err.message : 'Failed to scan Google Drive folders.');
    } finally {
      setDriveBusy(false);
    }
  };

  const requestDriveImport = (mode: 'merge' | 'replace') => {
    const chosen = driveFiles.filter((f) => selectedDriveIds[f.id]);
    if (chosen.length === 0) {
      setDriveNotice(lang === 'zh' ? '请至少勾选一个要同步的云盘文件。' : 'Select at least one Drive file to import.');
      return;
    }

    setConfirmDialog({
      title:
        mode === 'replace'
          ? lang === 'zh'
            ? '确认以 Google Drive 成果替换当前目录？'
            : 'Replace archive catalog with Google Drive files?'
          : lang === 'zh'
            ? '确认从 Google Drive 合并导入所选文件？'
            : 'Import selected Google Drive files into archive?',
      message:
        lang === 'zh'
          ? `即将读取 ${chosen.length} 个云盘文件并自动生成双语学术条目、SHA-256 存证哈希与 AI 索引。此操作仅读取云盘，不会修改 Google Drive 原文件。`
          : `This will read ${chosen.length} selected file(s) from Google Drive (read-only) and ${
              mode === 'replace' ? 'replace' : 'merge into'
            } your site archive, automatically rebuilding SSR metadata, sitemaps, and llms.txt.`,
      confirmLabel: lang === 'zh' ? '确认导入' : 'Confirm Import',
      onConfirm: async () => {
        const token = getCachedDriveAccessToken();
        if (!token || !sessionToken) return;
        setDriveBusy(true);
        try {
          const worksToImport: AcademicWork[] = [];
          const reportExcerpts: string[] = [];
          let reportFileName = '';
          let nextIdx = archive.works.length + 1;

          for (const file of chosen) {
            const content = await readDriveFileText(file, token);
            if (file.parentFolder === 'report') {
              reportFileName = reportFileName ? `${reportFileName}, ${file.name}` : file.name;
              const extractedLines = content
                .split(/\r?\n/)
                .map((l) => l.replace(/^[-*#\d.)\s]+/, '').trim())
                .filter((l) => l.length >= 24 && l.length <= 260)
                .slice(0, 8);
              reportExcerpts.push(...extractedLines);
            } else {
              const cover = PRESET_COVERS[(nextIdx - 1) % PRESET_COVERS.length];
              worksToImport.push(
                parseDriveFileToWorkDraft({
                  fileName: file.name,
                  content,
                  fileId: file.id,
                  webViewLink: file.webViewLink,
                  modifiedTime: file.modifiedTime,
                  authorName: archive.profile.displayName.en,
                  authorOrcid: archive.profile.orcid,
                  nextAccessionIndex: nextIdx++,
                  coverImage: cover.url,
                  coverAspect: cover.aspect,
                })
              );
            }
          }

          const res = await fetch('/api/sync/drive-import', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${sessionToken}`,
            },
            body: JSON.stringify({
              mode,
              works: worksToImport,
              reportNotes:
                reportExcerpts.length > 0
                  ? { sourceFileName: reportFileName, excerpts: reportExcerpts }
                  : undefined,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Import failed.');
          onArchiveUpdated(data.archive);
          setFeedback({
            kind: 'ok',
            text:
              lang === 'zh'
                ? `已成功导入 ${data.importedCount} 项成果并同步调研报告要点，全部学术元数据与 AI 索引已自动刷新。`
                : `Imported ${data.importedCount} monograph(s) and refreshed all SSR metadata, sitemaps, and AI indexes.`,
          });
          setActiveTab('works');
        } catch (err) {
          setDriveNotice(err instanceof Error ? err.message : 'Drive import failed.');
        } finally {
          setDriveBusy(false);
        }
      },
    });
  };

  const handleSaveWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm || !sessionToken) return;
    if (!editingForm.titleEn.trim()) {
      setFeedback({ kind: 'err', text: lang === 'zh' ? '英文标题为必填项。' : 'English title is required.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const resultsEn = editingForm.coreResultEn.split('\n').map((s) => s.trim()).filter(Boolean);
      const resultsZh = editingForm.coreResultZh.split('\n').map((s) => s.trim()).filter(Boolean);
      const coreResults = resultsEn.map((en, i) => ({ en, zh: resultsZh[i] || en }));

      const payload: Partial<AcademicWork> = {
        accessionNumber: editingForm.accessionNumber.trim(),
        slug: editingForm.id ? undefined : slugify(editingForm.titleEn),
        title: { en: editingForm.titleEn.trim(), zh: editingForm.titleZh.trim() || editingForm.titleEn.trim() },
        subtitle: { en: editingForm.subtitleEn.trim(), zh: editingForm.subtitleZh.trim() },
        category: { en: editingForm.categoryEn.trim(), zh: editingForm.categoryZh.trim() || editingForm.categoryEn.trim() },
        status: editingForm.status,
        authors: editingForm.authorsText.split(',').map((s) => s.trim()).filter(Boolean),
        authorOrcid: archive.profile.orcid,
        firstPublicDate: editingForm.firstPublicDate,
        version: editingForm.version.trim() || 'v1.0',
        license: editingForm.license.trim() || 'CC BY 4.0',
        doi: editingForm.doi.trim(),
        arxivId: editingForm.arxivId.trim(),
        paperPdfUrl: editingForm.paperPdfUrl.trim(),
        preprintUrl: editingForm.preprintUrl.trim(),
        coverImage: editingForm.coverImage,
        coverAspect: editingForm.coverAspect,
        coverCaption: {
          en: `Archival exhibition plate for ${editingForm.accessionNumber}.`,
          zh: `${editingForm.accessionNumber} 学术成果视觉封面图版。`,
        },
        keywords: {
          en: editingForm.keywordsEn.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
          zh: editingForm.keywordsZh.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
        },
        abstract: { en: editingForm.abstractEn.trim(), zh: editingForm.abstractZh.trim() || editingForm.abstractEn.trim() },
        background: { en: editingForm.backgroundEn.trim(), zh: editingForm.backgroundZh.trim() || editingForm.backgroundEn.trim() },
        coreResults: coreResults.length > 0 ? coreResults : [{ en: editingForm.abstractEn.trim(), zh: editingForm.abstractZh.trim() || editingForm.abstractEn.trim() }],
        featuredEquationLatex: editingForm.featuredEquationLatex.trim(),
        formulas: editingForm.featuredEquationLatex.trim()
          ? [
              {
                id: 'eq-primary',
                label: { en: 'Eq. (1) — Principal Formulation', zh: '式 (1) — 核心数学表达式' },
                latex: editingForm.featuredEquationLatex.trim(),
                explanation: {
                  en: 'Primary mathematical formulation associated with this research monograph.',
                  zh: '本项学术成果的核心数学表达式。',
                },
              },
            ]
          : [],
        proofSummary: {
          en: editingForm.proofSummaryEn.trim(),
          zh: editingForm.proofSummaryZh.trim() || editingForm.proofSummaryEn.trim(),
        },
        proofSteps: [
          {
            id: 'ps-main',
            title: { en: 'Principal Proof Outline', zh: '主要证明思路' },
            statement: { en: editingForm.proofSummaryEn.trim() || 'See full monograph manuscript.', zh: editingForm.proofSummaryZh.trim() || '详见完整论文手稿。' },
            detail: { en: editingForm.backgroundEn.trim(), zh: editingForm.backgroundZh.trim() || editingForm.backgroundEn.trim() },
          },
        ],
        codeArtifact: {
          language: editingForm.codeLanguage.trim() || 'python',
          filename: editingForm.codeFilename.trim() || 'verify.py',
          description: {
            en: 'Verification and reproducibility script.',
            zh: '成果数值或形式化验证脚本。',
          },
          repositoryUrl: editingForm.repoUrl.trim(),
          snippet: editingForm.codeSnippet,
        },
      };

      const url = editingForm.id ? `/api/works/${encodeURIComponent(editingForm.id)}` : '/api/works';
      const method = editingForm.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save monograph.');

      onArchiveUpdated(data.archive);
      setEditingForm(null);
      setFeedback({
        kind: 'ok',
        text:
          lang === 'zh'
            ? '学术成果已保存，服务端元数据、站点地图与 AI 检索文件已自动同步更新。'
            : 'Monograph saved. SSR academic metadata, sitemap.xml, and llms.txt have been updated automatically.',
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const requestDeleteWork = (work: AcademicWork) => {
    setConfirmDialog({
      title: lang === 'zh' ? '确认删除该学术成果？' : 'Delete archived monograph?',
      message:
        lang === 'zh'
          ? `确定要从数字展览馆中移除「${work.title.zh}」（${work.accessionNumber}）吗？此操作无法撤销。`
          : `Are you sure you want to permanently remove "${work.title.en}" (${work.accessionNumber}) from the archive?`,
      confirmLabel: lang === 'zh' ? '确认删除' : 'Delete Monograph',
      onConfirm: async () => {
        if (!sessionToken) return;
        const res = await fetch(`/api/works/${encodeURIComponent(work.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        const data = await res.json();
        if (!res.ok) {
          setFeedback({ kind: 'err', text: data.error || 'Delete failed.' });
          return;
        }
        onArchiveUpdated(data.archive);
        setFeedback({
          kind: 'ok',
          text: lang === 'zh' ? '已删除该成果并更新全部检索索引。' : 'Monograph removed and search indexes updated.',
        });
      },
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Profile update failed.');
      onArchiveUpdated(data.archive);
      setFeedback({
        kind: 'ok',
        text: lang === 'zh' ? '学术身份与隐私设置已更新。' : 'Scholarly profile and privacy settings saved.',
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setSaving(false);
    }
  };

  const downloadBlob = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ===========================================================================
  // Unauthenticated Gate (Google Sign-In + Server-Verified Passcode / First-Run Claim)
  // ===========================================================================
  if (!sessionToken) {
    return (
      <main className="max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 space-y-10">
        <header className="space-y-3 border-b border-[#E6E3DC] dark:border-[#26292E] pb-8">
          <p className="text-xs font-medium tracking-[0.14em] text-[#1E3A5F] dark:text-[#7CA6D8]">
            {lang === 'zh' ? '受保护的策展与同步控制台' : 'Protected Archive Management'}
          </p>
          <h1 className="font-editorial text-4xl font-semibold text-[#141413] dark:text-[#EFECE6]">
            {t.studioTitle}
          </h1>
          <p className="text-sm leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">{t.studioSubtitle}</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* Primary Option: Sign in with Google (Unlocks Google Drive Folder Sync) */}
          <section className="space-y-4">
            <h2 className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {lang === 'zh' ? '使用 Google 账号登录并同步云盘' : 'Google Account & Drive Sync'}
            </h2>
            <p className="text-xs leading-relaxed text-[#5C5852] dark:text-[#9E9A92]">
              {lang === 'zh'
                ? '授权只读访问你的 Google Drive 成果与调研报告文件夹，在本地内存中安全读取并一键导入。'
                : 'Sign in with your authorized Google account to directly scan and import manuscripts from your configured Google Drive folders (read-only).'}
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              className="gsi-material-button w-full"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>{lang === 'zh' ? '使用 Google 账号登录' : 'Sign in with Google'}</span>
            </button>
          </section>

          {/* Secondary Option: Server-Side Curator Passcode (or First-Run Claim) */}
          <section className="space-y-4 md:border-l md:border-[#E6E3DC] md:dark:border-[#26292E] md:pl-8">
            <h2 className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {authStatus.needsFirstRunClaim
                ? lang === 'zh'
                  ? '首次初始化策展密码'
                  : 'First-Run Curator Setup'
                : lang === 'zh'
                  ? '策展管理密码登录'
                  : 'Curator Passcode Sign-In'}
            </h2>
            <p className="text-xs leading-relaxed text-[#5C5852] dark:text-[#9E9A92]">
              {authStatus.needsFirstRunClaim
                ? lang === 'zh'
                  ? '检测到尚未设置管理密码，请设置至少 8 位密码（服务端加盐哈希存储）以锁定管理后台。'
                  : 'Set an initial curator password (minimum 8 characters, salted scrypt hash on server) to claim studio access.'
                : lang === 'zh'
                  ? '输入策展管理密码以新增、编辑成果或导出全站学术档案。'
                  : 'Enter your server-verified curator passcode to manage monographs and metadata.'}
            </p>

            <form onSubmit={handlePasscodeSubmit} className="space-y-3">
              <div>
                <label htmlFor="curator-passcode" className="block text-xs font-medium text-[#4A4742] dark:text-[#B5B1A8] mb-1">
                  {lang === 'zh' ? '管理密码' : 'Curator Passcode'}
                </label>
                <input
                  id="curator-passcode"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm text-[#141413] dark:text-[#EFECE6]"
                />
              </div>

              {authStatus.needsFirstRunClaim && (
                <div>
                  <label htmlFor="curator-passcode-confirm" className="block text-xs font-medium text-[#4A4742] dark:text-[#B5B1A8] mb-1">
                    {lang === 'zh' ? '确认管理密码' : 'Confirm Passcode'}
                  </label>
                  <input
                    id="curator-passcode-confirm"
                    type="password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm text-[#141413] dark:text-[#EFECE6]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy || !authStatus.loaded}
                className="w-full h-10 px-4 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {authStatus.needsFirstRunClaim
                  ? lang === 'zh'
                    ? '设置密码并进入后台'
                    : 'Claim Studio & Enter'
                  : lang === 'zh'
                    ? '进入策展后台'
                    : 'Unlock Curator Studio'}
              </button>
            </form>
          </section>
        </div>

        {authError && (
          <p role="alert" className="text-xs font-medium text-[#9F2A2A] dark:text-[#E57B7B]">
            {authError}
          </p>
        )}
      </main>
    );
  }

  // ===========================================================================
  // Authenticated Curator Studio Workspace
  // ===========================================================================
  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 space-y-8">
      <header className="pb-6 border-b border-[#E6E3DC] dark:border-[#26292E] flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-[0.14em] text-[#1E3A5F] dark:text-[#7CA6D8]">
            {lang === 'zh' ? '统一成果数据管理架构' : 'Unified Academic Archive Console'}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141413] dark:text-[#EFECE6]">
            {t.studioTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] rounded-md text-[#4A4742] dark:text-[#B5B1A8] hover:text-[#141413] dark:hover:text-[#EFECE6] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{lang === 'zh' ? '退出登录' : 'Sign Out'}</span>
        </button>
      </header>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 text-xs border rounded-sm ${
            feedback.kind === 'ok'
              ? 'bg-[#EEF5F0] dark:bg-[#14231B] border-[#B6D6C1] dark:border-[#284D38] text-[#1C5537] dark:text-[#86D3A7]'
              : 'bg-[#FBEFEF] dark:bg-[#271516] border-[#E4B8B8] dark:border-[#59292B] text-[#8F2424] dark:text-[#EE9494]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Studio Tabs */}
      <div role="tablist" aria-label="Curator studio sections" className="flex flex-wrap items-center gap-2 border-b border-[#E6E3DC] dark:border-[#26292E] pb-4">
        {(
          [
            { id: 'works', label: lang === 'zh' ? `学术成果管理 (${archive.works.length})` : `Monographs (${archive.works.length})` },
            { id: 'drive', label: lang === 'zh' ? 'Google Drive 云盘同步' : 'Google Drive Sync' },
            { id: 'profile', label: lang === 'zh' ? '学术身份与隐私配置' : 'Scholar Identity & Privacy' },
            { id: 'export', label: lang === 'zh' ? '数据导出与备份' : 'Export & Backup' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setEditingForm(null);
            }}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012]'
                : 'bg-[#EFECE6] dark:bg-[#17191C] text-[#4A4742] dark:text-[#B5B1A8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Monographs CRUD */}
      {activeTab === 'works' && !editingForm && (
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#4A4742] dark:text-[#B5B1A8]">
              {lang === 'zh'
                ? '新增或修订成果后，系统会自动重算 SHA-256 存证哈希，并同步更新静态 HTML 元标签、Sitemap 与 AI 索引。'
                : 'Creating or updating a monograph automatically recalculates its SHA-256 provenance digest and refreshes SSR metadata, sitemaps, and AI endpoints.'}
            </p>
            <button
              type="button"
              onClick={() => setEditingForm(workToForm(undefined, archive.works.length + 1, archive.profile.displayName.en))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'zh' ? '新增学术成果' : 'New Monograph'}</span>
            </button>
          </div>

          <div className="divide-y divide-[#E6E3DC] dark:divide-[#26292E] border-t border-b border-[#E6E3DC] dark:border-[#26292E]">
            {archive.works.map((work) => (
              <div key={work.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C5852] dark:text-[#9E9A92]">
                    <span className="font-mono-tabular text-[#1E3A5F] dark:text-[#7CA6D8]">{work.accessionNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{work.category[lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatWorkStatus(work.status, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{work.firstPublicDate}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenWork(work.slug)}
                    className="font-editorial text-xl font-semibold text-left text-[#141413] dark:text-[#EFECE6] hover:text-[#1E3A5F] dark:hover:text-[#7CA6D8] cursor-pointer"
                  >
                    {work.title[lang]}
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingForm(workToForm(work))}
                    aria-label={`Edit ${work.title.en}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] rounded-md text-[#141413] dark:text-[#EFECE6] hover:border-[#1E3A5F] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'zh' ? '编辑' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDeleteWork(work)}
                    aria-label={`Delete ${work.title.en}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2C2C2] dark:border-[#4D2A2C] rounded-md text-[#9F2A2A] dark:text-[#E57B7B] hover:bg-[#FBEFEF] dark:hover:bg-[#271516] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'zh' ? '删除' : 'Delete'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Monograph Create / Edit Form */}
      {activeTab === 'works' && editingForm && (
        <form onSubmit={handleSaveWork} className="space-y-6 max-w-4xl">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {editingForm.id
                ? lang === 'zh'
                  ? '编辑学术成果'
                  : 'Edit Monograph'
                : lang === 'zh'
                  ? '录入新学术成果'
                  : 'Add New Monograph'}
            </h2>
            <button
              type="button"
              onClick={() => setEditingForm(null)}
              className="text-xs font-medium text-[#5C5852] dark:text-[#9E9A92] hover:underline cursor-pointer"
            >
              {lang === 'zh' ? '取消返回' : 'Cancel'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="f-title-en" className="block text-xs font-medium mb-1">English Title *</label>
              <input
                id="f-title-en"
                required
                value={editingForm.titleEn}
                onChange={(e) => setEditingForm({ ...editingForm, titleEn: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="f-title-zh" className="block text-xs font-medium mb-1">中文标题</label>
              <input
                id="f-title-zh"
                value={editingForm.titleZh}
                onChange={(e) => setEditingForm({ ...editingForm, titleZh: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="f-cat-en" className="block text-xs font-medium mb-1">Discipline (EN)</label>
              <input
                id="f-cat-en"
                value={editingForm.categoryEn}
                onChange={(e) => setEditingForm({ ...editingForm, categoryEn: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="f-cat-zh" className="block text-xs font-medium mb-1">学科分类 (ZH)</label>
              <input
                id="f-cat-zh"
                value={editingForm.categoryZh}
                onChange={(e) => setEditingForm({ ...editingForm, categoryZh: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="f-acc" className="block text-xs font-medium mb-1">Accession Number</label>
              <input
                id="f-acc"
                value={editingForm.accessionNumber}
                onChange={(e) => setEditingForm({ ...editingForm, accessionNumber: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="f-date" className="block text-xs font-medium mb-1">First Public Disclosure Date</label>
              <input
                id="f-date"
                type="date"
                value={editingForm.firstPublicDate}
                onChange={(e) => setEditingForm({ ...editingForm, firstPublicDate: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="f-status" className="block text-xs font-medium mb-1">Publication Stage</label>
              <select
                id="f-status"
                value={editingForm.status}
                onChange={(e) => setEditingForm({ ...editingForm, status: e.target.value as WorkStatus })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              >
                <option value="preprint">Preprint</option>
                <option value="published">Published</option>
                <option value="formalized">Formally Verified</option>
                <option value="working-paper">Working Paper</option>
              </select>
            </div>
            <div>
              <label htmlFor="f-cover" className="block text-xs font-medium mb-1">Archival Cover Plate</label>
              <select
                id="f-cover"
                value={editingForm.coverImage}
                onChange={(e) => {
                  const found = PRESET_COVERS.find((c) => c.url === e.target.value);
                  setEditingForm({
                    ...editingForm,
                    coverImage: e.target.value,
                    coverAspect: found?.aspect ?? editingForm.coverAspect,
                  });
                }}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              >
                {PRESET_COVERS.map((c) => (
                  <option key={c.url} value={c.url}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-doi" className="block text-xs font-medium mb-1">DOI (Optional)</label>
              <input
                id="f-doi"
                value={editingForm.doi}
                onChange={(e) => setEditingForm({ ...editingForm, doi: e.target.value })}
                placeholder="10.5281/zenodo.xxxxxxx"
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="f-pdf" className="block text-xs font-medium mb-1">Paper / PDF URL (https://)</label>
              <input
                id="f-pdf"
                value={editingForm.paperPdfUrl}
                onChange={(e) => setEditingForm({ ...editingForm, paperPdfUrl: e.target.value })}
                placeholder="https://zenodo.org/records/..."
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="f-abs-en" className="block text-xs font-medium mb-1">Abstract (EN)</label>
              <textarea
                id="f-abs-en"
                rows={4}
                value={editingForm.abstractEn}
                onChange={(e) => setEditingForm({ ...editingForm, abstractEn: e.target.value })}
                className="w-full p-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="f-abs-zh" className="block text-xs font-medium mb-1">摘要 (ZH)</label>
              <textarea
                id="f-abs-zh"
                rows={4}
                value={editingForm.abstractZh}
                onChange={(e) => setEditingForm({ ...editingForm, abstractZh: e.target.value })}
                className="w-full p-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="f-bg-en" className="block text-xs font-medium mb-1">Research Background (EN)</label>
              <textarea
                id="f-bg-en"
                rows={3}
                value={editingForm.backgroundEn}
                onChange={(e) => setEditingForm({ ...editingForm, backgroundEn: e.target.value })}
                className="w-full p-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="f-bg-zh" className="block text-xs font-medium mb-1">研究背景 (ZH)</label>
              <textarea
                id="f-bg-zh"
                rows={3}
                value={editingForm.backgroundZh}
                onChange={(e) => setEditingForm({ ...editingForm, backgroundZh: e.target.value })}
                className="w-full p-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="f-latex" className="block text-xs font-medium mb-1">Principal Mathematical Formula (LaTeX)</label>
            <input
              id="f-latex"
              value={editingForm.featuredEquationLatex}
              onChange={(e) => setEditingForm({ ...editingForm, featuredEquationLatex: e.target.value })}
              className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm font-mono-tabular"
            />
          </div>

          <div>
            <label htmlFor="f-code" className="block text-xs font-medium mb-1">Verification Code Snippet</label>
            <textarea
              id="f-code"
              rows={5}
              value={editingForm.codeSnippet}
              onChange={(e) => setEditingForm({ ...editingForm, codeSnippet: e.target.value })}
              className="w-full p-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-xs font-mono-tabular"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              {saving ? (lang === 'zh' ? '正在保存…' : 'Saving…') : lang === 'zh' ? '保存并刷新全站索引' : 'Save & Rebuild Indexes'}
            </button>
            <button
              type="button"
              onClick={() => setEditingForm(null)}
              className="px-4 py-2.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] rounded-md cursor-pointer"
            >
              {lang === 'zh' ? '取消' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Google Drive Live Sync */}
      {activeTab === 'drive' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-[#E6E3DC] dark:border-[#26292E]">
            <div className="space-y-1.5">
              <div className="text-xs text-[#5C5852] dark:text-[#9E9A92]">
                {lang === 'zh' ? '学术成果与最新进展文件夹 ID' : 'Research Works & Progress Folder ID'}
              </div>
              <div className="font-mono-tabular text-xs text-[#141413] dark:text-[#EFECE6] break-all">
                {profileForm.driveFolders.worksFolderId}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs text-[#5C5852] dark:text-[#9E9A92]">
                {lang === 'zh' ? '收录与 AI 检索深度调研报告文件夹 ID' : 'SEO & AI Indexing Report Folder ID'}
              </div>
              <div className="font-mono-tabular text-xs text-[#141413] dark:text-[#EFECE6] break-all">
                {profileForm.driveFolders.reportFolderId}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!driveConnected ? (
              <button type="button" onClick={handleConnectDriveOnly} disabled={driveBusy} className="gsi-material-button">
                <FolderSync className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'zh' ? '连接 Google Drive（只读授权）' : 'Connect Google Drive (Read-Only)'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleScanDriveFolders}
                  disabled={driveBusy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${driveBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{lang === 'zh' ? '扫描两个 Google Drive 文件夹' : 'Scan Both Google Drive Folders'}</span>
                </button>
                {driveFiles.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => requestDriveImport('merge')}
                      disabled={driveBusy}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#1E3A5F] dark:border-[#7CA6D8] text-[#1E3A5F] dark:text-[#7CA6D8] rounded-md cursor-pointer"
                    >
                      <CloudDownload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'zh' ? '合并导入所选文件' : 'Merge Selected Files'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDriveImport('replace')}
                      disabled={driveBusy}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] text-[#4A4742] dark:text-[#B5B1A8] rounded-md cursor-pointer"
                    >
                      <span>{lang === 'zh' ? '以所选成果替换示例目录' : 'Replace Starter Catalog'}</span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>

          {driveNotice && <p className="text-xs text-[#4A4742] dark:text-[#B5B1A8]">{driveNotice}</p>}

          {driveFiles.length > 0 && (
            <div className="divide-y divide-[#E6E3DC] dark:divide-[#26292E] border-t border-b border-[#E6E3DC] dark:border-[#26292E]">
              {driveFiles.map((file) => (
                <label key={file.id} className="py-3 flex items-center justify-between gap-4 text-xs cursor-pointer">
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedDriveIds[file.id])}
                      onChange={(e) => setSelectedDriveIds((prev) => ({ ...prev, [file.id]: e.target.checked }))}
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-[#141413] dark:text-[#EFECE6] truncate">{file.name}</div>
                      <div className="font-mono-tabular text-[11px] text-[#5C5852] dark:text-[#9E9A92]">
                        {file.parentFolder === 'works' ? 'Works Folder' : 'Report Folder'} · {file.folderPath} · {file.modifiedTime.slice(0, 10)}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#5C5852] dark:text-[#9E9A92] shrink-0">
                    {file.mimeType.split('.').pop()}
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Scholar Identity & Privacy Profile */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="space-y-6 max-w-3xl">
          <div className="flex items-start gap-2.5 text-xs text-[#4A4742] dark:text-[#B5B1A8] pb-4 border-b border-[#E6E3DC] dark:border-[#26292E]">
            <Shield className="w-4 h-4 text-[#1E3A5F] dark:text-[#7CA6D8] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {lang === 'zh'
                ? '隐私提示：此处配置的所有字段都将公开展示并写入学术元标签。请勿填写个人私密邮箱、手机号或真实住址。'
                : 'Privacy reminder: Fields saved here are published in public HTML, JSON-LD, and llms.txt. Use scholarly pseudonyms, ORCID, and repository links instead of private contact details.'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-name-en" className="block text-xs font-medium mb-1">Academic Display Name (EN)</label>
              <input
                id="p-name-en"
                value={profileForm.displayName.en}
                onChange={(e) => setProfileForm({ ...profileForm, displayName: { ...profileForm.displayName, en: e.target.value } })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="p-name-zh" className="block text-xs font-medium mb-1">学术署名 (ZH)</label>
              <input
                id="p-name-zh"
                value={profileForm.displayName.zh}
                onChange={(e) => setProfileForm({ ...profileForm, displayName: { ...profileForm.displayName, zh: e.target.value } })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="p-orcid" className="block text-xs font-medium mb-1">ORCID Identifier</label>
              <input
                id="p-orcid"
                value={profileForm.orcid}
                onChange={(e) => setProfileForm({ ...profileForm, orcid: e.target.value })}
                placeholder="0009-0001-2345-6789"
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="p-monogram" className="block text-xs font-medium mb-1">Wordmark Monogram</label>
              <input
                id="p-monogram"
                value={profileForm.monogram}
                onChange={(e) => setProfileForm({ ...profileForm, monogram: e.target.value })}
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
              />
            </div>
            <div>
              <label htmlFor="p-drive-works" className="block text-xs font-medium mb-1">Drive Works Folder ID</label>
              <input
                id="p-drive-works"
                value={profileForm.driveFolders.worksFolderId}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    driveFolders: { ...profileForm.driveFolders, worksFolderId: e.target.value },
                  })
                }
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="p-drive-report" className="block text-xs font-medium mb-1">Drive Research Report Folder ID</label>
              <input
                id="p-drive-report"
                value={profileForm.driveFolders.reportFolderId}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    driveFolders: { ...profileForm.driveFolders, reportFolderId: e.target.value },
                  })
                }
                className="w-full h-10 px-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-xs font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label htmlFor="p-bio-en" className="block text-xs font-medium mb-1">Scholarly Bio (EN)</label>
            <textarea
              id="p-bio-en"
              rows={3}
              value={profileForm.bio.en}
              onChange={(e) => setProfileForm({ ...profileForm, bio: { ...profileForm.bio, en: e.target.value } })}
              className="w-full p-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
            />
          </div>
          <div>
            <label htmlFor="p-bio-zh" className="block text-xs font-medium mb-1">学术简介 (ZH)</label>
            <textarea
              id="p-bio-zh"
              rows={3}
              value={profileForm.bio.zh}
              onChange={(e) => setProfileForm({ ...profileForm, bio: { ...profileForm.bio, zh: e.target.value } })}
              className="w-full p-3 bg-white dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#2C3038] rounded-md text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md cursor-pointer disabled:opacity-50"
          >
            {saving ? (lang === 'zh' ? '正在保存…' : 'Saving…') : lang === 'zh' ? '保存身份与隐私设置' : 'Save Identity Settings'}
          </button>
        </form>
      )}

      {/* TAB 4: Export & Backup */}
      {activeTab === 'export' && (
        <section className="space-y-5 max-w-2xl">
          <p className="text-sm text-[#4A4742] dark:text-[#B5B1A8]">
            {lang === 'zh'
              ? '随时导出完整的结构化 JSON 档案库、汇总 BibTeX 文献库或全量 AI 检索文档，用于异地冷备份或跨平台镜像部署。'
              : 'Export your complete canonical JSON archive, unified BibTeX bibliography, or full AI Markdown compendium for offline preservation and multi-host mirroring.'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => downloadBlob('academic-archive.json', JSON.stringify(archive, null, 2), 'application/json')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export archive.json</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const origin = window.location.origin;
                const allBib = archive.works
                  .map((w) => generateCitations(w, archive.profile, origin).bibtex)
                  .join('\n\n');
                downloadBlob('all-monographs.bib', allBib + '\n', 'application/x-bibtex');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export all-monographs.bib</span>
            </button>
            <a
              href="/llms-full.txt"
              download="llms-full.txt"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] rounded-md"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download llms-full.txt</span>
            </a>
          </div>
        </section>
      )}

      {/* Confirmation Modal (Destructive / Mutating Action Guard) */}
      {confirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md bg-[#F9F8F6] dark:bg-[#17191C] border border-[#D8D4CB] dark:border-[#343840] rounded-md p-6 space-y-4">
            <h2 id="confirm-dialog-title" className="font-editorial text-2xl font-semibold text-[#141413] dark:text-[#EFECE6]">
              {confirmDialog.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#4A4742] dark:text-[#B5B1A8]">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 text-xs font-medium border border-[#D8D4CB] dark:border-[#343840] rounded-md cursor-pointer"
              >
                {lang === 'zh' ? '取消' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await fn();
                }}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7CA6D8] dark:text-[#0F1012] rounded-md cursor-pointer"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
