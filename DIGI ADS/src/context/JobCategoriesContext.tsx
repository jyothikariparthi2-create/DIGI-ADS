import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { JOB_CATEGORIES } from '@/constants';
import { categoryService } from '@/services/categoryService';

interface JobCategoriesContextValue {
  categories: string[];
  refreshCategories: () => Promise<void>;
}

const JobCategoriesContext = createContext<JobCategoriesContextValue | undefined>(undefined);

export function JobCategoriesProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<string[]>([...JOB_CATEGORIES]);

  const refreshCategories = useCallback(async () => {
    const records = await categoryService.listPublic();
    setCategories(records.map(({ name }) => name));
  }, []);

  useEffect(() => {
    refreshCategories().catch((error: unknown) => {
      console.error('Unable to load job categories.', error);
    });
  }, [refreshCategories]);

  return (
    <JobCategoriesContext.Provider value={{ categories, refreshCategories }}>
      {children}
    </JobCategoriesContext.Provider>
  );
}

export function useJobCategories(): JobCategoriesContextValue {
  const context = useContext(JobCategoriesContext);
  if (!context) {
    throw new Error('useJobCategories must be used within a JobCategoriesProvider');
  }
  return context;
}
