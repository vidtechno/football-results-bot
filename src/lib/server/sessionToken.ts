/** JWT ichidan session_id ni o'qiydi (imzo getUser() orqali alohida tekshiriladi). */
export function sessionIdFromToken(token?: string | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const json = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    const sid = typeof json?.session_id === 'string' ? json.session_id : null;
    return sid && /^[0-9a-f-]{36}$/i.test(sid) ? sid : null;
  } catch {
    return null;
  }
}
