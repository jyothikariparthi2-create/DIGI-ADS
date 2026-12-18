import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { JOB_CATEGORIES, ROUTES } from '@/constants';
import { useJobCategories } from '@/context/JobCategoriesContext';
import { apiClient } from '@/api/client';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type {
  EmploymentType,
  JobCategory,
  ManagedJobAdvertisement,
  PublicationStatus,
  WorkMode,
} from '@/types';

type JobFormValues = Omit<ManagedJobAdvertisement, 'id' | 'companyName' | 'companyLogo'>;
type CompanyOption = { id: string; name: string; logo: string };

const employmentTypes: EmploymentType[] = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary'];
const workModes: WorkMode[] = ['On-site', 'Remote', 'Hybrid'];
const statuses: PublicationStatus[] = ['draft', 'published', 'expired', 'archived'];
const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100';

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyJob(): JobFormValues {
  return {
    slug: '',
    title: '',
    companyId: '',
    description: '',
    responsibilities: [],
    requiredSkills: [],
    qualifications: [],
    experienceRange: '',
    salaryRange: '',
    location: '',
    employmentType: 'Full-time',
    workMode: 'On-site',
    category: JOB_CATEGORIES[0],
    postedDate: today(),
    applicationDeadline: '',
    officialApplicationUrl: '',
    isFeatured: false,
    status: 'draft',
  };
}

function linesToList(value: string): string[] {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export function JobAdvertisementFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { categories } = useJobCategories();
  const [form, setForm] = useState<JobFormValues>(emptyJob);
  const [initialForm, setInitialForm] = useState<JobFormValues>(emptyJob);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (categories.length === 0) return;
    setForm((current) => categories.includes(current.category)
      ? current
      : { ...current, category: categories[0] });
  }, [categories]);

  useEffect(() => {
    let active = true;
    const companyRequest = apiClient.get<{ items: CompanyOption[] }>('/admin/companies/options');
    const jobRequest = id
      ? apiClient.get<{ item: ManagedJobAdvertisement }>(`/admin/jobs/${encodeURIComponent(id)}`)
      : Promise.resolve(null);

    Promise.all([companyRequest, jobRequest])
      .then(([companyResponse, jobResponse]) => {
        if (!active) return;
        setCompanies(companyResponse.data.items);
        if (jobResponse) {
          setForm(jobResponse.data.item);
          setInitialForm(jobResponse.data.item);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Unable to load job form data.', error);
        setLoadError('Unable to load companies or the requested job from the backend.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const updateField = <K extends keyof JobFormValues>(key: K, value: JobFormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setLoadError('');

    if (form.applicationDeadline && form.applicationDeadline < form.postedDate) {
      setLoadError('Application deadline cannot be before the posted date.');
      setIsSaving(false);
      return;
    }

    const payload = {
      ...form,
      slug: form.slug.trim() || toSlug(form.title),
      responsibilities: linesToList(form.responsibilities.join('\n')),
      requiredSkills: linesToList(form.requiredSkills.join('\n')),
      qualifications: linesToList(form.qualifications.join('\n')),
    };
    try {
      if (id) {
        await apiClient.patch<{ item: ManagedJobAdvertisement }>(
          `/admin/jobs/${encodeURIComponent(id)}`,
          payload,
        );
        toast.success('Job advertisement updated.');
      } else {
        await apiClient.post<{ item: ManagedJobAdvertisement }>('/admin/jobs', payload);
        toast.success('Job advertisement created.');
      }
      navigate(ROUTES.ADMIN_JOBS);
    } catch (error: unknown) {
      console.error('Unable to save job advertisement.', error);
      setLoadError('The job could not be saved. Check the selected company and job details, then try again.');
      toast.error('The job advertisement could not be saved.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="flex items-center justify-center py-12">
        <p className="text-sm text-slate-500">Loading job form...</p>
      </Card>
    );
  }

  if (id && loadError && !form.title) {
    return (
      <div className="space-y-4">
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
        <Link to={ROUTES.ADMIN_JOBS} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          Back to jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={id ? 'Edit Job Advertisement' : 'Add Job Advertisement'}
        description="Manage the job details and official application destination."
        action={<Link to={ROUTES.ADMIN_JOBS} className="text-sm font-medium text-slate-600 hover:text-slate-900">Back to jobs</Link>}
      />

      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      {companies.length === 0 && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No companies are available. Add a company record before creating a job advertisement.
        </p>
      )}

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Job title
              <input
                required
                value={form.title}
                onChange={(event) => {
                  const title = event.target.value;
                  setForm((current) => ({
                    ...current,
                    title,
                    slug: id ? current.slug : toSlug(title),
                  }));
                }}
                className={fieldClass}
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              URL slug
              <input required value={form.slug} onChange={(event) => updateField('slug', event.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Company
              <select required value={form.companyId} onChange={(event) => updateField('companyId', event.target.value)} className={fieldClass}>
                <option value="">Select a company</option>
                {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Category
              <select required value={form.category} onChange={(event) => updateField('category', event.target.value as JobCategory)} className={fieldClass}>
                {categories.length === 0 && <option value="">No categories available</option>}
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Location
              <input required value={form.location} onChange={(event) => updateField('location', event.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Experience range
              <input required value={form.experienceRange} onChange={(event) => updateField('experienceRange', event.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Salary range
              <input required value={form.salaryRange} onChange={(event) => updateField('salaryRange', event.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Employment type
              <select value={form.employmentType} onChange={(event) => updateField('employmentType', event.target.value as EmploymentType)} className={fieldClass}>
                {employmentTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Work mode
              <select value={form.workMode} onChange={(event) => updateField('workMode', event.target.value as WorkMode)} className={fieldClass}>
                {workModes.map((mode) => <option key={mode} value={mode}>{mode}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Publication status
              <select value={form.status} onChange={(event) => updateField('status', event.target.value as PublicationStatus)} className={fieldClass}>
                {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Posted date
              <input required type="date" value={form.postedDate} onChange={(event) => updateField('postedDate', event.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Application deadline
              <input required type="date" value={form.applicationDeadline} onChange={(event) => updateField('applicationDeadline', event.target.value)} className={fieldClass} />
            </label>
          </div>

          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            Description
            <textarea required rows={5} value={form.description} onChange={(event) => updateField('description', event.target.value)} className={fieldClass} />
          </label>

          <div className="grid gap-5 md:grid-cols-3">
            {([
              ['responsibilities', 'Responsibilities'],
              ['requiredSkills', 'Required skills'],
              ['qualifications', 'Qualifications'],
            ] as const).map(([field, label]) => (
              <label key={field} className="space-y-1.5 text-sm font-medium text-slate-700">
                {label} (one per line)
                <textarea
                  rows={5}
                  value={form[field].join('\n')}
                  onChange={(event) => updateField(field, linesToList(event.target.value))}
                  className={fieldClass}
                />
              </label>
            ))}
          </div>

          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            Official application URL
            <input required type="url" value={form.officialApplicationUrl} onChange={(event) => updateField('officialApplicationUrl', event.target.value)} className={fieldClass} />
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.isFeatured} onChange={(event) => updateField('isFeatured', event.target.checked)} />
            Featured job
          </label>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setForm(initialForm)}
              disabled={isSaving}
            >
              Reset
            </Button>
            <Link to={ROUTES.ADMIN_JOBS}>
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
            <Button type="submit" loading={isSaving} disabled={companies.length === 0}>
              {id ? 'Save changes' : 'Create job'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
