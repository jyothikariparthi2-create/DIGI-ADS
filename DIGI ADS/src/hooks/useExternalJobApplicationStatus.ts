import { useEffect, useState } from 'react';
import {
  getSavedExternalApplicationToken,
  getExternalJobApplicationStatus,
  type ExternalApplicationStatus,
} from '@/services/externalJobApplicationService';

export type ApplicationLinkStatus = ExternalApplicationStatus | 'Unknown';

export function useExternalJobApplicationStatus(jobSlug: string): ApplicationLinkStatus {
  const [status, setStatus] = useState<ApplicationLinkStatus>('NotStarted');

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    const clearTimer = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    const refreshStatus = async () => {
      clearTimer();
      try {
        const trackingToken = getSavedExternalApplicationToken(jobSlug);
        if (!trackingToken) {
          setStatus('NotStarted');
          return;
        }
        const currentStatus = await getExternalJobApplicationStatus(trackingToken);
        if (!active) return;
        setStatus(currentStatus);
        if (currentStatus === 'Pending' && document.visibilityState === 'visible') {
          timer = window.setTimeout(() => void refreshStatus(), 4000);
        }
      } catch (error: unknown) {
        console.error('Unable to check Google Form application status.', error);
        if (active) setStatus('Unknown');
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshStatus();
      } else {
        clearTimer();
      }
    };
    const handleStorageChange = (event: StorageEvent) => {
      if (!event.key?.startsWith('digital_ads_google_form_application_')) return;
      void refreshStatus();
    };

    void refreshStatus();
    window.addEventListener('focus', handleVisibilityChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      active = false;
      clearTimer();
      window.removeEventListener('focus', handleVisibilityChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [jobSlug]);

  return status;
}
