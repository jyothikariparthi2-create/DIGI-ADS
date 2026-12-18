import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import type { ClickTrackingEvent } from '@/types';

const CLICK_LOG_STORAGE_KEY = 'digital_ads_click_events';
let externalRedirectsEnabled = true;

export function setExternalRedirectsEnabled(enabled: boolean): void {
  externalRedirectsEnabled = enabled;
}

/**
 * Validates that an external application URL is well-formed and uses http/https.
 */
export function isValidExternalUrl(url: string | undefined | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Records an external application click event.
 * Future integration point: replace localStorage persistence with POST /api/v1/analytics/clicks.
 */
export function recordExternalClick(
  event: Omit<ClickTrackingEvent, 'timestamp'>,
  persistClickEvent = false,
): boolean {
  if (!externalRedirectsEnabled) {
    toast.error('External application redirects are currently disabled by the administrator.');
    return false;
  }

  const payload: ClickTrackingEvent = {
    ...event,
    timestamp: new Date().toISOString(),
  };

  try {
    const existingRaw = localStorage.getItem(CLICK_LOG_STORAGE_KEY);
    const existing: ClickTrackingEvent[] = existingRaw ? JSON.parse(existingRaw) : [];
    existing.push(payload);
    localStorage.setItem(CLICK_LOG_STORAGE_KEY, JSON.stringify(existing.slice(-200)));
  } catch {
    // Ignore storage quota errors in private browsing
  }

  if (
    persistClickEvent
    && ['job', 'internship', 'walk-in', 'drive', 'campaign', 'advertisement', 'promo-ad'].includes(event.entityType)
  ) {
    apiClient.post('/events/clicks', {
      entityType: event.entityType,
      entityId: event.entityId,
    }).catch((error: unknown) => {
      console.error('Unable to record the external content click.', error);
    });
  }
  return true;
}

/**
 * Handles the "Apply Now" / external redirect flow:
 * 1. Validates the official application URL exists and is safe.
 * 2. Records the external click via the tracking service.
 * 3. Notifies the candidate that they are leaving Digital Ads.
 * 4. Opens the official employer URL in a new tab with noopener,noreferrer.
 */
export function handleExternalApplicationRedirect(params: {
  entityType: ClickTrackingEvent['entityType'];
  entityId: string;
  targetUrl?: string;
  employerName?: string;
  persistJobClick?: boolean;
  persistClickEvent?: boolean;
}): boolean {
  const { entityType, entityId, targetUrl, employerName, persistJobClick, persistClickEvent } = params;

  if (!isValidExternalUrl(targetUrl)) {
    toast.error('Official application link is currently unavailable.');
    return false;
  }

  const recorded = recordExternalClick({
    entityType,
    entityId,
    targetUrl,
  }, persistClickEvent ?? persistJobClick);
  if (!recorded) return false;

  toast.info(
    employerName
      ? `Redirecting you to ${employerName}'s official application website...`
      : 'You are leaving Digital Ads to visit the official employer website.',
    { duration: 3500 }
  );

  window.open(targetUrl, '_blank', 'noopener,noreferrer');
  return true;
}
