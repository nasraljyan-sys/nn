import { classOfMime } from '@/lib/campaigns/file-type';
import type { UploadRules } from '@/lib/campaigns/types';
import type { ActionFailure, ErrorCode } from '@/lib/errors';

/** The parts of an upload that can be checked without a browser. ContentUploader puts them together. */

const MB = 1024 * 1024;

/**
 * What the browser can already see is wrong with a file, so that nobody waits for a long
 * upload to be refused. Only a courtesy: the server looks at the bytes and decides. A file
 * whose type the browser does not know has an empty `type`, which is not accepted either.
 */
export function objectionTo(file: { type: string; size: number }, rules: UploadRules): ErrorCode | null {
  const group = classOfMime(file.type);
  if (group === null || !rules.types.includes(file.type) || file.size === 0) return 'FILE_TYPE_NOT_ALLOWED';
  return file.size > rules.limits_mb[group] * MB ? 'FILE_TOO_LARGE' : null;
}

/** The longest title the server takes (lib/validation/campaigns.ts). */
const MAX_TITLE = 160;

/**
 * What a file is called in the content: the title typed for it, numbered when it was typed
 * for several files, otherwise the file's own name.
 */
export function titleOf(typed: string, fileName: string, index: number, count: number): string {
  const title = typed.trim();
  if (title === '') return fileName.slice(0, MAX_TITLE);
  if (count === 1) return title.slice(0, MAX_TITLE);
  const number = ` ${index + 1}`;
  return `${title.slice(0, MAX_TITLE - number.length)}${number}`;
}

/**
 * Why storage did not take a file. It may answer 400 to everything and put the real status
 * in the body, so both are read; whatever is neither a size nor a type is an upload that did
 * not arrive.
 */
export function storageObjection(status: number, body: string): ErrorCode {
  let inside: unknown = null;
  try {
    inside = (JSON.parse(body) as { statusCode?: unknown } | null)?.statusCode;
  } catch {
    // Not JSON: the status of the answer is all there is.
  }
  const codes = [String(status), String(inside)];
  if (codes.includes('413')) return 'FILE_TOO_LARGE';
  if (codes.includes('415')) return 'FILE_TYPE_NOT_ALLOWED';
  return 'UPLOAD_NOT_FOUND';
}

export type SendResult = 'sent' | 'cancelled' | ErrorCode;

/**
 * Sends a file to the address signed for it. `XMLHttpRequest`, because `fetch` cannot say
 * how much has gone. `onPercent` hears each whole percent once.
 */
export function sendFile(uploadUrl: string, file: File, { onPercent, signal }: { onPercent: (percent: number) => void; signal: AbortSignal }): Promise<SendResult> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve('cancelled');
    const request = new XMLHttpRequest();
    let last = 0;
    request.open('PUT', uploadUrl);
    request.setRequestHeader('content-type', file.type);
    request.setRequestHeader('x-upsert', 'false');
    request.upload.onprogress = (event) => {
      const percent = event.lengthComputable && event.total > 0 ? Math.floor((event.loaded / event.total) * 100) : 0;
      if (percent > last) onPercent((last = percent));
    };
    request.onload = () => resolve(request.status >= 200 && request.status < 300 ? 'sent' : storageObjection(request.status, request.responseText));
    request.onerror = () => resolve('UPLOAD_NOT_FOUND');
    request.onabort = () => resolve('cancelled');
    signal.addEventListener('abort', () => request.abort(), { once: true });
    request.send(file);
  });
}

/** A server action does not answer at all when the connection is lost. */
export async function answered<T>(call: Promise<T>): Promise<T | ActionFailure> {
  try {
    return await call;
  } catch {
    return { ok: false, code: 'UPLOAD_NOT_FOUND' };
  }
}
