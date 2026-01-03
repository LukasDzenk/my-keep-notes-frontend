import { AuthResponse, Note, Label, SyncRequest, SyncResponse, ImportResult } from '@/types';

const API_URL = import.meta.env.VITE_API_URL || '';

class ApiError extends Error {
  status: number;
  
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('token');
  const clientId = localStorage.getItem('clientId');
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(clientId && { 'X-Client-ID': clientId }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'An error occurred' }));
    throw new ApiError(error.message || error.error, response.status);
  }

  return response.json();
}

// Auth API
export const authApi = {
  register: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    request<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    }),

  me: () => request<{ id: string; email: string }>('/api/auth/me'),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, password: string) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),
};

// Notes API
export const notesApi = {
  list: (params?: { archived?: boolean; trashed?: boolean; label_id?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.archived) searchParams.set('archived', 'true');
    if (params?.trashed) searchParams.set('trashed', 'true');
    if (params?.label_id) searchParams.set('label_id', params.label_id);
    const query = searchParams.toString();
    return request<Note[]>(`/api/notes${query ? `?${query}` : ''}`);
  },

  get: (id: string) => request<Note>(`/api/notes/${id}`),

  create: (note: Partial<Note>) =>
    request<Note>('/api/notes', {
      method: 'POST',
      body: JSON.stringify(note),
    }),

  update: (id: string, updates: Partial<Note>) =>
    request<Note>(`/api/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  delete: (id: string) =>
    request<{ message: string }>(`/api/notes/${id}`, {
      method: 'DELETE',
    }),

  search: (query: string) =>
    request<Note[]>(`/api/notes/search?q=${encodeURIComponent(query)}`),

  emptyTrash: () =>
    request<{ message: string }>('/api/notes/trash', {
      method: 'DELETE',
    }),
};

// Labels API
export const labelsApi = {
  list: () => request<Label[]>('/api/labels'),

  create: (name: string) =>
    request<Label>('/api/labels', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  update: (id: string, name: string) =>
    request<Label>(`/api/labels/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),

  delete: (id: string) =>
    request<{ message: string }>(`/api/labels/${id}`, {
      method: 'DELETE',
    }),
};

// Sync API
export const syncApi = {
  sync: (data: SyncRequest) =>
    request<SyncResponse>('/api/sync', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Import API
export const importApi = {
  googleKeep: async (file: File): Promise<ImportResult> => {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_URL}/api/import/google-keep`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Import failed' }));
      throw new ApiError(error.message || error.error, response.status);
    }

    return response.json();
  },
};

export { ApiError };

