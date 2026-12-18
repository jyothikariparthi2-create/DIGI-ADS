import { useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { CheckCircle2, FileText, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { Button } from '@/components/ui/Button';
import type { JobAdvertisement } from '@/types';
import type { PaymentTransaction } from '@/services/paymentService';
import type {
  ApplicationNotification,
  CandidateJobApplication,
  SubmitJobApplicationResponse,
} from '@/services/applicationService';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function getErrorMessage(error: unknown): string {
  if (isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to submit the application. Please try again.';
  }
  return error instanceof Error ? error.message : 'Unable to submit the application.';
}

function notificationDescription(notification: ApplicationNotification): string {
  const recipient = notification.recipient === 'site_admin' ? 'Digital Ads admin' : 'employer';
  if (notification.status === 'sent') return `Email alert sent to the ${recipient}.`;
  if (notification.status === 'not_configured') return `Email alert to the ${recipient} was not sent because SMTP is not configured.`;
  if (notification.status === 'missing_recipient') return `Email alert to the ${recipient} was not sent because no recipient email is configured.`;
  return `Email alert to the ${recipient} failed; the application is still saved in the admin dashboard.`;
}

export function JobApplicationForm({
  job,
  transaction,
  accessToken,
}: {
  job: JobAdvertisement;
  transaction: PaymentTransaction;
  accessToken: string;
}) {
  const [education, setEducation] = useState('');
  const [workExperience, setWorkExperience] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [resume, setResume] = useState<File | null>(null);
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null);
  const [sharingConsent, setSharingConsent] = useState(false);
  const [application, setApplication] = useState<CandidateJobApplication | null>(null);
  const [notifications, setNotifications] = useState<ApplicationNotification[]>([]);
  const [loadingApplication, setLoadingApplication] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingApplication(true);
    setLoadError('');
    apiClient.get<{ application: CandidateJobApplication | null }>(
      `/payments/${encodeURIComponent(transaction.id)}/application`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    ).then(({ data }) => {
      if (active && data.application) {
        setApplication(data.application);
        setEducation(data.application.education);
        setWorkExperience(data.application.workExperience);
        setCoverLetter(data.application.coverLetter ?? '');
      }
    }).catch((error: unknown) => {
      if (active) {
        console.error('Unable to load the existing job application.', error);
        setLoadError(getErrorMessage(error));
      }
    }).finally(() => {
      if (active) setLoadingApplication(false);
    });
    return () => {
      active = false;
    };
  }, [accessToken, transaction.id]);

  function chooseFile(file: File | undefined, setFile: (value: File | null) => void) {
    if (!file) {
      setFile(null);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFile(null);
      toast.error('Each file must be 5 MB or smaller.');
      return;
    }
    setFile(file);
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resume || !paymentScreenshot || !sharingConsent) return;
    const formData = new FormData();
    formData.append('education', education);
    formData.append('workExperience', workExperience);
    formData.append('coverLetter', coverLetter);
    formData.append('dataSharingConsent', 'true');
    formData.append('resume', resume);
    formData.append('paymentScreenshot', paymentScreenshot);
    setSubmitting(true);
    try {
      const { data } = await apiClient.post<SubmitJobApplicationResponse>(
        `/payments/${encodeURIComponent(transaction.id)}/application`,
        formData,
        { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'multipart/form-data' } },
      );
      setApplication({
        ...data.application,
        education,
        workExperience,
        coverLetter,
      });
      setNotifications(data.notifications);
      if (data.alreadySubmitted) {
        toast.success('Your application was already submitted.');
      } else {
        toast.success('Application submitted successfully.');
      }
      const notificationIssues = data.notifications.filter(({ status }) => status !== 'sent');
      if (notificationIssues.length > 0) {
        toast.warning('Application saved, but one or more email alerts could not be sent. Admins can still review it in the dashboard.');
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-8 space-y-6 text-left">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">Payment successful — complete your job application</h2>
            <p className="mt-1 text-sm text-slate-600">Your ₹200 payment is verified. Complete this form to submit your application.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <img src={job.companyLogo} alt={`${job.companyName} logo`} className="h-14 w-14 rounded-xl border border-slate-200 bg-white object-contain p-1" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Job requirements</p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">{job.title}</h3>
            <p className="text-sm text-slate-600">{job.companyName} · {job.location} · {job.employmentType} · {job.workMode}</p>
            <p className="mt-1 text-xs text-slate-500">Salary: {job.salaryRange} · Apply by {new Date(`${job.applicationDeadline}T00:00:00`).toLocaleDateString()}</p>
          </div>
        </div>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{job.description}</p>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Responsibilities</h4>
            {job.responsibilities.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{job.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">Not specified</p>}
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Required skills</h4>
            {job.requiredSkills.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{job.requiredSkills.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">Not specified</p>}
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Qualifications</h4>
            {job.qualifications.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{job.qualifications.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">Not specified</p>}
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Experience</h4>
            <p className="mt-2 text-sm text-slate-700">{job.experienceRange || 'Not specified'}</p>
          </div>
        </div>
      </section>

      {loadingApplication ? <p role="status" className="text-sm text-slate-600">Checking for an existing application...</p> : null}
      {loadError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{loadError}</p>}
      {application ? (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-7">
          <h3 className="text-lg font-bold text-emerald-900">Application submitted</h3>
          <p className="mt-1 text-sm text-emerald-800">Reference: {application.id} · Status: {application.status}</p>
          <p className="mt-2 text-sm text-emerald-800">Digital Ads admins can review your application. A short email alert is sent to the employer only when its application email and SMTP are configured; application files are not emailed.</p>
          {notifications.map((item) => <p key={item.recipient} className="mt-2 text-xs text-emerald-800">{notificationDescription(item)}</p>)}
          <ul className="mt-4 space-y-1 text-sm text-emerald-900">
            {application.files.map((file) => <li key={file.id} className="flex items-center gap-2"><FileText className="h-4 w-4" />{file.kind === 'Resume' ? 'Resume' : 'Payment screenshot'}: {file.originalName}</li>)}
          </ul>
        </section>
      ) : !loadingApplication && !loadError ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <h3 className="text-lg font-bold text-slate-900">Your application details</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-medium text-slate-700">Name<input readOnly value={transaction.candidateName} className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2" /></label>
            <label className="text-sm font-medium text-slate-700">Email<input readOnly value={transaction.candidateEmail} className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2" /></label>
            <label className="text-sm font-medium text-slate-700">Mobile<input readOnly value={transaction.candidateMobile} className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2" /></label>
          </div>
          <form onSubmit={(event) => void submitApplication(event)} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">Education
              <textarea required maxLength={5000} rows={3} value={education} onChange={(event) => setEducation(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Degree, institution, graduation year" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Work experience <span className="font-normal text-slate-500">(optional for freshers)</span>
              <textarea maxLength={10000} rows={4} value={workExperience} onChange={(event) => setWorkExperience(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Relevant roles, organizations, and experience" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Cover letter <span className="font-normal text-slate-500">(optional)</span>
              <textarea maxLength={5000} rows={4} value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Tell the employer why you are a good fit" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Resume/CV (PDF, DOC, or DOCX; max 5 MB)
              <input required type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => chooseFile(event.target.files?.[0], setResume)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Payment confirmation screenshot (JPG, PNG, or WebP; max 5 MB)
              <input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseFile(event.target.files?.[0], setPaymentScreenshot)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
            </label>
            <p className="text-xs leading-5 text-slate-500">Do not upload an image containing your UPI PIN, OTP, or banking password. Uploaded files are private and available only to Digital Ads admins.</p>
            <label className="flex items-start gap-2 text-sm leading-5 text-slate-600">
              <input required type="checkbox" checked={sharingConsent} onChange={(event) => setSharingConsent(event.target.checked)} className="mt-1 accent-indigo-700" />
              <span>I consent to Digital Ads storing these application details and sharing relevant information with the listed employer for recruitment review.</span>
            </label>
            <Button type="submit" className="w-full justify-center sm:w-auto" disabled={submitting || !resume || !paymentScreenshot || !sharingConsent}>
              <Upload className="mr-2 h-4 w-4" />{submitting ? 'Submitting application...' : 'Submit application'}
            </Button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
