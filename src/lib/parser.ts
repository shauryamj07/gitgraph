import type { DiffStatus, IngestedRepo } from './types';

export const DEFAULT_MAX_CONTEXT_CHARS = 28_000;
const MAX_LOCAL_FILE_BYTES = 1_000_000;
const MAX_STORED_FILE_CHARS = 120_000;

const IGNORED_DIRS = new Set([
  '.git',
  '.agent',
  'backups',
  'node_modules',
  '.next',
  'dist',
  'build',
  'out',
  'coverage',
  '__pycache__',
  '.mypy_cache',
  '.pytest_cache',
  '.venv',
  'venv',
  '.turbo',
  '.cache',
  '.vercel',
  '.idea',
  '.vscode',
  '.aws',
  '.ssh',
  '.gnupg',
  '__proto__',
  'constructor',
  'prototype',
]);

const IGNORED_FILENAMES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'uv.lock',
  'bun.lockb',
  'bun.lock',
  'poetry.lock',
  'cargo.lock',
  'gemfile.lock',
  'composer.lock',
  '.ds_store',
  '.npmrc',
  '.netrc',
  '.pypirc',
  '.htpasswd',
  '.pgpass',
  '.envrc',
  'credentials.json',
  'service-account.json',
  'serviceaccount.json',
]);

const IGNORED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.bmp',
  '.tiff',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.otf',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
  '.tgz',
  '.7z',
  '.rar',
  '.mp4',
  '.mov',
  '.webm',
  '.mp3',
  '.wav',
  '.ogg',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.pyc',
  '.pyo',
  '.class',
  '.wasm',
  '.map',
  '.sqlite',
  '.db',
  '.p12',
  '.pfx',
  '.jks',
  '.keystore',
  '.kdbx',
  '.ovpn',
]);

const HIGH_SIGNAL_MANIFESTS = new Set([
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'cargo.toml',
  'go.mod',
  'tsconfig.json',
  'vercel.json',
  'dockerfile',
  'docker-compose.yml',
  'docker-compose.yaml',
  'schema.prisma',
]);

export function parseGitHubUrl(
  rawInput: string
): { owner: string; repo: string; branch?: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Handle shorthand owner/repo
  const shorthandMatch = trimmed.match(
    /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/
  );
  if (shorthandMatch && !trimmed.includes('://')) {
    const [, shOwner, shRepo] = shorthandMatch;
    if (
      shOwner === '.' ||
      shOwner === '..' ||
      shRepo === '.' ||
      shRepo === '..'
    ) {
      return null;
    }
    return {
      owner: shOwner,
      repo: shRepo,
      branch: undefined,
    };
  }

  let parsed: URL;
  try {
    const withProtocol =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    return null;
  }

  if (
    parsed.hostname !== 'github.com' &&
    parsed.hostname !== 'www.github.com'
  ) {
    return null;
  }

  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/, '');
  if (
    !owner ||
    !repo ||
    owner === '.' ||
    owner === '..' ||
    repo === '.' ||
    repo === '..' ||
    !/^[A-Za-z0-9_.-]+$/.test(owner) ||
    !/^[A-Za-z0-9_.-]+$/.test(repo)
  ) {
    return null;
  }

  let branch: string | undefined;
  if (parts.length >= 4 && (parts[2] === 'tree' || parts[2] === 'blob')) {
    branch = parts.slice(3).join('/');
  }

  return { owner, repo, branch };
}

export function shouldIgnorePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized) return true;

  const segments = normalized.split('/');
  for (const seg of segments) {
    if (IGNORED_DIRS.has(seg.toLowerCase())) {
      return true;
    }
  }

  const fileName = segments[segments.length - 1].toLowerCase();
  if (IGNORED_FILENAMES.has(fileName)) return true;
  if (
    (fileName === '.env' || fileName.startsWith('.env.')) &&
    !fileName.endsWith('.example') &&
    !fileName.endsWith('.sample') &&
    !fileName.endsWith('.template')
  ) {
    return true;
  }
  if (
    fileName.endsWith('.pem') ||
    fileName.endsWith('.key') ||
    fileName.startsWith('id_rsa') ||
    fileName.startsWith('id_ed25519')
  ) {
    return true;
  }
  if (fileName.endsWith('.min.js') || fileName.endsWith('.min.css')) {
    return true;
  }

  const dotIdx = fileName.lastIndexOf('.');
  if (dotIdx !== -1) {
    const ext = fileName.slice(dotIdx);
    if (IGNORED_EXTENSIONS.has(ext)) return true;
  }

  return false;
}

