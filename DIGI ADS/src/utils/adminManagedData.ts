type StoredArrayMode = 'replace' | 'merge';

function readRecords<T>(storageKey: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return fallback;
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed as T[] : fallback;
  } catch (error) {
    console.error(`Unable to read admin-managed data from "${storageKey}".`, error);
    return fallback;
  }
}

export function withAdminManagedArray<T>(storageKey: string, defaults: T[]): T[] {
  const currentRecords = (): T[] => {
    if (typeof window === 'undefined') return defaults;
    try {
      return window.localStorage.getItem(storageKey)
        ? readRecords(storageKey, defaults)
        : defaults;
    } catch (error) {
      console.error(`Unable to access admin-managed data "${storageKey}".`, error);
      return defaults;
    }
  };

  return new Proxy(defaults, {
    get(_target, property) {
      const records = currentRecords();
      const value = Reflect.get(records, property, records) as unknown;
      return typeof value === 'function' ? value.bind(records) : value;
    },
  });
}

export function withAdminManagedData<T extends { id: string }>(
  storageKey: string,
  defaults: T[],
  mode: StoredArrayMode = 'replace',
  deletedStorageKey?: string,
): T[] {
  const currentRecords = (): T[] => {
    try {
      if (typeof window === 'undefined' || !window.localStorage.getItem(storageKey)) return defaults;
      const stored = readRecords(storageKey, defaults);
      if (mode === 'replace') return stored;

      const deletedIds = deletedStorageKey ? readRecords<string>(deletedStorageKey, []) : [];
      const storedById = new Map(stored.map((item) => [item.id, item]));
      const merged = defaults
        .filter((item) => !deletedIds.includes(item.id))
        .map((item) => storedById.get(item.id) ?? item);
      const defaultIds = new Set(defaults.map((item) => item.id));
      return [
        ...merged,
        ...stored.filter((item) => !defaultIds.has(item.id)),
      ];
    } catch (error) {
      console.error(`Unable to access admin-managed data "${storageKey}".`, error);
      return defaults;
    }
  };

  return new Proxy(defaults, {
    get(_target, property) {
      const records = currentRecords();
      const value = Reflect.get(records, property, records) as unknown;
      return typeof value === 'function' ? value.bind(records) : value;
    },
  });
}
