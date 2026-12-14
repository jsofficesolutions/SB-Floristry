import { getRuntimeEnv } from './paymentToken.js';
import {
  CMS_DOCS,
  CMS_DOC_MAP,
  countMediaUsage,
  getExtensionFromPath,
  getMimeTypeForExt,
  getPublicPathFromRepoPath,
  isDeletableMediaPath,
  sanitizeExistingMediaPath,
  sanitizeMediaUploadPath,
  validateImageMagicBytes,
} from './cmsRegistry.js';

const DEFAULT_GITHUB_OWNER = 'jsofficesolutions';
const DEFAULT_GITHUB_REPO = 'SB-Floristry';
const DEFAULT_GITHUB_BRANCH = 'editorial-refinements-2026-12-01';
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

// Module-level blob cache keyed by Git blob SHA (immutable content-addressed cache)
const githubBlobJsonCache = new Map<string, unknown>();

export interface StorageConfig {
  mode: 'local' | 'github';
  githubToken: string;
  owner: string;
  repo: string;
  branch: string;
}

export interface PublishUploadItem {
  path: string;
  base64: string;
}

export interface PublishPayload {
  changes?: Record<string, unknown>;
  uploads?: PublishUploadItem[];
  deletes?: string[];
  summary?: string;
  authorEmail?: string;
}

export interface MediaItem {
  path: string;
  repoPath: string;
  folder: string;
  name: string;
  size: number;
  sha?: string;
  usedIn?: Array<{ docId: string; label: string }>;
}

export interface CommitHistoryItem {
  sha: string;
  shortSha: string;
  message: string;
  authorName: string;
  authorEmail: string;
  date: string;
  htmlUrl?: string;
}

export class StorageError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function utf8ToBase64(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text));
}

export function base64ToUtf8(base64: string): string {
  return new TextDecoder('utf-8').decode(base64ToBytes(base64));
}

export function getStorageConfig(locals: unknown): StorageConfig {
  const env = getRuntimeEnv(locals) as Record<string, unknown>;
  const githubToken = typeof env.GITHUB_TOKEN === 'string' ? env.GITHUB_TOKEN.trim() : '';
  const owner =
    typeof env.GITHUB_OWNER === 'string' && env.GITHUB_OWNER.trim()
      ? env.GITHUB_OWNER.trim()
      : DEFAULT_GITHUB_OWNER;
  const repo =
    typeof env.GITHUB_REPO === 'string' && env.GITHUB_REPO.trim()
      ? env.GITHUB_REPO.trim()
      : DEFAULT_GITHUB_REPO;
  const branch =
    typeof env.GITHUB_BRANCH === 'string' && env.GITHUB_BRANCH.trim()
      ? env.GITHUB_BRANCH.trim()
      : DEFAULT_GITHUB_BRANCH;
  const forcedMode = typeof env.CMS_STORAGE_MODE === 'string' ? env.CMS_STORAGE_MODE.trim() : '';

  const isLocal =
    Boolean(import.meta.env.DEV) && (!githubToken || forcedMode === 'local');

  return {
    mode: isLocal ? 'local' : 'github',
    githubToken,
    owner,
    repo,
    branch,
  };
}

function assertGithubConfigured(config: StorageConfig) {
  if (config.mode === 'github' && !config.githubToken) {
    throw new StorageError(
      'GitHub publishing is not configured. Set GITHUB_TOKEN in Cloudflare Pages environment variables.',
      500
    );
  }
}

async function githubFetch(
  config: StorageConfig,
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  assertGithubConfigured(config);
  const url = endpoint.startsWith('https://')
    ? endpoint
    : `https://api.github.com/repos/${config.owner}/${config.repo}${endpoint}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.githubToken}`,
      'User-Agent': 'SB-Floristry-Studio-CMS',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  return res;
}

