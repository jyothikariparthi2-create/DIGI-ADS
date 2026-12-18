import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, ExternalLink, LockKeyhole, ReceiptText, ShieldCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { JobApplicationForm } from '@/components/public/JobApplicationForm';
import { ROUTES } from '@/constants';
import { handleExternalApplicationRedirect, isValidExternalUrl } from '@/services/clickTrackingService';
import {
  getAccessTokenForTransaction,
  getPaymentSession,
  getSavedAccessTokens,
  getTransaction,
  loadRazorpayCheckout,
  savePaymentSession,
  type PaymentSession,
  type PaymentTransaction,
  type RazorpayCheckoutOptions,
} from '@/services/paymentService';
import type { JobAdvertisement } from '@/types';

const APPLICATION_FEE = 20_000;

interface PaymentConfiguration {
  configured: boolean;
  paymentMode: 'phonepe_manual' | 'razorpay';
  paymentQrImageUrl: string | null;
  externalRedirectsEnabled: boolean;
  supportEmail: string | null;
  amount: number;
  currency: string;
  notice: string;
  refundPolicyText: string | null;
  publicKeyId: string | null;
}

function PaymentPanel({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">{children}</div>
    </main>
  );
}

function amountInRupees(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount / 100);
}

function getErrorMessage(error: unknown): string {
  if (isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to complete this request. Please try again.';
  }
  return error instanceof Error ? error.message : 'Unable to complete this request.';
}

function loadSavedSession(slug: string): PaymentSession {
  return getPaymentSession(slug);
}

