import { create } from 'zustand';

export interface HistoryRecord {
  id: string;
  plainText: string;
  encryptedText: string;
  algorithm: string;
  action: string;
  key: string | null;
  createdAt: string;
}

interface HistoryState {
  history: HistoryRecord[];
  isLoading: boolean;
  error: string | null;
  fetchHistory: () => Promise<void>;
  addRecord: (record: Omit<HistoryRecord, 'id' | 'createdAt'>) => Promise<void>;
  clearHistory: () => Promise<void>;
}

// All history endpoints are now session-protected. A 401 from the API just
// means the user is anonymous, which is a normal state (the UI gates the
// History tab behind a login form). We treat it as "no records yet" rather
// than an error so the UI doesn't flash a red banner during sign-out.
const ANON_STATE = { history: [] as HistoryRecord[], error: null, isLoading: false };

export const useHistoryStore = create<HistoryState>((set) => ({
  history: [],
  isLoading: false,
  error: null,

  fetchHistory: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/history');
      if (res.status === 401) {
        set(ANON_STATE);
        return;
      }
      if (!res.ok) throw new Error('Failed to fetch history');
      const data = await res.json();
      set({ history: data, isLoading: false });
    } catch (err) {
      console.error('Fetch history error:', err);
      set({ error: 'Gagal memuat riwayat', isLoading: false });
    }
  },

  addRecord: async (record) => {
    try {
      const res = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
      // Anonymous users can still encrypt locally; we just don't persist.
      // No need to surface an error toast in that case.
      if (res.status === 401) return;
      if (!res.ok) throw new Error('Failed to add record');
      const newRecord = await res.json();
      set((state) => ({
        history: [newRecord, ...state.history],
      }));
    } catch (err) {
      console.error('Add record error:', err);
      set({ error: 'Gagal menyimpan riwayat' });
    }
  },

  clearHistory: async () => {
    try {
      const res = await fetch('/api/history', { method: 'DELETE' });
      if (res.status === 401) {
        set(ANON_STATE);
        return;
      }
      if (!res.ok) throw new Error('Failed to clear history');
      set({ history: [] });
    } catch (err) {
      console.error('Clear history error:', err);
      set({ error: 'Gagal menghapus riwayat' });
    }
  },
}));