async function githubJson<T>(
  config: StorageConfig,
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await githubFetch(config, endpoint, options);
  if (!res.ok) {
    let detail = `GitHub API error (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string };
      if (errBody?.message) detail = `${detail}: ${errBody.message}`;
    } catch {
      // ignore parse failure
    }
    throw new StorageError(detail, res.status === 422 ? 409 : res.status);
  }
  return (await res.json()) as T;
}

function validateAndDecodePublishInput(payload: PublishPayload) {
  const changes = payload.changes && typeof payload.changes === 'object' ? payload.changes : {};
  const uploads = Array.isArray(payload.uploads) ? payload.uploads : [];
  const deletes = Array.isArray(payload.deletes) ? payload.deletes : [];

  const validatedChanges: Array<{ docId: string; filePath: string; serialized: string }> = [];
  for (const [docId, value] of Object.entries(changes)) {
    const meta = CMS_DOC_MAP.get(docId);
    if (!meta) {
      throw new StorageError(`Unknown document ID: "${docId}".`, 400);
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new StorageError(`Invalid JSON object for document "${docId}".`, 400);
    }
    validatedChanges.push({
      docId,
      filePath: meta.filePath,
      serialized: JSON.stringify(value, null, 2) + '\n',
    });
  }

  const validatedUploads: Array<{ repoPath: string; bytes: Uint8Array; base64: string }> = [];
  for (const item of uploads) {
    if (!item || typeof item !== 'object') {
      throw new StorageError('Invalid upload entry.', 400);
    }
    const repoPath = sanitizeMediaUploadPath(item.path);
    if (!repoPath) {
      throw new StorageError(
        `Invalid image upload path "${item.path}". Use lowercase alphanumeric filenames (.jpg, .jpeg, .png, .webp) inside /images/uploads/ or /images/editorial/.`,
        400
      );
    }
    if (typeof item.base64 !== 'string' || !item.base64.trim()) {
      throw new StorageError(`Missing image payload for "${repoPath}".`, 400);
    }
    const rawBase64 = item.base64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
    let bytes: Uint8Array;
    try {
      bytes = base64ToBytes(rawBase64);
    } catch {
      throw new StorageError(`Invalid base64 encoding for "${repoPath}".`, 400);
    }
    if (bytes.length === 0 || bytes.length > MAX_UPLOAD_BYTES) {
      throw new StorageError(
        `Image "${repoPath}" must be between 1 byte and 4 MB (got ${bytes.length} bytes).`,
        400
      );
    }
    const ext = getExtensionFromPath(repoPath);
    if (!validateImageMagicBytes(bytes, ext)) {
      throw new StorageError(
        `File "${repoPath}" failed image header verification for .${ext}. Only genuine JPEG, PNG, and WebP files are allowed.`,
        400
      );
    }
    validatedUploads.push({
      repoPath,
      bytes,
      base64: rawBase64,
    });
  }

  const validatedDeletes: string[] = [];
  for (const delPath of deletes) {
    if (typeof delPath !== 'string' || !isDeletableMediaPath(delPath)) {
      throw new StorageError(`Media file "${delPath}" cannot be deleted.`, 400);
    }
    const normalized = sanitizeExistingMediaPath(delPath);
    if (normalized) validatedDeletes.push(normalized);
  }

  if (
    validatedChanges.length === 0 &&
    validatedUploads.length === 0 &&
    validatedDeletes.length === 0
  ) {
    throw new StorageError('No content or image changes to publish.', 400);
  }

  return { validatedChanges, validatedUploads, validatedDeletes };
}

export async function loadAllContent(locals: unknown) {
  const config = getStorageConfig(locals);

  if (import.meta.env.DEV && config.mode === 'local') {
    const fsModName = 'node:' + 'fs/promises';
    const pathModName = 'node:' + 'path';
    const cpModName = 'node:' + 'child_process';
    const utilModName = 'node:' + 'util';
    const fs = await import(/* @vite-ignore */ fsModName);
    const path = await import(/* @vite-ignore */ pathModName);
    const { execFile } = await import(/* @vite-ignore */ cpModName);
    const { promisify } = await import(/* @vite-ignore */ utilModName);
    const execFileAsync = promisify(execFile);

    const cwd = process.cwd();
    const documents: Record<string, unknown> = {};

    for (const doc of CMS_DOCS) {
      const absPath = path.join(cwd, doc.filePath);
      try {
        const raw = await fs.readFile(absPath, 'utf8');
        documents[doc.id] = JSON.parse(raw);
      } catch {
        documents[doc.id] = structuredClone(doc.defaultData);
      }
    }

    let headSha = 'local-dev';
    let branch = config.branch;
    let lastCommit: CommitHistoryItem | null = null;
    try {
      const shaOut = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd });
      headSha = shaOut.stdout.trim();
      const branchOut = await execFileAsync('git', ['branch', '--show-current'], { cwd });
      if (branchOut.stdout.trim()) branch = branchOut.stdout.trim();
      const logOut = await execFileAsync(
        'git',
        ['log', '-1', '--format=%H%x1f%h%x1f%s%x1f%an%x1f%ae%x1f%cI'],
        { cwd }
      );
      const parts = logOut.stdout.trim().split('\x1f');
      if (parts.length === 6) {
        lastCommit = {
          sha: parts[0],
          shortSha: parts[1],
          message: parts[2],
          authorName: parts[3],
          authorEmail: parts[4],
          date: parts[5],
        };
      }
    } catch {
      // git metadata optional
    }

    return {
      storageMode: 'local' as const,
      branch,
      headSha,
      lastCommit,
      documents,
    };
  }

  // GitHub mode
  const commitData = await githubJson<{
    sha: string;
    commit: {
      message: string;
      author?: { name?: string; email?: string; date?: string };
      tree: { sha: string };
    };
    html_url?: string;
  }>(config, `/commits/${encodeURIComponent(config.branch)}`);

  const headSha = commitData.sha;
  const treeSha = commitData.commit.tree.sha;

  const treeData = await githubJson<{
    tree: Array<{ path: string; type: string; sha: string; size?: number }>;
  }>(config, `/git/trees/${encodeURIComponent(treeSha)}?recursive=1`);

  const blobShaByPath = new Map<string, string>();
  for (const entry of treeData.tree) {
    if (entry.type === 'blob') {
      blobShaByPath.set(entry.path, entry.sha);
    }
  }

  const documents: Record<string, unknown> = {};
  await Promise.all(
    CMS_DOCS.map(async (doc) => {
      const blobSha = blobShaByPath.get(doc.filePath);
      if (!blobSha) {
        documents[doc.id] = structuredClone(doc.defaultData);
        return;
      }
      if (githubBlobJsonCache.has(blobSha)) {
        documents[doc.id] = structuredClone(githubBlobJsonCache.get(blobSha));
        return;
      }
      try {
        const blob = await githubJson<{ content: string; encoding: string }>(
          config,
          `/git/blobs/${encodeURIComponent(blobSha)}`
        );
        const text =
          blob.encoding === 'base64' ? base64ToUtf8(blob.content) : String(blob.content);
        const parsed = JSON.parse(text);
        githubBlobJsonCache.set(blobSha, parsed);
        documents[doc.id] = structuredClone(parsed);
      } catch {
        documents[doc.id] = structuredClone(doc.defaultData);
      }
    })
  );

  return {
    storageMode: 'github' as const,
    branch: config.branch,
    headSha,
    lastCommit: {
      sha: headSha,
      shortSha: headSha.slice(0, 7),
      message: commitData.commit.message,
      authorName: commitData.commit.author?.name || 'SB Floristry Studio',
      authorEmail: commitData.commit.author?.email || '',
      date: commitData.commit.author?.date || '',
      htmlUrl: commitData.html_url,
    },
    documents,
  };
}

export async function publishChanges(locals: unknown, payload: PublishPayload) {
  const config = getStorageConfig(locals);
  const { validatedChanges, validatedUploads, validatedDeletes } =
    validateAndDecodePublishInput(payload);

  const authorEmail =
    typeof payload.authorEmail === 'string' && payload.authorEmail.includes('@')
      ? payload.authorEmail
      : 'studio@sbfloristry.co.uk';

  const summary =
    typeof payload.summary === 'string' && payload.summary.trim()
      ? payload.summary.trim().slice(0, 140)
      : `Studio CMS update (${validatedChanges.length} page${validatedChanges.length === 1 ? '' : 's'}${validatedUploads.length ? `, ${validatedUploads.length} photo${validatedUploads.length === 1 ? '' : 's'}` : ''})`;

  const changedFiles = [
    ...validatedChanges.map((c) => c.filePath),
    ...validatedUploads.map((u) => u.repoPath),
    ...validatedDeletes,
  ];

  if (import.meta.env.DEV && config.mode === 'local') {
    const fsModName = 'node:' + 'fs/promises';
    const pathModName = 'node:' + 'path';
    const fs = await import(/* @vite-ignore */ fsModName);
    const path = await import(/* @vite-ignore */ pathModName);
    const cwd = process.cwd();

    for (const change of validatedChanges) {
      const absPath = path.join(cwd, change.filePath);
      await fs.mkdir(path.dirname(absPath), { recursive: true });
      await fs.writeFile(absPath, change.serialized, 'utf8');
    }

    for (const upload of validatedUploads) {
      const absPath = path.join(cwd, upload.repoPath);
      await fs.mkdir(path.dirname(absPath), { recursive: true });
      await fs.writeFile(absPath, upload.bytes);
    }

    for (const delPath of validatedDeletes) {
      const absPath = path.join(cwd, delPath);
      try {
        await fs.unlink(absPath);
      } catch {
        // already removed
      }
    }

    return {
      success: true,
      storageMode: 'local' as const,
      branch: config.branch,
      changedFiles,
      message: 'Saved directly to your local project files (live via Astro dev server).',
    };
  }

  // Atomic GitHub commit via Git Data API
  const refData = await githubJson<{ object: { sha: string } }>(
    config,
    `/git/ref/heads/${encodeURIComponent(config.branch)}`
  );
  const headSha = refData.object.sha;

  const headCommit = await githubJson<{ tree: { sha: string } }>(
    config,
    `/git/commits/${encodeURIComponent(headSha)}`
  );
  const baseTreeSha = headCommit.tree.sha;

  const treeEntries: Array<{
    path: string;
    mode: string;
    type: string;
    sha: string | null;
  }> = [];

  for (const change of validatedChanges) {
    const blobRes = await githubJson<{ sha: string }>(config, '/git/blobs', {
      method: 'POST',
      body: JSON.stringify({
        content: change.serialized,
        encoding: 'utf-8',
      }),
    });
    treeEntries.push({
      path: change.filePath,
      mode: '100644',
      type: 'blob',
      sha: blobRes.sha,
    });
  }

  for (const upload of validatedUploads) {
    const blobRes = await githubJson<{ sha: string }>(config, '/git/blobs', {
      method: 'POST',
      body: JSON.stringify({
        content: upload.base64,
        encoding: 'base64',
      }),
    });
    treeEntries.push({
      path: upload.repoPath,
      mode: '100644',
      type: 'blob',
      sha: blobRes.sha,
    });
  }

  for (const delPath of validatedDeletes) {
    treeEntries.push({
      path: delPath,
      mode: '100644',
      type: 'blob',
      sha: null,
    });
  }

  const newTree = await githubJson<{ sha: string }>(config, '/git/trees', {
    method: 'POST',
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeEntries,
    }),
  });

  const commitMessage = `${summary}\n\nUpdated via SB Floristry Studio CMS by ${authorEmail}`;
  const newCommit = await githubJson<{ sha: string; html_url?: string }>(
    config,
    '/git/commits',
    {
      method: 'POST',
      body: JSON.stringify({
        message: commitMessage,
        tree: newTree.sha,
        parents: [headSha],
        author: {
          name: 'SB Floristry Studio',
          email: authorEmail,
          date: new Date().toISOString(),
        },
      }),
    }
  );

  const patchRes = await githubFetch(
    config,
    `/git/refs/heads/${encodeURIComponent(config.branch)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        sha: newCommit.sha,
        force: false,
      }),
    }
  );

  if (!patchRes.ok) {
    if (patchRes.status === 422) {
      throw new StorageError(
        'Another change was published just before yours. Please reload the Studio Content Manager and try again.',
        409
      );
    }
    throw new StorageError(`Failed to update branch ref (${patchRes.status}).`, patchRes.status);
  }

  return {
    success: true,
    storageMode: 'github' as const,
    branch: config.branch,
    commitSha: newCommit.sha,
    shortSha: newCommit.sha.slice(0, 7),
    commitUrl:
      newCommit.html_url ||
      `https://github.com/${config.owner}/${config.repo}/commit/${newCommit.sha}`,
    changedFiles,
    message:
      'Published! Cloudflare Pages will automatically rebuild and update your live website in ~60 seconds.',
  };
}

