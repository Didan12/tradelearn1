export type Search = Promise<Record<string, string | string[] | undefined>>;
/** Reads the named query parameters as trimmed, length-limited strings. */
export async function pick<K extends string>(search: Search, ...keys: K[]): Promise<Partial<Record<K, string>>> {
  const all = await search;
  const out: Partial<Record<K, string>> = {};
  for (const k of keys) {
    const v = all[k];
    const s = (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100);
    if (s) out[k] = s;
  }
  return out;
}
