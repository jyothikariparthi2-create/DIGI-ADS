import type { JobAdvertisement, JobCategory } from '@/types';

/**
 * Extract unique values from job dataset for suggestions
 */
export function extractJobTitles(jobs: JobAdvertisement[]): string[] {
  return Array.from(new Set(jobs.map(job => job.title))).sort();
}

export function extractCompanies(jobs: JobAdvertisement[]): string[] {
  return Array.from(new Set(jobs.map(job => job.companyName))).sort();
}

export function extractLocations(jobs: JobAdvertisement[]): string[] {
  const locations = new Set<string>();
  jobs.forEach(job => {
    // Extract city from location string (e.g., "Hyderabad" from "Hyderabad, Telangana")
    const city = job.location.split(',')[0].trim();
    locations.add(city);
  });
  return Array.from(locations).sort();
}

export function extractSkills(jobs: JobAdvertisement[]): string[] {
  const skills = new Set<string>();
  jobs.forEach(job => {
    job.requiredSkills.forEach(skill => skills.add(skill));
  });
  return Array.from(skills).sort();
}

/**
 * Generate search suggestions based on query
 */
export interface SearchSuggestion {
  type: 'title' | 'company' | 'skill' | 'location' | 'category';
  value: string;
  label: string;
}

export function generateSearchSuggestions(
  query: string,
  jobs: JobAdvertisement[],
  categories: JobCategory[]
): SearchSuggestion[] {
  if (!query || query.length < 2) return [];
  
  const lowerQuery = query.toLowerCase();
  const suggestions: SearchSuggestion[] = [];
  
  // Job titles
  const titles = extractJobTitles(jobs);
  titles.forEach(title => {
    if (title.toLowerCase().includes(lowerQuery)) {
      suggestions.push({
        type: 'title',
        value: title,
        label: title,
      });
    }
  });
  
  // Companies
  const companies = extractCompanies(jobs);
  companies.forEach(company => {
    if (company.toLowerCase().includes(lowerQuery)) {
      suggestions.push({
        type: 'company',
        value: company,
        label: `${company} (Company)`,
      });
    }
  });
  
  // Skills
  const skills = extractSkills(jobs);
  skills.forEach(skill => {
    if (skill.toLowerCase().includes(lowerQuery)) {
      suggestions.push({
        type: 'skill',
        value: skill,
        label: `${skill} (Skill)`,
      });
    }
  });
  
  // Locations
  const locations = extractLocations(jobs);
  locations.forEach(location => {
    if (location.toLowerCase().includes(lowerQuery)) {
      suggestions.push({
        type: 'location',
        value: location,
        label: `${location} (Location)`,
      });
    }
  });
  
  // Categories
  categories.forEach(category => {
    if (category.toLowerCase().includes(lowerQuery)) {
      suggestions.push({
        type: 'category',
        value: category,
        label: `${category} (Category)`,
      });
    }
  });
  
  // Limit to 10 suggestions
  return suggestions.slice(0, 10);
}

/**
 * Parse numeric experience from experience range string
 */
export function parseExperienceYears(experienceRange: string): { min: number; max: number } {
  const numbers = experienceRange.match(/\d+/g);
  
  if (!numbers || numbers.length === 0) {
    // Handle "Fresher" or similar
    if (experienceRange.toLowerCase().includes('fresher')) {
      return { min: 0, max: 0 };
    }
    return { min: 0, max: 100 };
  }
  
  const min = parseInt(numbers[0], 10);
  const max = numbers.length > 1 ? parseInt(numbers[1], 10) : min;
  
  return { min, max };
}

/**
 * Parse salary range from salary string
 */
export function parseSalaryRange(salaryRange: string): { min: number; max: number } | null {
  const numbers = salaryRange.match(/(\d+)/g);
  
  if (!numbers || numbers.length === 0) {
    return null;
  }
  
  const min = parseInt(numbers[0], 10);
  const max = numbers.length > 1 ? parseInt(numbers[1], 10) : min;
  
  return { min, max };
}

/**
 * Check if job matches experience filter
 */
export function matchesExperience(job: JobAdvertisement, experienceFilter: string): boolean {
  const jobExp = parseExperienceYears(job.experienceRange);
  
  if (experienceFilter === 'Fresher') {
    return jobExp.min === 0;
  }
  
  const filterParts = experienceFilter.split('-');
  if (filterParts.length === 2) {
    const filterMin = parseInt(filterParts[0], 10);
    const filterMax = parseInt(filterParts[1], 10);
    
    // Check if ranges overlap
    return jobExp.min <= filterMax && jobExp.max >= filterMin;
  }
  
  // Handle "8+"
  if (experienceFilter === '8+') {
    return jobExp.max >= 8;
  }
  
  return false;
}

/**
 * Check if job matches salary filter
 */
export function matchesSalary(
  job: JobAdvertisement,
  minSalary: number | null,
  maxSalary: number | null
): boolean {
  const jobSalary = parseSalaryRange(job.salaryRange);
  
  if (!jobSalary) {
    // Job has no salary info - include it in results
    return true;
  }
  
  if (minSalary !== null && jobSalary.max < minSalary) {
    return false;
  }
  
  if (maxSalary !== null && jobSalary.min > maxSalary) {
    return false;
  }
  
  return true;
}

/**
 * Calculate days since job was posted
 */
export function getDaysSincePosted(postedDate: string): number {
  const posted = new Date(postedDate);
  const now = new Date();
  return Math.floor((now.getTime() - posted.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Popular search terms
 */
export const POPULAR_SEARCHES = [
  'React Developer',
  'Python Developer',
  'Data Analyst',
  'Full Stack Developer',
  'DevOps Engineer',
  'UI/UX Designer',
  'Product Manager',
  'Business Analyst',
];

/**
 * Check if job has active deadline
 */
export function hasActiveDeadline(job: JobAdvertisement): boolean {
  const deadline = new Date(job.applicationDeadline);
  const now = new Date();
  return deadline > now;
}