export async function listMedia(locals: unknown) {
  const config = getStorageConfig(locals);
  const contentState = await loadAllContent(locals);
  const usageMap = countMediaUsage(contentState.documents);
  const items: MediaItem[] = [];

  if (import.meta.env.DEV && config.mode === 'local') {
    const fsModName = 'node:' + 'fs/promises';
    const pathModName = 'node:' + 'path';
    const fs = await import(/* @vite-ignore */ fsModName);
    const path = await import(/* @vite-ignore */ pathModName);

    const imagesRoot = path.join(process.cwd(), 'public', 'images');

    async function walkDir(dir: string) {
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walkDir(fullPath);
        } else if (entry.isFile() && /\.(jpg|jpeg|png|webp)$/i.test(entry.name)) {
          const stat = await fs.stat(fullPath);
          const relFromPublic = path.relative(path.join(process.cwd(), 'public'), fullPath).replace(/\\/g, '/');
          const repoPath = `public/${relFromPublic}`;
          const publicPath = `/${relFromPublic}`;
          const relFromImages = path.relative(imagesRoot, fullPath).replace(/\\/g, '/');
          const folder = relFromImages.includes('/')
            ? relFromImages.split('/')[0]
            : 'general';
          items.push({
            path: publicPath,
            repoPath,
            folder,
            name: entry.name,
            size: stat.size,
            usedIn: usageMap[publicPath] || [],
          });
        }
      }
    }

    await walkDir(imagesRoot);
  } else {
    const commitData = await githubJson<{
      commit: { tree: { sha: string } };
    }>(config, `/commits/${encodeURIComponent(config.branch)}`);

    const treeData = await githubJson<{
      tree: Array<{ path: string; type: string; sha: string; size?: number }>;
    }>(config, `/git/trees/${encodeURIComponent(commitData.commit.tree.sha)}?recursive=1`);

    for (const entry of treeData.tree) {
      if (
        entry.type === 'blob' &&
        entry.path.startsWith('public/images/') &&
        /\.(jpg|jpeg|png|webp)$/i.test(entry.path)
      ) {
        const publicPath = getPublicPathFromRepoPath(entry.path);
        const rel = entry.path.slice('public/images/'.length);
        const folder = rel.includes('/') ? rel.split('/')[0] : 'general';
        const name = rel.split('/').pop() || rel;
        items.push({
          path: publicPath,
          repoPath: entry.path,
          folder,
          name,
          size: entry.size || 0,
          sha: entry.sha,
          usedIn: usageMap[publicPath] || [],
        });
      }
    }
  }

  items.sort((a, b) => a.path.localeCompare(b.path));
  const folders = Array.from(new Set(items.map((item) => item.folder))).sort();

  return {
    storageMode: config.mode,
    folders,
    items,
  };
}

