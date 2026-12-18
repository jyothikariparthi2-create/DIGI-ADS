import { apiClient } from '@/api/client';

const TOKEN_PREFIX = 'digital_ads_google_form_application_';

export type ExternalApplicationStatus = 'NotStarted' | 'Pending' | 'Applied';

function tokenStorageKey(jobSlug: string): string {
  return `${TOKEN_PREFIX}${jobSlug}`;
}

export function getSavedExternalApplicationToken(jobSlug: string): string | null {
  const saved = localStorage.getItem(tokenStorageKey(jobSlug));
  return saved && /^[0-9a-f-]{36}$/i.test(saved) ? saved : null;
}

export function getOrCreateExternalApplicationToken(jobSlug: string): string {
  const key = tokenStorageKey(jobSlug);
  const existing = getSavedExternalApplicationToken(jobSlug);
  if (existing) return existing;

  const trackingToken = crypto.randomUUID();
  localStorage.setItem(key, trackingToken);
  return trackingToken;
}

export async function beginExternalJobApplication(jobSlug: string, trackingToken: string) {
  const { data } = await apiClient.post<{ status: ExternalApplicationStatus; formUrl: string }>(
    '/google-form-applications',
    { jobSlug, trackingToken },
  );
  return data;
}

export async function getExternalJobApplicationStatus(
  trackingToken: string,
): Promise<ExternalApplicationStatus> {
  const { data } = await apiClient.get<{ status: ExternalApplicationStatus }>(
    '/google-form-applications/status',
    { headers: { Authorization: `Bearer ${trackingToken}` } },
  );
  return data.status;
}
