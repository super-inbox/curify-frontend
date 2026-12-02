/** Bounded cache of successful results; concurrent callers share one operation. */
export function createAsyncResultCache<T>(ttlMs: number, maxEntries: number) {
  const values = new Map<string, { expires: number; value: T }>();
  const pending = new Map<string, Promise<T>>();
  return async (key: string, load: () => Promise<T>, cacheable: (value: T) => boolean = () => true): Promise<T> => {
    const hit = values.get(key);
    if (hit && hit.expires > Date.now()) return structuredClone(hit.value);
    if (hit) values.delete(key);
    let request = pending.get(key);
    if (!request) {
      request = load().then(value => {
        if (cacheable(value)) {
          if (values.size >= maxEntries) values.delete(values.keys().next().value!);
          values.set(key, { expires: Date.now() + ttlMs, value: structuredClone(value) });
        }
        return value;
      }).finally(() => pending.delete(key));
      pending.set(key, request);
    }
    return structuredClone(await request);
  };
}