export async function getMediaBlob(locals: unknown, publicOrRepoPath: string) {
  const repoPath = sanitizeExistingMediaPath(publicOrRepoPath);
  if (!repoPath) {
    throw new StorageError('Invalid media path.', 400);
  }
  const ext = getExtensionFromPath(repoPath);
  const contentType = getMimeTypeForExt(ext);
  const config = getStorageConfig(locals);

  if (import.meta.env.DEV && config.mode === 'local') {
    const fsModName = 'node:' + 'fs/promises';
    const pathModName = 'node:' + 'path';
    const fs = await import(/* @vite-ignore */ fsModName);
    const path = await import(/* @vite-ignore */ pathModName);
    const absPath = path.join(process.cwd(), repoPath);
    try {
      const buf = await fs.readFile(absPath);
      return { bytes: new Uint8Array(buf), contentType };
    } catch {
      throw new StorageError('Media file not found.', 404);
    }
  }

  const commitData = await githubJson<{
    commit: { tree: { sha: string } };
  }>(config, `/commits/${encodeURIComponent(config.branch)}`);
  const treeData = await githubJson<{
    tree: Array<{ path: string; type: string; sha: string }>;
  }>(config, `/git/trees/${encodeURIComponent(commitData.commit.tree.sha)}?recursive=1`);
  const match = treeData.tree.find((entry) => entry.type === 'blob' && entry.path === repoPath);
  if (!match) {
    throw new StorageError('Media file not found in repository.', 404);
  }
  const blob = await githubJson<{ content: string; encoding: string }>(
    config,
    `/git/blobs/${encodeURIComponent(match.sha)}`
  );
  const bytes = base64ToBytes(blob.content);
  return { bytes, contentType };
}

