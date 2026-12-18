import { Toaster } from 'sonner';
import { AuthProvider } from '@/context/AuthContext';
import { JobCategoriesProvider } from '@/context/JobCategoriesContext';
import { AppRouter } from '@/routes/AppRouter';

export function App() {
  return (
    <AuthProvider>
      <JobCategoriesProvider>
        <AppRouter />
      </JobCategoriesProvider>
      <Toaster position="top-right" richColors closeButton />
    </AuthProvider>
  );
}

export default App;
