/** Keep a small working set of successful reads. Concurrent callers share even slow reads. */
export function recentReads<K, V>(limit: number, keep: (value: V) => boolean = () => true) {
  const pending = new Map<K, Promise<V>>();
  const ready = new Map<K, Promise<V>>();

  return function read(key: K, load: () => Promise<V>): Promise<V> {
    const hit = ready.get(key);
    if (hit) {
      ready.delete(key);
      ready.set(key, hit);
      return hit;
    }
    const active = pending.get(key);
    if (active) return active;
    const request = load().then(value => {
      if (keep(value)) {
        ready.set(key, request);
        if (ready.size > limit) ready.delete(ready.keys().next().value!);
      }
      return value;
    }).finally(() => { pending.delete(key); });
    pending.set(key, request);
    return request;
  };
}
