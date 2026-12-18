import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Link, useParams } from 'react-router-dom';
import {
  beginExternalJobApplication,
  getOrCreateExternalApplicationToken,
} from '@/services/externalJobApplicationService';

function errorMessage(error: unknown): string {
  if (isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'The application form could not be opened. Please try again.';
  }
  return error instanceof Error ? error.message : 'The application form could not be opened. Please try again.';
}

export function GoogleFormApplyPage() {
  const { slug } = useParams();
  const [message, setMessage] = useState('Preparing your application form…');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!slug) {
      setError('The job could not be identified.');
      return () => {
        active = false;
      };
    }

    const openForm = async () => {
      try {
        const trackingToken = getOrCreateExternalApplicationToken(slug);
        const result = await beginExternalJobApplication(slug, trackingToken);
        if (!active) return;
        if (result.status === 'Applied') {
          setSubmitted(true);
          setMessage('Our records show that your application has already been submitted.');
          return;
        }
        window.location.replace(result.formUrl);
      } catch (requestError: unknown) {
        if (active) setError(errorMessage(requestError));
      }
    };

    void openForm();
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      {error ? (
        <>
          <h1 className="font-display text-2xl font-bold text-slate-900">Unable to open the application form</h1>
          <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>
        </>
      ) : (
        <>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {submitted ? 'Application already submitted' : 'Opening application form'}
          </h1>
          <p role="status" className="mt-3 text-sm text-slate-600">{message}</p>
        </>
      )}
      {slug && (
        <Link
          to={`/jobs/${encodeURIComponent(slug)}`}
          className="mt-6 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
        >
          Return to job
        </Link>
      )}
    </main>
  );
}
