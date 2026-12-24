export function parseApiErrorMessage(raw: string, fallback: string): string {
  const text = raw.trim();
  if (!text) return fallback;

  try {
    const json = JSON.parse(text) as { message?: string | string[] };
    if (Array.isArray(json.message) && json.message.length > 0) {
      return json.message.join(" ");
    }
    if (typeof json.message === "string" && json.message.trim()) {
      return json.message;
    }
  } catch {
    // La API también puede devolver texto plano.
  }

  return text;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return parseApiErrorMessage(error.message, fallback);
  }
  if (typeof error === "string" && error) {
    return parseApiErrorMessage(error, fallback);
  }
  return fallback;
}
