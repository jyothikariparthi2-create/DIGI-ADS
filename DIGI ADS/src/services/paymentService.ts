import { apiClient } from '@/api/client';

const SESSION_PREFIX = 'digital_ads_payment_session_';

export interface PaymentTransaction {
  id: string;
  candidateName: string;
  candidateEmail: string;
  candidateMobile: string;
  jobTitle: string;
  companyName: string;
  amount: number;
  currency: string;
  paymentMethod: 'PhonePeManual' | 'Razorpay';
  manualPaymentReference: string | null;
  manualPaymentSubmittedAt: string | null;
  manualPaymentReviewNote: string | null;
  transactionId: string;
  status: 'Created' | 'Pending' | 'Successful' | 'Failed' | 'Cancelled' | 'Refunded';
  paymentTimestamp: string | null;
  receiptReference: string;
  createdAt: string;
}

export interface PaymentSession {
  accessToken: string;
  idempotencyKey: string;
  transactionId?: string;
}

function sessionKey(slug: string): string {
  return `${SESSION_PREFIX}${slug}`;
}

export function getPaymentSession(slug: string): PaymentSession {
  const saved = sessionStorage.getItem(sessionKey(slug));
  if (saved) {
    try {
      return JSON.parse(saved) as PaymentSession;
    } catch (error: unknown) {
      console.error('Unable to restore the payment session.', error);
    }
  }
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const accessToken = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  const session: PaymentSession = {
    accessToken,
    idempotencyKey: crypto.randomUUID(),
  };
  sessionStorage.setItem(sessionKey(slug), JSON.stringify(session));
  return session;
}

export function savePaymentSession(slug: string, session: PaymentSession): void {
  sessionStorage.setItem(sessionKey(slug), JSON.stringify(session));
}

export function getAccessTokenForTransaction(transactionId: string): string | null {
  for (let index = 0; index < sessionStorage.length; index += 1) {
    const key = sessionStorage.key(index);
    if (!key?.startsWith(SESSION_PREFIX)) continue;
    const value = sessionStorage.getItem(key);
    if (!value) continue;
    try {
      const session = JSON.parse(value) as PaymentSession;
      if (session.transactionId === transactionId) return session.accessToken;
    } catch (error: unknown) {
      console.error('Unable to read a saved payment session.', error);
    }
  }
  return null;
}

export function getSavedAccessTokens(): string[] {
  const tokens: string[] = [];
  for (let index = 0; index < sessionStorage.length; index += 1) {
    const key = sessionStorage.key(index);
    if (!key?.startsWith(SESSION_PREFIX)) continue;
    const value = sessionStorage.getItem(key);
    if (!value) continue;
    try {
      const session = JSON.parse(value) as PaymentSession;
      if (session.accessToken) tokens.push(session.accessToken);
    } catch (error: unknown) {
      console.error('Unable to read a saved payment session.', error);
    }
  }
  return [...new Set(tokens)].slice(0, 20);
}

export async function getTransaction(transactionId: string, accessToken: string) {
  const { data } = await apiClient.get<{ transaction: PaymentTransaction }>(
    `/payments/${encodeURIComponent(transactionId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.transaction;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
  }
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  notes: { receiptReference: string };
  theme: { color: string };
  handler: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void;
  modal: { ondismiss: () => void };
}

export async function loadRazorpayCheckout(): Promise<void> {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Payment checkout could not be loaded.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Payment checkout could not be loaded.'));
    document.body.appendChild(script);
  });
  if (!window.Razorpay) throw new Error('Payment checkout is unavailable.');
}
