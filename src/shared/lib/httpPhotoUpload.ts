import { ApiRequestFailure, authenticatedFetch, readApiJson } from './http';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

interface UploadTarget {
  uploadUrl: string;
  photoRef: string;
  expiresAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseImageDataUrl(dataUrl: string): { contentType: string; bytes: Uint8Array } {
  const match = /^data:(image\/(?:jpeg|png|webp|heic));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw new ApiRequestFailure('invalid_input');

  try {
    const binary = atob(match[2]);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    if (bytes.length === 0 || bytes.length > MAX_UPLOAD_BYTES) {
      throw new ApiRequestFailure('invalid_input');
    }
    return { contentType: match[1], bytes };
  } catch (cause) {
    if (cause instanceof ApiRequestFailure) throw cause;
    throw new ApiRequestFailure('invalid_input', undefined, { cause });
  }
}

function isUploadTarget(value: unknown): value is UploadTarget {
  if (!isRecord(value)) return false;
  return typeof value.uploadUrl === 'string' && typeof value.photoRef === 'string' &&
    value.photoRef.length > 0 && value.photoRef.length <= 1024 &&
    typeof value.expiresAt === 'string' && Number.isFinite(Date.parse(value.expiresAt));
}

export async function uploadPhoto(baseUrl: string, token: string, dataUrl: string): Promise<string> {
  const { contentType, bytes } = parseImageDataUrl(dataUrl);
  const targetResponse = await authenticatedFetch(baseUrl, token, '/uploads', {
    method: 'POST',
    body: JSON.stringify({ contentType, sizeBytes: bytes.length }),
  });
  if (!targetResponse.ok) throw new ApiRequestFailure('http', targetResponse.status);

  const targetBody = await readApiJson(targetResponse);
  if (!isUploadTarget(targetBody)) throw new ApiRequestFailure('invalid_response');

  let targetUrl: URL;
  try {
    targetUrl = new URL(targetBody.uploadUrl);
  } catch (cause) {
    throw new ApiRequestFailure('invalid_response', undefined, { cause });
  }
  if (targetUrl.protocol !== 'https:') throw new ApiRequestFailure('invalid_response');

  const fileBuffer = new ArrayBuffer(bytes.length);
  new Uint8Array(fileBuffer).set(bytes);
  let uploadResponse: Response;
  try {
    uploadResponse = await fetch(targetUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: new Blob([fileBuffer], { type: contentType }),
    });
  } catch (cause) {
    throw new ApiRequestFailure('network', undefined, { cause });
  }
  if (!uploadResponse.ok) throw new ApiRequestFailure('http', uploadResponse.status);
  return targetBody.photoRef;
}
