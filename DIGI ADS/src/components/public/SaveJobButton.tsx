import { Bookmark } from 'lucide-react';
import { useSavedJobs } from '@/hooks/useSavedJobs';
import { toast } from 'sonner';

interface SaveJobButtonProps {
  jobId: string;
  jobTitle: string;
  className?: string;
}

export function SaveJobButton({ jobId, jobTitle, className = '' }: SaveJobButtonProps) {
  const { isSaved, toggleSaved } = useSavedJobs();
  const saved = isSaved(jobId);

  const handleToggle = () => {
    toggleSaved(jobId);
    if (!saved) {
      toast.success(`"${jobTitle}" saved for later!`);
    } else {
      toast.info(`"${jobTitle}" removed from saved jobs.`);
    }
  };

  return (
    <button
      onClick={handleToggle}
      className={`flex items-center gap-2 rounded-xl border ${
        saved
          ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700'
          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
      } px-4 py-2.5 text-sm font-semibold shadow-sm transition-all active:scale-95 ${className}`}
    >
      <Bookmark
        className={`h-4 w-4 ${saved ? 'fill-current' : ''}`}
        strokeWidth={saved ? 0 : 2}
      />
      {saved ? 'Saved' : 'Save Job'}
    </button>
  );
}
