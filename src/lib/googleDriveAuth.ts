import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
};
import type { DriveFileEntry } from '../types/archive.ts';

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

const auth = firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId && firebaseConfig.authDomain
  ? getAuth(getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)) : null;

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}

// Strict in-memory token cache (never stored in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initGoogleAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
): () => void {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleDrive(): Promise<{ user: User; accessToken: string }> {
  if (!auth) throw new Error('Configure Firebase authentication first.');
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Drive access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getCachedDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export async function signOutGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  await auth?.signOut();
}

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

async function listDriveChildren(folderId: string, accessToken: string): Promise<DriveApiFile[]> {
  const safeId = folderId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return [];

  const q = encodeURIComponent(`'${safeId}' in parents and trashed = false`);
  const fields = encodeURIComponent('files(id,name,mimeType,modifiedTime,size,webViewLink)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&pageSize=100&orderBy=modifiedTime%20desc&supportsAllDrives=true&includeItemsFromAllDrives=true`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive API error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as { files?: DriveApiFile[] };
  return data.files || [];
}

/**
 * Recursively scans a Google Drive folder (up to depth 3) for manuscripts, docs, and code.
 */
export async function scanDriveFolderRecursive(
  folderId: string,
  parentFolder: 'works' | 'report',
  accessToken: string,
  maxDepth = 3
): Promise<DriveFileEntry[]> {
  const results: DriveFileEntry[] = [];

  async function walk(currentId: string, prefix: string, depth: number): Promise<void> {
    if (depth > maxDepth) return;
    const children = await listDriveChildren(currentId, accessToken);
    for (const item of children) {
      if (item.mimeType === 'application/vnd.google-apps.folder') {
        await walk(item.id, prefix ? `${prefix}/${item.name}` : item.name, depth + 1);
      } else {
        results.push({
          id: item.id,
          name: item.name,
          mimeType: item.mimeType,
          modifiedTime: item.modifiedTime || new Date().toISOString(),
          size: item.size,
          webViewLink: item.webViewLink,
          parentFolder,
          folderPath: prefix || '/',
        });
      }
    }
  }

  await walk(folderId, '', 0);
  return results;
}

/**
 * Reads plain-text / Markdown / LaTeX / code content from a Google Drive file
 * or exports a Google Doc to plain text using the user's in-memory OAuth token.
 */
export async function readDriveFileText(file: DriveFileEntry, accessToken: string): Promise<string> {
  const isGoogleDoc = file.mimeType === 'application/vnd.google-apps.document';
  const isTextLike =
    file.mimeType.startsWith('text/') ||
    file.mimeType === 'application/json' ||
    /\.(md|markdown|txt|tex|bib|py|lean|rs|ts|js|json|yaml|yml|csv)$/i.test(file.name);

  if (isGoogleDoc) {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) throw new Error(`Failed to export Google Doc "${file.name}" (${res.status})`);
    return await res.text();
  }

  if (isTextLike) {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) throw new Error(`Failed to read file "${file.name}" (${res.status})`);
    return await res.text();
  }

  // Binary files (PDF, DOCX, images): return structured metadata stub linking to Drive file
  return `# ${file.name.replace(/\.[^.]+$/, '')}\n\nPrimary archival binary artifact (${file.mimeType}) synchronized from Google Drive.\n`;
}
