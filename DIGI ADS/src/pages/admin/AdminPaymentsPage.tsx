import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { useAuth } from '@/context/AuthContext';

type PaymentStatus = 'Created' | 'Pending' | 'Successful' | 'Failed' | 'Cancelled' | 'Refunded';

interface AdminPayment {
  id: string;
  candidateReference: string;
  candidateName: string;
  candidateEmail: string;
  candidateMobile: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  applicationFee: number;
  currency: string;
  paymentMethod: 'PhonePeManual' | 'Razorpay';
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  manualPaymentReference: string | null;
  manualPaymentSubmittedAt: string | null;
  manualPaymentReviewedAt: string | null;
  manualPaymentReviewNote: string | null;
  manualPaymentReviewer: { name: string } | null;
  paymentStatus: PaymentStatus;
  paymentTimestamp: string | null;
  receiptReference: string;
  refundStatus: string | null;
  gatewayRefundId: string | null;
  createdAt: string;
}

interface PaymentJobOption {
  id: string;
  title: string;
}

interface PaymentListResponse {
  items: AdminPayment[];
  total: number;
  totalPages: number;
  totals: {
    collected: number;
    successful: number;
    failed: number;
    pending: number;
    refunds: number;
  };
}

function getErrorMessage(error: unknown): string {
  if (isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to load payment transactions.';
  }
  return error instanceof Error ? error.message : 'Unable to load payment transactions.';
}

function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount / 100);
}

