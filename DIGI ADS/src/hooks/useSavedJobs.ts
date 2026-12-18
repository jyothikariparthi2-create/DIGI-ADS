import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'digital_ads_saved_jobs';

function readFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeToStorage(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Persistent saved-jobs hook backed by localStorage.
 * No registration required. Works across page refreshes.
 */
export function useSavedJobs() {
  const [savedIds, setSavedIds] = useState<string[]>(() => readFromStorage());

  // Sync with storage changes from other tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setSavedIds(readFromStorage());
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const isSaved = useCallback((jobId: string) => savedIds.includes(jobId), [savedIds]);

  const saveJob = useCallback((jobId: string) => {
    setSavedIds(prev => {
      if (prev.includes(jobId)) return prev;
      const next = [...prev, jobId];
      writeToStorage(next);
      return next;
    });
  }, []);

  const unsaveJob = useCallback((jobId: string) => {
    setSavedIds(prev => {
      const next = prev.filter(id => id !== jobId);
      writeToStorage(next);
      return next;
    });
  }, []);

  const toggleSaved = useCallback(
    (jobId: string) => {
      if (savedIds.includes(jobId)) {
        unsaveJob(jobId);
      } else {
        saveJob(jobId);
      }
    },
    [savedIds, saveJob, unsaveJob]
  );

  return { savedIds, isSaved, saveJob, unsaveJob, toggleSaved };
}
