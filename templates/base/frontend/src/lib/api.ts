type Envelope<T> = {
  data: T;
  message: string;
};

const viteUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL;
const nextUrl = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_API_URL : undefined;

export const API_ORIGIN = (viteUrl || nextUrl || 'http://localhost:8080').replace(/\/+$/, '');
export const SWAGGER_URL = API_ORIGIN + '/swagger-ui.html';

export async function request<T>(route: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(API_ORIGIN + '/api' + route, options);
  let result: Envelope<T> | null = null;
  try {
    result = (await response.json()) as Envelope<T>;
  } catch {
    result = null;
  }
  if (!response.ok) {
    const fields = result?.data && typeof result.data === 'object'
      ? Object.entries(result.data).map(([key, value]) => key + ': ' + value)
      : [];
    throw new Error(fields.join(', ') || result?.message || 'İstek başarısız (' + response.status + ').');
  }
  if (!result) {
    throw new Error('Sunucudan geçersiz yanıt alındı.');
  }
  return result.data;
}
