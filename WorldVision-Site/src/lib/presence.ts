/** In-memory присутствие редакторов (для production — Redis pub/sub / WebSocket). */
const g = globalThis as typeof globalThis & { __wvPresence?: Map<number, Map<number, { name: string; ts: number }>> };
const store = (g.__wvPresence ??= new Map());

export function touch(scriptId: number, userId: number, name: string) {
  let m = store.get(scriptId);
  if (!m) store.set(scriptId, (m = new Map()));
  m.set(userId, { name, ts: Date.now() });
}

export function active(scriptId: number, exceptUserId?: number) {
  const m = store.get(scriptId);
  if (!m) return [];
  const now = Date.now();
  const out: string[] = [];
  for (const [uid, v] of m) {
    if (now - v.ts > 15_000) m.delete(uid);
    else if (uid !== exceptUserId) out.push(v.name);
  }
  return out;
}
