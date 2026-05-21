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

let idCounter = 0;
function generateId(): string {
  idCounter += 1;
  return `${Date.now()}-${idCounter}-${Math.random().toString(36).substring(2, 9)}`;
}

interface HistoryState {
  history: HistoryRecord[];
  addRecord: (record: Omit<HistoryRecord, 'id' | 'createdAt'>) => void;
  clearHistory: () => void;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  history: [],
  addRecord: (record) =>
    set((state) => ({
      history: [
        {
          ...record,
          id: generateId(),
          createdAt: new Date().toISOString(),
        },
        ...state.history,
      ],
    })),
  clearHistory: () => set({ history: [] }),
}));
