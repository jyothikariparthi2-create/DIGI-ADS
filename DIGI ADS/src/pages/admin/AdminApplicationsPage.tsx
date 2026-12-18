import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import type { ApplicationFile, JobApplicationStatus } from '@/services/applicationService';

interface AdminJobApplication {
  id: string;
  candidateName: string;
  candidateEmail: string;
  candidateMobile: string;
  education: string;
  workExperience: string;
  coverLetter: string | null;
  status: JobApplicationStatus;
  submittedAt: string;
  paymentTransaction: {
    jobTitle: string;
    companyName: string;
    receiptReference: string;
    paymentStatus: string;
    manualPaymentReference: string | null;
  };
  files: ApplicationFile[];
}

interface AdminApplicationsResponse {
  items: AdminJobApplication[];
  total: number;
  totalPages: number;
}

const APPLICATION_STATUSES: JobApplicationStatus[] = [
  'Submitted',
  'UnderReview',
  'Shortlisted',
  'Rejected',
  'Hired',
];

function isApplicationStatus(value: string): value is JobApplicationStatus {
  return APPLICATION_STATUSES.some((status) => status === value);
}

function getErrorMessage(error: unknown): string {
  if (isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to load applications.';
  }
  return error instanceof Error ? error.message : 'Unable to load applications.';
}

export function AdminApplicationsPage() {
  const [items, setItems] = useState<AdminJobApplication[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [updatingId, setUpdatingId] = useState('');
  const [downloadingFile, setDownloadingFile] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiClient.get<AdminApplicationsResponse>('/admin/applications', {
      params: { search: search.trim(), status, page, pageSize: 50 },
    }).then(({ data }) => {
      if (!active) return;
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    }).catch((loadError: unknown) => {
      if (active) setError(getErrorMessage(loadError));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [search, status, page, reloadKey]);

  async function updateStatus(application: AdminJobApplication, nextStatus: JobApplicationStatus) {
    setUpdatingId(application.id);
    try {
      await apiClient.patch(`/admin/applications/${encodeURIComponent(application.id)}/status`, {
        status: nextStatus,
      });
      setReloadKey((value) => value + 1);
      toast.success(`Application status updated to ${nextStatus}.`);
    } catch (updateError: unknown) {
      toast.error(getErrorMessage(updateError));
    } finally {
      setUpdatingId('');
    }
  }

  async function downloadFile(application: AdminJobApplication, file: ApplicationFile) {
    const key = `${application.id}-${file.kind}`;
    setDownloadingFile(key);
    try {
      const { data } = await apiClient.get<Blob>(
        `/admin/applications/${encodeURIComponent(application.id)}/files/${file.kind}`,
        { responseType: 'blob' },
      );
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (downloadError: unknown) {
      toast.error(getErrorMessage(downloadError));
    } finally {
      setDownloadingFile('');
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Job Applications"
        description={`${total} applications submitted after verified payments. Resume and payment files are private admin-only downloads.`}
      />
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search applications"
              placeholder="Candidate, company, job title, or email"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </label>
          <select
            aria-label="Filter application status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="all">All statuses</option>
            {APPLICATION_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
      </section>

      {loading ? <p role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Loading applications...</p> : null}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No applications found.</p>
      )}

      <div className="space-y-4">
        {items.map((application) => (
          <article key={application.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{application.candidateName}</h2>
                <p className="text-sm text-slate-600">{application.candidateEmail} · {application.candidateMobile}</p>
                <p className="mt-2 font-semibold text-slate-900">{application.paymentTransaction.jobTitle}</p>
                <p className="text-sm text-slate-600">{application.paymentTransaction.companyName}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Submitted {new Date(application.submittedAt).toLocaleString()} · Receipt {application.paymentTransaction.receiptReference}
                  {application.paymentTransaction.manualPaymentReference ? ` · UPI ${application.paymentTransaction.manualPaymentReference}` : ''}
                </p>
              </div>
              <label className="text-sm font-medium text-slate-700">
                Application status
                <select
                  value={application.status}
                  disabled={updatingId === application.id}
                  onChange={(event) => {
                    if (isApplicationStatus(event.target.value)) {
                      void updateStatus(application, event.target.value);
                    }
                  }}
                  className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-60"
                >
                  {APPLICATION_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
            </div>

            <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-3">
              <div><h3 className="text-xs font-semibold uppercase text-slate-500">Education</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{application.education}</p></div>
              <div><h3 className="text-xs font-semibold uppercase text-slate-500">Work experience</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{application.workExperience || 'Not provided'}</p></div>
              <div><h3 className="text-xs font-semibold uppercase text-slate-500">Cover letter</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{application.coverLetter || 'Not provided'}</p></div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              {application.files.map((file) => {
                const key = `${application.id}-${file.kind}`;
                return (
                  <button
                    key={file.id}
                    type="button"
                    disabled={downloadingFile === key}
                    onClick={() => void downloadFile(application, file)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    {downloadingFile === key ? 'Downloading...' : file.kind === 'Resume' ? 'Download resume' : 'Download payment screenshot'}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Previous</button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
