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

export const useHistoryStore = create<HistoryState>((set) => ({
  history: [],
  isLoading: false,
  error: null,

  fetchHistory: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch('/api/history');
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
      if (!res.ok) throw new Error('Failed to clear history');
      set({ history: [] });
    } catch (err) {
      console.error('Clear history error:', err);
      set({ error: 'Gagal menghapus riwayat' });
    }
  },
}));
