import { processFilesWithHeicSupport } from './imageUtils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

function buildQuery(params: Record<string, any> = {}): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'undefined') {
      query.append(key, String(val));
    }
  });
  return query.toString();
}

function getVisitorId(): string | null {
  if (typeof window === 'undefined') return null;
  let id = localStorage.getItem('godcar_visitor_id');
  if (!id) {
    id = 'vis_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    try {
      localStorage.setItem('godcar_visitor_id', id);
    } catch {}
  }
  return id;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('godcar_token') : null;
  const visitorId = getVisitorId();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(visitorId ? { 'X-Visitor-Id': visitorId } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({
    success: false,
    message: 'Не вдалося обробити відповідь сервера.',
  }));

  if (!response.ok) {
    throw Object.assign(new Error(data.message || 'Сталася помилка при виконанні запиту.'), { status: response.status });
  }

  return data;
}

export const api = {
  // Auth
  login: (data: any) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data: any) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (data: any) => apiRequest('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),

  // Listings
  getListings: (params: Record<string, any> = {}) => {
    const q = buildQuery(params);
    return apiRequest(`/listings${q ? `?${q}` : ''}`);
  },
  getListing: (id: string) => apiRequest(`/listings/${id}`),
  getCards: (ids: string[]) => apiRequest(`/cars?ids=${ids.map(encodeURIComponent).join(',')}`),
  searchCards: (search: string) => apiRequest(`/cars?search=${encodeURIComponent(search)}`),
  getFacets: (query: string) => apiRequest(`/cars?facets=1&${query}`),
  trackView: (id: string) => apiRequest(`/listings/${id}/view`, { method: 'POST' }),
  trackContactClick: (id: string) => apiRequest(`/listings/${id}/contact-click`, { method: 'POST' }),
  trackShare: (id: string) => apiRequest(`/listings/${id}/share`, { method: 'POST' }),

  // File Uploads
  uploadPhotos: async (files: File[]) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('godcar_token') : null;

    // Client-side compression for modern high-res smartphone photos (keeps quality high while reducing size from 8MB to ~300KB)
    const compressImageClient = async (file: File): Promise<File> => {
      if (typeof window === 'undefined' || !file.type.startsWith('image/') || file.size < 600 * 1024) {
        return file;
      }
      return new Promise((resolve) => {
        try {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              let { width, height } = img;
              const maxDim = 1920;
              if (width > maxDim || height > maxDim) {
                if (width > height) {
                  height = Math.round((height * maxDim) / width);
                  width = maxDim;
                } else {
                  width = Math.round((width * maxDim) / height);
                  height = maxDim;
                }
              }
              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) return resolve(file);
              ctx.drawImage(img, 0, 0, width, height);
              canvas.toBlob(
                (blob) => {
                  if (!blob) return resolve(file);
                  const compressed = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
                    type: 'image/jpeg',
                    lastModified: Date.now(),
                  });
                  resolve(compressed);
                },
                'image/jpeg',
                0.85
              );
            };
            img.onerror = () => resolve(file);
            img.src = e.target?.result as string;
          };
          reader.onerror = () => resolve(file);
          reader.readAsDataURL(file);
        } catch {
          resolve(file);
        }
      });
    };

    const heicConvertedFiles = await processFilesWithHeicSupport(files);
    const processedFiles = await Promise.all(heicConvertedFiles.map((f) => compressImageClient(f)));
    const allUrls: string[] = [];
    const batchSize = 2; // Keep small to stay well under Vercel 4.5MB request limit

    for (let i = 0; i < processedFiles.length; i += batchSize) {
      const batch = processedFiles.slice(i, i + batchSize);
      const formData = new FormData();
      batch.forEach((f) => formData.append('photos', f));

      try {
        const response = await fetch(`${API_URL}/upload/multiple`, {
          method: 'POST',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: formData,
        });

        const data = await response.json().catch(() => ({
          success: false,
          message: 'Помилка обробки файлів.',
        }));

        if (!response.ok || !data.success) {
          // If batch failed, try uploading each file individually
          if (batch.length > 1) {
            for (const singleFile of batch) {
              const singleForm = new FormData();
              singleForm.append('photos', singleFile);
              const singleResp = await fetch(`${API_URL}/upload/multiple`, {
                method: 'POST',
                headers: {
                  ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: singleForm,
              });
              const singleData = await singleResp.json().catch(() => ({ success: false }));
              if (singleResp.ok && singleData.success && Array.isArray(singleData.urls)) {
                allUrls.push(...singleData.urls);
              }
            }
            continue;
          }
          throw new Error(data.message || 'Помилка завантаження фотографій.');
        }

        if (Array.isArray(data.urls)) {
          allUrls.push(...data.urls);
        }
      } catch (err: any) {
        if (batch.length > 1) {
          for (const singleFile of batch) {
            const singleForm = new FormData();
            singleForm.append('photos', singleFile);
            const singleResp = await fetch(`${API_URL}/upload/multiple`, {
              method: 'POST',
              headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: singleForm,
            });
            const singleData = await singleResp.json().catch(() => ({ success: false }));
            if (singleResp.ok && singleData.success && Array.isArray(singleData.urls)) {
              allUrls.push(...singleData.urls);
            }
          }
        } else {
          throw err;
        }
      }
    }

    return { success: true, urls: allUrls };
  },


  uploadVideo: async (file: File) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('godcar_token') : null;
    const formData = new FormData();
    formData.append('video', file);

    const response = await fetch(`${API_URL}/upload/video`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    const data = await response.json().catch(() => ({
      success: false,
      message: 'Помилка обробки відео.',
    }));

    if (!response.ok) {
      throw new Error(data.message || 'Помилка завантаження відео.');
    }

    return data;
  },

  // Submissions (Sell Car)
  submitVehicle: (data: any) => apiRequest('/submissions', { method: 'POST', body: JSON.stringify(data) }),

  // Interactions
  toggleFavorite: (listingId: string) => apiRequest(`/interactions/favorites/toggle/${listingId}`, { method: 'POST' }),
  getFavorites: () => apiRequest('/interactions/favorites'),
  toggleLike: (listingId: string) => apiRequest(`/interactions/likes/toggle/${listingId}`, { method: 'POST' }),
  getLiked: () => apiRequest('/interactions/likes'),
  toggleComparison: (listingId: string) => apiRequest(`/interactions/comparisons/toggle/${listingId}`, { method: 'POST' }),
  getComparisons: () => apiRequest('/interactions/comparisons'),
  clearComparisons: () => apiRequest('/interactions/comparisons', { method: 'DELETE' }),

  // Saved Searches & Notifications
  saveSearch: (data: any) => apiRequest('/interactions/saved-searches', { method: 'POST', body: JSON.stringify(data) }),
  getSavedSearches: () => apiRequest('/interactions/saved-searches'),
  deleteSavedSearch: (id: string) => apiRequest(`/interactions/saved-searches/${id}`, { method: 'DELETE' }),
  getNotifications: () => apiRequest('/interactions/notifications'),
  markNotificationRead: (id: string) => apiRequest(`/interactions/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => apiRequest('/interactions/notifications/read-all', { method: 'PATCH' }),

  // Chat
  getConversations: () => apiRequest('/chat/conversations'),
  createConversation: (data: any) => apiRequest('/chat/conversations', { method: 'POST', body: JSON.stringify(data) }),
  getMessages: (convId: string) => apiRequest(`/chat/conversations/${convId}/messages`),
  sendMessage: (convId: string, data: any) => apiRequest(`/chat/conversations/${convId}/messages`, { method: 'POST', body: JSON.stringify(data) }),

  // VIN Check
  checkVin: (vin: string, context?: { brand?: string; model?: string; year?: number }) =>
    apiRequest('/vin/check', { method: 'POST', body: JSON.stringify({ vin, ...(context || {}) }) }),

  // Settings
  getContactSettings: () => apiRequest('/settings/contact'),
  getSiteSettings: () => apiRequest('/settings/site'),
  getBrands: () => apiRequest('/settings/brands'),

  // Analytics
  trackPageView: (data: any) => apiRequest('/analytics/pageview', { method: 'POST', body: JSON.stringify(data) }),
  trackEvent: (data: any) => apiRequest('/analytics/event', { method: 'POST', body: JSON.stringify(data) }),
  adminGetAnalyticsOverview: (period: string = '30d') => apiRequest(`/admin/analytics/overview?period=${period}`),

  // Admin
  getDashboardStats: () => apiRequest('/admin/dashboard'),
  adminGetDailyAnalytics: (month?: string, year?: number) => {
    const q = buildQuery({ month, year });
    return apiRequest(`/admin/analytics/daily${q ? `?${q}` : ''}`);
  },
  adminGetUsers: (params?: any) => {
    const q = buildQuery(params);
    return apiRequest(`/admin/users${q ? `?${q}` : ''}`);
  },
  adminToggleBlockUser: (id: string) => apiRequest(`/admin/users/${id}/block`, { method: 'PATCH' }),
  adminGetSubmissions: (params?: any) => {
    const q = buildQuery(params);
    return apiRequest(`/submissions${q ? `?${q}` : ''}`);
  },
  adminGetSubmissionById: (id: string) => apiRequest(`/submissions/${id}`),
  adminUpdateSubmission: (id: string, data: any) =>
    apiRequest(`/submissions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  adminUpdateSubmissionStatus: (id: string, status: string, notes?: string) =>
    apiRequest(`/submissions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, adminNotes: notes }) }),
  adminConvertSubmission: (id: string) => apiRequest(`/submissions/${id}/convert-to-listing`, { method: 'POST' }),
  adminPublishSubmissionDirect: (id: string) => apiRequest(`/submissions/${id}/publish-direct`, { method: 'POST' }),
  adminDeleteSubmission: (id: string, deleteListing = true) =>
    apiRequest(`/submissions/${id}${deleteListing ? '?deleteListing=true' : '?deleteListing=false'}`, { method: 'DELETE' }),
  adminCreateListing: (data: any) => apiRequest('/listings', { method: 'POST', body: JSON.stringify(data) }),
  adminUpdateListing: (id: string, data: any) => apiRequest(`/listings/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  adminDeleteListing: (id: string) => apiRequest(`/listings/${id}`, { method: 'DELETE' }),
  adminPublishListing: (id: string) => apiRequest(`/listings/${id}/publish`, { method: 'POST' }),
  adminHideListing: (id: string) => apiRequest(`/listings/${id}/hide`, { method: 'POST' }),
  adminUpdateContactSettings: (data: any) => apiRequest('/settings/contact', { method: 'PUT', body: JSON.stringify(data) }),
  adminUpdateSiteSettings: (data: any) => apiRequest('/settings/site', { method: 'PUT', body: JSON.stringify(data) }),
  adminGetTelegramSettings: () => apiRequest('/settings/telegram'),
  adminUpdateTelegramSettings: (data: any) => apiRequest('/settings/telegram', { method: 'PUT', body: JSON.stringify(data) }),
  adminTestTelegram: (data?: any) => apiRequest('/settings/telegram/test', { method: 'POST', body: JSON.stringify(data || {}) }),
  adminGetReports: () => apiRequest('/admin/reports'),
  adminCreateReport: (data: any) => apiRequest('/admin/reports', { method: 'POST', body: JSON.stringify(data) }),
  adminGetMarketPrice: (params: {
    brand: string;
    model: string;
    year: number | string;
    priceUsd?: number | string;
    fuelType?: string;
  }) => {
    const q = buildQuery(params);
    return apiRequest(`/admin/market-price?${q}`);
  },
};
