export interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Highlight {
  id: string;
  text: string;
  pageNumber: number;
  rects: HighlightRect[];
  color: string;
  createdAt: number;
}

export interface Excerpt {
  id: string;
  text: string;
  highlightId: string;
  pageNumber: number;
  color: string;
  notes?: string;
  tags: string[];
  createdAt: number;
  groupId?: string;
}

export interface Group {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface AppState {
  pdfFile: File | null;
  pdfName: string;
  numPages: number;
  highlights: Highlight[];
  excerpts: Excerpt[];
  groups: Group[];
  selectedHighlightColor: string;
}
