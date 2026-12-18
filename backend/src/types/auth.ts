export type AdminRole = 'super_admin' | 'editor';

export interface AdminIdentity {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  avatarUrl: string | null;
}
