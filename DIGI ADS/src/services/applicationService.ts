export type JobApplicationStatus = 'Submitted' | 'UnderReview' | 'Shortlisted' | 'Rejected' | 'Hired';
export type ApplicationFileKind = 'Resume' | 'PaymentScreenshot';
export type ApplicationNotificationRecipient = 'site_admin' | 'company';
export type ApplicationNotificationStatus = 'sent' | 'not_configured' | 'missing_recipient' | 'failed';

export interface ApplicationFile {
  id: string;
  kind: ApplicationFileKind;
  originalName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

export interface CandidateJobApplication {
  id: string;
  status: JobApplicationStatus;
  submittedAt: string;
  education: string;
  workExperience: string;
  coverLetter: string | null;
  files: ApplicationFile[];
}

export interface ApplicationNotification {
  recipient: ApplicationNotificationRecipient;
  status: ApplicationNotificationStatus;
}

export interface SubmitJobApplicationResponse {
  application: Pick<CandidateJobApplication, 'id' | 'status' | 'submittedAt' | 'files'>;
  alreadySubmitted: boolean;
  notifications: ApplicationNotification[];
}
