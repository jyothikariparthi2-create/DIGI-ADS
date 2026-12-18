import { useMemo } from 'react';
import { MOCK_JOBS } from '@/data/jobs';
import { JobCard } from './JobCard';
import type { JobAdvertisement } from '@/types';

interface RelatedJobsProps {
  currentJob: JobAdvertisement;
  limit?: number;
}

export function RelatedJobs({ currentJob, limit = 4 }: RelatedJobsProps) {
  const relatedJobs = useMemo(() => {
    // Find similar jobs based on category, skills, location, experience
    const publishedJobs = MOCK_JOBS.filter(
      j => j.status === 'published' && j.id !== currentJob.id
    );

    // Score each job by relevance
    const scored = publishedJobs.map(job => {
      let score = 0;
      
      // Same category: +10
      if (job.category === currentJob.category) score += 10;
      
      // Matching skills: +2 per skill
      const matchingSkills = job.requiredSkills.filter(skill =>
        currentJob.requiredSkills.includes(skill)
      );
      score += matchingSkills.length * 2;
      
      // Same location: +5
      if (job.location === currentJob.location) score += 5;
      
      // Same company: +3
      if (job.companyId === currentJob.companyId) score += 3;
      
      return { job, score };
    });

    // Sort by score desc, then by viewCount, then by date
    scored.sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      if (a.job.viewCount !== b.job.viewCount)
        return b.job.viewCount - a.job.viewCount;
      return (
        new Date(b.job.postedDate).getTime() -
        new Date(a.job.postedDate).getTime()
      );
    });

    return scored.slice(0, limit).map(s => s.job);
  }, [currentJob, limit]);

  if (relatedJobs.length === 0) {
    return null;
  }

  return (
    <div className="mt-16 border-t border-slate-200 pt-12">
      <div className="mb-8">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Related Opportunities
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          More jobs you might be interested in
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {relatedJobs.map(job => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </div>
  );
}