export async function listHistory(locals: unknown, limit = 25) {
  const config = getStorageConfig(locals);
  const safeLimit = Math.min(Math.max(1, limit), 50);

  if (import.meta.env.DEV && config.mode === 'local') {
    const cpModName = 'node:' + 'child_process';
    const utilModName = 'node:' + 'util';
    const { execFile } = await import(/* @vite-ignore */ cpModName);
    const { promisify } = await import(/* @vite-ignore */ utilModName);
    const execFileAsync = promisify(execFile);

    try {
      const { stdout } = await execFileAsync(
        'git',
        [
          'log',
          `-n`,
          String(safeLimit),
          '--format=%H%x1f%h%x1f%s%x1f%an%x1f%ae%x1f%cI%x1e',
          '--',
          'src/data/cms',
          'src/config/delivery.json',
          'public/images',
        ],
        { cwd: process.cwd() }
      );

      let rawRecords = stdout.trim();
      if (!rawRecords) {
        const fallback = await execFileAsync(
          'git',
          ['log', '-n', String(safeLimit), '--format=%H%x1f%h%x1f%s%x1f%an%x1f%ae%x1f%cI%x1e'],
          { cwd: process.cwd() }
        );
        rawRecords = fallback.stdout.trim();
      }

      const commits: CommitHistoryItem[] = rawRecords
        .split('\x1e')
        .map((r) => r.trim())
        .filter(Boolean)
        .map((record) => {
          const [sha, shortSha, message, authorName, authorEmail, date] = record.split('\x1f');
          return { sha, shortSha, message, authorName, authorEmail, date };
        });

      return {
        storageMode: 'local' as const,
        branch: config.branch,
        commits,
      };
    } catch {
      return {
        storageMode: 'local' as const,
        branch: config.branch,
        commits: [],
      };
    }
  }

  const rawCommits = await githubJson<
    Array<{
      sha: string;
      html_url?: string;
      commit: {
        message: string;
        author?: { name?: string; email?: string; date?: string };
      };
    }>
  >(config, `/commits?sha=${encodeURIComponent(config.branch)}&per_page=${safeLimit}`);

  const commits: CommitHistoryItem[] = rawCommits.map((c) => ({
    sha: c.sha,
    shortSha: c.sha.slice(0, 7),
    message: (c.commit.message || '').split('\n')[0],
    authorName: c.commit.author?.name || 'SB Floristry',
    authorEmail: c.commit.author?.email || '',
    date: c.commit.author?.date || '',
    htmlUrl: c.html_url,
  }));

  return {
    storageMode: 'github' as const,
    branch: config.branch,
    commits,
  };
}

