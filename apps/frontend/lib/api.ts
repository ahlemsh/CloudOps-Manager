const DEFAULT_API_URL = "http://localhost:3001/api/v1";

export function getApiBaseUrl(baseUrl = process.env.NEXT_PUBLIC_API_URL): string {
  const normalized = (baseUrl || DEFAULT_API_URL).replace(/\/+$/, "");
  return normalized.endsWith("/api/v1") ? normalized : `${normalized}/api/v1`;
}

export async function getApiErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const payload: unknown = await response.json().catch(() => null);
  if (typeof payload !== "object" || payload === null || !("message" in payload)) {
    return fallback;
  }

  const message = payload.message;
  if (typeof message === "string") return message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === "string").join(", ") || fallback;
  }
  if (typeof message === "object" && message !== null && "message" in message) {
    return typeof message.message === "string" ? message.message : fallback;
  }
  return fallback;
}
