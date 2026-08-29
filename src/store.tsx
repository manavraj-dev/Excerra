import { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Highlight, HighlightRect, Excerpt, Group, AppState } from './types';

const HIGHLIGHT_COLORS = [
  '#a855f7',
  '#ec4899',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
];

interface StoreContextType extends AppState {
  setPdfFile: (file: File | null, name?: string) => void;
  setNumPages: (n: number) => void;
  setSelectedHighlightColor: (c: string) => void;
  addHighlight: (text: string, pageNumber: number, rects: HighlightRect[]) => Highlight;
  removeHighlight: (id: string) => void;
  addExcerptFromHighlight: (highlight: Highlight) => Excerpt;
  updateExcerpt: (id: string, updates: Partial<Excerpt>) => void;
  removeExcerpt: (id: string) => void;
  addGroup: (name: string, color: string) => Group;
  updateGroup: (id: string, updates: Partial<Group>) => void;
  removeGroup: (id: string) => void;
  assignExcerptToGroup: (excerptId: string, groupId: string | undefined) => void;
  addTagToExcerpt: (excerptId: string, tag: string) => void;
  removeTagFromExcerpt: (excerptId: string, tag: string) => void;
  highlightColors: string[];
}

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [pdfFile, setPdfFileState] = useState<File | null>(null);
  const [pdfName, setPdfName] = useState<string>('');
  const [numPages, setNumPages] = useState<number>(0);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [excerpts, setExcerpts] = useState<Excerpt[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedHighlightColor, setSelectedHighlightColor] = useState<string>(HIGHLIGHT_COLORS[0]);

  const setPdfFile = useCallback((file: File | null, name?: string) => {
    setPdfFileState(file);
    setPdfName(name ?? file?.name ?? '');
    setNumPages(0);
    setHighlights([]);
    setExcerpts([]);
    setGroups([]);
  }, []);

  const addHighlight = useCallback((text: string, pageNumber: number, rects: HighlightRect[]): Highlight => {
    const highlight: Highlight = {
      id: uuidv4(),
      text,
      pageNumber,
      rects,
      color: selectedHighlightColor,
      createdAt: Date.now(),
    };
    setHighlights(prev => [...prev, highlight]);
    return highlight;
  }, [selectedHighlightColor]);

  const removeHighlight = useCallback((id: string) => {
    setHighlights(prev => prev.filter(h => h.id !== id));
    setExcerpts(prev => prev.filter(e => e.highlightId !== id));
  }, []);

  const addExcerptFromHighlight = useCallback((highlight: Highlight): Excerpt => {
    const existing = excerpts.find(e => e.highlightId === highlight.id);
    if (existing) return existing;
    const excerpt: Excerpt = {
      id: uuidv4(),
      text: highlight.text,
      highlightId: highlight.id,
      pageNumber: highlight.pageNumber,
      color: highlight.color,
      tags: [],
      createdAt: Date.now(),
    };
    setExcerpts(prev => [...prev, excerpt]);
    return excerpt;
  }, [excerpts]);

  const updateExcerpt = useCallback((id: string, updates: Partial<Excerpt>) => {
    setExcerpts(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  }, []);

  const removeExcerpt = useCallback((id: string) => {
    setExcerpts(prev => prev.filter(e => e.id !== id));
  }, []);

  const addGroup = useCallback((name: string, color: string): Group => {
    const group: Group = {
      id: uuidv4(),
      name,
      color,
      createdAt: Date.now(),
    };
    setGroups(prev => [...prev, group]);
    return group;
  }, []);

  const updateGroup = useCallback((id: string, updates: Partial<Group>) => {
    setGroups(prev => prev.map(g => g.id === id ? { ...g, ...updates } : g));
  }, []);

  const removeGroup = useCallback((id: string) => {
    setGroups(prev => prev.filter(g => g.id !== id));
    setExcerpts(prev => prev.map(e => e.groupId === id ? { ...e, groupId: undefined } : e));
  }, []);

  const assignExcerptToGroup = useCallback((excerptId: string, groupId: string | undefined) => {
    setExcerpts(prev => prev.map(e => e.id === excerptId ? { ...e, groupId } : e));
  }, []);

  const addTagToExcerpt = useCallback((excerptId: string, tag: string) => {
    setExcerpts(prev => prev.map(e => {
      if (e.id !== excerptId) return e;
      if (e.tags.includes(tag)) return e;
      return { ...e, tags: [...e.tags, tag] };
    }));
  }, []);

  const removeTagFromExcerpt = useCallback((excerptId: string, tag: string) => {
    setExcerpts(prev => prev.map(e => {
      if (e.id !== excerptId) return e;
      return { ...e, tags: e.tags.filter(t => t !== tag) };
    }));
  }, []);

  const value: StoreContextType = {
    pdfFile,
    pdfName,
    numPages,
    highlights,
    excerpts,
    groups,
    selectedHighlightColor,
    setPdfFile,
    setNumPages,
    setSelectedHighlightColor,
    addHighlight,
    removeHighlight,
    addExcerptFromHighlight,
    updateExcerpt,
    removeExcerpt,
    addGroup,
    updateGroup,
    removeGroup,
    assignExcerptToGroup,
    addTagToExcerpt,
    removeTagFromExcerpt,
    highlightColors: HIGHLIGHT_COLORS,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextType {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