export function AdminPaymentsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminPayment[]>([]);
  const [jobs, setJobs] = useState<PaymentJobOption[]>([]);
  const [totals, setTotals] = useState<PaymentListResponse['totals']>({
    collected: 0, successful: 0, failed: 0, pending: 0, refunds: 0,
  });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [jobId, setJobId] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [refundingId, setRefundingId] = useState('');
  const [reviewingId, setReviewingId] = useState('');

  useEffect(() => {
    apiClient.get<{ items: PaymentJobOption[] }>('/admin/jobs', { params: { pageSize: 100 } })
      .then(({ data }) => setJobs(data.items))
      .catch((loadError: unknown) => console.error('Unable to load job options for payments.', loadError));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiClient.get<PaymentListResponse>('/admin/payments', {
      params: {
        search: search.trim(),
        status,
        ...(jobId !== 'all' ? { jobId } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
        pageSize: 100,
      },
    }).then(({ data }) => {
      if (!active) return;
      setItems(data.items);
      setTotals(data.totals);
    }).catch((loadError: unknown) => {
      if (active) setError(getErrorMessage(loadError));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [search, status, jobId, from, to, reloadKey]);

  async function refundPayment(payment: AdminPayment) {
    if (!window.confirm(`Initiate a ₹${payment.applicationFee / 100} refund for ${payment.receiptReference}?`)) return;
    setRefundingId(payment.id);
    try {
      const { data } = await apiClient.post<{ status: string }>(
        `/admin/payments/${encodeURIComponent(payment.id)}/refund`,
      );
      toast.success(`Refund status: ${data.status}`);
      setReloadKey((value) => value + 1);
    } catch (refundError: unknown) {
      toast.error(getErrorMessage(refundError));
    } finally {
      setRefundingId('');
    }
  }

  async function reviewPayment(payment: AdminPayment, action: 'approve' | 'reject') {
    const approved = action === 'approve';
    if (!window.confirm(
      approved
        ? `Confirm in the PhonePe account that ₹${payment.applicationFee / 100} was received for UPI reference ${payment.manualPaymentReference}?`
        : `Reject the submitted UPI payment reference ${payment.manualPaymentReference}?`,
    )) return;
    const note = approved ? '' : window.prompt('Optional note for the candidate:');
    if (note === null) return;
    setReviewingId(payment.id);
    try {
      await apiClient.post(
        `/admin/payments/${encodeURIComponent(payment.id)}/review-phonepe`,
        { action, note },
      );
      toast.success(approved ? 'Payment marked as verified.' : 'Payment reference rejected.');
      setReloadKey((value) => value + 1);
    } catch (reviewError: unknown) {
      toast.error(getErrorMessage(reviewError));
    } finally {
      setReviewingId('');
    }
  }

  const stats = [
    { label: 'Total collected', value: formatAmount(totals.collected) },
    { label: 'Successful', value: String(totals.successful) },
    { label: 'Failed', value: String(totals.failed) },
    { label: 'Pending', value: String(totals.pending) },
    { label: 'Refunded', value: formatAmount(totals.refunds) },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Payments"
        description="Review job application fee transactions, payment verification status, and refund requests."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className="mt-2 text-xl font-bold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="relative sm:col-span-2 xl:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input aria-label="Search transaction" placeholder="Transaction, receipt, or UPI reference" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm" />
          </label>
          <select aria-label="Filter payment status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {['all', 'Created', 'Pending', 'Successful', 'Failed', 'Cancelled', 'Refunded'].map((value) => <option key={value} value={value}>{value === 'all' ? 'All statuses' : value}</option>)}
          </select>
          <select aria-label="Filter by job" value={jobId} onChange={(event) => setJobId(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="all">All jobs</option>
            {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}
          </select>
          <input aria-label="Filter from date" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input aria-label="Filter to date" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? <p role="status" className="p-6 text-sm text-slate-600">Loading payments...</p> : error ? (
          <div className="p-6"><p role="alert" className="text-sm text-rose-700">{error}</p></div>
        ) : items.length === 0 ? <p className="p-6 text-sm text-slate-600">No matching payments found.</p> : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>{['Transaction', 'Candidate', 'Job', 'Amount', 'Status', 'UPI reference', 'Date', 'Review', 'Refund'].map((title) => <th key={title} className="px-4 py-3 font-semibold">{title}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((payment) => (
                  <tr key={payment.id} className="align-top">
                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-900">{payment.gatewayPaymentId ?? payment.id}</p>
                      <p className="mt-1 text-xs text-slate-500">{payment.receiptReference}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-900">{payment.candidateName}</p>
                      <p className="text-xs text-slate-500">{payment.candidateEmail}</p>
                      <p className="text-xs text-slate-500">{payment.candidateMobile}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-700">{payment.jobTitle}<p className="text-xs text-slate-500">{payment.companyName}</p></td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">{formatAmount(payment.applicationFee)}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{payment.paymentStatus}</span>
                      {payment.gatewayOrderId && <p className="mt-1 max-w-36 truncate text-xs text-slate-400">Order {payment.gatewayOrderId}</p>}
                    </td>
                    <td className="px-4 py-4">
                      {payment.manualPaymentReference ? (
                        <>
                          <p className="font-mono text-xs font-semibold text-slate-800">{payment.manualPaymentReference}</p>
                          {payment.manualPaymentSubmittedAt && <p className="mt-1 text-xs text-slate-500">{new Date(payment.manualPaymentSubmittedAt).toLocaleString()}</p>}
                          {payment.manualPaymentReviewNote && <p className="mt-1 max-w-48 text-xs text-rose-700">{payment.manualPaymentReviewNote}</p>}
                        </>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">{payment.paymentTimestamp ? new Date(payment.paymentTimestamp).toLocaleString() : new Date(payment.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-4">
                      {payment.paymentMethod === 'PhonePeManual' && payment.paymentStatus === 'Pending' && payment.manualPaymentReference && user?.role === 'super_admin' ? (
                        <div className="flex flex-col items-start gap-2">
                          <button type="button" disabled={reviewingId === payment.id} onClick={() => void reviewPayment(payment, 'approve')} className="text-xs font-semibold text-emerald-700 disabled:opacity-50">
                            {reviewingId === payment.id ? 'Saving...' : 'Verify payment'}
                          </button>
                          <button type="button" disabled={reviewingId === payment.id} onClick={() => void reviewPayment(payment, 'reject')} className="text-xs font-semibold text-rose-700 disabled:opacity-50">
                            Reject reference
                          </button>
                        </div>
                      ) : payment.paymentMethod === 'PhonePeManual' && payment.paymentStatus === 'Created' ? (
                        <span className="text-xs text-slate-500">Waiting for candidate</span>
                      ) : payment.manualPaymentReviewedAt ? (
                        <span className="text-xs text-slate-500">
                          Reviewed {new Date(payment.manualPaymentReviewedAt).toLocaleString()}
                          {payment.manualPaymentReviewer ? ` by ${payment.manualPaymentReviewer.name}` : ''}
                        </span>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-4">
                      {payment.refundStatus ? <p className="text-xs text-slate-600">{payment.refundStatus}{payment.gatewayRefundId ? ` · ${payment.gatewayRefundId}` : ''}</p> : payment.paymentStatus === 'Successful' && user?.role === 'super_admin' ? (
                        payment.paymentMethod === 'Razorpay' && payment.gatewayPaymentId ? <button type="button" disabled={refundingId === payment.id} onClick={() => void refundPayment(payment)} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 disabled:opacity-50">
                          <RefreshCw className="h-3.5 w-3.5" /> {refundingId === payment.id ? 'Starting...' : 'Refund'}
                        </button> : <span className="text-xs text-slate-500">Refund via PhonePe</span>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
