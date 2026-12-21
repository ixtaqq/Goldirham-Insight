// Storage can be missing or blocked, so a failed read or write leaves the value in memory for this page view.
export function browserStore<T>(area: "localStorage" | "sessionStorage", key: string, parse: (raw: string | null) => T, empty: T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const storage = () => {
    try {
      return window[area];
    } catch {
      return null;
    }
  };
  const read = () => {
    try {
      return storage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };
  const onStorage = (event: StorageEvent) => {
    if (event.storageArea !== storage() || (event.key !== null && event.key !== key)) return;
    value = parse(event.newValue);
    listeners.forEach((listener) => listener());
  };
  return {
    empty,
    get: () => (value ??= parse(read())),
    set(next: T) {
      value = next;
      try {
        storage()?.setItem(key, JSON.stringify(next));
      } catch {
        // Kept in memory only.
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      if (!listeners.size) window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener("storage", onStorage);
      };
    },
  };
}
