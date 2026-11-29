import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getAuthSecret } from './auth.ts';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'text/plain': '.txt',
};

export function getVaultRoot(): string {
  const configured = process.env.STORAGE_ROOT || './data/vault';
  const resolved = path.resolve(process.cwd(), configured);
  if (!fs.existsSync(resolved)) {
    fs.mkdirSync(resolved, { recursive: true });
  }
  return resolved;
}

export function savePrivateDocument(params: {
  originalFilename: string;
  mimeType: string;
  base64Content: string;
}): {
  storedFilename: string;
  sizeBytes: number;
  checksumSha256: string;
} {
  const ext = ALLOWED_MIME_TYPES[params.mimeType];
  if (!ext) {
    throw new Error('Unsupported file type. Allowed formats: PDF, DOCX, XLSX, PNG, JPG, TXT.');
  }

  const cleanBase64 = params.base64Content.includes(',')
    ? params.base64Content.split(',')[1]
    : params.base64Content;
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > MAX_FILE_BYTES) {
    throw new Error('File exceeds the 10 MB security limit.');
  }

  const checksumSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const storedFilename = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  const vaultRoot = getVaultRoot();
  const targetPath = path.resolve(vaultRoot, storedFilename);

  if (!targetPath.startsWith(vaultRoot + path.sep)) {
    throw new Error('Invalid storage path.');
  }

  fs.writeFileSync(targetPath, buffer);
  return {
    storedFilename,
    sizeBytes: buffer.length,
    checksumSha256,
  };
}

export function resolveVaultFile(storedFilename: string): string {
  const vaultRoot = getVaultRoot();
  const safeName = path.basename(storedFilename);
  const targetPath = path.resolve(vaultRoot, safeName);
  if (!targetPath.startsWith(vaultRoot + path.sep)) {
    throw new Error('Invalid document path.');
  }
  return targetPath;
}

export function createSignedDownloadToken(documentId: number, userId: number, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${documentId}:${userId}:${exp}`;
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64url');
}

export function verifySignedDownloadToken(token: string, expectedDocId: number): { userId: number } | null {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const parts = decoded.split(':');
    if (parts.length !== 4) return null;
    const [docIdStr, userIdStr, expStr, sig] = parts;
    if (Number(docIdStr) !== expectedDocId) return null;
    if (Number(expStr) < Math.floor(Date.now() / 1000)) return null;
    const payload = `${docIdStr}:${userIdStr}:${expStr}`;
    const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('hex');
    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    return { userId: Number(userIdStr) };
  } catch {
    return null;
  }
}
