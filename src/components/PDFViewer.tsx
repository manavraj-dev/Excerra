import { useState, useRef, useEffect, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { useStore } from '../store';
import type { Highlight, HighlightRect } from '../types';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
  scale?: number;
}

export default function PDFViewer({ scale = 1.3 }: PDFViewerProps) {
  const {
    pdfFile,
    pdfName,
    numPages,
    highlights,
    setNumPages,
    addHighlight,
    removeHighlight,
    addExcerptFromHighlight,
    selectedHighlightColor,
    setSelectedHighlightColor,
    highlightColors,
  } = useStore();

  const [currentPage, setCurrentPage] = useState(1);
  const [isSelecting, setIsSelecting] = useState(false);
  const pageContainerRef = useRef<HTMLDivElement>(null);

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setCurrentPage(1);
  }, [setNumPages]);

  const onPageLoadSuccess = useCallback(() => {}, []);

  const getSelectionFromTextLayer = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return null;
    }

    const range = selection.getRangeAt(0);
    const text = selection.toString().trim();
    if (!text) return null;

    const container = pageContainerRef.current;
    if (!container) return null;

    const textLayer = container.querySelector('.react-pdf__Page__textContent');
    if (!textLayer) return null;

    const pageRect = container.getBoundingClientRect();
    const rects = range.getClientRects();
    const highlightRects: HighlightRect[] = [];

    for (let i = 0; i < rects.length; i++) {
      const rect = rects[i];
      highlightRects.push({
        top: rect.top - pageRect.top,
        left: rect.left - pageRect.left,
        width: rect.width,
        height: rect.height,
      });
    }

    return { text, rects: highlightRects };
  }, []);

  const handleTextSelection = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const result = getSelectionFromTextLayer();
    if (result && result.text) {
      const highlight = addHighlight(result.text, currentPage, result.rects);
      addExcerptFromHighlight(highlight);
      setTimeout(() => {
        window.getSelection()?.removeAllRanges();
      }, 50);
    }
  }, [currentPage, addHighlight, addExcerptFromHighlight, getSelectionFromTextLayer]);

  useEffect(() => {
    const handleUp = (_e: MouseEvent | TouchEvent) => {
      if (!isSelecting) return;
      setIsSelecting(false);
      setTimeout(() => {
        handleTextSelection();
      }, 10);
    };

    document.addEventListener('mouseup', handleUp);
    document.addEventListener('touchend', handleUp);
    return () => {
      document.removeEventListener('mouseup', handleUp);
      document.removeEventListener('touchend', handleUp);
    };
  }, [isSelecting, handleTextSelection]);

  const pageHighlights = highlights.filter(h => h.pageNumber === currentPage);

  const handleDeleteHighlight = (e: React.MouseEvent, highlight: Highlight) => {
    e.stopPropagation();
    removeHighlight(highlight.id);
  };

  const handleAddExcerpt = (e: React.MouseEvent, highlight: Highlight) => {
    e.stopPropagation();
    addExcerptFromHighlight(highlight);
  };

  const prevPage = () => setCurrentPage(p => Math.max(1, p - 1));
  const nextPage = () => setCurrentPage(p => Math.min(numPages, p + 1));

  if (!pdfFile) {
    return (
      <div className="h-full flex items-center justify-center bg-white border-2 border-dashed border-primary-300 rounded-xl m-4">
        <div className="text-center p-8">
          <svg className="w-20 h-20 mx-auto text-primary-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          <p className="text-xl font-semibold text-gray-700 mb-2">No PDF loaded</p>
          <p className="text-gray-500">Upload a PDF file using the toolbar above to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      <div className="flex items-center justify-between p-3 bg-white border-b border-gray-200 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 border rounded-lg p-1 bg-gray-50">
            {highlightColors.map(color => (
              <button
                key={color}
                onClick={() => setSelectedHighlightColor(color)}
                className={`w-6 h-6 rounded-full transition-transform ${
                  selectedHighlightColor === color ? 'ring-2 ring-offset-2 ring-gray-800 scale-110' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: color }}
                title="Highlight color"
              />
            ))}
          </div>
          <span className="text-xs text-gray-500 ml-2 hidden sm:block">Select text to highlight</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={prevPage}
            disabled={currentPage <= 1}
            className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            ← Prev
          </button>
          <span className="text-sm text-gray-700 font-medium min-w-[80px] text-center">
            Page {currentPage} / {numPages}
          </span>
          <button
            onClick={nextPage}
            disabled={currentPage >= numPages}
            className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Next →
          </button>
        </div>
      </div>

      {pdfName && (
        <div className="px-4 py-2 bg-white border-b border-gray-100 text-sm text-gray-600 truncate flex items-center gap-2">
          <svg className="w-4 h-4 text-primary-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="truncate">{pdfName}</span>
        </div>
      )}

      <div className="flex-1 overflow-auto scrollbar-thin p-6">
        <div
          ref={pageContainerRef}
          className="relative mx-auto"
          style={{ width: 'fit-content' }}
          onMouseDown={() => {
            setIsSelecting(true);
          }}
          onTouchStart={() => {
            setIsSelecting(true);
          }}
        >
          <div className="relative">
            <Document
              file={pdfFile}
              onLoadSuccess={onDocumentLoadSuccess}
              loading={
                <div className="p-20 text-center">
                  <div className="inline-block w-10 h-10 border-4 border-primary-400 border-t-transparent rounded-full animate-spin" />
                  <p className="mt-4 text-gray-500">Loading PDF...</p>
                </div>
              }
            >
              <Page
                pageNumber={currentPage}
                scale={scale}
                onLoadSuccess={onPageLoadSuccess}
                renderTextLayer={true}
                renderAnnotationLayer={true}
              />
            </Document>

            <div className="absolute inset-0 pointer-events-none" style={{ pointerEvents: 'none' }}>
              {pageHighlights.map(highlight =>
                highlight.rects.map((rect, i) => (
                  <div
                    key={`${highlight.id}-${i}`}
                    className="absolute rounded-sm group"
                    style={{
                      top: rect.top,
                      left: rect.left,
                      width: rect.width,
                      height: rect.height,
                      backgroundColor: `${highlight.color}33`,
                      borderLeft: `3px solid ${highlight.color}`,
                      pointerEvents: 'auto',
                      cursor: 'pointer',
                    }}
                  >
                    <div className="absolute -top-8 right-0 hidden group-hover:flex gap-1 z-20">
                      <button
                        onClick={(e) => handleAddExcerpt(e, highlight)}
                        className="px-2 py-1 bg-primary-600 text-white text-xs rounded shadow-lg hover:bg-primary-700 whitespace-nowrap"
                      >
                        + Excerpt
                      </button>
                      <button
                        onClick={(e) => handleDeleteHighlight(e, highlight)}
                        className="px-2 py-1 bg-red-500 text-white text-xs rounded shadow-lg hover:bg-red-600 whitespace-nowrap"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="p-3 bg-white border-t border-gray-200 text-xs text-gray-500 text-center">
        💡 Tip: Select text with your mouse or stylus to automatically create a highlight and excerpt
      </div>
    </div>
  );
}
