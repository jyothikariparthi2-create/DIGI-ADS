import { useEffect, useRef } from 'react';
import { X, ExternalLink, Shield } from 'lucide-react';

interface ExternalRedirectDialogProps {
  isOpen: boolean;
  companyName: string;
  targetUrl: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ExternalRedirectDialog({
  isOpen,
  companyName,
  targetUrl,
  onConfirm,
  onCancel,
}: ExternalRedirectDialogProps) {
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Focus confirm button when dialog opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => confirmBtnRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Trap focus and close on Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }
      // Trap focus within dialog
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  // Extract domain for display
  let domain = '';
  try {
    domain = new URL(targetUrl).hostname;
  } catch {
    domain = targetUrl;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="redirect-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Dialog panel */}
      <div
        ref={dialogRef}
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Top accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500" />

        <div className="p-6">
          {/* Close button */}
          <button
            onClick={onCancel}
            aria-label="Close dialog"
            className="absolute right-4 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Icon */}
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100">
            <ExternalLink className="h-7 w-7 text-indigo-600" />
          </div>

          {/* Title */}
          <h2
            id="redirect-dialog-title"
            className="font-display text-xl font-bold text-slate-900"
          >
            You're leaving Digital Ads
          </h2>

          {/* Body */}
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            You will be redirected to the official application website of{' '}
            <span className="font-semibold text-slate-900">{companyName}</span>. Complete
            your application directly on their website.
          </p>

          {/* Destination */}
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Shield className="h-4 w-4 shrink-0 text-green-600" />
            <span className="truncate text-xs font-medium text-slate-700">{domain}</span>
          </div>

          {/* Safety note */}
          <p className="mt-3 text-xs text-slate-500">
            Digital Ads does not handle your application. We only help you discover official
            opportunities.
          </p>

          {/* Actions */}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              onClick={onCancel}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:flex-none"
            >
              Cancel
            </button>
            <button
              ref={confirmBtnRef}
              onClick={onConfirm}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-700 hover:to-purple-700 active:scale-95 sm:flex-none"
            >
              Continue to Application
              <ExternalLink className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