export async function revertToCommit(
  locals: unknown,
  options: { commitSha: string; docId?: string; authorEmail?: string }
) {
  const { commitSha, docId, authorEmail } = options;
  if (typeof commitSha !== 'string' || !/^[a-f0-9]{7,40}$/i.test(commitSha.trim())) {
    throw new StorageError('Invalid commit SHA.', 400);
  }
  const cleanSha = commitSha.trim();
  const shortSha = cleanSha.slice(0, 7);

  if (docId && !CMS_DOC_MAP.has(docId)) {
    throw new StorageError(`Unknown document ID "${docId}".`, 400);
  }

  const targetDocs = docId ? [CMS_DOC_MAP.get(docId)!] : CMS_DOCS;
  const config = getStorageConfig(locals);
  const restoredChanges: Record<string, unknown> = {};

  if (import.meta.env.DEV && config.mode === 'local') {
    const cpModName = 'node:' + 'child_process';
    const utilModName = 'node:' + 'util';
    const { execFile } = await import(/* @vite-ignore */ cpModName);
    const { promisify } = await import(/* @vite-ignore */ utilModName);
    const execFileAsync = promisify(execFile);

    for (const doc of targetDocs) {
      try {
        const { stdout } = await execFileAsync('git', ['show', `${cleanSha}:${doc.filePath}`], {
          cwd: process.cwd(),
        });
        restoredChanges[doc.id] = JSON.parse(stdout);
      } catch {
        // file didn't exist at that commit
      }
    }
  } else {
    const commitObj = await githubJson<{ tree: { sha: string } }>(
      config,
      `/git/commits/${encodeURIComponent(cleanSha)}`
    );
    const treeData = await githubJson<{
      tree: Array<{ path: string; type: string; sha: string }>;
    }>(config, `/git/trees/${encodeURIComponent(commitObj.tree.sha)}?recursive=1`);

    const blobMap = new Map<string, string>();
    for (const entry of treeData.tree) {
      if (entry.type === 'blob') blobMap.set(entry.path, entry.sha);
    }

    await Promise.all(
      targetDocs.map(async (doc) => {
        const blobSha = blobMap.get(doc.filePath);
        if (!blobSha) return;
        const blob = await githubJson<{ content: string; encoding: string }>(
          config,
          `/git/blobs/${encodeURIComponent(blobSha)}`
        );
        const text =
          blob.encoding === 'base64' ? base64ToUtf8(blob.content) : String(blob.content);
        restoredChanges[doc.id] = JSON.parse(text);
      })
    );
  }

  if (Object.keys(restoredChanges).length === 0) {
    throw new StorageError(
      `No CMS content files were present in commit ${shortSha}.`,
      400
    );
  }

  return publishChanges(locals, {
    changes: restoredChanges,
    summary: docId
      ? `Studio restore: reverted ${docId} to ${shortSha}`
      : `Studio restore: reverted site content to ${shortSha}`,
    authorEmail,
  });
}
