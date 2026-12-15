import { useEffect, useState } from 'react';
import { getAdminToken } from '../config/admin';
import type { Exam, MockSet } from '../services/dataService';

/**
 * Site content shared by every visitor: public gallery, articles, exams, mock tests and
 * payment numbers. Stored on the site server (/api/content) and cached in localStorage so
 * the last loaded content shows instantly.
 */
export interface GalleryEntry {
  id: string;
  title: string;
  caption: string;
  date: string;
  images: string[];
  slots: number;
  event?: boolean;
}

export interface Article {
  id: string;
  title: string;
  titleEn?: string;
  category?: string;
  date: string;
  summary: string;
  body: string[];
  galleryId?: string;
}

export interface ContentState {
  loaded: boolean;
  gallery: GalleryEntry[];
  articles: Article[];
  exams: Exam[];
  mockSets: MockSet[];
  paymentSettings: { bkash: string; nagad: string };
}

const CACHE_KEY = 'fyc:content-cache';
const EMPTY: ContentState = { loaded: false, gallery: [], articles: [], exams: [], mockSets: [], paymentSettings: { bkash: '', nagad: '' } };

function readCache(): ContentState {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return EMPTY;
    const data = JSON.parse(raw);
    return {
      loaded: true,
      gallery: Array.isArray(data.gallery) ? data.gallery : [],
      articles: Array.isArray(data.articles) ? data.articles : [],
      exams: Array.isArray(data.exams) ? data.exams : [],
      mockSets: Array.isArray(data.mockSets) ? data.mockSets : [],
      paymentSettings: data.paymentSettings && typeof data.paymentSettings === 'object' ? data.paymentSettings : EMPTY.paymentSettings,
    };
  } catch { return EMPTY; }
}

let state: ContentState = typeof window === 'undefined' ? EMPTY : readCache();
const listeners = new Set<() => void>();
let started = false;
let loading: Promise<ContentState> | null = null;

function emit() { listeners.forEach((listener) => listener()); }

function apply(data: Partial<ContentState>): void {
  state = {
    loaded: true,
    gallery: Array.isArray(data.gallery) ? data.gallery : state.gallery,
    articles: Array.isArray(data.articles) ? data.articles : state.articles,
    exams: Array.isArray(data.exams) ? data.exams : state.exams,
    mockSets: Array.isArray(data.mockSets) ? data.mockSets : state.mockSets,
    paymentSettings: data.paymentSettings && typeof data.paymentSettings === 'object' ? data.paymentSettings : state.paymentSettings,
  };
  try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  emit();
}

/** Fetch the latest content from the site server. */
export function refreshContent(): Promise<ContentState> {
  if (!loading) {
    loading = fetch('/api/content', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('content unavailable'))))
      .then((data) => { apply(data); return state; })
      .catch(() => state)
      .finally(() => { loading = null; });
  }
  return loading;
}

function ensureStarted(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  void refreshContent();
  window.addEventListener('online', () => { void refreshContent(); });
}

/** React hook: site content, refreshed from the server on first use. */
export function useContent(): ContentState {
  ensureStarted();
  const [value, setValue] = useState(state);
  useEffect(() => {
    const listener = () => setValue(state);
    listeners.add(listener);
    listener();
    return () => { listeners.delete(listener); };
  }, []);
  return value;
}

/** Current content without subscribing (for helpers). */
export const currentContent = () => state;

/** Send an admin change to /api/content and apply the returned content. */
export async function contentAction(action: string, payload: Record<string, unknown> = {}): Promise<any> {
  const token = getAdminToken();
  if (!token) throw new Error('অ্যাডমিন সেশন পাওয়া যায়নি। আবার লগইন করুন।');
  const response = await fetch('/api/content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, action, token }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।');
  if (data.content) apply(data.content);
  return data;
}

/** Compress a photo on the phone and return it as a JPEG data URL for upload. */
export function photoToDataUrl(file: File, maxSize = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) { reject(new Error('ছবির ফাইল বাছুন (JPG, PNG বা WebP)।')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('ছবিটি খোলা যায়নি। অন্য ছবি বাছুন।')); };
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('এই ব্রাউজারে ছবি ছোট করা যাচ্ছে না।');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      } catch (error: any) { URL.revokeObjectURL(url); reject(error); }
    };
    img.src = url;
  });
}