export function rankFilePath(filePath: string): number {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const baseName = normalized.split('/').pop() ?? normalized;
  const depth = normalized.split('/').length;

  if (baseName === 'readme.md' && depth === 1) return 1000;

  // Low-priority tests/docs/fixtures/examples (even if they contain package.json)
  if (
    normalized.includes('/test/') ||
    normalized.includes('/tests/') ||
    normalized.includes('/__tests__/') ||
    normalized.includes('/fixtures/') ||
    normalized.includes('/examples/') ||
    normalized.startsWith('tests/') ||
    normalized.startsWith('test/') ||
    normalized.startsWith('fixtures/') ||
    baseName.includes('.test.') ||
    baseName.includes('.spec.')
  ) {
    return 120 - depth * 5;
  }

  if (baseName === 'readme.md') return 260 - depth * 10;

  if (HIGH_SIGNAL_MANIFESTS.has(baseName) && depth <= 2) {
    return 900 - depth * 5;
  }
  if (
    depth <= 2 &&
    (baseName.startsWith('next.config.') ||
      baseName.startsWith('drizzle.config.') ||
      baseName.startsWith('vite.config.') ||
      baseName.startsWith('tailwind.config.'))
  ) {
    return 880 - depth * 5;
  }

  let score = 450 - depth * 12;

  if (
    normalized.startsWith('src/app/') ||
    normalized.startsWith('app/') ||
    normalized.startsWith('src/pages/') ||
    normalized.startsWith('pages/') ||
    normalized.includes('/routes/') ||
    normalized.includes('/api/')
  ) {
    score += 280;
  } else if (
    normalized.startsWith('src/') ||
    normalized.startsWith('lib/') ||
    normalized.startsWith('server/') ||
    normalized.startsWith('backend/') ||
    normalized.startsWith('packages/') ||
    normalized.startsWith('core/') ||
    normalized.startsWith('adapters/') ||
    normalized.startsWith('services/') ||
    normalized.startsWith('modules/') ||
    normalized.startsWith('dashboard/') ||
    normalized.startsWith('cmd/') ||
    normalized.startsWith('internal/')
  ) {
    score += 190;
  } else if (normalized.startsWith('app/')) {
    score += 170;
  }

  if (
    /^(main|index|app|server|route|page|layout|schema|db|auth|middleware|proxy)\./.test(
      baseName
    )
  ) {
    score += 120;
  }

  if (/\.(ts|tsx|js|jsx|py|go|rs|prisma|sql)$/.test(baseName)) {
    score += 40;
  }

  return score;
}

export function buildCompactTree(paths: string[], maxLines = 180): string {
  const sorted = [...paths].sort((a, b) => a.localeCompare(b));
  const sliced = sorted.slice(0, maxLines);
  const lines = sliced.map((p) => {
    const parts = p.split('/');
    const indent = '  '.repeat(Math.max(0, parts.length - 1));
    return `${indent}${parts[parts.length - 1]}`;
  });
  if (sorted.length > maxLines) {
    lines.push(`... (${sorted.length - maxLines} more files omitted)`);
  }
  return lines.join('\n');
}

export interface PackableFile {
  path: string;
  content: string;
  patch?: string;
  diffStatus?: DiffStatus;
}

