/**
 * Toast helper — thin wrapper around `sonner` so the rest of the codebase
 * imports from a single internal path and we keep sonner details encapsulated.
 *
 * Usage:
 *   import { toast } from '@/components/ui/Toast';
 *   toast.success('Job saved!');
 *   toast.error('Something went wrong.');
 */
export { toast } from 'sonner';
export type { ExternalToast } from 'sonner';
