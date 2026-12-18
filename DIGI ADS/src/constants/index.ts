import type { JobCategory } from '@/types';

const DEFAULT_JOB_CATEGORIES: JobCategory[] = [
  'Software Development',
  'IT Support',
  'Data Analytics',
  'Artificial Intelligence',
  'Digital Marketing',
  'Human Resources',
  'Finance',
  'Customer Support',
  'Engineering',
  'Business Development',
];

export const JOB_CATEGORIES = DEFAULT_JOB_CATEGORIES;

export const POPULAR_LOCATIONS = [
  'Hyderabad',
  'Bengaluru',
  'Chennai',
  'Pune',
  'Mumbai',
  'Remote',
] as const;

export const JOB_POSTING_FORM_URL = 'https://forms.gle/cb6ij3p4bemgkNqq9';

export const ROUTES = {
  HOME: '/',
  JOBS: '/jobs',
  JOB_DETAILS: '/jobs/:slug',
  JOB_APPLY: '/jobs/:slug/apply',
  PAYMENT_SUCCESS: '/payment/success',
  PAYMENT_FAILURE: '/payment/failure',
  PAYMENT_HISTORY: '/payment/history',
  PAYMENT_RECEIPT: '/payment/receipt',
  COMPANIES: '/companies',
  COMPANY_DETAILS: '/companies/:slug',
  INTERNSHIPS: '/internships',
  INTERNSHIP_DETAILS: '/internships/:slug',
  WALK_INS: '/walk-in-interviews',
  WALK_IN_DETAILS: '/walk-in-interviews/:slug',
  RECRUITMENT_DRIVES: '/recruitment-drives',
  CAMPAIGNS: '/recruitment-campaigns',
  CAMPAIGN_DETAILS: '/recruitment-campaigns/:slug',
  ADVERTISEMENTS: '/advertisements',
  ADVERTISEMENT_DETAILS: '/advertisements/:slug',
  ABOUT: '/about',
  CONTACT: '/contact',
  PRIVACY: '/privacy-policy',
  TERMS: '/terms-and-conditions',
  ADMIN_LOGIN: '/admin/login',
  ADMIN_DASHBOARD: '/admin',
  ADMIN_JOBS: '/admin/jobs',
  ADMIN_PAYMENTS: '/admin/payments',
  ADMIN_APPLICATIONS: '/admin/applications',
  ADMIN_JOB_NEW: '/admin/jobs/new',
  ADMIN_JOB_EDIT: '/admin/jobs/:id/edit',
  ADMIN_COMPANIES: '/admin/companies',
  ADMIN_ADS: '/admin/advertisements',
  ADMIN_CATEGORIES: '/admin/categories',
  ADMIN_WALK_INS: '/admin/walk-in-interviews',
  ADMIN_INTERNSHIPS: '/admin/internships',
  ADMIN_DRIVES: '/admin/recruitment-drives',
  ADMIN_CAMPAIGNS: '/admin/campaigns',
  ADMIN_ANALYTICS: '/admin/analytics',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_PROFILE: '/admin/profile',
} as const;