export function packRepositoryContext(params: {
  repoName: string;
  mode: 'repo' | 'local' | 'diff';
  files: PackableFile[];
  allPaths?: string[];
  maxChars?: number;
}): {
  packedContext: string;
  fileMap: Record<string, string>;
  patchMap: Record<string, string>;
  diffStatuses: Record<string, DiffStatus>;
  stats: IngestedRepo['stats'];
} {
  const maxChars = params.maxChars ?? DEFAULT_MAX_CONTEXT_CHARS;
  const fileMap: Record<string, string> = {};
  const patchMap: Record<string, string> = {};
  const diffStatuses: Record<string, DiffStatus> = {};

  for (const f of params.files) {
    if (f.content) fileMap[f.path] = f.content;
    if (f.patch) patchMap[f.path] = f.patch;
    if (f.diffStatus) diffStatuses[f.path] = f.diffStatus;
  }

  const treePaths = params.allPaths ?? params.files.map((f) => f.path);
  const treeText = buildCompactTree(treePaths);
  const header = `REPOSITORY: ${params.repoName}\nMODE: ${params.mode.toUpperCase()}\n\nDIRECTORY TREE:\n${treeText}\n\nFILES:\n`;

  let output = header.slice(0, Math.min(header.length, Math.floor(maxChars * 0.35)));
  let packedFiles = 0;

  const sorted = [...params.files].sort((a, b) => {
    const diffBoostA = a.diffStatus && a.diffStatus !== 'unchanged' ? 500 : 0;
    const diffBoostB = b.diffStatus && b.diffStatus !== 'unchanged' ? 500 : 0;
    return rankFilePath(b.path) + diffBoostB - (rankFilePath(a.path) + diffBoostA);
  });

  for (const f of sorted) {
    if (output.length >= maxChars - 120) break;

    const isReadme = f.path.toLowerCase().endsWith('readme.md');
    const perFileLimit = isReadme ? 3200 : 4200;
    const statusTag = f.diffStatus ? ` [${f.diffStatus.toUpperCase()}]` : '';

    let body = '';
    if (params.mode === 'diff' && f.patch) {
      body = `--- PATCH ---\n${f.patch.slice(0, 2600)}`;
      if (f.content) {
        body += `\n--- SOURCE ---\n${f.content.slice(0, 1600)}`;
      }
    } else {
      body = (f.content || f.patch || '').slice(0, perFileLimit);
    }

    if (!body.trim()) continue;

    const section = `\n=== FILE: ${f.path}${statusTag} ===\n${body}\n`;
    const remaining = maxChars - output.length;
    if (section.length <= remaining) {
      output += section;
      packedFiles++;
    } else if (remaining > 220) {
      output += section.slice(0, remaining - 18) + '\n... [truncated]\n';
      packedFiles++;
      break;
    } else {
      break;
    }
  }

  return {
    packedContext: output,
    fileMap,
    patchMap,
    diffStatuses,
    stats: {
      totalFiles: treePaths.length,
      packedFiles,
      totalChars: output.length,
    },
  };
}

export async function ingestLocalFiles(
  fileList: FileList | File[],
  folderNameOverride?: string
): Promise<IngestedRepo> {
  const files = Array.from(fileList);
  const candidates: Array<{ file: File; relPath: string }> = [];
  let detectedRoot = folderNameOverride || 'local-project';

  for (const file of files) {
    const rawRel =
      (file as File & { customRelativePath?: string }).customRelativePath ||
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    const normalized = rawRel.replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = normalized.split('/');
    if (parts.length > 1 && !folderNameOverride) {
      detectedRoot = parts[0];
    }
    const relPath = parts.length > 1 ? parts.slice(1).join('/') : normalized;
    if (!relPath || shouldIgnorePath(relPath)) continue;
    if (file.size > MAX_LOCAL_FILE_BYTES) continue;
    candidates.push({ file, relPath });
  }

  candidates.sort((a, b) => rankFilePath(b.relPath) - rankFilePath(a.relPath));

  const allPaths = candidates.map((c) => c.relPath);
  const topCandidates = candidates.slice(0, 60);
  const readFiles: PackableFile[] = [];

  await Promise.all(
    topCandidates.map(async ({ file, relPath }) => {
      try {
        const text = await file.text();
        if (text.includes('\u0000')) return;
        const bounded =
          text.length > MAX_STORED_FILE_CHARS
            ? `${text.slice(0, MAX_STORED_FILE_CHARS)}\n// ... [truncated at 120k chars]`
            : text;
        readFiles.push({ path: relPath, content: bounded });
      } catch {
        // Ignore unreadable binary/permission files
      }
    })
  );

  const packed = packRepositoryContext({
    repoName: detectedRoot,
    mode: 'local',
    files: readFiles,
    allPaths,
  });

  return {
    repoName: detectedRoot,
    mode: 'local',
    packedContext: packed.packedContext,
    fileMap: packed.fileMap,
    stats: packed.stats,
  };
}

interface DropEntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  file?: (cb: (file: File) => void, errCb?: (err: unknown) => void) => void;
  createReader?: () => {
    readEntries: (cb: (entries: DropEntryLike[]) => void, errCb?: (err: unknown) => void) => void;
  };
}

