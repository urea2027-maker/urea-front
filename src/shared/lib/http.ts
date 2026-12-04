export type ApiRequestFailureKind = 'network' | 'invalid_input' | 'invalid_response' | 'http';

export class ApiRequestFailure extends Error {
  constructor(
    readonly kind: ApiRequestFailureKind,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(kind, options);
    this.name = 'ApiRequestFailure';
  }
}

export async function authenticatedFetch(
  baseUrl: string,
  token: string,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  if (!token) throw new ApiRequestFailure('invalid_input');
  const base = baseUrl.replace(/\/+$/, '');
  const url = new URL(path.replace(/^\/+/, ''), `${base}/`).toString();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    return await fetch(url, { ...init, headers });
  } catch (cause) {
    throw new ApiRequestFailure('network', undefined, { cause });
  }
}

export async function readApiJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch (cause) {
    throw new ApiRequestFailure('invalid_response', response.status, { cause });
  }
}
