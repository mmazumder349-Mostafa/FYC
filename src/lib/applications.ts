import { getAdminToken } from '../config/admin';
import { refreshContent } from './content';

/** Student applications stored on the site server (/api/applications). */
export interface Application {
  id: string;
  roll: string;
  examId: string;
  examTitle: string;
  examDate?: string;
  name: string;
  cls: number;
  school: string;
  upazila: string;
  mobile?: string;
  provider?: string;
  fee: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
}

/** Look up one application by roll number and mobile number (public status check). */
export async function checkApplicationStatus(roll: string, mobile: string): Promise<Application> {
  const query = new URLSearchParams({ roll: roll.trim(), mobile });
  const response = await fetch(`/api/applications?${query}`, { cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'আবেদনের তথ্য পাওয়া যায়নি।');
  return data.application;
}

/** Applications for a signed-in student's mobile number. */
export async function getMyApplications(mobile: string): Promise<Application[]> {
  const query = new URLSearchParams({ mobile });
  try {
    const response = await fetch(`/api/applications?${query}`, { cache: 'no-store' });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.applications) ? data.applications : [];
  } catch { return []; }
}

/** Submit a new application (server checks the shared registration switch and exam). */
export async function submitApplication(payload: Record<string, unknown>): Promise<Application> {
  const response = await fetch('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, action: 'apply' }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।');
  return data.application;
}

async function adminApplications(action: string, payload: Record<string, unknown> = {}): Promise<Application[]> {
  const token = getAdminToken();
  if (!token) throw new Error('অ্যাডমিন সেশন পাওয়া যায়নি। আবার লগইন করুন।');
  const response = await fetch('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, action, token }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'আবেদনের তথ্য পাওয়া যায়নি।');
  return Array.isArray(data.applications) ? data.applications : [];
}

export const listApplications = () => adminApplications('list');
export const reviewApplication = (id: string, decision: 'approved' | 'rejected') => adminApplications('review', { id, decision });
export const deleteApplication = (id: string) => adminApplications('delete', { id });

/** After a server change, refresh the shared content (exams etc. may have changed). */
export const refreshAfterApply = () => refreshContent();
