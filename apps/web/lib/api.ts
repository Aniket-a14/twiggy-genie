export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export async function api<Body>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<Body> {
  const response = await fetch(path, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    headers: init.body === undefined ? {} : { 'content-type': 'application/json' },
    body: init.body === undefined ? null : JSON.stringify(init.body),
  });
  if (response.status === 401 && !path.startsWith('/api/auth')) {
    window.location.assign('/login');
  }
  const text = await response.text();
  const body = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    throw new ApiError(body?.code ?? 'ERROR', body?.message ?? 'Something went wrong');
  }
  return body as Body;
}

export const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong';
