type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string | null;
  body?: unknown;
};

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

export const isApiConfigured = API_BASE_URL.length > 0;

export class ApiError extends Error {
  constructor(message: string, public readonly status = 0) {
    super(message);
    this.name = 'ApiError';
  }
}

function messageFromBody(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const record = body as Record<string, unknown>;
  const value = record.message ?? record.error;
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const messages = value.filter((item): item is string => typeof item === 'string');
    return messages.length ? messages.join('. ') : undefined;
  }
  return undefined;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError('Configura EXPO_PUBLIC_API_URL en mobile/.env antes de conectar la app.');
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa la conexión y la URL de la API.');
  }

  const responseText = await response.text();
  let responseBody: unknown;
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText) as unknown;
    } catch {
      if (response.ok) {
        throw new ApiError('El servidor devolvió una respuesta que no es JSON.', response.status);
      }
    }
  }

  if (!response.ok) {
    throw new ApiError(
      messageFromBody(responseBody) || `Error del servidor (${response.status}).`,
      response.status,
    );
  }

  if (responseBody === undefined) {
    throw new ApiError('El servidor respondió sin datos.', response.status);
  }

  return responseBody as T;
}
