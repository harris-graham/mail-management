import { apiErrorSchema } from '@mail/shared';
import type { z } from 'zod';
import { fr } from '@/i18n/fr';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** Called when the server says the session is gone, so the app can send the user to the login page. */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

async function toError(res: Response): Promise<ApiRequestError> {
  const parsed = apiErrorSchema.safeParse(await res.json().catch(() => null));
  return parsed.success
    ? new ApiRequestError(res.status, parsed.data.code, parsed.data.message)
    : new ApiRequestError(res.status, 'UNKNOWN', fr.common.unexpectedError);
}

/**
 * Sends a request and validates the response against `schema`, so a server change that the
 * client does not understand fails loudly here instead of corrupting the UI.
 */
export async function request<S extends z.ZodType>(
  schema: S,
  method: Method,
  path: string,
  body?: unknown,
): Promise<z.infer<S>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError(0, 'NETWORK', fr.common.networkError);
  }
  if (!res.ok) {
    const error = await toError(res);
    // Auth calls (the "am I signed in?" probe, login, logout) legitimately return 401 for
    // anonymous visitors; only a 401 on real data means a session that expired mid-use.
    if (res.status === 401 && !path.startsWith('/api/auth/')) onUnauthorized();
    throw error;
  }
  if (res.status === 204) return schema.parse(undefined);
  return schema.parse(await res.json());
}

export function withQuery(path: string, params?: Record<string, string | number | undefined>) {
  const entries = Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== '');
  if (entries.length === 0) return path;
  return `${path}?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)]))}`;
}
