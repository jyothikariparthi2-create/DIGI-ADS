import { apiClient } from '@/api/client';

export interface JobCategoryRecord {
  id: string;
  name: string;
}

export const categoryService = {
  async listPublic(): Promise<JobCategoryRecord[]> {
    const { data } = await apiClient.get<{ items: JobCategoryRecord[] }>('/categories');
    return data.items;
  },

  async listAdmin(): Promise<JobCategoryRecord[]> {
    const { data } = await apiClient.get<{ items: JobCategoryRecord[] }>('/admin/categories');
    return data.items;
  },

  async create(name: string): Promise<JobCategoryRecord> {
    const { data } = await apiClient.post<{ item: JobCategoryRecord }>('/admin/categories', { name });
    return data.item;
  },

  async update(id: string, name: string): Promise<JobCategoryRecord> {
    const { data } = await apiClient.patch<{ item: JobCategoryRecord }>(
      `/admin/categories/${encodeURIComponent(id)}`,
      { name },
    );
    return data.item;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/admin/categories/${encodeURIComponent(id)}`);
  },
};
