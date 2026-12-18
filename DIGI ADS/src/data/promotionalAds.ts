import type { PromotionalAd, RecruitmentDrive } from '@/types';
import { withAdminManagedData } from '@/utils/adminManagedData';

const DEFAULT_PROMOTIONAL_ADS: PromotionalAd[] = [
  {
    id: 'ad-1',
    title: 'Nexora Cloud Mega Hiring 2026',
    subtitle: '50+ Engineering & Cloud roles across Hyderabad & Remote',
    advertiserName: 'Nexora Cloud Systems',
    imageUrl: 'https://placehold.co/800x240/4f46e5/ffffff?text=Nexora+Cloud+Hiring+2026',
    targetUrl: 'https://example.com/nexora-careers',
    placement: 'hero-banner',
    isActive: true,
    clickCount: 312,
  },
  {
    id: 'ad-2',
    title: 'Aether AI Fellowship & Lateral Hiring',
    subtitle: 'Work on foundational LLMs and enterprise RAG systems in Bengaluru',
    advertiserName: 'Aether AI Labs',
    imageUrl: 'https://placehold.co/400x300/7c3aed/ffffff?text=Aether+AI+Labs+Careers',
    targetUrl: 'https://example.com/aether-ai-careers',
    placement: 'sidebar',
    isActive: true,
    clickCount: 189,
  },
  {
    id: 'ad-3',
    title: 'FinBridge Graduate Engineer Program',
    subtitle: 'Applications open for 2026 B.Tech/M.Tech graduates',
    advertiserName: 'FinBridge Technologies',
    imageUrl: 'https://placehold.co/728x160/0f766e/ffffff?text=FinBridge+Graduate+Program',
    targetUrl: 'https://example.com/finbridge-careers/graduate',
    placement: 'feed-inline',
    isActive: true,
    clickCount: 245,
  },
  {
    id: 'ad-4',
    title: 'Kinetix EV Innovation Drive — Pune',
    subtitle: 'Hiring Embedded, Firmware & Mechanical CAD specialists',
    advertiserName: 'Kinetix Engineering',
    imageUrl: 'https://placehold.co/400x300/0284c7/ffffff?text=Kinetix+EV+Hiring',
    targetUrl: 'https://example.com/kinetix-careers',
    placement: 'sidebar',
    isActive: true,
    clickCount: 134,
  },
];

export const MOCK_PROMOTIONAL_ADS = withAdminManagedData(
  'digital_ads_admin_advertisements',
  DEFAULT_PROMOTIONAL_ADS,
);

const DEFAULT_RECRUITMENT_DRIVES: RecruitmentDrive[] = [
  {
    id: 'drive-1',
    slug: 'nexora-hyderabad-tech-drive-2026',
    title: 'Nexora Cloud Systems — Hyderabad Mega Tech Drive',
    companyId: 'comp-1',
    companyName: 'Nexora Cloud Systems',
    companyLogo: 'https://ui-avatars.com/api/?name=Nexora+Cloud&background=4f46e5&color=fff&size=128',
    driveDate: '2026-12-20',
    locations: ['Hyderabad', 'Remote'],
    eligibleBatches: ['2024', '2025', '2026', 'Lateral (2-6 yrs)'],
    rolesCount: 12,
    description:
      'Multi-role recruitment campaign covering Frontend, Backend, SRE, and QA Automation teams.',
    officialRegistrationUrl: 'https://example.com/nexora-careers/tech-drive-2026',
    status: 'published',
  },
  {
    id: 'drive-2',
    slug: 'finbridge-fintech-campus-drive',
    title: 'FinBridge Technologies — Campus & Lateral FinTech Drive',
    companyId: 'comp-2',
    companyName: 'FinBridge Technologies',
    companyLogo: 'https://ui-avatars.com/api/?name=FinBridge+Tech&background=0f766e&color=fff&size=128',
    driveDate: '2026-12-22',
    locations: ['Bengaluru', 'Mumbai'],
    eligibleBatches: ['2025', '2026'],
    rolesCount: 8,
    description:
      'Hiring Software Engineers, Data Analysts, and Product Operations specialists.',
    officialRegistrationUrl: 'https://example.com/finbridge-careers/campus-drive',
    status: 'published',
  },
];

export const MOCK_RECRUITMENT_DRIVES = withAdminManagedData(
  'digital_ads_admin_manage_recruitment_drives',
  DEFAULT_RECRUITMENT_DRIVES,
);
