'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

interface PdfViewerProps {
  fileUrl: string;
  onLoadSuccess: (numPages: number) => void;
  scale?: number;
}

export default function PdfViewer({ 
  fileUrl, 
  onLoadSuccess,
  scale: initialScale = 1.0 
}: PdfViewerProps) {
  const [scale, setScale] = useState(initialScale);
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
  // Pinch-to-zoom state
  const initialDistance = useRef<number | null>(null);
  const initialScaleRef = useRef<number>(1);
  const lastScale = useRef<number>(1);
  
  useEffect(() => {
    // Signal that PDF is loaded (iframe approach)
    onLoadSuccess(1);
  }, [onLoadSuccess]);

  // Handle pinch-to-zoom
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      initialDistance.current = Math.sqrt(dx * dx + dy * dy);
      initialScaleRef.current = scale;
      lastScale.current = scale;
    }
  }, [scale]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && initialDistance.current !== null) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      const scaleFactor = distance / initialDistance.current;
      const newScale = Math.max(0.5, Math.min(4, initialScaleRef.current * scaleFactor));
      
      if (Math.abs(newScale - lastScale.current) > 0.01) {
        lastScale.current = newScale;
        setScale(newScale);
      }
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    initialDistance.current = null;
  }, []);

  // Zoom controls
  const zoomIn = useCallback(() => {
    setScale(prev => Math.min(4, prev + 0.25));
  }, []);

  const zoomOut = useCallback(() => {
    setScale(prev => Math.max(0.5, prev - 0.25));
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
  }, []);

  // Wheel zoom for desktop
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setScale(prev => Math.max(0.5, Math.min(4, prev + delta)));
    }
  }, []);

  return (
    <div 
      ref={containerRef}
      className="relative flex flex-col items-center w-full"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
      style={{ touchAction: 'manipulation' }}
    >
      {/* Zoom controls */}
      <div className="sticky top-0 z-10 flex items-center gap-2 p-2 bg-white/90 backdrop-blur-sm rounded-xl shadow-md mb-4">
        <motion.button
          onClick={zoomOut}
          whileTap={{ scale: 0.9 }}
          className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
          disabled={scale <= 0.5}
        >
          <ZoomOut size={18} className={scale <= 0.5 ? 'text-gray-300' : 'text-gray-600'} />
        </motion.button>
        
        <span className="text-sm font-medium text-gray-600 min-w-[60px] text-center">
          {Math.round(scale * 100)}%
        </span>
        
        <motion.button
          onClick={zoomIn}
          whileTap={{ scale: 0.9 }}
          className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
          disabled={scale >= 4}
        >
          <ZoomIn size={18} className={scale >= 4 ? 'text-gray-300' : 'text-gray-600'} />
        </motion.button>
        
        <motion.button
          onClick={resetZoom}
          whileTap={{ scale: 0.9 }}
          className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors ml-2"
        >
          <RotateCcw size={18} className="text-gray-600" />
        </motion.button>
      </div>

      {/* PDF Viewer using iframe/object */}
      <div 
        className="w-full transition-transform duration-200 ease-out origin-top"
        style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
      >
        <div className="w-full rounded-lg overflow-hidden shadow-xl bg-white">
          <object
            data={fileUrl}
            type="application/pdf"
            className="w-full min-h-[600px]"
            style={{ height: '80vh' }}
          >
            <div className="flex flex-col items-center justify-center p-8 bg-gray-50 min-h-[400px]">
              <FileText size={48} className="text-gray-400 mb-4" />
              <p className="text-gray-600 font-medium">Unable to display PDF</p>
              <p className="text-gray-400 text-sm mt-2">Your browser may not support PDF viewing</p>
              <a 
                href={fileUrl} 
                download
                className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors"
              >
                Download PDF
              </a>
            </div>
          </object>
        </div>
      </div>

      {/* Instructions */}
      <div className="text-center text-xs text-gray-400 mt-4 pb-4">
        <p>Pinch to zoom • Ctrl + scroll on desktop</p>
      </div>
    </div>
  );
}