/**
 * Recursively collects dropped files (including macOS/Windows Finder folders)
 * via DataTransferItem.webkitGetAsEntry while skipping heavy ignored directories.
 */
export async function extractDroppedFiles(
  dataTransfer: DataTransfer
): Promise<{ files: File[]; folderNameOverride?: string }> {
  const items = Array.from(dataTransfer.items ?? []);
  const entries = items
    .map(
      (item) =>
        ((item as DataTransferItem & {
          webkitGetAsEntry?: () => unknown;
        }).webkitGetAsEntry?.() as DropEntryLike | null) ?? null
    )
    .filter((entry): entry is DropEntryLike => Boolean(entry));

  if (entries.length === 0) {
    return { files: Array.from(dataTransfer.files ?? []) };
  }

  const collected: File[] = [];
  const rootDirName =
    entries.length === 1 && entries[0].isDirectory ? entries[0].name : undefined;

  async function readAllDirEntries(
    reader: NonNullable<DropEntryLike['createReader']> extends () => infer R ? R : never
  ): Promise<DropEntryLike[]> {
    const out: DropEntryLike[] = [];
    while (true) {
      const batch = await new Promise<DropEntryLike[]>((resolve) => {
        reader.readEntries(resolve, () => resolve([]));
      });
      if (batch.length === 0) break;
      out.push(...batch);
    }
    return out;
  }

  async function walkEntry(entry: DropEntryLike, prefix: string): Promise<void> {
    if (entry.isFile && entry.file) {
      const file = await new Promise<File | null>((resolve) => {
        entry.file?.(resolve, () => resolve(null));
      });
      if (!file) return;
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      Object.defineProperty(file, 'customRelativePath', {
        value: rel,
        configurable: true,
      });
      collected.push(file);
      return;
    }
    if (entry.isDirectory && entry.createReader) {
      if (IGNORED_DIRS.has(entry.name.toLowerCase())) return;
      const reader = entry.createReader();
      const children = await readAllDirEntries(reader);
      const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
      for (const child of children) {
        await walkEntry(child, nextPrefix);
      }
    }
  }

  for (const entry of entries) {
    await walkEntry(entry, '');
  }

  return { files: collected, folderNameOverride: rootDirName };
}

export function sanitizeMermaidCode(raw: string): string {
  let code = raw.trim();

  // Strip ```mermaid ... ``` or ``` ... ``` fences
  code = code.replace(/^```(?:mermaid)?\s*\n?/i, '');
  code = code.replace(/\n?```\s*$/i, '').trim();

  const lines = code.split(/\r?\n/).map((line) => line.trimEnd());
  const firstNonEmptyIdx = lines.findIndex((l) => l.trim().length > 0);
  if (firstNonEmptyIdx === -1) {
    return 'flowchart TD\n  N1["Empty Repository"]';
  }

  const firstLine = lines[firstNonEmptyIdx].trim();
  if (!/^(flowchart|graph)\s+(TD|TB|LR|RL|BT)/i.test(firstLine)) {
    lines.unshift('flowchart TD');
  }

  // Sanitize node labels like N1["Label ("nested")"] -> N1["Label 'nested'"]
  // and unquoted N1[Label (nested)] -> N1["Label nested"].
  const sanitizedLines = lines.map((line) => {
    const withQuotedFixed = line.replace(
      /\b([A-Za-z][A-Za-z0-9_]*)\s*\[\s*"([\s\S]*?)"\s*\]/g,
      (_match, id: string, inner: string) => {
        const safeInner = inner
          .replace(/"/g, "'")
          .replace(/[()[\]{}]/g, (ch) =>
            ch === '(' || ch === ')' ? ' ' : '-'
          )
          .replace(/\s+/g, ' ')
          .trim();
        return `${id}["${safeInner || id}"]`;
      }
    );
    return withQuotedFixed.replace(
      /\b([A-Za-z][A-Za-z0-9_]*)\s*\[([^"\n\]]+)\]/g,
      (_match, id: string, inner: string) => {
        const safeInner = inner
          .replace(/"/g, "'")
          .replace(/[()[\]{}]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        return `${id}["${safeInner || id}"]`;
      }
    );
  });

  return sanitizedLines.join('\n').trim();
}
