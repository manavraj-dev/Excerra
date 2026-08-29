import { useRef, useState } from 'react';
import { StoreProvider, useStore } from './store';
import PDFViewer from './components/PDFViewer';
import MindmapWorkspace from './components/MindmapWorkspace';
import './App.css';

function Toolbar() {
  const { pdfFile, setPdfFile } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (file: File) => {
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setPdfFile(file);
    } else {
      alert('Please upload a PDF file.');
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <header
      className={`bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between transition-all ${
        dragOver ? 'bg-primary-50 border-primary-400' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-pink-500 flex items-center justify-center shadow-md">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary-700 to-pink-600 bg-clip-text text-transparent leading-tight">
            PDF Mind Mapper
          </h1>
          <p className="text-xs text-gray-500">Read · Highlight · Connect · Export</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {dragOver && (
          <div className="px-4 py-2 bg-primary-100 border-2 border-dashed border-primary-500 rounded-lg text-sm text-primary-700 font-medium animate-pulse">
            Drop PDF to upload...
          </div>
        )}

        <input
          type="file"
          ref={fileInputRef}
          accept="application/pdf,.pdf"
          onChange={onFileChange}
          className="hidden"
        />

        {pdfFile ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Change PDF
            </button>
            <button
              onClick={() => setPdfFile(null)}
              className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Clear
            </button>
          </div>
        ) : (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-pink-600 rounded-lg hover:from-primary-700 hover:to-pink-700 transition shadow-md flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            Upload PDF
          </button>
        )}
      </div>
    </header>
  );
}

function SplitLayout() {
  const [leftSize, setLeftSize] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const onMouseDown = () => {
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const newSize = ((e.clientX - rect.left) / rect.width) * 100;
    if (newSize >= 25 && newSize <= 75) {
      setLeftSize(newSize);
    }
  };

  const onMouseUp = () => {
    isDragging.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 flex overflow-hidden"
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <div
        className="h-full overflow-hidden flex-shrink-0"
        style={{ width: `${leftSize}%` }}
      >
        <PDFViewer />
      </div>

      <div
        onMouseDown={onMouseDown}
        className="w-1.5 bg-gray-200 hover:bg-primary-400 active:bg-primary-600 transition-colors cursor-col-resize flex-shrink-0 relative group"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-16 rounded-lg bg-white border border-gray-200 shadow-sm group-hover:shadow-md transition-all flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
          <div className="w-0.5 h-6 bg-gray-300 rounded-full" />
        </div>
      </div>

      <div
        className="h-full overflow-hidden flex-1"
        style={{ minWidth: 0 }}
      >
        <MindmapWorkspace />
      </div>
    </div>
  );
}

function AppInner() {
  return (
    <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
      <Toolbar />
      <SplitLayout />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppInner />
    </StoreProvider>
  );
}
