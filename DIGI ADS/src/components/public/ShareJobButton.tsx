import { useState } from 'react';
import { Share2, Check } from 'lucide-react';
import { toast } from 'sonner';

interface ShareJobButtonProps {
  jobTitle: string;
  jobUrl: string;
  className?: string;
}

export function ShareJobButton({ jobTitle, jobUrl, className = '' }: ShareJobButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareData = {
      title: jobTitle,
      text: `Check out this job opportunity: ${jobTitle}`,
      url: jobUrl,
    };

    // Try native Web Share API first
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // User cancelled or error — fall through to copy
      }
    }

    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(jobUrl);
      setCopied(true);
      toast.success('Job link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy link');
    }
  };

  return (
    <button
      onClick={handleShare}
      className={`flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95 ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-green-600" />
          <span className="text-green-700">Copied!</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          Share Job
        </>
      )}
    </button>
  );
}
