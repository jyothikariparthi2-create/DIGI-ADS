export type EmploymentType =
  | 'Full-time'
  | 'Part-time'
  | 'Contract'
  | 'Internship'
  | 'Temporary';

export type WorkMode = 'On-site' | 'Remote' | 'Hybrid';

export type PublicationStatus = 'published' | 'draft' | 'expired' | 'archived';

export type JobCategory = string;

export interface JobAdvertisement {
  id: string;
  slug: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  companyIsVerified?: boolean;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  qualifications: string[];
  experienceRange: string;
  salaryRange: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  category: JobCategory;
  postedDate: string;
  applicationDeadline: string;
  officialApplicationUrl: string;
  isFeatured: boolean;
  status: PublicationStatus;
  viewCount: number;
  externalApplyClickCount: number;
}

export type ManagedJobAdvertisement = Omit<
  JobAdvertisement,
  'viewCount' | 'externalApplyClickCount'
>;

export interface Company {
  id: string;
  slug: string;
  name: string;
  contactEmail?: string | null;
  logo: string;
  industry: string;
  website: string;
  headquarters: string;
  size: string;
  foundedYear: number;
  description: string;
  isVerified: boolean;
  activeJobsCount: number;
}

export interface Internship {
  id: string;
  slug: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  stipend: string;
  duration: string;
  location: string;
  workMode: WorkMode;
  category: JobCategory;
  requiredSkills: string[];
  postedDate: string;
  applicationDeadline: string;
  officialApplicationUrl: string;
  status: PublicationStatus;
  externalApplyClickCount: number;
}

export interface WalkInInterview {
  id: string;
  slug: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  interviewDate: string;
  interviewTime: string;
  venue: string;
  city: string;
  experienceRange: string;
  requiredSkills: string[];
  contactPerson?: string;
  officialNotificationUrl: string;
  status: PublicationStatus;
  salaryRange?: string;
  description?: string;
  postedDate?: string;
  lastDateToAttend?: string;
  category?: string;
  documentsRequired?: string[];
  interviewProcess?: string;
}

export type RecruitmentMode = 'Online' | 'Walk-in' | 'Hybrid';
export type CampaignStatus = 'upcoming' | 'active' | 'completed';

export interface RecruitmentCampaign {
  id: string;
  slug: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  bannerImage?: string;
  description: string;
  fullDescription?: string;
  startDate: string;
  endDate: string;
  locations: string[];
  recruitmentMode: RecruitmentMode;
  jobRoles: string[];
  numberOfOpenings?: number;
  experienceRange: string;
  eligibilityCriteria?: string[];
  requiredSkills?: string[];
  recruitmentProcess?: string;
  officialApplicationUrl?: string;
  isFeatured: boolean;
  status: PublicationStatus;
  campaignStatus?: CampaignStatus;
  viewCount: number;
  externalClickCount: number;
  postedDate: string;
  category?: JobCategory;
}

export interface RecruitmentDrive {
  id: string;
  slug: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  bannerImage?: string;
  driveDate: string;
  locations: string[];
  eligibleBatches: string[];
  rolesCount: number;
  description: string;
  officialRegistrationUrl: string;
  status: PublicationStatus;
}

export type AdvertisementCategory = 
  | 'Job Fairs'
  | 'Training Programs'
  | 'Skill Certifications'
  | 'Career Services'
  | 'Recruitment Tools'
  | 'Educational Programs'
  | 'Industry Events';

export interface PromotionalAdvertisement {
  id: string;
  slug: string;
  title: string;
  organizationName: string;
  bannerImage: string;
  thumbnailImage?: string;
  description: string;
  fullDescription?: string;
  category: AdvertisementCategory;
  benefits?: string[];
  startDate: string;
  expiryDate: string;
  externalUrl?: string;
  isFeatured: boolean;
  status: PublicationStatus;
  viewCount: number;
  clickCount: number;
  postedDate: string;
}

export interface PromotionalAd {
  id: string;
  title: string;
  subtitle: string;
  advertiserName: string;
  imageUrl: string;
  targetUrl: string;
  placement: 'hero-banner' | 'sidebar' | 'feed-inline';
  isActive: boolean;
  clickCount: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'editor';
  avatarUrl?: string | null;
}

export interface ClickTrackingEvent {
  entityType: 'job' | 'internship' | 'walk-in' | 'drive' | 'promo-ad' | 'campaign' | 'advertisement' | 'job-posting';
  entityId: string;
  targetUrl: string;
  timestamp: string;
}