export function JobApplicationPaymentPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState<JobAdvertisement | null>(null);
  const [configuration, setConfiguration] = useState<PaymentConfiguration | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidateMobile, setCandidateMobile] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedRefundPolicy, setAcceptedRefundPolicy] = useState(false);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<{ item: JobAdvertisement }>(`/jobs/${encodeURIComponent(slug)}`),
      apiClient.get<PaymentConfiguration>('/payments/configuration'),
    ]).then(([jobResult, configurationResult]) => {
      if (!active) return;
      setJob(jobResult.data.item);
      setConfiguration(configurationResult.data);
    }).catch((error: unknown) => {
      if (!active) return;
      console.error('Unable to load payment application details.', error);
      setLoadError(getErrorMessage(error));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const jobIsAvailable = useMemo(() => {
    if (!job || job.status !== 'published') return false;
    return new Date(`${job.applicationDeadline}T23:59:59.999Z`) >= new Date();
  }, [job]);
  const hasValidApplicationUrl = isValidExternalUrl(job?.officialApplicationUrl);

  async function handlePay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!job || !configuration?.configured) return;
    setPaying(true);
    try {
      const session = loadSavedSession(slug);
      const { data } = await apiClient.post<{
        alreadySuccessful: boolean;
        transaction?: PaymentTransaction;
        transactionId?: string;
        paymentMethod?: PaymentTransaction['paymentMethod'];
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        receiptReference?: string;
      }>('/payments/orders', {
        slug,
        candidateName: candidateName.trim(),
        candidateEmail: candidateEmail.trim(),
        candidateMobile: candidateMobile.trim(),
        termsAccepted: acceptedTerms,
        refundPolicyAccepted: acceptedRefundPolicy,
        accessToken: session.accessToken,
        idempotencyKey: session.idempotencyKey,
      });

      if (data.alreadySuccessful && data.transaction) {
        const updatedSession = { ...session, transactionId: data.transaction.id };
        savePaymentSession(slug, updatedSession);
        navigate(`/payment/success?paymentId=${encodeURIComponent(data.transaction.id)}`);
        return;
      }

      if (!data.transactionId) {
        throw new Error('The payment order response was incomplete.');
      }
      const updatedSession = { ...session, transactionId: data.transactionId };
      savePaymentSession(slug, updatedSession);
      if (data.paymentMethod === 'PhonePeManual') {
        navigate(`/payment/success?paymentId=${encodeURIComponent(data.transactionId)}`);
        return;
      }
      if (!data.orderId || !data.keyId) {
        throw new Error('The payment order response was incomplete.');
      }
      await loadRazorpayCheckout();
      const checkoutOptions: RazorpayCheckoutOptions = {
        key: data.keyId,
        amount: data.amount ?? APPLICATION_FEE,
        currency: data.currency ?? 'INR',
        name: 'Digital Ads',
        description: `Application fee — ${job.title}`,
        order_id: data.orderId,
        prefill: {
          name: candidateName.trim(),
          email: candidateEmail.trim(),
          contact: candidateMobile.trim(),
        },
        notes: { receiptReference: data.receiptReference ?? '' },
        theme: { color: '#4338ca' },
        handler: (response) => {
          void apiClient.post<{ transaction: PaymentTransaction }>(
            `/payments/${encodeURIComponent(data.transactionId!)}/verify`,
            response,
            { headers: { Authorization: `Bearer ${session.accessToken}` } },
          ).then(({ data: result }) => {
            if (result.transaction.status === 'Successful') {
              navigate(`/payment/success?paymentId=${encodeURIComponent(result.transaction.id)}`);
            } else {
              navigate(`/payment/failure?paymentId=${encodeURIComponent(result.transaction.id)}&job=${encodeURIComponent(slug)}`);
            }
          }).catch((error: unknown) => {
            console.error('Payment verification did not complete.', error);
            navigate(`/payment/failure?paymentId=${encodeURIComponent(data.transactionId!)}&job=${encodeURIComponent(slug)}`);
          });
        },
        modal: {
          ondismiss: () => {
            void apiClient.post(
              `/payments/${encodeURIComponent(data.transactionId!)}/cancel`,
              {},
              { headers: { Authorization: `Bearer ${session.accessToken}` } },
            ).catch((error: unknown) => {
              console.error('Unable to update the cancelled payment status.', error);
            });
            navigate(`/payment/failure?paymentId=${encodeURIComponent(data.transactionId!)}&job=${encodeURIComponent(slug)}&cancelled=true`);
          },
        },
      };
      if (!window.Razorpay) throw new Error('Payment checkout is unavailable.');
      new window.Razorpay(checkoutOptions).open();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return <PaymentPanel><p role="status" className="text-center text-slate-600">Loading job and payment details...</p></PaymentPanel>;
  }
  if (loadError || !job) {
    return (
      <PaymentPanel>
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Unable to load application</h1>
          <p role="alert" className="mt-2 text-sm text-slate-600">{loadError || 'This job is unavailable.'}</p>
          <Link className="mt-5 inline-flex text-sm font-semibold text-indigo-700" to={ROUTES.JOBS}>Browse jobs</Link>
        </div>
      </PaymentPanel>
    );
  }

  if (job.employmentType === 'Internship') {
    const internshipApplicationAvailable = jobIsAvailable
      && hasValidApplicationUrl
      && Boolean(configuration?.externalRedirectsEnabled);
    return (
      <PaymentPanel>
        <div className="rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
          <img src={job.companyLogo} alt={`${job.companyName} logo`} className="mx-auto h-16 w-16 rounded-xl border border-slate-100 object-contain p-1" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{job.title}</h1>
          <p className="mt-2 text-sm text-slate-600">{job.companyName} · {job.location}</p>
          <p className="mx-auto mt-5 max-w-xl rounded-xl bg-emerald-50 p-4 text-sm leading-6 text-emerald-900">
            Internship applications are not subject to the ₹200 job application fee.
          </p>
          {!internshipApplicationAvailable && <p role="alert" className="mt-4 text-sm text-amber-800">This application link is unavailable, expired, or external redirects are disabled.</p>}
          {internshipApplicationAvailable && (
            <Button className="mt-6" onClick={() => handleExternalApplicationRedirect({
              entityType: 'job',
              entityId: job.id,
              targetUrl: job.officialApplicationUrl,
              employerName: job.companyName,
              persistClickEvent: true,
            })}>
              Continue to Internship Application <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </PaymentPanel>
    );
  }

  return (
    <PaymentPanel>
      <Link to={`/jobs/${encodeURIComponent(slug)}`} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to job
      </Link>
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <img src={job.companyLogo} alt={`${job.companyName} logo`} className="h-14 w-14 rounded-xl border border-slate-100 object-contain p-1" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Job application</p>
              <h1 className="mt-1 text-xl font-bold text-slate-900">{job.title}</h1>
              <p className="mt-1 text-sm text-slate-600">{job.companyName} · {job.location} · {job.employmentType}</p>
            </div>
          </div>
        </div>
        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[1fr_0.9fr]">
          <section>
            <h2 className="text-base font-bold text-slate-900">Payment terms</h2>
            <p className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm leading-6 text-indigo-950">
              {configuration?.notice}
            </p>
            <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
              <li>• The fee is ₹200 for submitting an application through Digital Ads.</li>
              <li>• The fee is charged by Digital Ads. The employer controls its own recruitment process.</li>
              <li>• Payment does not guarantee selection, an interview, or employment.</li>
            </ul>
            <h3 className="mt-6 text-sm font-bold text-slate-900">Refund and cancellation policy</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {configuration?.refundPolicyText ?? 'The refund and cancellation policy is awaiting confirmation by Digital Ads. Live payments remain disabled until the business owner confirms and publishes this policy.'}
            </p>
            <p className="mt-4 text-xs leading-5 text-slate-500">
              We collect your name, email, and mobile number for payment identification and receipts. For manual UPI payments, we also collect the transaction reference you submit. Never share your UPI PIN, OTP, or banking password with Digital Ads.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <LockKeyhole className="h-4 w-4" /> {configuration?.paymentMode === 'phonepe_manual' ? 'PhonePe QR payment' : 'Secure payment checkout'}
            </div>
            <div className="mt-5 space-y-3 border-b border-slate-200 pb-4 text-sm">
              <div className="flex justify-between gap-3"><span className="text-slate-600">Application fee</span><strong>₹200</strong></div>
              <div className="flex justify-between gap-3 text-base"><span className="font-semibold">Total payable</span><strong>₹200</strong></div>
            </div>
            {!jobIsAvailable && (
              <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This job is unpublished or its application deadline has passed.</p>
            )}
            {!configuration?.configured && (
              <p role="status" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900">
                Payment is not configured. No payment will be attempted. Manual QR payments require a confirmed refund policy and a configured candidate reference secret.
              </p>
            )}
            <form onSubmit={handlePay} className="mt-5 space-y-3">
              <label className="block text-sm font-medium text-slate-700">Candidate name
                <input required maxLength={120} autoComplete="name" value={candidateName} onChange={(event) => setCandidateName(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Email address
                <input required type="email" maxLength={254} autoComplete="email" value={candidateEmail} onChange={(event) => setCandidateEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Mobile number
                <input required type="tel" inputMode="tel" autoComplete="tel" pattern="\+?[1-9][0-9]{9,14}" value={candidateMobile} onChange={(event) => setCandidateMobile(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm" />
              </label>
              <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
                <input required type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-1 accent-indigo-700" />
                <span>I have read and accept the application fee terms and notice above.</span>
              </label>
              <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
                <input required type="checkbox" checked={acceptedRefundPolicy} onChange={(event) => setAcceptedRefundPolicy(event.target.checked)} className="mt-1 accent-indigo-700" />
                <span>I have read and accept the refund and cancellation policy displayed above.</span>
              </label>
              <Button type="submit" className="w-full justify-center" disabled={paying || !configuration?.configured || !jobIsAvailable}>
                {paying ? 'Preparing payment...' : configuration?.paymentMode === 'phonepe_manual' ? 'Continue to PhonePe QR' : 'Pay ₹200'}
                {!paying && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </form>
          </section>
        </div>
      </div>
    </PaymentPanel>
  );
}

export function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const transactionId = searchParams.get('paymentId') ?? '';
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [paymentQrImageUrl, setPaymentQrImageUrl] = useState<string | null>(null);
  const [applicationJob, setApplicationJob] = useState<JobAdvertisement | null>(null);
  const [applicationJobError, setApplicationJobError] = useState('');
  const [loadingApplicationJob, setLoadingApplicationJob] = useState(false);
  const [paymentReference, setPaymentReference] = useState('');
  const [submittingReference, setSubmittingReference] = useState(false);
  const [error, setError] = useState('');
  const accessToken = getAccessTokenForTransaction(transactionId);

  useEffect(() => {
    if (!transactionId || !accessToken) {
      setError('This transaction cannot be accessed from this browser session. Use your saved payment history session.');
      return;
    }
    let active = true;
    getTransaction(transactionId, accessToken).then((result) => {
      if (active) setTransaction(result);
    }).catch((loadError: unknown) => {
      if (active) setError(getErrorMessage(loadError));
    });
    apiClient.get<PaymentConfiguration>('/payments/configuration').then(({ data }) => {
      if (active) setPaymentQrImageUrl(data.paymentQrImageUrl);
    }).catch((loadError: unknown) => {
      if (active) console.error('Unable to load the manual payment QR.', loadError);
    });
    return () => {
      active = false;
    };
  }, [transactionId, accessToken]);

  useEffect(() => {
    if (
      !transaction
      || transaction.paymentMethod !== 'PhonePeManual'
      || !['Created', 'Pending'].includes(transaction.status)
      || !accessToken
    ) return;
    const timer = window.setInterval(() => {
      getTransaction(transaction.id, accessToken)
        .then(setTransaction)
        .catch((refreshError: unknown) => console.error('Unable to refresh manual payment status.', refreshError));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [transaction, accessToken]);

  useEffect(() => {
    if (!transaction || transaction.status !== 'Successful' || !accessToken) return;
    let active = true;
    setLoadingApplicationJob(true);
    setApplicationJobError('');
    apiClient.get<{ job: JobAdvertisement }>(
      `/payments/${encodeURIComponent(transaction.id)}/job`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    ).then(({ data }) => {
      if (active) setApplicationJob(data.job);
    }).catch((jobError: unknown) => {
      if (!active) return;
      console.error('Unable to load the paid job application details.', jobError);
      setApplicationJobError(getErrorMessage(jobError));
    }).finally(() => {
      if (active) setLoadingApplicationJob(false);
    });
    return () => {
      active = false;
    };
  }, [transaction?.id, transaction?.status, accessToken]);

  async function submitPaymentReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!transaction || !accessToken) return;
    setSubmittingReference(true);
    try {
      const { data } = await apiClient.post<{ transaction: PaymentTransaction }>(
        `/payments/${encodeURIComponent(transaction.id)}/phonepe-reference`,
        { reference: paymentReference.trim() },
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      setTransaction(data.transaction);
      setPaymentReference('');
      toast.success('UPI reference submitted. Payment is pending admin verification.');
    } catch (submitError: unknown) {
      toast.error(getErrorMessage(submitError));
    } finally {
      setSubmittingReference(false);
    }
  }

  const verified = transaction?.status === 'Successful';
  const manualPayment = transaction?.paymentMethod === 'PhonePeManual';
  const canSubmitReference = manualPayment && (transaction.status === 'Created' || transaction.status === 'Failed');
  return (
    <PaymentPanel>
      <div className="rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
        {verified ? <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" /> : <Clock3 className="mx-auto h-14 w-14 text-amber-600" />}
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          {verified ? 'Payment successful' : manualPayment && transaction?.status === 'Created'
            ? 'Complete your PhonePe payment'
            : manualPayment && transaction?.status === 'Failed'
              ? 'Payment could not be verified'
              : 'Payment verification pending'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {verified
            ? 'Your payment has been verified. The job application form is available below.'
            : manualPayment && transaction?.status === 'Created'
                ? 'Pay ₹200 using the QR code below, then submit the UPI transaction reference. The application form stays locked until an admin verifies the payment.'
              : manualPayment && transaction?.status === 'Pending'
                  ? 'Your UPI reference has been submitted. An admin will check the PhonePe account before opening the application form.'
                : manualPayment && transaction?.status === 'Failed'
                  ? 'The submitted payment was not verified. Check the note below and submit a corrected UPI reference after confirming the payment.'
                  : 'The application form remains locked until the payment is verified.'}
        </p>
        {transaction && (
          <dl className="mx-auto mt-7 max-w-md divide-y divide-slate-100 rounded-xl border border-slate-200 text-left">
            {[
              ['Amount paid', amountInRupees(transaction.amount)],
              ['Job', transaction.jobTitle],
              ['Company', transaction.companyName],
              ['Transaction ID', transaction.transactionId],
              ['Payment date', transaction.paymentTimestamp ? new Date(transaction.paymentTimestamp).toLocaleString() : 'Not confirmed'],
              ['Receipt reference', transaction.receiptReference],
            ].map(([label, value]) => <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-900 break-all">{value}</dd></div>)}
          </dl>
        )}
        {manualPayment && transaction?.manualPaymentReference && (
          <div className="mx-auto mt-4 max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
            <p className="font-semibold text-slate-900">Submitted UPI reference</p>
            <p className="mt-1 break-all text-slate-700">{transaction.manualPaymentReference}</p>
            {transaction.manualPaymentReviewNote && (
              <p className="mt-2 text-rose-700">Review note: {transaction.manualPaymentReviewNote}</p>
            )}
          </div>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
        {canSubmitReference && (
          <div className="mx-auto mt-7 max-w-md rounded-2xl border border-indigo-100 bg-indigo-50 p-5 text-left">
            <h2 className="text-base font-bold text-slate-900">Pay ₹200 with PhonePe or another UPI app</h2>
            {paymentQrImageUrl ? (
              <img src={paymentQrImageUrl} alt="PhonePe payment QR code" className="mx-auto mt-4 h-64 w-64 rounded-lg border border-slate-200 bg-white object-contain p-2" />
            ) : (
              <p role="alert" className="mt-3 text-sm text-rose-700">The payment QR is not available. Please contact support before paying.</p>
            )}
            <p className="mt-3 text-xs leading-5 text-slate-600">
              Pay exactly ₹200. Confirm the payee name shown in your UPI app before authorizing. Never share your UPI PIN or OTP here.
            </p>
            <form onSubmit={(event) => void submitPaymentReference(event)} className="mt-5 space-y-3">
              <label className="block text-sm font-medium text-slate-700">
                UPI transaction reference / UTR
                <input
                  required
                  minLength={6}
                  maxLength={64}
                  pattern="[A-Za-z0-9-]+"
                  autoComplete="off"
                  value={paymentReference}
                  onChange={(event) => setPaymentReference(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  placeholder="Enter the reference from your UPI receipt"
                />
              </label>
              <Button type="submit" className="w-full justify-center" disabled={submittingReference || !paymentQrImageUrl}>
                {submittingReference ? 'Submitting reference...' : 'Submit for payment verification'}
              </Button>
            </form>
          </div>
        )}
        {verified && transaction && (
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to={`/payment/receipt?paymentId=${encodeURIComponent(transaction.id)}`} className="inline-flex items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
              <ReceiptText className="mr-2 h-4 w-4" /> Receipt
            </Link>
          </div>
        )}
        {verified && loadingApplicationJob && <p role="status" className="mt-6 text-sm text-slate-600">Loading the job application form...</p>}
        {verified && applicationJobError && <p role="alert" className="mt-6 text-sm text-rose-700">{applicationJobError}</p>}
        {verified && applicationJob && transaction && accessToken && (
          <JobApplicationForm job={applicationJob} transaction={transaction} accessToken={accessToken} />
        )}
        <Link to="/payment/history" className="mt-6 inline-block text-sm font-semibold text-indigo-700">View payment history</Link>
      </div>
    </PaymentPanel>
  );
}

export function PaymentFailurePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const transactionId = searchParams.get('paymentId') ?? '';
  const slug = searchParams.get('job') ?? '';
  const cancelled = searchParams.get('cancelled') === 'true';
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const accessToken = getAccessTokenForTransaction(transactionId);

  useEffect(() => {
    apiClient.get<{ settings: { contactEmail?: string } }>('/settings')
      .then(({ data }) => setSupportEmail(data.settings.contactEmail ?? ''))
      .catch((settingsError: unknown) => console.error('Unable to load payment support contact.', settingsError));
  }, []);

  useEffect(() => {
    if (!transactionId || !accessToken) return;
    getTransaction(transactionId, accessToken).then((result) => {
      setTransaction(result);
      if (result.status === 'Successful') {
        navigate(`/payment/success?paymentId=${encodeURIComponent(result.id)}`, { replace: true });
      }
    }).catch((loadError: unknown) => {
      setError(getErrorMessage(loadError));
    });
  }, [transactionId, accessToken, navigate]);

  return (
    <PaymentPanel>
      <div className="rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
        {transaction?.status === 'Failed' || transaction?.status === 'Cancelled' || cancelled
          ? <XCircle className="mx-auto h-14 w-14 text-rose-600" />
          : <Clock3 className="mx-auto h-14 w-14 text-amber-600" />}
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          {transaction?.status === 'Cancelled' || cancelled ? 'Payment cancelled' : transaction?.status === 'Failed' ? 'Payment failed' : 'Payment status pending'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {transaction ? `${transaction.jobTitle} at ${transaction.companyName} · ${transaction.status}` : 'A failed or pending transaction is never treated as successful.'}
        </p>
        {transaction && <p className="mt-3 text-xs text-slate-500">Transaction: {transaction.transactionId}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        {supportEmail && <p className="mt-3 text-sm text-slate-600">Need help? <a className="font-semibold text-indigo-700" href={`mailto:${supportEmail}`}>{supportEmail}</a></p>}
        <div className="mt-7 flex justify-center gap-3">
          {slug && <Link to={`/jobs/${encodeURIComponent(slug)}/apply`} className="inline-flex items-center rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white">Retry payment</Link>}
          <Link to="/payment/history" className="inline-flex items-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Payment history</Link>
        </div>
      </div>
    </PaymentPanel>
  );
}

export function PaymentHistoryPage() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tokens = useMemo(() => getSavedAccessTokens(), []);

  useEffect(() => {
    if (tokens.length === 0) {
      setLoading(false);
      return;
    }
    apiClient.post<{ items: PaymentTransaction[] }>('/payments/history', { accessTokens: tokens })
      .then(({ data }) => setTransactions(data.items))
      .catch((loadError: unknown) => setError(getErrorMessage(loadError)))
      .finally(() => setLoading(false));
  }, [tokens]);

  return (
    <PaymentPanel>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Payment history</h1>
        <p className="mt-2 text-sm text-slate-600">Transactions are visible only in this browser session using your private payment access tokens.</p>
        {loading && <p role="status" className="mt-6 text-sm text-slate-600">Loading payment history...</p>}
        {error && <p role="alert" className="mt-6 text-sm text-rose-700">{error}</p>}
        {!loading && transactions.length === 0 && !error && <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No saved payment sessions were found in this browser.</p>}
        <div className="mt-6 space-y-3">
          {transactions.map((transaction) => (
            <article key={transaction.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
              <div>
                <h2 className="font-semibold text-slate-900">{transaction.jobTitle}</h2>
                <p className="mt-1 text-sm text-slate-600">{transaction.companyName} · {amountInRupees(transaction.amount)} · {transaction.status}</p>
                <p className="mt-1 text-xs text-slate-500">{transaction.transactionId} · {transaction.paymentTimestamp ? new Date(transaction.paymentTimestamp).toLocaleString() : 'Not paid'}</p>
              </div>
              {transaction.status === 'Successful' && (
                <Link to={`/payment/receipt?paymentId=${encodeURIComponent(transaction.id)}`} className="text-sm font-semibold text-indigo-700">Receipt</Link>
              )}
            </article>
          ))}
        </div>
      </section>
    </PaymentPanel>
  );
}

export function PaymentReceiptPage() {
  const [searchParams] = useSearchParams();
  const transactionId = searchParams.get('paymentId') ?? '';
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState('');
  const accessToken = getAccessTokenForTransaction(transactionId);

  useEffect(() => {
    if (!transactionId || !accessToken) {
      setError('Receipt access is unavailable in this browser session.');
      return;
    }
    apiClient.get<{ receipt: PaymentTransaction }>(
      `/payments/${encodeURIComponent(transactionId)}/receipt`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    ).then(({ data }) => setTransaction(data.receipt)).catch((loadError: unknown) => {
      setError(getErrorMessage(loadError));
    });
  }, [transactionId, accessToken]);

  return (
    <PaymentPanel>
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <div className="flex items-center gap-3"><ShieldCheck className="h-8 w-8 text-emerald-600" /><h1 className="text-2xl font-bold text-slate-900">Payment receipt</h1></div>
        {transaction && <div className="mt-6 space-y-3 text-sm text-slate-700">
          <p><strong>Receipt reference:</strong> {transaction.receiptReference}</p>
          <p><strong>Transaction ID:</strong> {transaction.transactionId}</p>
          <p><strong>Job:</strong> {transaction.jobTitle}</p>
          <p><strong>Company:</strong> {transaction.companyName}</p>
          <p><strong>Amount:</strong> {amountInRupees(transaction.amount)}</p>
          <p><strong>Status:</strong> {transaction.status}</p>
          <p><strong>Paid:</strong> {transaction.paymentTimestamp ? new Date(transaction.paymentTimestamp).toLocaleString() : 'Not paid'}</p>
        </div>}
        {error && <p role="alert" className="mt-5 text-sm text-rose-700">{error}</p>}
        {transaction && <button type="button" onClick={() => window.print()} className="mt-7 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Print receipt</button>}
        <Link to="/payment/history" className="ml-4 text-sm font-semibold text-indigo-700">Back to history</Link>
      </div>
    </PaymentPanel>
  );
}
