import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  useExternalJobApplicationStatus,
  type ApplicationLinkStatus,
} from '@/hooks/useExternalJobApplicationStatus';

interface GoogleFormApplyLinkProps {
  jobSlug: string;
  className?: string;
  children: (status: Exclude<ApplicationLinkStatus, 'Applied'>) => ReactNode;
  appliedContent: ReactNode;
}

export function GoogleFormApplyLink({
  jobSlug,
  className,
  children,
  appliedContent,
}: GoogleFormApplyLinkProps) {
  const status = useExternalJobApplicationStatus(jobSlug);
  if (status === 'Applied') return <>{appliedContent}</>;

  return (
    <Link
      to={`/jobs/${encodeURIComponent(jobSlug)}/apply`}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children(status)}
    </Link>
  );
}
