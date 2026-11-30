import type { ChatAttachment } from '../types/chat';
import { createId } from '../../utils/id';

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

const IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'markdown', 'csv', 'json', 'ts', 'tsx', 'js', 'jsx',
  'py', 'html', 'css', 'scss', 'xml', 'yaml', 'yml', 'sql', 'sh', 'log',
]);

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function processSelectedFiles(files: FileList | File[]): Promise<ChatAttachment[]> {
  const list = Array.from(files);
  const results: ChatAttachment[] = [];

  for (const file of list) {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const mime = file.type || '';

    if (file.size > MAX_FILE_BYTES) {
      results.push({
        id: createId('att'),
        name: file.name,
        mimeType: mime || 'application/octet-stream',
        size: file.size,
        kind: 'unsupported',
        unsupportedReason: 'Exceeds 8 MB size limit',
      });
      continue;
    }

    if (IMAGE_MIMES.has(mime)) {
      const base64 = await readAsBase64(file);
      results.push({
        id: createId('att'),
        name: file.name,
        mimeType: mime,
        size: file.size,
        kind: 'image',
        data: base64,
        previewUrl: `data:${mime};base64,${base64}`,
      });
      continue;
    }

    if (mime === 'application/pdf' || ext === 'pdf') {
      const base64 = await readAsBase64(file);
      results.push({
        id: createId('att'),
        name: file.name,
        mimeType: 'application/pdf',
        size: file.size,
        kind: 'pdf',
        data: base64,
      });
      continue;
    }

    if (mime.startsWith('text/') || mime === 'application/json' || TEXT_EXTENSIONS.has(ext)) {
      const text = await file.text();
      results.push({
        id: createId('att'),
        name: file.name,
        mimeType: mime || 'text/plain',
        size: file.size,
        kind: 'text',
        data: text,
      });
      continue;
    }

    results.push({
      id: createId('att'),
      name: file.name,
      mimeType: mime || 'application/octet-stream',
      size: file.size,
      kind: 'unsupported',
      unsupportedReason: 'Unsupported binary format (use PDF, TXT, Markdown, CSV, JSON, code, or images)',
    });
  }

  return results;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
