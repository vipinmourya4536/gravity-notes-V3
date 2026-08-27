'use client';

// Gravity Notes App
import React, { useState, useEffect, useCallback, useRef, useMemo, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, Plus, Calendar as CalendarIcon, Cloud, Play, Pause, X, Trash2, 
  Check, Volume2, Upload, Download, FileText, Moon, Sun, Edit3, Palette,
  ChevronRight, Sparkles, CheckCircle2, Droplet, Leaf, Heart, Star, Zap, Flame,
  Search, Feather, Home, Lightbulb, HelpCircle, List, Image as ImageIcon, MessageCircle,
  BookOpen, Notebook, Bookmark, PenTool, Archive, Compass, Grid3X3, Book,
  Lock, Clock, FileCheck, FolderOpen, Flag, Target, MoreVertical, File, 
  FileImage, Video, Music, FilePlus, ExternalLink, Share2, GripVertical,
  AlignLeft, CheckSquare, Square, Minus, PlusCircle, Filter, XCircle,
  Eye, EyeOff, Unlock, SkipBack, SkipForward, ZoomIn, ZoomOut, RotateCcw, ChevronLeft
} from 'lucide-react';
import { useNotesStore, ThemeType } from '@/lib/store';
import { 
  type Note, 
  type IdeaCardColor, 
  type IdeaCardType, 
  ideaCardColors, 
  journalCoverStyles, 
  type JournalCoverStyle, 
  type JournalIcon,
  type JournalState,
  type JournalEntry,
  type ProjectTask,
  type ProgressMode,
  moodOptions,
  initializeSampleData,
  projectCardColors,
  projectStatusStyles,
  projectPriorityStyles,
  type ProjectStatus,
  type ProjectPriority,
  type ProjectCardColor,
  type UploadedFileType,
  type FileImportSource,
  fileTypeStyles,
  formatFileSize,
  getFileTypeFromMime,
  createUploadedFileNote,
  // New idea system imports
  ideaCategories,
  type IdeaCategory,
  type ChecklistItem,
} from '@/lib/db-notes-index';

import { AudioRecorder, formatDuration } from '@/lib/audio-recorder';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import dynamic from 'next/dynamic';
import { hapticTap, hapticSuccess, hapticDelete, hapticThemeChange, hapticSelection } from '@/lib/haptics';

const DynamicPdfViewer = dynamic(() => import('@/components/pdf-viewer'), { 
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="w-10 h-10 border-3 border-red-200 border-t-red-500 rounded-full animate-spin mb-3" />
      <p className="text-sm text-gray-500">Loading PDF engine...</p>
    </div>
  )
});

// Extended Theme configurations
const themes: Record<ThemeType, { bg: string; card: string; text: string; accent: string }> = {
  light: { bg: 'from-[#5A8DFF] to-[#4A7DFF]', card: 'bg-white', text: 'text-[#2D2B52]', accent: '#4A7DFF' },
  dark: { bg: 'from-[#1a1a2e] to-[#16213e]', card: 'bg-[#1f2937]', text: 'text-gray-100', accent: '#6366f1' },
  sepia: { bg: 'from-[#d4a574] to-[#c4956a]', card: 'bg-[#faf3e8]', text: 'text-[#5c4b37]', accent: '#b8956a' },
  ocean: { bg: 'from-[#0077b6] to-[#0096c7]', card: 'bg-[#f0f7fa]', text: 'text-[#1a3a4a]', accent: '#0096c7' },
  forest: { bg: 'from-[#2d6a4f] to-[#40916c]', card: 'bg-[#f5f9f6]', text: 'text-[#1b4332]', accent: '#40916c' },
  sunset: { bg: 'from-[#ff6b6b] to-[#ee5a24]', card: 'bg-[#fff5f5]', text: 'text-[#c0392b]', accent: '#e74c3c' },
  lavender: { bg: 'from-[#9b59b6] to-[#8e44ad]', card: 'bg-[#faf5ff]', text: 'text-[#6c3483]', accent: '#9b59b6' },
  mint: { bg: 'from-[#1abc9c] to-[#16a085]', card: 'bg-[#f0fff4]', text: 'text-[#1e8449]', accent: '#27ae60' },
  rose: { bg: 'from-[#e84393] to-[#d63384]', card: 'bg-[#fff0f5]', text: 'text-[#9b2c5c]', accent: '#e84393' },
  midnight: { bg: 'from-[#2c3e50] to-[#1a252f]', card: 'bg-[#34495e]', text: 'text-[#ecf0f1]', accent: '#3498db' },
};

const tabColors = {
  notes: { bg: 'bg-[#D1E2C4]', text: 'text-[#2D2B52]' },
  ideas: { bg: 'bg-[#F1A7A9]', text: 'text-[#2D2B52]' },
  journal: { bg: 'bg-[#A8C4D9]', text: 'text-[#2D2B52]' },
  projects: { bg: 'bg-[#E8D5A5]', text: 'text-[#2D2B52]' },
  uploads: { bg: 'bg-[#C4B5FD]', text: 'text-[#2D2B52]' },
  settings: { bg: 'bg-[#3D3B5C]', text: 'text-white' },
};

// ============================================
// NOTES WIDGET - Premium Glassmorphism Style
// ============================================
interface NotesWidgetProps {
  onOpen?: () => void;
  onQuickCapture?: () => void;
}

const NotesWidget = memo(function NotesWidget({ onOpen, onQuickCapture }: NotesWidgetProps) {
  const [isPressed, setIsPressed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [showHighlight, setShowHighlight] = useState(false);
  
  // Get current date info
  const now = new Date();
  const month = now.toLocaleDateString('en-US', { month: 'short' });
  const day = now.getDate();
  const dayName = now.toLocaleDateString('en-US', { weekday: 'short' });

  // Handle widget tap
  const handleWidgetClick = useCallback(() => {
    setShowHighlight(true);
    setTimeout(() => {
      setShowHighlight(false);
      onOpen?.();
    }, 100);
  }, [onOpen]);

  // Handle + button tap
  const handleAddClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onQuickCapture?.();
  }, [onQuickCapture]);

  return (
    <div className="relative">
      {/* Widget Container */}
      <div
        onClick={handleWidgetClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onMouseDown={() => setIsPressed(true)}
        onMouseUp={() => setIsPressed(false)}
        onTouchStart={() => setIsPressed(true)}
        onTouchEnd={() => setIsPressed(false)}
        className={`
          relative w-full aspect-square
          rounded-[28px]
          cursor-pointer
          transition-all duration-200 ease-out
          ${isPressed ? 'scale-[0.97]' : isHovered ? 'scale-[1.02]' : 'scale-100'}
        `}
        style={{
          background: `
            radial-gradient(ellipse at 30% 20%, rgba(90, 60, 40, 0.4) 0%, transparent 50%),
            radial-gradient(ellipse at 70% 80%, rgba(60, 40, 30, 0.3) 0%, transparent 50%),
            linear-gradient(145deg, #4a2a14 0%, #2b1408 50%, #1a0e05 100%)
          `,
          boxShadow: `
            0 25px 50px -12px rgba(0, 0, 0, 0.6),
            0 12px 24px -8px rgba(0, 0, 0, 0.4),
            inset 0 1px 0 rgba(255, 255, 255, 0.05),
            inset 0 -1px 0 rgba(0, 0, 0, 0.3)
          `,
        }}
      >
        {/* Noise texture overlay */}
        <div 
          className="absolute inset-0 rounded-[28px] opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />
        
        {/* Inner glow */}
        <div 
          className="absolute inset-0 rounded-[28px] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at 50% 0%, rgba(255, 220, 180, 0.08) 0%, transparent 60%)',
          }}
        />
        
        {/* Glassmorphism layer */}
        <div 
          className="absolute inset-[1px] rounded-[27px] pointer-events-none"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, transparent 30%)',
            backdropFilter: 'blur(1px)',
          }}
        />
        
        {/* Highlight sweep effect */}
        <div 
          className={`
            absolute inset-0 rounded-[28px] pointer-events-none
            transition-opacity duration-300
            ${showHighlight ? 'opacity-100' : 'opacity-0'}
          `}
          style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 50%)',
          }}
        />
        
        {/* Hover highlight */}
        <div 
          className={`
            absolute inset-0 rounded-[28px] pointer-events-none
            transition-opacity duration-500
            ${isHovered ? 'opacity-100' : 'opacity-0'}
          `}
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(200, 160, 120, 0.1) 0%, transparent 70%)',
          }}
        />
        
        {/* Content */}
        <div className="relative z-10 h-full p-5 flex flex-col">
          {/* Top text */}
          <p 
            className="text-[18px] font-light tracking-wide"
            style={{ color: '#f5d6b4', opacity: 0.85 }}
          >
            New note...
          </p>
          
          {/* Date section - centered vertically */}
          <div className="flex-1 flex items-center">
            <div className="flex flex-col">
              {/* Month label */}
              <p 
                className="text-[16px] font-light tracking-wide mb-1"
                style={{ color: '#b8a9c9' }}
              >
                {month} {day}
              </p>
              
              {/* Large day number */}
              <div className="flex items-baseline -mt-1">
                <span 
                  className="text-[68px] font-medium leading-none tracking-tight"
                  style={{ color: '#cbb6ff' }}
                >
                  {day}
                </span>
                <span 
                  className="text-[28px] font-light ml-1"
                  style={{ color: '#cbb6ff', opacity: 0.7 }}
                >
                  .{dayName}
                </span>
              </div>
            </div>
          </div>
          
          {/* Action button */}
          <div className="flex justify-end">
            <button
              onClick={handleAddClick}
              className={`
                w-9 h-9 rounded-full
                flex items-center justify-center
                transition-all duration-200
                active:scale-90
              `}
              style={{
                background: 'rgba(138, 148, 166, 0.15)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
              }}
            >
              <Plus 
                size={28} 
                strokeWidth={1.5}
                style={{ color: '#8a94a6' }}
              />
            </button>
          </div>
        </div>
        
        {/* Subtle inner border glow */}
        <div 
          className="absolute inset-0 rounded-[28px] pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 0 1px rgba(255, 200, 150, 0.05)',
          }}
        />
      </div>
    </div>
  );
});

// ============================================
// QUICK CAPTURE MODAL
// ============================================
interface QuickCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (title: string, content: string) => void;
}

const QuickCaptureModal = memo(function QuickCaptureModal({ isOpen, onClose, onSave }: QuickCaptureModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Auto-focus on open
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);
  
  // Handle save
  const handleSave = useCallback(() => {
    if (!title.trim() && !content.trim()) {
      onClose();
      return;
    }
    onSave(title.trim() || 'Quick Note', content.trim());
    // Reset form after save
    setTitle('');
    setContent('');
    onClose();
  }, [title, content, onSave, onClose]);
  
  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handleSave]);
  
  if (!isOpen) return null;
  
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[400] flex items-center justify-center p-6"
      style={{
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="w-full max-w-sm rounded-[24px] overflow-hidden shadow-2xl"
        style={{
          background: `
            radial-gradient(ellipse at 30% 0%, rgba(90, 60, 40, 0.3) 0%, transparent 50%),
            linear-gradient(165deg, #3d2a1a 0%, #2b1408 50%, #1a0e05 100%)
          `,
          boxShadow: `
            0 25px 50px -12px rgba(0, 0, 0, 0.7),
            inset 0 1px 0 rgba(255, 255, 255, 0.05)
          `,
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Noise texture */}
        <div 
          className="absolute inset-0 opacity-[0.02] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />
        
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between p-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(203, 182, 255, 0.15)' }}
            >
              <Sparkles size={16} style={{ color: '#cbb6ff' }} />
            </div>
            <span style={{ color: '#f5d6b4' }} className="font-medium">Quick Capture</span>
          </div>
          <motion.button 
            onClick={onClose}
            whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
            whileTap={{ scale: 0.9 }}
            className="p-2 rounded-full transition-colors"
            style={{ background: 'rgba(255, 255, 255, 0.05)' }}
          >
            <X size={18} style={{ color: '#8a94a6' }} />
          </motion.button>
        </div>
        
        {/* Content */}
        <div className="relative z-10 p-4 space-y-3">
          <input
            ref={inputRef}
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Title..."
            className="w-full bg-transparent border-none outline-none text-lg font-medium placeholder:text-white/30"
            style={{ color: '#f5d6b4' }}
          />
          <textarea
            ref={textareaRef}
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Drop your thought here..."
            rows={4}
            className="w-full bg-transparent border-none outline-none resize-none text-sm leading-relaxed placeholder:text-white/20"
            style={{ color: '#d4c4b0' }}
          />
        </div>
        
        {/* Footer */}
        <div className="relative z-10 p-4 border-t border-white/5">
          <motion.button
            onClick={handleSave}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full py-3 rounded-[16px] font-medium text-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(203, 182, 255, 0.3) 0%, rgba(203, 182, 255, 0.15) 100%)',
              color: '#cbb6ff',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            }}
          >
            Save to Gravity
          </motion.button>
          <p className="text-center text-[10px] mt-2" style={{ color: '#8a94a6', opacity: 0.6 }}>
            ⌘ + Enter to save
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
});

// Long press hook
function useLongPress(onMultiSelect: () => void, isMultiSelectMode: boolean, ms = 400) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const start = useCallback(() => {
    timerRef.current = setTimeout(() => {
      if (!isMultiSelectMode) {
        onMultiSelect();
      }
    }, ms);
  }, [onMultiSelect, isMultiSelectMode, ms]);
  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);
  return { onMouseDown: start, onMouseUp: stop, onMouseLeave: stop, onTouchStart: start, onTouchEnd: stop };
}

// ============================================
// UNIVERSAL SEARCH BAR COMPONENT
// ============================================
const SearchBar = memo(function SearchBar({ placeholder = "Search" }: { placeholder?: string }) {
  const { searchQuery, searchNotes, clearSearch, isSearching } = useNotesStore();
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  const handleSearch = useCallback((value: string) => {
    setLocalQuery(value);
    if (value.trim()) {
      searchNotes(value);
    } else {
      clearSearch();
    }
  }, [searchNotes, clearSearch]);

  const handleClear = useCallback(() => {
    setLocalQuery('');
    clearSearch();
    inputRef.current?.focus();
  }, [clearSearch]);

  return (
    <div className={`relative transition-all duration-200 ${isFocused ? 'scale-[1.02]' : ''}`}>
      <div className={`
        flex items-center gap-2 px-4 py-2.5 rounded-2xl
        bg-gray-100/80 dark:bg-gray-800/50
        transition-all duration-200
        ${isFocused ? 'ring-2 ring-[#4A7DFF]/30 shadow-sm' : ''}
      `}>
        <Search size={16} className="text-gray-400 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={localQuery}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="flex-1 bg-transparent outline-none text-sm text-gray-700 dark:text-gray-200 placeholder:text-gray-400"
        />
        {(localQuery || isSearching) && (
          <button onClick={handleClear} className="p-1 hover:bg-gray-200/50 rounded-full transition-colors">
            <X size={14} className="text-gray-400" />
          </button>
        )}
      </div>
    </div>
  );
});

// ============================================
// JOURNAL CARD - Book Cover Style
// ============================================
const getJournalIconComponent = (iconName?: JournalIcon, size: number = 20) => {
  const iconProps = { size, strokeWidth: 1.5 };
  switch (iconName) {
    case 'book-open': return <BookOpen {...iconProps} />;
    case 'book-closed': return <Book {...iconProps} />;
    case 'notebook-strap': return <Notebook {...iconProps} />;
    case 'diary-bookmark': return <Bookmark {...iconProps} />;
    case 'journal-pen': return <PenTool {...iconProps} />;
    case 'books-stack': return <Book {...iconProps} />;
    case 'archive-book': return <Archive {...iconProps} />;
    case 'travel-compass': return <Compass {...iconProps} />;
    case 'grid-notebook': return <Grid3X3 {...iconProps} />;
    case 'book-outline': return <Book {...iconProps} />;
    default: return <BookOpen {...iconProps} />;
  }
};

const getStateInfo = (state?: string) => {
  switch (state) {
    case 'archived': return { label: 'Archived', icon: <Archive size={10} />, color: 'bg-gray-200 text-gray-600' };
    case 'empty': return { label: 'New', icon: <Sparkles size={10} />, color: 'bg-blue-100 text-blue-600' };
    case 'longterm': return { label: 'Long-term', icon: <Clock size={10} />, color: 'bg-amber-100 text-amber-700' };
    case 'private': return { label: 'Private', icon: <Lock size={10} />, color: 'bg-rose-100 text-rose-600' };
    case 'project': return { label: 'Project', icon: <FolderOpen size={10} />, color: 'bg-emerald-100 text-emerald-600' };
    default: return null;
  }
};

interface JournalCardProps {
  note: Note;
  index: number;
}

const JournalCard = memo(function JournalCard({ note, index }: JournalCardProps) {
  const { openJournalViewer, isMultiSelectMode, selectedNotes, toggleNoteSelection, enterMultiSelectMode, toggleNoteSelectionOnly } = useNotesStore();
  const [isPressed, setIsPressed] = useState(false);

  const coverStyle = note.coverStyle || 'minimal';
  const styleConfig = journalCoverStyles[coverStyle as JournalCoverStyle];
  const stateInfo = getStateInfo(note.journalState);
  const isPrivate = note.isPrivate && note.pin;
  const isSelected = selectedNotes.includes(note.id);
  
  const lastEntryStr = useMemo(() => {
    if (note.lastEntryDate) {
      const date = new Date(note.lastEntryDate);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return 'Today';
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays} days ago`;
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    return null;
  }, [note.lastEntryDate]);

  const handleTap = useCallback(() => {
    if (isMultiSelectMode) {
      toggleNoteSelection(note.id);
    } else {
      openJournalViewer(note);
    }
  }, [note, isMultiSelectMode, toggleNoteSelection, openJournalViewer]);

  const longPress = useLongPress(() => {
    hapticSelection();
    enterMultiSelectMode();
    toggleNoteSelectionOnly(note.id);
  }, isMultiSelectMode, 400);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
      onClick={handleTap}
      {...longPress}
      className={`
        relative rounded-2xl cursor-pointer overflow-hidden
        transition-all duration-200
        ${isPressed ? 'scale-[0.97]' : 'hover:scale-[1.02]'}
        ${styleConfig.shadow}
        ${isMultiSelectMode ? 'pl-12' : ''}
        ${isSelected ? 'ring-2 ring-offset-2 scale-[1.02]' : ''}
      `}
      style={{ height: '190px' }}
      whileHover={{ y: -2 }}
    >
      {/* Selection checkbox */}
      {isMultiSelectMode && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={(e) => { e.stopPropagation(); toggleNoteSelection(note.id); }}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all btn-bounce z-20"
          style={{ 
            borderColor: isSelected ? '#6366f1' : '#ccc',
            background: isSelected ? '#6366f1' : 'transparent',
          }}
        >
          {isSelected && <Check className="text-white" size={14} />}
        </motion.button>
      )}
      {/* Book spine */}
      <div className={`absolute left-0 top-0 bottom-0 w-2 ${styleConfig.spine} rounded-l-2xl`}
        style={{ boxShadow: 'inset -2px 0 4px rgba(0,0,0,0.1)' }}
      />
      
      {/* Main cover */}
      <div className={`absolute inset-0 left-2 rounded-r-2xl ${styleConfig.bgGradient}`}
        style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)' }}
      />
      
      {/* Content */}
      <div className="relative z-10 h-full flex flex-col p-4 pl-5">
        {/* Top - Icon and state */}
        <div className="flex items-start justify-between mb-2">
          <div className={`p-2 rounded-xl ${styleConfig.text} opacity-80`}
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            {isPrivate ? <Lock size={18} /> : getJournalIconComponent(note.journalIcon, 18)}
          </div>
          <div className="flex items-center gap-1">
            {stateInfo && (
              <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-[9px] font-medium ${stateInfo.color}`}>
                {stateInfo.icon}
                <span>{stateInfo.label}</span>
              </div>
            )}
            {isPrivate && (
              <motion.div 
                className="p-1.5 rounded-full bg-rose-100/80"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Lock size={10} className="text-rose-600" />
              </motion.div>
            )}
          </div>
        </div>
        
        {/* Title */}
        <h3 className={`font-bold text-sm leading-tight line-clamp-2 ${styleConfig.text} mb-1`}>
          {note.title || 'Untitled Journal'}
        </h3>
        
        {/* Subtitle */}
        {note.subtitle && (
          <p className={`text-xs ${styleConfig.text} opacity-60 mb-auto`}>{note.subtitle}</p>
        )}
        
        {/* Bottom - Entry count and date */}
        <div className="mt-auto pt-2">
          <div className={`flex items-center gap-1.5 mb-1 ${styleConfig.text} opacity-70`}>
            <FileCheck size={12} />
            <span className="text-xs font-medium">
              {note.entryCount !== undefined ? `${note.entryCount} entries` : 'No entries'}
            </span>
          </div>
          {lastEntryStr && note.journalState !== 'empty' && (
            <div className={`flex items-center gap-1.5 ${styleConfig.text} opacity-50`}>
              <Clock size={10} />
              <span className="text-[10px]">{lastEntryStr}</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Corner fold decoration */}
      {(coverStyle === 'leather' || coverStyle === 'cloth') && (
        <div className="absolute bottom-0 right-0 w-8 h-8"
          style={{ background: 'linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.08) 50%)' }}
        />
      )}
    </motion.div>
  );
});

// ============================================
// JOURNAL TAB CONTENT
// ============================================
const JournalContent = memo(function JournalContent() {
  const { notes, isLoading, searchQuery, theme, isMultiSelectMode, selectedNotes, enterMultiSelectMode, clearMultiSelect, selectAllNotes, deleteNote } = useNotesStore();
  const currentTheme = themes[theme];

  // Handle multi-select delete
  const handleMultiDelete = useCallback(async () => {
    const count = selectedNotes.length;
    for (const id of selectedNotes) {
      await deleteNote(id);
    }
    clearMultiSelect();
    toast.success(`${count} journal${count !== 1 ? 's' : ''} deleted`);
  }, [selectedNotes, deleteNote, clearMultiSelect]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[190px] rounded-2xl bg-gray-100/50 animate-pulse" />
        ))}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-200 to-blue-300 flex items-center justify-center mb-3">
          <BookOpen className="text-blue-600" size={28} />
        </div>
        <p className={`${currentTheme.text} opacity-60 font-medium text-lg`}>No journals yet</p>
        <p className={`text-sm ${currentTheme.text} opacity-40 mt-1`}>Tap + to create your first journal</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Multi-select action bar */}
      <AnimatePresence>
        {isMultiSelectMode && selectedNotes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl border border-blue-500/20">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-blue-500" />
                  <span className="text-sm text-blue-600 font-semibold">{selectedNotes.length} selected</span>
                </div>
                <button onClick={selectAllNotes} className="text-xs text-blue-500 px-3 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 btn-bounce font-medium">
                  Select All
                </button>
              </div>
              <div className="flex gap-2">
                <button onClick={clearMultiSelect} className="flex-1 text-xs text-gray-600 py-2 rounded-lg bg-white/70 hover:bg-white btn-bounce font-medium">
                  Cancel
                </button>
                <button 
                  onClick={handleMultiDelete}
                  className="flex-1 text-xs text-white py-2 rounded-lg bg-red-500 hover:bg-red-600 btn-bounce font-medium flex items-center justify-center gap-1"
                >
                  <Trash2 size={12} />
                  Delete ({selectedNotes.length})
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Instructions when in multi-select mode with no selection */}
      {isMultiSelectMode && selectedNotes.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-3 bg-blue-50 rounded-2xl border border-blue-200"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <CheckCircle2 size={16} className="text-blue-500" />
            </div>
            <div>
              <span className="text-sm text-blue-600 font-medium">Select Mode</span>
              <p className="text-xs text-gray-500">Tap journals to select, or hold to select multiple</p>
            </div>
            <button onClick={clearMultiSelect} className="ml-auto p-1.5 rounded-lg hover:bg-blue-100">
              <X size={16} className="text-blue-500" />
            </button>
          </div>
        </motion.div>
      )}
      
      <p className={`text-xs font-medium ${currentTheme.text} opacity-50`}>
        {searchQuery ? `Found ${notes.length} journal${notes.length !== 1 ? 's' : ''}` : `Your Journals (${notes.length})`}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {notes.map((note, index) => (
          <JournalCard key={note.id} note={note} index={index} />
        ))}
      </div>
    </div>
  );
});

// ============================================
// PIN MODAL - For Private Journals
// ============================================
interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  journal: Note | null;
}

const PinModal = memo(function PinModal({ isOpen, onClose, onSuccess, journal }: PinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Reset state when modal opens - legitimate use case for setState in effect
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);
  /* eslint-enable react-hooks/set-state-in-effect */
  
  const handleSubmit = useCallback(() => {
    if (journal?.pin === pin) {
      onSuccess();
      onClose();
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setPin('');
    }
  }, [pin, journal, onSuccess, onClose]);
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
    if (e.key === 'Escape') onClose();
  };
  
  if (!isOpen || !journal) return null;
  
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[500] flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(20px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className={`w-full max-w-xs rounded-[24px] bg-white p-6 shadow-2xl ${shake ? 'animate-shake' : ''}`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex flex-col items-center">
          <motion.div 
            className="w-14 h-14 rounded-full bg-rose-100 flex items-center justify-center mb-4"
            animate={{ scale: error ? [1, 1.1, 1] : 1 }}
          >
            <Lock className="text-rose-500" size={24} />
          </motion.div>
          
          <h3 className="text-lg font-bold text-gray-800 mb-1">{journal.title}</h3>
          <p className="text-sm text-gray-500 mb-4">Enter PIN to unlock</p>
          
          <div className="flex gap-2 mb-4">
            {[0, 1, 2, 3].map(i => (
              <div 
                key={i}
                className={`w-10 h-12 rounded-lg border-2 flex items-center justify-center text-xl font-bold
                  ${error ? 'border-rose-300 bg-rose-50' : pin[i] ? 'border-blue-400 bg-blue-50' : 'border-gray-200'}`}
              >
                {pin[i] ? '•' : ''}
              </div>
            ))}
          </div>
          
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={e => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setError(false); }}
            onKeyDown={handleKeyDown}
            className="absolute opacity-0 pointer-events-none"
          />
          
          <div className="grid grid-cols-3 gap-2 w-full">
            {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((key, i) => (
              <motion.button
                key={i}
                onClick={() => {
                  if (key === '⌫') setPin(p => p.slice(0, -1));
                  else if (key && pin.length < 4) {
                    const newPin = pin + key;
                    setPin(newPin);
                    if (newPin.length === 4) {
                      setTimeout(() => {
                        if (journal?.pin === newPin) {
                          onSuccess();
                          onClose();
                        } else {
                          setError(true);
                          setShake(true);
                          setTimeout(() => setShake(false), 500);
                          setPin('');
                        }
                      }, 100);
                    }
                  }
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`h-12 rounded-xl font-medium text-lg ${key ? 'bg-gray-100 hover:bg-gray-200' : ''}`}
              >
                {key}
              </motion.button>
            ))}
          </div>
          
          {error && (
            <motion.p 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-rose-500 text-sm mt-3"
            >
              Incorrect PIN
            </motion.p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
});

// ============================================
// PREMIUM JOURNAL EDITOR - Book-Style Experience
// ============================================
interface JournalEditorProps {
  isOpen: boolean;
  onClose: () => void;
  journal: Note | null;
}

// Premium journal page themes that extend cover styles
const journalPageThemes: Record<JournalCoverStyle, {
  pageBg: string;
  pageGradient: string;
  accentColor: string;
  textColor: string;
  mutedColor: string;
  headerBg: string;
  lineColor: string;
}> = {
  cloth: {
    pageBg: '#FFFEF9',
    pageGradient: 'linear-gradient(180deg, #FFFEF9 0%, #FFF9F0 100%)',
    accentColor: '#C4A882',
    textColor: '#3D2E1F',
    mutedColor: '#8B7355',
    headerBg: 'rgba(232, 213, 196, 0.4)',
    lineColor: 'rgba(196, 168, 130, 0.15)',
  },
  leather: {
    pageBg: '#FDF8F3',
    pageGradient: 'linear-gradient(180deg, #FDF8F3 0%, #F5EDE4 100%)',
    accentColor: '#8B4513',
    textColor: '#2D1810',
    mutedColor: '#6B4423',
    headerBg: 'rgba(139, 69, 19, 0.08)',
    lineColor: 'rgba(139, 69, 19, 0.1)',
  },
  hardcover: {
    pageBg: '#FAFBFC',
    pageGradient: 'linear-gradient(180deg, #FAFBFC 0%, #F0F4F8 100%)',
    accentColor: '#2C3E50',
    textColor: '#1A252F',
    mutedColor: '#5D6D7E',
    headerBg: 'rgba(44, 62, 80, 0.06)',
    lineColor: 'rgba(44, 62, 80, 0.08)',
  },
  minimal: {
    pageBg: '#FFFFFF',
    pageGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FAFAFA 100%)',
    accentColor: '#4A4A4A',
    textColor: '#1A1A1A',
    mutedColor: '#717171',
    headerBg: 'rgba(0, 0, 0, 0.02)',
    lineColor: 'rgba(0, 0, 0, 0.04)',
  },
  travel: {
    pageBg: '#FEFEFF',
    pageGradient: 'linear-gradient(180deg, #FEFEFF 0%, #F5F9FC 100%)',
    accentColor: '#1A5276',
    textColor: '#1C3D5A',
    mutedColor: '#5499C7',
    headerBg: 'rgba(26, 82, 118, 0.06)',
    lineColor: 'rgba(26, 82, 118, 0.08)',
  },
  creative: {
    pageBg: '#FFF9FC',
    pageGradient: 'linear-gradient(180deg, #FFF9FC 0%, #FFF0F5 100%)',
    accentColor: '#9B59B6',
    textColor: '#4A235A',
    mutedColor: '#AF7AC5',
    headerBg: 'rgba(155, 89, 182, 0.06)',
    lineColor: 'rgba(155, 89, 182, 0.08)',
  },
  archive: {
    pageBg: '#FFFEF8',
    pageGradient: 'linear-gradient(180deg, #FFFEF8 0%, #F8F5E6 100%)',
    accentColor: '#7D6608',
    textColor: '#3D3206',
    mutedColor: '#A69012',
    headerBg: 'rgba(125, 102, 8, 0.05)',
    lineColor: 'rgba(125, 102, 8, 0.08)',
  },
  project: {
    pageBg: '#FAFCFD',
    pageGradient: 'linear-gradient(180deg, #FAFCFD 0%, #F0F5F7 100%)',
    accentColor: '#1E8449',
    textColor: '#145A32',
    mutedColor: '#27AE60',
    headerBg: 'rgba(30, 132, 73, 0.05)',
    lineColor: 'rgba(30, 132, 73, 0.08)',
  },
};

const JournalEditor = memo(function JournalEditor({ isOpen, onClose, journal }: JournalEditorProps) {
  const { 
    addJournalEntry, 
    deleteJournalEntry, 
    deleteNote, 
    updateNote,
    addNote,
    openEditor,
  } = useNotesStore();
  
  // Writing state
  const [newEntryContent, setNewEntryContent] = useState('');
  const [selectedMood, setSelectedMood] = useState('😊');
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  
  // Password/lock state
  const [isLocked, setIsLocked] = useState(false);
  const [showUnlockPanel, setShowUnlockPanel] = useState(false);
  const [password, setPassword] = useState('');
  const [showSetPassword, setShowSetPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [shakeUnlock, setShakeUnlock] = useState(false);
  
  // Action states
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [showActions, setShowActions] = useState(false);
  
  // Animation state
  const [isClosing, setIsClosing] = useState(false);
  const [pageTurn, setPageTurn] = useState(false);
  
  const entries = journal?.entries || [];
  const coverStyle = journal?.coverStyle || 'minimal';
  const pageTheme = journalPageThemes[coverStyle as JournalCoverStyle];
  const styleConfig = journalCoverStyles[coverStyle as JournalCoverStyle];
  
  // Check if journal is private/locked
  // This is a legitimate use case for setState in effect - syncing component state with external data
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (journal?.isPrivate && journal?.pin) {
      setIsLocked(true);
      setShowUnlockPanel(true);
    } else {
      setIsLocked(false);
      setShowUnlockPanel(false);
    }
    setIsBookmarked(journal?.isPinned || false);
    setIsArchived(journal?.journalState === 'archived');
  }, [journal]);
  /* eslint-enable react-hooks/set-state-in-effect */
  
  // Group entries by date
  const groupedEntries = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterday = today - 86400000;
    
    const groups: { label: string; date: string; entries: typeof entries }[] = [];
    const todayEntries: typeof entries = [];
    const yesterdayEntries: typeof entries = [];
    const olderEntries: typeof entries = [];
    
    entries.forEach(entry => {
      const entryDate = new Date(entry.createdAt);
      const entryTime = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate()).getTime();
      
      if (entryTime >= today) todayEntries.push(entry);
      else if (entryTime >= yesterday) yesterdayEntries.push(entry);
      else olderEntries.push(entry);
    });
    
    if (todayEntries.length > 0) groups.push({ label: 'Today', date: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), entries: todayEntries });
    if (yesterdayEntries.length > 0) groups.push({ label: 'Yesterday', date: new Date(yesterday).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), entries: yesterdayEntries });
    if (olderEntries.length > 0) groups.push({ label: 'Older', date: '', entries: olderEntries });
    
    return groups;
  }, [entries]);
  
  // Handle unlock
  const handleUnlock = useCallback(() => {
    if (journal?.pin === password) {
      setIsLocked(false);
      setShowUnlockPanel(false);
      setPassword('');
      setPasswordError('');
      toast.success('Journal unlocked 🔓');
    } else {
      setPasswordError('Incorrect password');
      setShakeUnlock(true);
      setTimeout(() => setShakeUnlock(false), 500);
    }
  }, [journal, password]);
  
  // Handle set password
  const handleSetPassword = useCallback(async () => {
    if (newPassword.length < 4) {
      setPasswordError('Password must be at least 4 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    if (journal) {
      await updateNote(journal.id, { pin: newPassword, isPrivate: true });
      setShowSetPassword(false);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordError('');
      toast.success('Journal locked 🔒');
    }
  }, [journal, newPassword, confirmPassword, updateNote]);
  
  // Handle remove password
  const handleRemovePassword = useCallback(async () => {
    if (journal) {
      await updateNote(journal.id, { pin: undefined, isPrivate: false });
      setIsLocked(false);
      toast.success('Journal unlocked');
    }
  }, [journal, updateNote]);
  
  // Handle add entry
  const handleAddEntry = useCallback(async () => {
    if (!journal || !newEntryContent.trim()) return;
    
    await addJournalEntry(journal.id, {
      content: newEntryContent.trim(),
      mood: selectedMood,
    });
    
    setNewEntryContent('');
    setSelectedMood('😊');
    setIsWriting(false);
    toast.success('Entry saved ✨');
  }, [journal, newEntryContent, selectedMood, addJournalEntry]);
  
  // Handle delete entry
  const handleDeleteEntry = useCallback(async (entryId: string) => {
    if (!journal) return;
    await deleteJournalEntry(journal.id, entryId);
    toast.success('Entry removed');
  }, [journal, deleteJournalEntry]);
  
  // Handle bookmark
  const handleBookmark = useCallback(async () => {
    if (journal) {
      await updateNote(journal.id, { isPinned: !isBookmarked });
      setIsBookmarked(!isBookmarked);
      toast.success(isBookmarked ? 'Bookmark removed' : 'Bookmarked 📑');
    }
  }, [journal, isBookmarked, updateNote]);
  
  // Handle archive
  const handleArchive = useCallback(async () => {
    if (journal) {
      await updateNote(journal.id, { journalState: isArchived ? 'active' : 'archived' });
      setIsArchived(!isArchived);
      toast.success(isArchived ? 'Journal restored' : 'Journal archived 📦');
    }
  }, [journal, isArchived, updateNote]);
  
  // Handle close with animation
  const handleClose = useCallback(() => {
    setIsClosing(true);
    setPageTurn(true);
    setTimeout(() => {
      setIsClosing(false);
      setPageTurn(false);
      onClose();
    }, 400);
  }, [onClose]);
  
  // Handle delete journal
  const handleDeleteJournal = useCallback(async () => {
    if (!journal) return;
    await deleteNote(journal.id);
    onClose();
    toast.success('Journal deleted');
  }, [journal, deleteNote, onClose]);
  
  // Current date/time display
  const currentTime = useMemo(() => {
    const now = new Date();
    return {
      date: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
      time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };
  }, []);
  
  if (!isOpen || !journal) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[450] flex flex-col"
      style={{ background: '#1a1a1a' }}
    >
      {/* Book Page Container */}
      <motion.div
        initial={{ rotateY: -15, opacity: 0, scale: 0.95 }}
        animate={{ 
          rotateY: pageTurn ? -10 : 0, 
          opacity: isClosing ? 0 : 1,
          scale: isClosing ? 0.95 : 1 
        }}
        exit={{ rotateY: -15, opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        className="flex-1 flex flex-col m-2 sm:m-4 rounded-[24px] overflow-hidden shadow-2xl"
        style={{
          background: pageTheme.pageGradient,
          boxShadow: `
            0 0 0 1px ${pageTheme.lineColor},
            0 25px 50px -12px rgba(0, 0, 0, 0.25),
            0 12px 24px -8px rgba(0, 0, 0, 0.15),
            inset 0 1px 0 rgba(255, 255, 255, 0.5)
          `,
        }}
      >
        {/* Locked Blur Overlay */}
        <AnimatePresence>
          {showUnlockPanel && isLocked && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex items-center justify-center"
              style={{
                background: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(20px)',
              }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`w-full max-w-xs p-6 ${shakeUnlock ? 'animate-shake' : ''}`}
              >
                <div className="flex flex-col items-center">
                  {/* Lock Icon */}
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                    style={{ background: `${pageTheme.accentColor}15` }}
                  >
                    <Lock size={36} style={{ color: pageTheme.accentColor }} />
                  </motion.div>
                  
                  <h3 className="text-xl font-semibold mb-1" style={{ color: pageTheme.textColor }}>
                    Private Journal
                  </h3>
                  <p className="text-sm mb-6 opacity-60" style={{ color: pageTheme.mutedColor }}>
                    Enter password to unlock
                  </p>
                  
                  {/* Password Input */}
                  <div className="w-full space-y-3">
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setPasswordError(''); }}
                        onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                        placeholder="Password"
                        className="w-full px-4 py-3 rounded-xl outline-none text-center text-lg tracking-widest"
                        style={{
                          background: `${pageTheme.accentColor}08`,
                          border: `2px solid ${passwordError ? '#EF4444' : `${pageTheme.accentColor}20`}`,
                          color: pageTheme.textColor,
                        }}
                        autoFocus
                      />
                      <button
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
                      >
                        {showPassword ? (
                          <EyeOff size={18} style={{ color: pageTheme.mutedColor }} />
                        ) : (
                          <Eye size={18} style={{ color: pageTheme.mutedColor }} />
                        )}
                      </button>
                    </div>
                    
                    {passwordError && (
                      <motion.p
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-red-500 text-sm text-center"
                      >
                        {passwordError}
                      </motion.p>
                    )}
                    
                    <motion.button
                      onClick={handleUnlock}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full py-3 rounded-xl font-medium text-white"
                      style={{ background: pageTheme.accentColor }}
                    >
                      Unlock
                    </motion.button>
                    
                    <button
                      onClick={handleClose}
                      className="w-full py-2 text-sm opacity-50"
                      style={{ color: pageTheme.mutedColor }}
                    >
                      Go Back
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Set Password Panel */}
        <AnimatePresence>
          {showSetPassword && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex items-center justify-center"
              style={{
                background: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(20px)',
              }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-xs p-6"
              >
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ background: `${pageTheme.accentColor}15` }}>
                    <Lock size={28} style={{ color: pageTheme.accentColor }} />
                  </div>
                  
                  <h3 className="text-lg font-semibold mb-1" style={{ color: pageTheme.textColor }}>
                    Lock Journal
                  </h3>
                  <p className="text-sm mb-4 opacity-60" style={{ color: pageTheme.mutedColor }}>
                    Set a password to protect your journal
                  </p>
                  
                  <div className="w-full space-y-3">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => { setNewPassword(e.target.value); setPasswordError(''); }}
                      placeholder="New password"
                      className="w-full px-4 py-3 rounded-xl outline-none"
                      style={{
                        background: `${pageTheme.accentColor}08`,
                        border: `2px solid ${pageTheme.accentColor}20`,
                        color: pageTheme.textColor,
                      }}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); setPasswordError(''); }}
                      placeholder="Confirm password"
                      className="w-full px-4 py-3 rounded-xl outline-none"
                      style={{
                        background: `${pageTheme.accentColor}08`,
                        border: `2px solid ${pageTheme.accentColor}20`,
                        color: pageTheme.textColor,
                      }}
                    />
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-xs flex items-center gap-1"
                        style={{ color: pageTheme.mutedColor }}
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        {showPassword ? 'Hide' : 'Show'} password
                      </button>
                    </div>
                    
                    {passwordError && (
                      <p className="text-red-500 text-sm text-center">{passwordError}</p>
                    )}
                    
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => { setShowSetPassword(false); setPasswordError(''); }}
                        className="flex-1 py-3 rounded-xl font-medium"
                        style={{ background: `${pageTheme.accentColor}10`, color: pageTheme.mutedColor }}
                      >
                        Cancel
                      </button>
                      <motion.button
                        onClick={handleSetPassword}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex-1 py-3 rounded-xl font-medium text-white"
                        style={{ background: pageTheme.accentColor }}
                      >
                        Lock
                      </motion.button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Top Bar */}
        <div className="shrink-0 px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: pageTheme.lineColor }}>
          <div className="flex items-center gap-3">
            <motion.button
              onClick={handleClose}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full"
              style={{ background: `${pageTheme.accentColor}10` }}
            >
              <ChevronRight size={20} className="rotate-180" style={{ color: pageTheme.accentColor }} />
            </motion.button>
            
            <div className="flex items-center gap-2">
              <span className="text-lg">{getJournalIconComponent(journal.journalIcon, 18)}</span>
              <h1 className="font-semibold text-lg line-clamp-1" style={{ color: pageTheme.textColor }}>
                {journal.title || 'Untitled Journal'}
              </h1>
            </div>
          </div>
          
          {/* Action Icons */}
          <div className="flex items-center gap-1">
            <motion.button
              onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleBookmark(); }}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full transition-colors"
              style={{ 
                background: isBookmarked ? `${pageTheme.accentColor}20` : 'transparent',
                color: isBookmarked ? pageTheme.accentColor : pageTheme.mutedColor,
              }}
            >
              <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
            </motion.button>
            
            <motion.button
              onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleArchive(); }}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full transition-colors"
              style={{ 
                background: isArchived ? `${pageTheme.accentColor}20` : 'transparent',
                color: isArchived ? pageTheme.accentColor : pageTheme.mutedColor,
              }}
            >
              <Archive size={18} />
            </motion.button>
            
            <motion.button
              onClick={(e: React.MouseEvent) => { 
                e.stopPropagation(); 
                if (journal.isPrivate) {
                  handleRemovePassword();
                } else {
                  setShowSetPassword(true);
                }
              }}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full transition-colors"
              style={{ 
                background: journal.isPrivate ? `${pageTheme.accentColor}20` : 'transparent',
                color: journal.isPrivate ? pageTheme.accentColor : pageTheme.mutedColor,
              }}
            >
              {journal.isPrivate ? <Lock size={18} /> : <Unlock size={18} />}
            </motion.button>
            
            <motion.button
              onClick={(e: React.MouseEvent) => { e.stopPropagation(); setShowActions(!showActions); }}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full"
              style={{ color: pageTheme.mutedColor }}
            >
              <MoreVertical size={18} />
            </motion.button>
          </div>
        </div>
        
        {/* Header Area with Date */}
        <div className="shrink-0 px-5 py-4 border-b" style={{ borderColor: pageTheme.lineColor, background: pageTheme.headerBg }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium" style={{ color: pageTheme.mutedColor }}>
                {currentTime.date}
              </p>
              {journal.subtitle && (
                <p className="text-xs mt-0.5 opacity-60" style={{ color: pageTheme.mutedColor }}>
                  {journal.subtitle}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm" style={{ color: pageTheme.mutedColor }}>
                {journal.entryCount || 0} entries
              </span>
            </div>
          </div>
        </div>
        
        {/* Main Writing Area */}
        <div className="flex-1 overflow-y-auto relative">
          {/* Paper Lines Effect */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `repeating-linear-gradient(
                transparent,
                transparent 31px,
                ${pageTheme.lineColor} 31px,
                ${pageTheme.lineColor} 32px
              )`,
              backgroundPosition: '0 24px',
            }}
          />
          
          <div className="relative z-10 p-5 space-y-6">
            {/* New Entry Area */}
            {isWriting ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative"
              >
                {/* Mood Selector */}
                <div className="flex items-center gap-3 mb-4">
                  <motion.button
                    onClick={() => setShowMoodPicker(!showMoodPicker)}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="text-3xl p-2 rounded-xl"
                    style={{ background: `${pageTheme.accentColor}10` }}
                  >
                    {selectedMood}
                  </motion.button>
                  <span className="text-sm" style={{ color: pageTheme.mutedColor }}>
                    How are you feeling?
                  </span>
                </div>
                
                {/* Mood Picker */}
                <AnimatePresence>
                  {showMoodPicker && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex flex-wrap gap-2 mb-4"
                    >
                      {moodOptions.map(mood => (
                        <motion.button
                          key={mood.emoji}
                          onClick={() => { setSelectedMood(mood.emoji); setShowMoodPicker(false); }}
                          whileHover={{ scale: 1.15 }}
                          whileTap={{ scale: 0.9 }}
                          className={`text-2xl p-2 rounded-xl transition-colors ${
                            selectedMood === mood.emoji ? 'ring-2 ring-offset-2' : ''
                          }`}
                          style={{
                            background: selectedMood === mood.emoji ? `${pageTheme.accentColor}20` : `${pageTheme.accentColor}08`,
                            ringColor: pageTheme.accentColor,
                          }}
                        >
                          {mood.emoji}
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {/* Writing Textarea */}
                <textarea
                  ref={contentRef}
                  value={newEntryContent}
                  onChange={(e) => setNewEntryContent(e.target.value)}
                  placeholder="Start writing your thoughts..."
                  className="w-full min-h-[200px] bg-transparent outline-none resize-none text-base leading-8"
                  style={{ color: pageTheme.textColor }}
                  autoFocus
                />
                
                {/* Save Button */}
                <div className="flex gap-3 mt-4 pt-4 border-t" style={{ borderColor: pageTheme.lineColor }}>
                  <motion.button
                    onClick={() => { setIsWriting(false); setNewEntryContent(''); }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 py-3 rounded-xl font-medium text-sm"
                    style={{ background: `${pageTheme.accentColor}10`, color: pageTheme.mutedColor }}
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    onClick={handleAddEntry}
                    disabled={!newEntryContent.trim()}
                    whileHover={{ scale: newEntryContent.trim() ? 1.02 : 1 }}
                    whileTap={{ scale: newEntryContent.trim() ? 0.98 : 1 }}
                    className="flex-1 py-3 rounded-xl font-medium text-sm text-white transition-opacity"
                    style={{ 
                      background: pageTheme.accentColor,
                      opacity: newEntryContent.trim() ? 1 : 0.5,
                    }}
                  >
                    Save Entry
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.button
                onClick={() => setIsWriting(true)}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="w-full py-4 rounded-2xl flex items-center justify-center gap-2 transition-colors"
                style={{ 
                  border: `2px dashed ${pageTheme.accentColor}30`,
                  color: pageTheme.mutedColor,
                }}
              >
                <PenTool size={18} />
                <span className="text-sm font-medium">New Entry</span>
              </motion.button>
            )}
            
            {/* Entry Groups */}
            {groupedEntries.map((group, groupIndex) => (
              <motion.div
                key={group.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: groupIndex * 0.1 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-3 pt-2">
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: pageTheme.mutedColor }}>
                    {group.label}
                  </span>
                  {group.date && (
                    <span className="text-xs opacity-50" style={{ color: pageTheme.mutedColor }}>
                      {group.date}
                    </span>
                  )}
                </div>
                
                {group.entries.map((entry, i) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="group relative pl-4 py-3 border-l-2 rounded-lg rounded-tl-none"
                    style={{ borderColor: `${pageTheme.accentColor}30` }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-xl mt-0.5">{entry.mood}</span>
                      <div className="flex-1">
                        <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: pageTheme.textColor }}>
                          {entry.content}
                        </p>
                        <p className="text-xs mt-2 opacity-50" style={{ color: pageTheme.mutedColor }}>
                          {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <motion.button
                        onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleDeleteEntry(entry.id); }}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg transition-opacity"
                        style={{ background: '#FEE2E2' }}
                      >
                        <Trash2 size={14} className="text-red-400" />
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            ))}
            
            {/* Empty State */}
            {entries.length === 0 && !isWriting && (
              <div className="flex flex-col items-center justify-center py-16">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                  className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                  style={{ background: `${pageTheme.accentColor}10` }}
                >
                  <BookOpen size={32} style={{ color: pageTheme.accentColor }} />
                </motion.div>
                <p className="font-medium" style={{ color: pageTheme.mutedColor }}>
                  Start your story
                </p>
                <p className="text-sm mt-1 opacity-50" style={{ color: pageTheme.mutedColor }}>
                  Your first entry awaits
                </p>
              </div>
            )}
          </div>
        </div>
        
        {/* Bottom Tools */}
        <div className="shrink-0 px-5 py-3 border-t flex items-center justify-center gap-3" style={{ borderColor: pageTheme.lineColor }}>
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm"
            style={{ background: `${pageTheme.accentColor}10`, color: pageTheme.accentColor }}
          >
            <PenTool size={18} />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm"
            style={{ background: `${pageTheme.accentColor}08`, color: pageTheme.mutedColor }}
          >
            <Mic size={18} />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm"
            style={{ background: `${pageTheme.accentColor}08`, color: pageTheme.mutedColor }}
          >
            <ImageIcon size={18} />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm"
            style={{ background: `${pageTheme.accentColor}08`, color: pageTheme.mutedColor }}
          >
            <Edit3 size={18} />
          </motion.button>
        </div>
        
        {/* Actions Menu */}
        <AnimatePresence>
          {showActions && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute top-16 right-4 z-50 p-2 rounded-2xl shadow-xl"
              style={{ background: 'white', border: `1px solid ${pageTheme.lineColor}` }}
            >
              <button
                onClick={(e: React.MouseEvent) => { e.stopPropagation(); openEditor(journal); setShowActions(false); }}
                className="w-full px-4 py-2.5 rounded-xl text-left text-sm flex items-center gap-3 hover:bg-gray-50"
              >
                <Edit3 size={16} className="text-gray-400" />
                Edit Journal
              </button>
              <button
                onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleDeleteJournal(); setShowActions(false); }}
                className="w-full px-4 py-2.5 rounded-xl text-left text-sm flex items-center gap-3 hover:bg-red-50 text-red-500"
              >
                <Trash2 size={16} />
                Delete Journal
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
});

// ============================================
// PROJECT CARD - With Live Progress
// ============================================
interface ProjectCardProps {
  note: Note;
  index: number;
}

const ProjectCard = memo(function ProjectCard({ note, index }: ProjectCardProps) {
  const { openViewer, isMultiSelectMode, selectedNotes, toggleNoteSelection, enterMultiSelectMode, toggleNoteSelectionOnly } = useNotesStore();
  const [isPressed, setIsPressed] = useState(false);
  
  const colorStyle = projectCardColors[note.projectColor || 'sky'];
  const statusStyle = projectStatusStyles[note.projectStatus || 'planning'];
  const priorityStyle = projectPriorityStyles[note.projectPriority || 'medium'];
  const isSelected = selectedNotes.includes(note.id);
  
  const tasks = note.tasks || [];
  const completedTasks = tasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;
  const progress = note.projectProgress || 0;
  
  // Calculate time left
  const timeLeft = useMemo(() => {
    if (!note.projectDueDate) return null;
    const now = Date.now();
    const diff = note.projectDueDate - now;
    if (diff < 0) return 'Overdue';
    const days = Math.ceil(diff / 86400000);
    if (days === 0) return 'Due today';
    if (days === 1) return '1 day left';
    if (days < 7) return `${days} days left`;
    const weeks = Math.floor(days / 7);
    return `${weeks} week${weeks > 1 ? 's' : ''} left`;
  }, [note.projectDueDate]);

  const handleTap = useCallback(() => {
    if (isMultiSelectMode) {
      toggleNoteSelection(note.id);
    } else {
      openViewer(note);
    }
  }, [note, isMultiSelectMode, toggleNoteSelection, openViewer]);

  const longPress = useLongPress(() => {
    hapticSelection();
    enterMultiSelectMode();
    toggleNoteSelectionOnly(note.id);
  }, isMultiSelectMode, 400);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
      onClick={handleTap}
      {...longPress}
      className={`
        relative rounded-[24px] cursor-pointer overflow-hidden
        transition-all duration-200
        ${isPressed ? 'scale-[0.97]' : 'hover:scale-[1.02]'}
        shadow-sm hover:shadow-md border border-black/5
        ${isMultiSelectMode ? 'pl-12' : ''}
        ${isSelected ? 'ring-2 ring-offset-2 scale-[1.02]' : ''}
      `}
      whileHover={{ y: -2 }}
    >
      {/* Selection checkbox */}
      {isMultiSelectMode && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={(e) => { e.stopPropagation(); toggleNoteSelection(note.id); }}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all btn-bounce z-20"
          style={{ 
            borderColor: isSelected ? '#6366f1' : '#ccc',
            background: isSelected ? '#6366f1' : 'transparent',
          }}
        >
          {isSelected && <Check className="text-white" size={14} />}
        </motion.button>
      )}
      <div className={`p-4 ${colorStyle.bg}`}>
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className={`font-bold text-sm ${colorStyle.text} truncate pr-2`}>{note.title}</h3>
            {note.projectCategory && (
              <span className={`text-[10px] ${colorStyle.text} opacity-60 truncate block max-w-full`}>{note.projectCategory}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 ml-2 mt-0.5 shrink-0">
            <span className={`px-2 py-1 rounded-full text-[9px] font-bold tracking-wider uppercase ${statusStyle.color}`}>
              {statusStyle.label}
            </span>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className={`text-[10px] font-medium ${colorStyle.text} opacity-60`}>Progress</span>
            <span className={`text-xs font-bold ${colorStyle.text}`}>{progress}%</span>
          </div>
          <div className="h-2 bg-black/5 rounded-full overflow-hidden border border-black/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-white/20 to-transparent"
              style={{ backgroundColor: colorStyle.accent }}
            />
          </div>
        </div>
        
        {/* Tasks & Time */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {totalTasks > 0 && (
              <span className={`text-[10px] ${colorStyle.text} opacity-70`}>
                {completedTasks}/{totalTasks} tasks
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {timeLeft && (
              <span className={`text-[10px] font-medium ${colorStyle.text} opacity-70`}>
                {timeLeft}
              </span>
            )}
            <span className={`text-[10px] font-bold ${priorityStyle.color}`}>
              {priorityStyle.icon} {priorityStyle.label}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

// ============================================
// PROJECT VIEWER - Task Management
// ============================================
interface ProjectViewerProps {
  isOpen: boolean;
  onClose: () => void;
  project: Note | null;
}

const ProjectViewer = memo(function ProjectViewer({ isOpen, onClose, project }: ProjectViewerProps) {
  const { 
    addProjectTask, 
    toggleProjectTask, 
    deleteProjectTask, 
    updateProjectProgress,
    setProjectProgressMode,
    deleteNote,
    openEditor,
    updateNote,
  } = useNotesStore();
  
  const [newTaskText, setNewTaskText] = useState('');
  const [showAddTask, setShowAddTask] = useState(false);
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const taskInputRef = useRef<HTMLInputElement>(null);
  
  const tasks = project?.tasks || [];
  const progress = project?.projectProgress || 0;
  const progressMode = project?.progressMode || 'auto';
  const deadline = project?.projectDueDate;
  
  // Calculate time left
  const timeLeft = useMemo(() => {
    if (!deadline) return null;
    const now = Date.now();
    const diff = deadline - now;
    if (diff < 0) return { text: 'Overdue', urgent: true };
    const days = Math.ceil(diff / 86400000);
    if (days === 0) return { text: 'Due today', urgent: true };
    if (days === 1) return { text: '1 day left', urgent: false };
    if (days < 7) return { text: `${days} days left`, urgent: false };
    const weeks = Math.floor(days / 7);
    return { text: `${weeks} week${weeks > 1 ? 's' : ''} left`, urgent: false };
  }, [deadline]);
  
  const handleAddTask = useCallback(async () => {
    if (!project || !newTaskText.trim()) return;
    await addProjectTask(project.id, { text: newTaskText.trim(), completed: false });
    setNewTaskText('');
    toast.success('Task added!');
  }, [project, newTaskText, addProjectTask]);
  
  const handleToggleTask = useCallback(async (taskId: string) => {
    if (!project) return;
    await toggleProjectTask(project.id, taskId);
  }, [project, toggleProjectTask]);
  
  const handleDeleteTask = useCallback(async (taskId: string) => {
    if (!project) return;
    await deleteProjectTask(project.id, taskId);
    toast.success('Task deleted');
  }, [project, deleteProjectTask]);
  
  const handleProgressChange = useCallback(async (value: number[]) => {
    if (!project) return;
    await updateProjectProgress(project.id, value[0]);
  }, [project, updateProjectProgress]);
  
  const handleModeChange = useCallback(async (mode: 'manual' | 'auto') => {
    if (!project) return;
    await setProjectProgressMode(project.id, mode);
    toast.success(`Progress set to ${mode} mode`);
  }, [project, setProjectProgressMode]);
  
  const handleDeadlineChange = useCallback(async (date: Date | undefined) => {
    if (!project) return;
    await updateNote(project.id, { projectDueDate: date?.getTime() });
    setShowDeadlinePicker(false);
    toast.success(date ? 'Deadline updated' : 'Deadline removed');
  }, [project, updateNote]);
  
  const handleDeleteProject = useCallback(async () => {
    if (!project) return;
    await deleteNote(project.id);
    onClose();
    toast.success('Project deleted');
  }, [project, deleteNote, onClose]);
  
  const colorStyle = projectCardColors[project?.projectColor || 'sky'];
  const statusStyle = projectStatusStyles[project?.projectStatus || 'planning'];
  
  if (!isOpen || !project) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[450] flex flex-col bg-white"
    >
      {/* Header */}
      <div className={`shrink-0 p-4 border-b ${colorStyle.bg}`}>
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <h2 className={`font-bold text-lg ${colorStyle.text} truncate`}>{project.title}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusStyle.color}`}>
                {statusStyle.label}
              </span>
              {project.projectCategory && (
                <span className={`text-xs ${colorStyle.text} opacity-60`}>{project.projectCategory}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              onClick={() => openEditor(project)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full bg-white/20"
            >
              <Edit3 size={18} className={colorStyle.text} />
            </motion.button>
            <motion.button
              onClick={onClose}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full bg-white/20"
            >
              <X size={18} className={colorStyle.text} />
            </motion.button>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Deadline Section */}
        <div className="bg-gray-50 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${deadline ? 'bg-orange-100' : 'bg-gray-200'}`}>
                <CalendarIcon size={16} className={deadline ? 'text-orange-500' : 'text-gray-400'} />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800 text-sm">Deadline</h3>
                {timeLeft && (
                  <p className={`text-xs ${timeLeft.urgent ? 'text-red-500 font-medium' : 'text-gray-500'}`}>
                    {timeLeft.text}
                  </p>
                )}
              </div>
            </div>
            <Popover open={showDeadlinePicker} onOpenChange={setShowDeadlinePicker}>
              <PopoverTrigger asChild>
                <button
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                    ${deadline 
                      ? 'bg-orange-100 text-orange-600 hover:bg-orange-200' 
                      : 'bg-gray-200 text-gray-500 hover:bg-gray-300'
                    }`}
                >
                  {deadline 
                    ? new Date(deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    : 'Set deadline'
                  }
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 z-[600]" align="end">
                <Calendar
                  mode="single"
                  selected={deadline ? new Date(deadline) : undefined}
                  onSelect={handleDeadlineChange}
                  disabled={(date) => date < new Date()}
                />
                {deadline && (
                  <div className="p-2 border-t">
                    <button
                      onClick={() => handleDeadlineChange(undefined)}
                      className="w-full py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      Remove deadline
                    </button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>
        
        {/* Progress Section */}
        <div className="bg-gray-50 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-800">Progress</h3>
            <div className="flex items-center gap-1 bg-white rounded-lg p-0.5">
              <button
                onClick={() => handleModeChange('auto')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors
                  ${progressMode === 'auto' ? 'bg-blue-500 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                Auto
              </button>
              <button
                onClick={() => handleModeChange('manual')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors
                  ${progressMode === 'manual' ? 'bg-blue-500 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                Manual
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-1">
              <div className="h-3 bg-white rounded-full overflow-hidden">
                <motion.div
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: colorStyle.accent }}
                />
              </div>
            </div>
            <motion.span 
              key={progress}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              className="text-lg font-bold text-gray-800 w-12 text-right"
            >
              {progress}%
            </motion.span>
          </div>
          
          {progressMode === 'manual' && (
            <Slider
              value={[progress]}
              onValueChange={handleProgressChange}
              max={100}
              step={1}
              className="w-full"
            />
          )}
          
          {progressMode === 'auto' && tasks.length > 0 && (
            <p className="text-xs text-gray-400 text-center">
              {tasks.filter(t => t.completed).length} of {tasks.length} tasks completed
            </p>
          )}
          
          {progressMode === 'auto' && tasks.length === 0 && (
            <p className="text-xs text-gray-400 text-center">
              Add tasks to enable auto progress
            </p>
          )}
        </div>
        
        {/* Description Section - Above Tasks */}
        {project.content && (
          <div className="bg-gray-50 rounded-2xl p-4">
            <h3 className="font-semibold text-gray-800 mb-2">Description</h3>
            <p className="text-sm text-gray-600 whitespace-pre-wrap">{project.content}</p>
          </div>
        )}
        
        {/* Tasks Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-800">Tasks</h3>
            <span className="text-xs text-gray-400">
              {tasks.filter(t => t.completed).length}/{tasks.length} completed
            </span>
          </div>
          
          {/* Add Task */}
          {showAddTask ? (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 mb-3"
            >
              <input
                ref={taskInputRef}
                type="text"
                value={newTaskText}
                onChange={e => setNewTaskText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddTask()}
                placeholder="Task description..."
                className="flex-1 px-3 py-2 bg-gray-50 rounded-xl outline-none text-sm border border-gray-200"
                autoFocus
              />
              <motion.button
                onClick={handleAddTask}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 bg-gray-800 rounded-xl text-white"
              >
                <Check size={16} />
              </motion.button>
              <motion.button
                onClick={() => { setShowAddTask(false); setNewTaskText(''); }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 bg-gray-100 rounded-xl text-gray-500"
              >
                <X size={16} />
              </motion.button>
            </motion.div>
          ) : (
            <motion.button
              onClick={() => setShowAddTask(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 rounded-2xl border-2 border-dashed border-gray-200 text-gray-400 font-medium flex items-center justify-center gap-2 mb-3"
            >
              <Plus size={18} />
              Add Task
            </motion.button>
          )}
          
          {/* Task List */}
          <div className="space-y-2">
            <AnimatePresence>
              {tasks.map((task, i) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl group"
                >
                  <motion.button
                    onClick={() => handleToggleTask(task.id)}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors
                      ${task.completed ? 'bg-green-500 text-white' : 'border-2 border-gray-300 hover:border-green-400'}`}
                  >
                    <AnimatePresence>
                      {task.completed && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                        >
                          <Check size={14} strokeWidth={3} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.button>
                  <span className={`flex-1 text-sm transition-all ${task.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                    {task.text}
                  </span>
                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 rounded text-red-400 transition-opacity"
                  >
                    <Trash2 size={14} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          
          {tasks.length === 0 && !showAddTask && (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-2">
                <List className="text-gray-300" size={24} />
              </div>
              <p className="text-gray-400 text-sm">No tasks yet</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Footer */}
      <div className="shrink-0 p-4 border-t border-gray-100">
        <button
          onClick={handleDeleteProject}
          className="text-red-400 text-sm font-medium hover:text-red-500"
        >
          Delete Project
        </button>
      </div>
    </motion.div>
  );
});

// ============================================
// PROJECTS CONTENT
// ============================================
const ProjectsContent = memo(function ProjectsContent() {
  const { notes, isLoading, theme } = useNotesStore();
  const currentTheme = themes[theme];
  
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[140px] rounded-2xl bg-gray-100/50 animate-pulse" />
        ))}
      </div>
    );
  }
  
  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 to-amber-300 flex items-center justify-center mb-3">
          <FolderOpen className="text-amber-600" size={28} />
        </div>
        <p className={`${currentTheme.text} opacity-60 font-medium text-lg`}>No projects yet</p>
        <p className={`text-sm ${currentTheme.text} opacity-40 mt-1`}>Tap + to create your first project</p>
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      <p className={`text-xs font-medium ${currentTheme.text} opacity-50`}>
        {notes.length} project{notes.length !== 1 ? 's' : ''}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {notes.map((note, index) => (
          <ProjectCard key={note.id} note={note} index={index} />
        ))}
      </div>
    </div>
  );
});

// ============================================
// VISUAL FILTER PANEL - Enhanced with Framer Motion
// ============================================
interface VisualFilterPanelProps {
  selectedCategories: IdeaCategory[];
  onCategoryToggle: (category: IdeaCategory) => void;
  onClear: () => void;
  categoryCounts: Record<IdeaCategory, number>;
}

const VisualFilterPanel = memo(function VisualFilterPanel({ 
  selectedCategories, 
  onCategoryToggle, 
  onClear,
  categoryCounts 
}: VisualFilterPanelProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className="p-4 rounded-[20px] bg-white/90 backdrop-blur-xl border border-black/5 shadow-xl shadow-gray-200/50"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Filter by Category</span>
        {selectedCategories.length > 0 && (
          <motion.button 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={onClear}
            className="text-[10px] text-gray-400 hover:text-gray-600 flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <XCircle size={10} />
            Clear
          </motion.button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(ideaCategories) as IdeaCategory[]).map((cat, index) => {
          const config = ideaCategories[cat];
          const isSelected = selectedCategories.includes(cat);
          const count = categoryCounts[cat] || 0;
          
          return (
            <motion.button
              key={cat}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03, type: 'spring', stiffness: 400, damping: 20 }}
              onClick={() => onCategoryToggle(cat)}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              className={`
                relative flex flex-col items-center gap-1.5 p-3 rounded-[16px]
                transition-colors duration-200
                ${isSelected 
                  ? `${config.bg} shadow-md` 
                  : 'bg-gray-50/80 hover:bg-gray-100'
                }
              `}
            >
              <motion.span 
                className="text-xl"
                animate={{ scale: isSelected ? 1.1 : 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              >
                {config.icon}
              </motion.span>
              <span className={`text-[10px] font-semibold ${isSelected ? config.color : 'text-gray-500'}`}>
                {config.label}
              </span>
              {count > 0 && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className={`
                    absolute -top-1 -right-1 w-5 h-5 rounded-full text-[10px] font-bold
                    flex items-center justify-center shadow-sm
                    ${isSelected ? 'bg-gray-800 text-white' : 'bg-gray-200 text-gray-600'}
                  `}
                >
                  {count}
                </motion.span>
              )}
              {isSelected && (
                <motion.div
                  layoutId={`filter-ring-${cat}`}
                  className="absolute inset-0 rounded-[16px] ring-2 ring-offset-1"
                  style={{ ringColor: 'currentColor' }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
});

// ============================================
// CHECKLIST EDITOR
// ============================================
interface ChecklistEditorProps {
  items: ChecklistItem[];
  onItemsChange: (items: ChecklistItem[]) => void;
}

const ChecklistEditor = memo(function ChecklistEditor({ items, onItemsChange }: ChecklistEditorProps) {
  const [newItemText, setNewItemText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  
  const addItem = useCallback((text: string) => {
    if (!text.trim()) return;
    const newItem: ChecklistItem = {
      id: crypto.randomUUID(),
      text: text.trim(),
      completed: false,
    };
    onItemsChange([...items, newItem]);
    setNewItemText('');
    inputRef.current?.focus();
  }, [items, onItemsChange]);
  
  const toggleItem = useCallback((id: string) => {
    onItemsChange(items.map(item => 
      item.id === id ? { ...item, completed: !item.completed } : item
    ));
  }, [items, onItemsChange]);
  
  const updateItemText = useCallback((id: string, text: string) => {
    onItemsChange(items.map(item => 
      item.id === id ? { ...item, text } : item
    ));
  }, [items, onItemsChange]);
  
  const deleteItem = useCallback((id: string) => {
    onItemsChange(items.filter(item => item.id !== id));
  }, [items, onItemsChange]);
  
  const handleKeyDown = (e: React.KeyboardEvent, itemId?: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (itemId) {
        // Enter on existing item creates new
        addItem('');
      } else {
        // Enter on new item input
        addItem(newItemText);
      }
    }
    if (e.key === 'Backspace' && itemId) {
      const item = items.find(i => i.id === itemId);
      if (item && !item.text) {
        e.preventDefault();
        deleteItem(itemId);
      }
    }
  };

  return (
    <div className="space-y-1">
      {items.map((item, index) => (
        <div 
          key={item.id}
          className="flex items-center gap-2 group"
        >
          <button
            onClick={() => toggleItem(item.id)}
            className={`
              w-5 h-5 rounded-md flex items-center justify-center shrink-0
              transition-colors duration-150
              ${item.completed 
                ? 'bg-green-500 text-white' 
                : 'border-2 border-gray-300 hover:border-gray-400'
              }
            `}
          >
            {item.completed && <Check size={12} strokeWidth={3} />}
          </button>
          <input
            type="text"
            value={item.text}
            onChange={(e) => updateItemText(item.id, e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, item.id)}
            className={`
              flex-1 bg-transparent outline-none text-sm
              ${item.completed ? 'line-through text-gray-400' : 'text-gray-700'}
            `}
            placeholder="Add item..."
          />
          <button
            onClick={() => deleteItem(item.id)}
            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-100 rounded"
          >
            <X size={14} className="text-gray-400" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-md border-2 border-dashed border-gray-200 flex items-center justify-center shrink-0">
          <Plus size={12} className="text-gray-300" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          onKeyDown={(e) => handleKeyDown(e)}
          placeholder="Add new item..."
          className="flex-1 bg-transparent outline-none text-sm text-gray-500"
        />
      </div>
    </div>
  );
});

// ============================================
// DEBOUNCED TEXTAREA FOR COMPOSER LAG FIX
// ============================================
const ComposerTextarea = memo(function ComposerTextarea({ 
  content, 
  setContent, 
  contentRef, 
  placeholder,
  className 
}: any) {
  const [localContent, setLocalContent] = useState(content);
  
  useEffect(() => {
    setLocalContent(content);
  }, [content]);

  // Debounce the parent update
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localContent !== content) setContent(localContent);
    }, 400);
    return () => clearTimeout(timer);
  }, [localContent, content, setContent]);

  return (
    <textarea
      ref={contentRef}
      value={localContent}
      onChange={(e) => setLocalContent(e.target.value)}
      onBlur={() => setContent(localContent)}
      placeholder={placeholder}
      className={className}
    />
  );
});

// ============================================
// UNIVERSAL COMPOSER - Unified for ALL tabs (v2)
// ============================================
const UniversalComposer = memo(function UniversalComposer() {
  const { 
    composerMode, 
    composerItem, 
    closeComposer, 
    createNote, 
    updateNote, 
    deleteNote,
    activeSection,
    theme 
  } = useNotesStore();
  
  const currentTheme = themes[theme];
  
  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  
  // Ideas-specific
  const [category, setCategory] = useState<IdeaCategory>('idea');
  const [isChecklist, setIsChecklist] = useState(false);
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [cardColor, setCardColor] = useState<IdeaCardColor>('yellow');
  
  // Journal-specific
  const [coverStyle, setCoverStyle] = useState<JournalCoverStyle>('minimal');
  const [journalIcon, setJournalIcon] = useState<JournalIcon>('book-open');
  const [journalState, setJournalState] = useState<JournalState>('active');
  const [subtitle, setSubtitle] = useState('');
  
  // Projects-specific
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>('planning');
  const [projectPriority, setProjectPriority] = useState<ProjectPriority>('medium');
  const [projectProgress, setProjectProgress] = useState(0);
  const [projectDueDate, setProjectDueDate] = useState<number | undefined>();
  const [projectCategory, setProjectCategory] = useState('');
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  
  const titleInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  
  const isViewMode = composerMode === 'view';
  const isEditMode = composerMode === 'edit';
  const isCreateMode = composerMode === 'create';
  
  // Get section-specific config
  const section = activeSection;
  
  // Sync form state when composer opens or item changes
  // This is a legitimate use case for setState in effect - syncing form with external state
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (composerMode && composerItem) {
      // Editing/viewing existing item - populate form
      setTitle(composerItem.title || '');
      setContent(composerItem.content || '');

      setCategory(composerItem.ideaCategory || 'idea');
      setIsChecklist(composerItem.isChecklist || false);
      setChecklistItems(composerItem.checklistItems || []);
      setCardColor(composerItem.cardColor || 'yellow');
      setCoverStyle(composerItem.coverStyle || 'minimal');
      setJournalIcon(composerItem.journalIcon || 'book-open');
      setJournalState(composerItem.journalState || 'active');
      setSubtitle(composerItem.subtitle || '');
      setProjectStatus(composerItem.projectStatus || 'planning');
      setProjectPriority(composerItem.projectPriority || 'medium');
      setProjectProgress(composerItem.projectProgress || 0);
      setProjectDueDate(composerItem.projectDueDate);
      setProjectCategory(composerItem.projectCategory || '');
    } else if (composerMode === 'create') {
      // Creating new item - reset form
      setTitle('');
      setContent('');

      setCategory('idea');
      setIsChecklist(false);
      setChecklistItems([]);
      setCardColor('yellow');
      setCoverStyle('minimal');
      setJournalIcon('book-open');
      setJournalState('active');
      setSubtitle('');
      setProjectStatus('planning');
      setProjectPriority('medium');
      setProjectProgress(0);
      setProjectDueDate(undefined);
      setProjectCategory('');
    }
  }, [composerMode, composerItem]);
  /* eslint-enable react-hooks/set-state-in-effect */
  
  // Auto-focus on open
  useEffect(() => {
    if (composerMode && !isViewMode) {
      const timer = setTimeout(() => titleInputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [composerMode, isViewMode]);
  
  // Handle save
  const handleSave = useCallback(async () => {
    if (!title.trim() && !content.trim() && checklistItems.length === 0) {
      closeComposer();
      return;
    }
    
    if (isCreateMode) {
      // Create new item
      const noteData: Omit<Note, 'id' | 'createdAt' | 'updatedAt'> = {
        title: title.trim() || 'Untitled',
        content: isChecklist ? '' : content.trim(),
        type: 'text',
        section: section as Note['section'],
      };
      
      if (section === 'ideas') {
        noteData.ideaCategory = category;
        noteData.isChecklist = isChecklist;
        noteData.checklistItems = isChecklist ? checklistItems : [];
        noteData.cardColor = cardColor;
        noteData.cardType = isChecklist ? 'checklist' : 'text';
      }
      
      if (section === 'journal') {
        noteData.coverStyle = coverStyle;
        noteData.journalIcon = journalIcon;
        noteData.journalState = journalState;
        noteData.subtitle = subtitle;
        noteData.entryCount = 0;
      }
      
      if (section === 'projects') {
        noteData.projectStatus = projectStatus;
        noteData.projectPriority = projectPriority;
        noteData.projectProgress = projectProgress;
        noteData.projectDueDate = projectDueDate;
        noteData.projectCategory = projectCategory;
        noteData.projectColor = 'sky';
        noteData.projectTasks = { completed: 0, total: 0 };
      }
      
      await createNote(noteData);
      toast.success('Created successfully! ✨');
    } else if (isEditMode && composerItem) {
      // Update existing
      const updates: Partial<Omit<Note, 'id' | 'createdAt'>> = {
        title: title.trim(),
        content: isChecklist ? '' : content.trim(),
      };
      
      if (section === 'ideas') {
        updates.ideaCategory = category;
        updates.isChecklist = isChecklist;
        updates.checklistItems = isChecklist ? checklistItems : [];
        updates.cardColor = cardColor;
        updates.cardType = isChecklist ? 'checklist' : 'text';
      }
      
      if (section === 'journal') {
        updates.coverStyle = coverStyle;
        updates.journalIcon = journalIcon;
        updates.journalState = journalState;
        updates.subtitle = subtitle;
      }
      
      if (section === 'projects') {
        updates.projectStatus = projectStatus;
        updates.projectPriority = projectPriority;
        updates.projectProgress = projectProgress;
        updates.projectDueDate = projectDueDate;
        updates.projectCategory = projectCategory;
      }
      
      await updateNote(composerItem.id, updates);
      toast.success('Updated successfully! ✨');
    }
    
    closeComposer();
  }, [title, content, category, isChecklist, checklistItems, cardColor, 
      coverStyle, journalIcon, journalState, subtitle, projectStatus, 
      projectPriority, projectProgress, projectDueDate, projectCategory,
      isCreateMode, isEditMode, composerItem, section, createNote, updateNote, closeComposer]);
  
  // Handle delete
  const handleDelete = useCallback(async () => {
    if (composerItem) {
      await deleteNote(composerItem.id);
      toast.success('Deleted successfully');
      closeComposer();
    }
  }, [composerItem, deleteNote, closeComposer]);
  
  // Switch to edit mode
  const handleEdit = useCallback(() => {
    useNotesStore.getState().openEditor(composerItem!);
  }, [composerItem]);
  
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!composerMode) return;
      if (e.key === 'Escape') closeComposer();
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !isViewMode) handleSave();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [composerMode, closeComposer, handleSave, isViewMode]);
  
  if (!composerMode) return null;
  
  const getHeaderTitle = () => {
    if (isViewMode) {
      if (section === 'ideas') return 'Idea';
      if (section === 'journal') return 'Journal';
      if (section === 'projects') return 'Project';
      return 'Note';
    }
    if (isEditMode) {
      if (section === 'ideas') return 'Edit Idea';
      if (section === 'journal') return 'Edit Journal';
      if (section === 'projects') return 'Edit Project';
      return 'Edit Note';
    }
    if (section === 'ideas') return 'New Idea';
    if (section === 'journal') return 'New Journal';
    if (section === 'projects') return 'New Project';
    return 'New Note';
  };
  
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[400] flex flex-col"
      style={{ background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(8px)' }}
      onClick={closeComposer}
    >
      <motion.div 
        initial={{ y: '100%', opacity: 0.8, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: '100%', opacity: 0.8, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, mass: 0.8 }}
        className="w-full max-w-md bg-white rounded-t-[28px] shadow-2xl max-h-[92vh] overflow-hidden flex flex-col mt-auto sm:mt-10 sm:rounded-[24px] sm:mx-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2">
            {section === 'ideas' && (
              <motion.span 
                key={category}
                initial={{ scale: 0.5, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                className="text-xl"
              >
                {ideaCategories[category].icon}
              </motion.span>
            )}
            {section === 'journal' && (
              <span className="text-xl">{getJournalIconComponent(journalIcon, 20)}</span>
            )}
            {section === 'projects' && <Flag size={20} className="text-amber-500" />}
            {section === 'notes' && <Edit3 size={20} className="text-gray-500" />}
            <span className="font-semibold text-gray-800">{getHeaderTitle()}</span>
          </div>
          
          <div className="flex items-center gap-1">
            {isViewMode && (
              <>
                <motion.button 
                  onClick={handleEdit}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <Edit3 size={18} className="text-blue-500" />
                </motion.button>
                <motion.button 
                  onClick={handleDelete}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 rounded-full hover:bg-red-50"
                >
                  <Trash2 size={18} className="text-red-400" />
                </motion.button>
              </>
            )}
            <motion.button 
              onClick={closeComposer} 
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(0,0,0,0.05)' }}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-full"
            >
              <X size={20} className="text-gray-400" />
            </motion.button>
          </div>
        </div>
        
        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Title */}
          {isViewMode ? (
            <h2 className="text-xl font-bold text-gray-800">{title || 'Untitled'}</h2>
          ) : (
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title..."
              className="w-full text-xl font-bold bg-transparent outline-none placeholder:text-gray-300"
            />
          )}
          
          {/* Section-specific fields */}
          {/* Ideas: Category Selector */}
          {section === 'ideas' && !isViewMode && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {(Object.keys(ideaCategories) as IdeaCategory[]).map((cat) => {
                const config = ideaCategories[cat];
                const isSelected = category === cat;
                return (
                  <motion.button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`
                      flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] shrink-0 text-xs font-medium
                      transition-colors duration-200
                      ${isSelected 
                        ? `${config.bg} ${config.color} font-semibold shadow-sm` 
                        : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                      }
                    `}
                  >
                    <span>{config.icon}</span>
                    <span>{config.label}</span>
                  </motion.button>
                );
              })}
            </div>
          )}
          
          {/* Ideas: Mode Toggle */}
          {section === 'ideas' && !isViewMode && (
            <div className="flex items-center gap-2">
              <motion.button
                onClick={() => setIsChecklist(false)}
                whileTap={{ scale: 0.95 }}
                className={`
                  flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
                  transition-colors duration-200
                  ${!isChecklist ? 'bg-gray-800 text-white shadow-md' : 'bg-gray-100 text-gray-500'}
                `}
              >
                <AlignLeft size={12} />
                Text
              </motion.button>
              <motion.button
                onClick={() => {
                  if (!isChecklist && content.trim()) {
                    const lines = content.split('\n').filter(l => l.trim());
                    const items = lines.map(line => ({
                      id: crypto.randomUUID(),
                      text: line.replace(/^[-*]\s*/, ''),
                      completed: false,
                    }));
                    setChecklistItems(items.length > 0 ? items : [{ id: crypto.randomUUID(), text: '', completed: false }]);
                  } else if (checklistItems.length === 0) {
                    setChecklistItems([{ id: crypto.randomUUID(), text: '', completed: false }]);
                  }
                  setIsChecklist(true);
                }}
                whileTap={{ scale: 0.95 }}
                className={`
                  flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
                  transition-colors duration-200
                  ${isChecklist ? 'bg-gray-800 text-white shadow-md' : 'bg-gray-100 text-gray-500'}
                `}
              >
                <CheckSquare size={12} />
                Checklist
              </motion.button>
            </div>
          )}
          
          {/* Content / Checklist */}
          {isViewMode ? (
            isChecklist && checklistItems.length > 0 ? (
              <div className="space-y-2">
                {checklistItems.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded flex items-center justify-center ${item.completed ? 'bg-green-500 text-white' : 'border border-gray-300'}`}>
                      {item.completed && <Check size={10} strokeWidth={3} />}
                    </div>
                    <span className={`text-sm ${item.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{content}</p>
            )
          ) : isChecklist ? (
            <div className="min-h-[120px] p-3 rounded-[16px] bg-gray-50/80 border border-gray-100">
              <ChecklistEditor items={checklistItems} onItemsChange={setChecklistItems} />
            </div>
          ) : (
            <ComposerTextarea
              content={content}
              setContent={setContent}
              contentRef={contentRef}
              placeholder="Write your content..."
              className="w-full min-h-[180px] bg-gray-50/80 rounded-[16px] p-3 outline-none resize-none text-sm placeholder:text-gray-400 border border-gray-100 focus:border-gray-200 transition-colors"
            />
          )}
          
          {/* Ideas: Color Picker */}
          {section === 'ideas' && !isViewMode && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 font-medium">Color:</span>
              <div className="flex gap-1.5">
                {(Object.keys(ideaCardColors) as IdeaCardColor[]).map((color) => {
                  const style = ideaCardColors[color];
                  return (
                    <motion.button
                      key={color}
                      onClick={() => setCardColor(color)}
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.9 }}
                      className={`w-6 h-6 rounded-full ${style.bg} ring-2 ring-offset-2 shadow-sm ${cardColor === color ? 'ring-gray-400' : 'ring-transparent'}`}
                    />
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Journal: Cover Style, Icon, Subtitle */}
          {section === 'journal' && !isViewMode && (
            <div className="space-y-4">
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Journal subtitle or theme..."
                className="w-full text-sm font-medium bg-transparent outline-none placeholder:text-gray-400"
              />
              
              <div className="space-y-2">
                <span className="text-xs text-gray-400 font-medium">Cover Style:</span>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 px-1">
                  {(Object.keys(journalCoverStyles) as JournalCoverStyle[]).map((styleStr) => {
                    const styleDef = journalCoverStyles[styleStr];
                    const isSelected = coverStyle === styleStr;
                    return (
                      <motion.button
                        key={styleStr}
                        onClick={() => setCoverStyle(styleStr)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className={`w-12 h-16 rounded-md shrink-0 border-2 ${styleDef.bgGradient} shadow-sm ${isSelected ? 'border-gray-800' : 'border-transparent'}`}
                      />
                    );
                  })}
                </div>
              </div>
              
              <div className="space-y-2">
                <span className="text-xs text-gray-400 font-medium">Journal Icon:</span>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 px-1">
                  {['book-open', 'book-closed', 'notebook-strap', 'diary-bookmark', 'journal-pen', 'books-stack', 'archive-book', 'travel-compass', 'grid-notebook', 'book-outline'].map((iconStr) => {
                    const isSelected = journalIcon === iconStr;
                    return (
                      <motion.button
                        key={iconStr}
                        onClick={() => setJournalIcon(iconStr as JournalIcon)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className={`w-10 h-10 flex items-center justify-center rounded-xl shrink-0 ${isSelected ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                      >
                        {getJournalIconComponent(iconStr as JournalIcon, 20)}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Projects: Status, Priority, Deadline */}
          {section === 'projects' && !isViewMode && (
            <div className="space-y-4">
              {/* Status */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 font-medium w-16">Status:</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['planning', 'in-progress', 'pending-review', 'completed', 'on-hold'] as ProjectStatus[]).map((status) => {
                    const style = projectStatusStyles[status];
                    return (
                      <motion.button
                        key={status}
                        onClick={() => setProjectStatus(status)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                          projectStatus === status 
                            ? `${style.color} ring-2 ring-offset-1 ring-current` 
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        {style.label}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
              
              {/* Priority */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 font-medium w-16">Priority:</span>
                <div className="flex gap-1.5">
                  {(['low', 'medium', 'high', 'urgent'] as ProjectPriority[]).map((priority) => {
                    const style = projectPriorityStyles[priority];
                    return (
                      <motion.button
                        key={priority}
                        onClick={() => setProjectPriority(priority)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          projectPriority === priority 
                            ? 'bg-gray-800 text-white' 
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        {style.icon} {style.label}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
              
              {/* Deadline */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 font-medium w-16">Deadline:</span>
                <div className="flex items-center gap-2">
                  <Popover open={showDeadlinePicker} onOpenChange={setShowDeadlinePicker}>
                    <PopoverTrigger asChild>
                      <button
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                          projectDueDate 
                            ? 'bg-orange-100 text-orange-600 hover:bg-orange-200' 
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        <CalendarIcon size={16} />
                        {projectDueDate 
                          ? new Date(projectDueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          : 'Set deadline'
                        }
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-[600]" align="start">
                      <Calendar
                        mode="single"
                        selected={projectDueDate ? new Date(projectDueDate) : undefined}
                        onSelect={(date) => {
                          setProjectDueDate(date?.getTime());
                          setShowDeadlinePicker(false);
                        }}
                        disabled={(date) => date < new Date()}
                      />
                      {projectDueDate && (
                        <div className="p-2 border-t">
                          <button
                            onClick={() => {
                              setProjectDueDate(undefined);
                              setShowDeadlinePicker(false);
                            }}
                            className="w-full py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg"
                          >
                            Remove deadline
                          </button>
                        </div>
                      )}
                    </PopoverContent>
                  </Popover>
                  {projectDueDate && (
                    <button
                      onClick={() => setProjectDueDate(undefined)}
                      className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
              
              {/* Category */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 font-medium w-16">Category:</span>
                <Input
                  value={projectCategory}
                  onChange={(e) => setProjectCategory(e.target.value)}
                  placeholder="e.g., Development, Design..."
                  className="flex-1 h-9 text-sm"
                />
              </div>
            </div>
          )}
          
          {/* Projects: Show fields in view mode */}
          {section === 'projects' && isViewMode && (
            <div className="space-y-3 p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Status</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${projectStatusStyles[projectStatus]?.color || 'bg-gray-100 text-gray-600'}`}>
                  {projectStatusStyles[projectStatus]?.label || projectStatus}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Priority</span>
                <span className="text-xs font-medium text-gray-600">
                  {projectPriorityStyles[projectPriority]?.icon} {projectPriorityStyles[projectPriority]?.label}
                </span>
              </div>
              {projectDueDate && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Deadline</span>
                  <span className="text-xs font-medium text-orange-600">
                    {new Date(projectDueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
              )}
              {projectCategory && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Category</span>
                  <span className="text-xs font-medium text-gray-600">{projectCategory}</span>
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Footer - Only show Save button for edit/create mode */}
        {!isViewMode && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 border-t border-gray-100 shrink-0"
          >
            <motion.button
              onClick={handleSave}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 rounded-[16px] font-medium text-sm bg-gradient-to-r from-gray-800 to-gray-700 text-white shadow-lg shadow-gray-400/30"
            >
              {isCreateMode ? 'Create' : 'Save Changes'}
            </motion.button>
            <p className="text-center text-[10px] text-gray-400 mt-2">⌘ + Enter to save</p>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
});

// ============================================
// ENHANCED IDEA CARD - with Framer Motion
// ============================================
const IdeaCard = memo(function IdeaCard({ note, index, isNew = false }: { note: Note; index: number; isNew?: boolean }) {
  const { theme, openViewer, selectedNotes, isMultiSelectMode, toggleNoteSelection, enterMultiSelectMode, toggleNoteSelectionOnly } = useNotesStore();
  const [isPressed, setIsPressed] = useState(false);
  const isSelected = selectedNotes.includes(note.id);

  const cardColor = note.cardColor || 'white';
  const cardStyle = ideaCardColors[cardColor as IdeaCardColor];
  const category = note.ideaCategory || 'idea';
  const categoryConfig = ideaCategories[category];
  const isChecklist = note.isChecklist && note.checklistItems && note.checklistItems.length > 0;
  
  // Calculate checklist progress
  const checklistProgress = useMemo(() => {
    if (!isChecklist || !note.checklistItems) return null;
    const completed = note.checklistItems.filter(i => i.completed).length;
    return { completed, total: note.checklistItems.length };
  }, [isChecklist, note.checklistItems]);

  const handleTap = () => {
    if (isMultiSelectMode) {
      toggleNoteSelection(note.id);
    } else {
      openViewer(note);
    }
  };

  const longPress = useLongPress(() => {
    hapticSelection();
    enterMultiSelectMode();
    toggleNoteSelectionOnly(note.id);
  }, isMultiSelectMode, 400);

  return (
    <motion.div
      initial={isNew ? { opacity: 0, y: -30, scale: 0.9 } : { opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        delay: isNew ? 0 : index * 0.03, 
        type: 'spring', 
        stiffness: 500, 
        damping: 30,
        mass: 0.8
      }}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.97 }}
      onClick={handleTap}
      {...longPress}
      className={`
        relative p-3.5 rounded-[20px] cursor-pointer
        ${cardStyle.bg} ${cardStyle.text}
        shadow-sm border border-black/5
        min-h-[160px] flex flex-col
        overflow-hidden
        ${isMultiSelectMode ? 'pl-12' : ''}
        ${isSelected ? 'ring-2 ring-offset-2 scale-[1.02]' : ''}
      `}
      style={{ borderColor: isSelected ? '#6366f1' : undefined }}
    >
      {/* Selection checkbox */}
      {isMultiSelectMode && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={(e) => { e.stopPropagation(); toggleNoteSelection(note.id); }}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all btn-bounce"
          style={{ 
            borderColor: isSelected ? '#6366f1' : '#ccc',
            background: isSelected ? '#6366f1' : 'transparent',
          }}
        >
          {isSelected && <Check className="text-white" size={14} />}
        </motion.button>
      )}
      
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent pointer-events-none" />
      
      {/* Category badge */}
      <motion.div 
        className="absolute top-2.5 right-2.5"
        whileHover={{ scale: 1.2, rotate: 10 }}
      >
        <span className="text-sm drop-shadow-sm">{categoryConfig.icon}</span>
      </motion.div>
      
      {/* Title */}
      <h3 className="font-bold text-sm leading-tight line-clamp-2 mb-1.5 pr-6 relative z-10 break-words">
        {note.title || 'Untitled'}
      </h3>
      
      {/* Content */}
      {isChecklist ? (
        <div className="flex-1 overflow-hidden space-y-0.5 relative z-10">
          {note.checklistItems!.slice(0, 3).map((item, i) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-1.5 text-xs min-w-0"
            >
              <div className={`w-3 h-3 rounded-[4px] flex items-center justify-center shrink-0 ${item.completed ? 'bg-green-500 text-white' : 'border border-gray-300'}`}>
                {item.completed && <Check size={8} strokeWidth={3} />}
              </div>
              <span className={`truncate flex-1 min-w-0 ${item.completed ? 'line-through opacity-50' : 'opacity-70'}`}>
                {item.text}
              </span>
            </motion.div>
          ))}
          {note.checklistItems!.length > 3 && (
            <span className="text-[10px] opacity-40 ml-4">+{note.checklistItems!.length - 3} more</span>
          )}
        </div>
      ) : (
        <p className="text-xs opacity-60 line-clamp-3 leading-relaxed flex-1 relative z-10 break-words">{note.content}</p>
      )}
      
      {/* Footer */}
      <div className="flex items-center justify-between mt-auto pt-2 relative z-10">
        {/* Progress indicator for checklist */}
        {checklistProgress && (
          <div className="flex items-center gap-1">
            <div className="w-16 h-1 bg-black/10 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(checklistProgress.completed / checklistProgress.total) * 100}%` }}
                transition={{ delay: 0.2, duration: 0.5, ease: 'easeOut' }}
                className="h-full bg-green-500 rounded-full"
              />
            </div>
            <span className="text-[10px] opacity-50">{checklistProgress.completed}/{checklistProgress.total}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
});

// ============================================
// ENHANCED IDEAS CONTENT - Unified Search System
// ============================================
type SearchMode = 'text' | 'visual';

const IdeasContent = memo(function IdeasContent() {
  const { notes, isLoading, searchQuery, theme, searchNotes, clearSearch, isMultiSelectMode, selectedNotes, enterMultiSelectMode, clearMultiSelect, selectAllNotes, deleteNote } = useNotesStore();
  const currentTheme = themes[theme];
  const [searchMode, setSearchMode] = useState<SearchMode>('text'); // Default to text mode
  const [selectedCategories, setSelectedCategories] = useState<IdeaCategory[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [localSearch, setLocalSearch] = useState('');
  
  // Calculate category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<IdeaCategory, number> = {
      'idea': 0, 'question': 0, 'personal': 0, 'design': 0, 'thought': 0, 'project': 0
    };
    notes.forEach(note => {
      const cat = note.ideaCategory || 'idea';
      counts[cat]++;
    });
    return counts;
  }, [notes]);
  
  // Filter notes by category (only in visual mode)
  const filteredNotes = useMemo(() => {
    if (searchMode === 'visual' && selectedCategories.length > 0) {
      return notes.filter(note => selectedCategories.includes(note.ideaCategory || 'idea'));
    }
    return notes;
  }, [notes, selectedCategories, searchMode]);
  
  // Handle category toggle
  const handleCategoryToggle = useCallback((category: IdeaCategory) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  }, []);
  
  // Handle search
  const handleSearch = useCallback((value: string) => {
    setLocalSearch(value);
    if (value.trim()) {
      searchNotes(value);
    } else {
      clearSearch();
    }
  }, [searchNotes, clearSearch]);

  // Handle multi-select delete
  const handleMultiDelete = useCallback(async () => {
    const count = selectedNotes.length;
    for (const id of selectedNotes) {
      await deleteNote(id);
    }
    clearMultiSelect();
    toast.success(`${count} idea${count !== 1 ? 's' : ''} deleted`);
  }, [selectedNotes, deleteNote, clearMultiSelect]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map((i) => <div key={i} className="h-[160px] rounded-[20px] bg-gray-100/50 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Multi-select action bar */}
      <AnimatePresence>
        {isMultiSelectMode && selectedNotes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl border border-blue-500/20">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-blue-500" />
                  <span className="text-sm text-blue-600 font-semibold">{selectedNotes.length} selected</span>
                </div>
                <button onClick={selectAllNotes} className="text-xs text-blue-500 px-3 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 btn-bounce font-medium">
                  Select All
                </button>
              </div>
              <div className="flex gap-2">
                <button onClick={clearMultiSelect} className="flex-1 text-xs text-gray-600 py-2 rounded-lg bg-white/70 hover:bg-white btn-bounce font-medium">
                  Cancel
                </button>
                <button 
                  onClick={handleMultiDelete}
                  className="flex-1 text-xs text-white py-2 rounded-lg bg-red-500 hover:bg-red-600 btn-bounce font-medium flex items-center justify-center gap-1"
                >
                  <Trash2 size={12} />
                  Delete ({selectedNotes.length})
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Instructions when in multi-select mode with no selection */}
      {isMultiSelectMode && selectedNotes.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-3 bg-blue-50 rounded-2xl border border-blue-200"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <CheckCircle2 size={16} className="text-blue-500" />
            </div>
            <div>
              <span className="text-sm text-blue-600 font-medium">Select Mode</span>
              <p className="text-xs text-gray-500">Tap ideas to select, or hold to select multiple</p>
            </div>
            <button onClick={clearMultiSelect} className="ml-auto p-1.5 rounded-lg hover:bg-blue-100">
              <X size={16} className="text-blue-500" />
            </button>
          </div>
        </motion.div>
      )}
      
      {/* Search Mode Toggle Pills */}
      <div className="flex items-center gap-2">
        <motion.button
          onClick={() => setSearchMode('text')}
          whileTap={{ scale: 0.95 }}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
            transition-colors duration-200
            ${searchMode === 'text' 
              ? 'bg-[#2D2B52] text-white shadow-md' 
              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }
          `}
        >
          <Search size={12} />
          Text
        </motion.button>
        <motion.button
          onClick={() => setSearchMode('visual')}
          whileTap={{ scale: 0.95 }}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
            transition-colors duration-200
            ${searchMode === 'visual' 
              ? 'bg-[#2D2B52] text-white shadow-md' 
              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }
          `}
        >
          <Grid3X3 size={12} />
          Visual
        </motion.button>
      </div>
      
      {/* Text Search Bar - Simple and Clean */}
      {searchMode === 'text' && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className={`
            flex items-center gap-2 px-4 py-2.5 rounded-2xl
            bg-gray-100/80 border border-gray-200/50
          `}
        >
          <Search size={16} className="text-gray-400 shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={localSearch}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search ideas..."
            className="flex-1 bg-transparent outline-none text-sm text-gray-700 placeholder:text-gray-400"
          />
          {localSearch && (
            <motion.button
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              onClick={() => {
                setLocalSearch('');
                clearSearch();
              }}
              className="p-1 rounded-full hover:bg-gray-200 text-gray-400"
            >
              <X size={14} />
            </motion.button>
          )}
        </motion.div>
      )}
      
      {/* Visual Filter Panel - Only show in Visual mode */}
      {searchMode === 'visual' && (
        <VisualFilterPanel
          selectedCategories={selectedCategories}
          onCategoryToggle={handleCategoryToggle}
          onClear={() => setSelectedCategories([])}
          categoryCounts={categoryCounts}
        />
      )}
      
      {/* Notes count */}
      <motion.p 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={`text-xs font-medium ${currentTheme.text} opacity-50`}
      >
        {localSearch || selectedCategories.length > 0
          ? `Found ${filteredNotes.length} idea${filteredNotes.length !== 1 ? 's' : ''}`
          : `${notes.length} ideas captured`
        }
      </motion.p>
      
      {/* Ideas Grid or Empty State */}
      <AnimatePresence mode="wait">
        {filteredNotes.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center justify-center h-48"
          >
            <motion.div 
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="w-14 h-14 rounded-full bg-gradient-to-br from-pink-200 to-pink-300 flex items-center justify-center mb-3 shadow-lg shadow-pink-200/50"
            >
              <Lightbulb className="text-pink-600" size={24} />
            </motion.div>
            <p className={`${currentTheme.text} opacity-60 font-medium`}>
              {selectedCategories.length > 0 ? 'No matching ideas' : 'No ideas yet'}
            </p>
            <p className={`text-xs ${currentTheme.text} opacity-40 mt-1`}>
              Tap + to capture your first idea
            </p>
          </motion.div>
        ) : (
          <motion.div 
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-2 gap-3"
          >
            {filteredNotes.map((note, index) => (
              <IdeaCard 
                key={note.id} 
                note={note} 
                index={index}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

// ============================================
// UPLOADED FILE CARD - With Multi-Select Support
// ============================================
const getFileIcon = (fileType: UploadedFileType) => {
  switch (fileType) {
    case 'pdf': return <FileText size={20} />;
    case 'docx':
    case 'doc': return <FileText size={20} />;
    case 'pptx':
    case 'ppt': return <File size={20} />;
    case 'image': return <FileImage size={20} />;
    case 'video': return <Video size={20} />;
    case 'audio': return <Music size={20} />;
    default: return <File size={20} />;
  }
};

interface UploadedFileCardProps {
  note: Note;
  index: number;
  onPreview: (note: Note) => void;
  isMultiSelectMode?: boolean;
  selectedFiles?: string[];
  onToggleSelect?: (id: string) => void;
  onEnterMultiSelect?: (id: string) => void;
}

const UploadedFileCard = memo(function UploadedFileCard({ 
  note, 
  index, 
  onPreview, 
  isMultiSelectMode = false,
  selectedFiles = [],
  onToggleSelect,
  onEnterMultiSelect,
}: UploadedFileCardProps) {
  const { openViewer } = useNotesStore();
  const [isPressed, setIsPressed] = useState(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout>>();
  
  const fileType = note.fileType || 'other';
  const style = fileTypeStyles[fileType];
  const isSelected = selectedFiles.includes(note.id);
  
  // Format date
  const dateStr = useMemo(() => {
    const noteDate = new Date(note.createdAt);
    const now = new Date();
    const diffMs = now.getTime() - noteDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return noteDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, [note.createdAt]);

  const handleTap = () => {
    if (isMultiSelectMode) {
      onToggleSelect?.(note.id);
    } else {
      // Check if file is previewable
      if (style.previewable && (note.fileDataUrl || note.fileBlob)) {
        onPreview(note);
      } else {
        openNoteEditor(note);
      }
    }
  };

  // Long press to enter multi-select mode
  const handlePressStart = () => {
    setIsPressed(true);
    if (!isMultiSelectMode) {
      longPressTimer.current = setTimeout(() => {
        setIsPressed(false);
        onEnterMultiSelect?.(note.id);
      }, 500);
    }
  };

  const handlePressEnd = () => {
    setIsPressed(false);
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      onClick={handleTap}
      onMouseDown={handlePressStart}
      onMouseUp={handlePressEnd}
      onMouseLeave={handlePressEnd}
      onTouchStart={handlePressStart}
      onTouchEnd={handlePressEnd}
      className={`
        relative p-4 rounded-2xl cursor-pointer overflow-hidden
        transition-all duration-200
        ${style.bg} border
        shadow-sm
        ${isPressed ? 'scale-[0.98] shadow-sm' : 'hover:shadow-md'}
        ${isMultiSelectMode ? 'pl-12' : ''}
        ${isSelected ? 'ring-2 ring-offset-2' : ''}
      `}
      style={{ 
        animationDelay: `${index * 50}ms`,
        borderColor: isSelected ? style.color.replace('text-', '').replace('-600', '-400') : undefined,
      }}
    >
      {/* Selection checkbox */}
      {isMultiSelectMode && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={(e) => { e.stopPropagation(); onToggleSelect?.(note.id); }}
          className={`absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all`}
          style={{ 
            borderColor: isSelected ? style.color.replace('text-', '') : '#ccc',
            background: isSelected ? style.color.replace('text-', 'bg-') : 'transparent',
          }}
        >
          {isSelected && <Check size={14} className="text-white" />}
        </motion.button>
      )}
      
      <div className="flex items-start gap-3">
        {/* File type icon */}
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-white/60 ${style.color}`}>
          {getFileIcon(fileType)}
        </div>
        
        {/* File info */}
        <div className="flex-1 min-w-0">
          <h3 className={`font-semibold text-sm leading-tight truncate ${style.color}`}>
            {note.title || note.fileName || 'Untitled File'}
          </h3>
          <p className={`text-xs mt-0.5 ${style.color} opacity-60`}>
            {note.fileName?.split('.').pop()?.toUpperCase() || 'FILE'}
            {note.fileSize && ` • ${formatFileSize(note.fileSize)}`}
          </p>
          
          {/* Source tag */}
          <div className="flex items-center gap-2 mt-2">
            {note.importSource && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${style.color} bg-white/40`}>
                {note.importSource === 'share-target' ? 'Imported' : 
                 note.importSource === 'file-handler' ? 'Opened' : 'Uploaded'}
              </span>
            )}
            {note.importedFrom && (
              <span className={`text-[10px] ${style.color} opacity-50 flex items-center gap-1`}>
                <ExternalLink size={8} />
                {note.importedFrom}
              </span>
            )}
          </div>
        </div>
        
        {/* Time and Menu */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <span className={`text-[10px] ${style.color} opacity-40`}>{dateStr}</span>
          {!isMultiSelectMode && (
             <div className="flex items-center gap-1">
               <motion.button
                 onClick={(e) => {
                   e.stopPropagation();
                   const newTitle = window.prompt('Enter new name:', note.title || note.fileName);
                   if (newTitle && newTitle !== (note.title || note.fileName)) {
                     useNotesStore.getState().updateNote(note.id, { title: newTitle });
                     toast.success('Renamed successfully');
                   }
                 }}
                 whileHover={{ scale: 1.1 }}
                 whileTap={{ scale: 0.9 }}
                 className={`p-1.5 rounded-lg hover:bg-white/40 ${style.color}`}
                 title="Rename"
               >
                 <Edit3 size={14} />
               </motion.button>
               <motion.button
                 onClick={(e) => {
                   e.stopPropagation();
                   if (window.confirm('Delete this file?')) {
                     useNotesStore.getState().deleteNote(note.id);
                     toast.success('File deleted');
                   }
                 }}
                 whileHover={{ scale: 1.1 }}
                 whileTap={{ scale: 0.9 }}
                 className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                 title="Delete"
               >
                 <Trash2 size={14} />
               </motion.button>
             </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});

// ============================================
// UNIVERSAL FILE VIEWER - In-App File Experience
// ============================================
interface FileViewerProps {
  note: Note | null;
  onClose: () => void;
}

// File viewer themes based on file type
const fileViewerThemes: Record<UploadedFileType, {
  primary: string;
  secondary: string;
  bg: string;
  accent: string;
}> = {
  pdf: { primary: '#DC2626', secondary: '#FEE2E2', bg: '#FEF2F2', accent: '#EF4444' },
  docx: { primary: '#2563EB', secondary: '#DBEAFE', bg: '#EFF6FF', accent: '#3B82F6' },
  doc: { primary: '#2563EB', secondary: '#DBEAFE', bg: '#EFF6FF', accent: '#3B82F6' },
  pptx: { primary: '#EA580C', secondary: '#FED7AA', bg: '#FFF7ED', accent: '#F97316' },
  ppt: { primary: '#EA580C', secondary: '#FED7AA', bg: '#FFF7ED', accent: '#F97316' },
  image: { primary: '#7C3AED', secondary: '#EDE9FE', bg: '#F5F3FF', accent: '#8B5CF6' },
  video: { primary: '#0891B2', secondary: '#CFFAFE', bg: '#ECFEFF', accent: '#06B6D4' },
  audio: { primary: '#059669', secondary: '#D1FAE5', bg: '#ECFDF5', accent: '#10B981' },
  text: { primary: '#4B5563', secondary: '#F3F4F6', bg: '#F9FAFB', accent: '#6B7280' },
  other: { primary: '#6B7280', secondary: '#E5E7EB', bg: '#F3F4F6', accent: '#9CA3AF' },
};

const FileViewer = memo(function FileViewer({ note, onClose }: FileViewerProps) {
  const { deleteNote, updateNote } = useNotesStore();
  
  // State
  const [isLoading, setIsLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  
  // Image viewer state
  const [imageScale, setImageScale] = useState(0.8);
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  
  // Audio player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Video player state
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Pinch-to-zoom refs for PDF (and image)
  const pinchStartDist = useRef<number>(0);
  const pinchStartScale = useRef<number>(0.8);
  const pinchActive = useRef<boolean>(false);
  
  // Media cleanup: stop & unload when viewer closes to prevent freeze
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current.load();
      }
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.src = '';
        videoRef.current.load();
      }
    };
  }, []);
  
  // PDF state
  const [numPages, setNumPages] = useState<number>();
  
  // DOCX/PPTX content state
  const [docxContent, setDocxContent] = useState<string>('');
  const [pptxSlides, setPptxSlides] = useState<string[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // TXT content state (async read from blob)
  const [txtContent, setTxtContent] = useState<string>('');
  
  // Derived values - safe to compute even when note is null
  const fileType = note?.fileType || 'other';
  const style = fileTypeStyles[fileType];
  const viewerTheme = fileViewerThemes[fileType];
  const [fileUrl, setFileUrl] = useState<string | undefined>(note?.fileDataUrl);
  const fileName = note?.fileName || note?.title || 'Untitled File';
  
  // Create object URL from blob if data URL is missing
  useEffect(() => {
    if (!note) return;
    
    if (note.fileDataUrl) {
      setFileUrl(note.fileDataUrl);
    } else if (note.fileBlob) {
      const url = URL.createObjectURL(note.fileBlob);
      setFileUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [note]);
  
  // Initialize state
  useEffect(() => {
    if (note) {
      setIsBookmarked(note.isPinned || false);
      setIsLocked(note.isPrivate || false);
      // Reset document states when changing files
      setDocxContent('');
      setPptxSlides([]);
      setCurrentSlide(0);
      setTxtContent('');
      setImageScale(0.8); // Reset to "defined" view zoom
    }
  }, [note]);
  
  // Parse DOCX content when file loads
  useEffect(() => {
    const parseDocx = async () => {
      if ((fileType === 'docx' || fileType === 'doc') && (fileUrl || note?.fileBlob)) {
        try {
          setIsLoading(true);
          
          let arrayBuffer: ArrayBuffer;
          if (note?.fileBlob) {
            arrayBuffer = await note.fileBlob.arrayBuffer();
          } else if (fileUrl) {
            const response = await fetch(fileUrl);
            const blob = await response.blob();
            arrayBuffer = await blob.arrayBuffer();
          } else {
            return;
          }
          
          // Use dynamic import for mammoth (browser build)
          const mammothModule = await import('mammoth/mammoth.browser');
          const mammoth = mammothModule.default || mammothModule;
          const result = await mammoth.convertToHtml({ arrayBuffer });
          setDocxContent(result.value);
          setIsLoading(false);
        } catch (error) {
          console.error('Error parsing DOCX:', error);
          setDocxContent('<p class="text-red-500 p-4">Failed to render document preview. Try downloading the file.</p>');
          setIsLoading(false);
        }
      }
    };
    
    parseDocx();
  }, [fileType, fileUrl, note?.fileBlob]);
  
  // Read TXT content from blob
  useEffect(() => {
    const readTxt = async () => {
      if (fileType === 'text' && (note?.fileBlob || fileUrl)) {
        try {
          setIsLoading(true);
          let text = '';
          if (note?.fileBlob) {
            text = await note.fileBlob.text();
          } else if (fileUrl) {
            const res = await fetch(fileUrl);
            text = await res.text();
          }
          setTxtContent(text);
        } catch (e) {
          setTxtContent('Could not read file content.');
        } finally {
          setIsLoading(false);
        }
      }
    };
    readTxt();
  }, [fileType, fileUrl, note?.fileBlob]);
  useEffect(() => {
    const parsePptx = async () => {
      if ((fileType === 'pptx' || fileType === 'ppt') && (fileUrl || note?.fileBlob)) {
        try {
          setIsLoading(true);
          
          let blob: Blob;
          if (note?.fileBlob) {
            blob = note.fileBlob;
          } else if (fileUrl) {
            const response = await fetch(fileUrl);
            blob = await response.blob();
          } else {
            return;
          }
          
          // Import jszip dynamically
          const JSZip = (await import('jszip')).default;
          if (!JSZip) throw new Error('JSZip not loaded');
          
          const zip = new JSZip();
          const zipContent = await zip.loadAsync(blob);
          
          let slideTexts: string[] = [];
          
          // Find all slide XML files
          const slideFiles = Object.keys(zipContent.files).filter(name => 
            name.startsWith('ppt/slides/slide') && name.endsWith('.xml')
          );
          
          // Sort slides properly (slide1.xml, slide2.xml, etc.)
          slideFiles.sort((a, b) => {
            const numA = parseInt(a.replace(/\D/g, '')) || 0;
            const numB = parseInt(b.replace(/\D/g, '')) || 0;
            return numA - numB;
          });
          
          for (const slideFile of slideFiles) {
            const xmlString = await zipContent.files[slideFile].async('text');
            // Extract text from a:t tags
            const textMatches = xmlString.match(/<a:t.*?>(.*?)<\/a:t>/g) || [];
            const text = textMatches
              .map(match => match.replace(/<.*?>/g, '').trim())
              .filter(t => t.length > 0)
              .join('\n');
            
            if (text) {
              slideTexts.push(text);
            }
          }
          
          if (slideTexts.length === 0) {
            slideTexts = ['No document text found.'];
          }
          
          setPptxSlides(slideTexts);
        } catch (error) {
          console.error('Error parsing PPTX:', error);
          setPptxSlides(['Could not extract text from presentation. Please download to view.']);
        } finally {
          setIsLoading(false);
        }
      }
    };
    
    parsePptx();
  }, [fileType, fileUrl]);
  
  // Handle close with animation
  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(onClose, 200);
  }, [onClose]);
  
  // Handle bookmark
  const handleBookmark = useCallback(async () => {
    if (!note) return;
    await updateNote(note.id, { isPinned: !isBookmarked });
    setIsBookmarked(!isBookmarked);
    toast.success(isBookmarked ? 'Bookmark removed' : 'Bookmarked 📑');
  }, [note, isBookmarked, updateNote]);
  
  // Handle lock
  const handleLock = useCallback(async () => {
    if (!note) return;
    await updateNote(note.id, { isPrivate: !isLocked });
    setIsLocked(!isLocked);
    toast.success(isLocked ? 'File unlocked' : 'File locked 🔒');
  }, [note, isLocked, updateNote]);
  
  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!note) return;
    await deleteNote(note.id);
    onClose();
    toast.success('File deleted');
  }, [note, deleteNote, onClose]);
  
  // Handle share
  const handleShare = useCallback(async () => {
    if (!note) return;
    if (navigator.share && fileUrl) {
      try {
        const response = await fetch(fileUrl);
        const blob = await response.blob();
        const file = new File([blob], fileName, { type: note.fileMimeType || 'application/octet-stream' });
        
        await navigator.share({
          files: [file],
          title: fileName,
        });
      } catch {
        toast.info('Sharing not supported for this file');
      }
    } else {
      toast.info('Sharing not available');
    }
  }, [note, fileUrl, fileName]);
  
  // Handle export/download
  const handleExport = useCallback(() => {
    if (fileUrl && fileName) {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('File downloaded');
    }
  }, [fileUrl, fileName]);
  
  // Image zoom handlers
  const handleImageZoom = useCallback((delta: number) => {
    setImageScale(prev => Math.min(Math.max(0.5, prev + delta), 3));
  }, []);
  
  const handleImageMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX - imagePosition.x, y: e.clientY - imagePosition.y };
  }, [imagePosition]);
  
  const handleImageMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setImagePosition({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  }, [isDragging]);
  
  const handleImageMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);
  
  const handleImageReset = useCallback(() => {
    setImageScale(1);
    setImagePosition({ x: 0, y: 0 });
  }, []);

  // PDF / Image pinch-to-zoom touch handlers
  const getPinchDist = (t: React.TouchList) =>
    Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

  const handlePdfTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStartDist.current = getPinchDist(e.touches);
      pinchStartScale.current = imageScale;
      pinchActive.current = true;
    }
  }, [imageScale]);

  const handlePdfTouchMove = useCallback((e: React.TouchEvent) => {
    if (!pinchActive.current || e.touches.length !== 2) return;
    e.preventDefault();
    const dist = getPinchDist(e.touches);
    const ratio = dist / pinchStartDist.current;
    const newScale = Math.min(Math.max(0.5, pinchStartScale.current * ratio), 4);
    setImageScale(newScale);
  }, []);

  const handlePdfTouchEnd = useCallback(() => {
    pinchActive.current = false;
  }, []);
  
  // Audio controls
  const handleAudioPlayPause = useCallback(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  }, [isPlaying]);
  
  const handleAudioSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);
  
  const formatTime = useCallback((time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);
  
  // Early return after all hooks are called
  if (!note) return null;
  
  // Render content based on file type
  const renderContent = () => {
    switch (fileType) {
      // PDF Viewer - Using react-pdf for in-app viewing
      case 'pdf':
        return (
          <div className="flex-1 flex flex-col bg-gray-100 overflow-hidden relative">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center z-10 bg-gray-100/80">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 border-3 border-red-200 border-t-red-500 rounded-full animate-spin mb-3" />
                  <p className="text-sm text-gray-500">Loading PDF...</p>
                </div>
              </div>
            )}
            
            {fileUrl ? (
              <div className="flex-1 flex flex-col h-full bg-gray-200 relative">
                {/* Pinch-to-zoom wrapper */}
                <div
                  className="flex-1 overflow-auto flex justify-center p-4"
                  style={{ touchAction: pinchActive.current ? 'none' : 'pan-y' }}
                  onTouchStart={handlePdfTouchStart}
                  onTouchMove={handlePdfTouchMove}
                  onTouchEnd={handlePdfTouchEnd}
                >
                  <DynamicPdfViewer 
                    fileUrl={fileUrl} 
                    scale={imageScale}
                    onLoadSuccess={(pages) => {
                      setNumPages(pages);
                      setIsLoading(false);
                    }} 
                  />
                </div>
                
                {/* Floating Modern Toolbar */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-2 bg-white/90 backdrop-blur-md border border-black/5 shadow-xl rounded-2xl z-50 transition-all pointer-events-auto">
                    <motion.button
                      onClick={(e) => { e.stopPropagation(); handleImageZoom(-0.25); }}
                      whileHover={{ scale: 1.1, backgroundColor: '#f3f4f6' }}
                      whileTap={{ scale: 0.9 }}
                      className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-600"
                    >
                      <ZoomOut size={20} />
                    </motion.button>
                    
                    <div className="w-14 text-center text-xs font-bold text-gray-800 select-none">
                      {Math.round(imageScale * 100)}%
                    </div>
                    
                    <motion.button
                      onClick={(e) => { e.stopPropagation(); handleImageZoom(0.25); }}
                      whileHover={{ scale: 1.1, backgroundColor: '#f3f4f6' }}
                      whileTap={{ scale: 0.9 }}
                      className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-600"
                    >
                      <ZoomIn size={20} />
                    </motion.button>
                    
                    <div className="w-px h-6 bg-gray-200 mx-1" />
                    
                    <motion.button
                      onClick={handleExport}
                      whileHover={{ scale: 1.1, backgroundColor: '#fee2e2' }}
                      whileTap={{ scale: 0.9 }}
                      className="w-10 h-10 flex items-center justify-center rounded-xl text-red-500"
                    >
                      <Download size={20} />
                    </motion.button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full">
                <FileText size={64} className="text-red-300 mb-4" />
                <p className="text-gray-400">PDF not available</p>
              </div>
            )}
          </div>
        );
      
      // DOCX Viewer - Parse and display content
      case 'docx':
      case 'doc':
        return (
          <div className="flex-1 overflow-auto" style={{ background: viewerTheme.bg }}>
            <div className="max-w-3xl mx-auto p-4 sm:p-8">
              {isLoading && (
                <div className="flex items-center justify-center py-20">
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 border-3 border-blue-200 border-t-blue-500 rounded-full animate-spin mb-3" />
                    <p className="text-sm text-gray-500">Loading document...</p>
                  </div>
                </div>
              )}
              
              {!isLoading && fileUrl && (
                <div 
                  className="bg-white rounded-xl shadow-lg p-6 sm:p-12 min-h-[400px]"
                  style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}
                >
                  {/* Document header */}
                  <div className="border-b pb-4 mb-6">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: viewerTheme.secondary }}>
                        <FileText size={24} style={{ color: viewerTheme.primary }} />
                      </div>
                      <div>
                        <h1 className="text-xl font-bold text-gray-800">{fileName.replace(/\.[^/.]+$/, '')}</h1>
                        <p className="text-sm text-gray-400">
                          Word Document • {note.fileSize ? formatFileSize(note.fileSize) : 'Unknown size'}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Document content - rendered HTML from mammoth */}
                  {docxContent ? (
                    <div 
                      className="prose prose-sm max-w-none text-gray-700"
                      dangerouslySetInnerHTML={{ __html: docxContent }}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12">
                      <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4" style={{ background: viewerTheme.secondary }}>
                        <FileText size={36} style={{ color: viewerTheme.primary }} />
                      </div>
                      <p className="text-gray-600 text-center mb-6 max-w-sm">
                        Could not parse document content. You can download the file to view it.
                      </p>
                      <motion.button
                        onClick={handleExport}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="px-6 py-3 rounded-xl font-medium text-white flex items-center gap-2"
                        style={{ background: viewerTheme.primary }}
                      >
                        <Download size={18} />
                        Download
                      </motion.button>
                    </div>
                  )}
                </div>
              )}
              
              {!fileUrl && (
                <div className="flex flex-col items-center justify-center h-64">
                  <FileText size={64} style={{ color: viewerTheme.primary }} className="mb-4 opacity-50" />
                  <p className="text-gray-400">Document not available</p>
                </div>
              )}
            </div>
          </div>
        );
      
      // PPTX Viewer - Show slide text preview
      case 'pptx':
      case 'ppt':
        return (
          <div className="flex-1 flex flex-col" style={{ background: viewerTheme.bg }}>
            <div className="flex-1 flex flex-col items-center p-4 sm:p-8 overflow-auto">
              {isLoading && (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-10 h-10 border-3 border-orange-200 border-t-orange-500 rounded-full animate-spin mb-3" />
                  <p className="text-sm text-gray-500">Extracting presentation text...</p>
                </div>
              )}
              
              {!isLoading && pptxSlides.length > 0 ? (
                <div className="w-full max-w-4xl space-y-6 pb-20">
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
                     <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                       <File size={24} style={{ color: viewerTheme.primary }} />
                       {fileName.replace(/\.[^/.]+$/, '')}
                     </h2>
                     <motion.button
                       onClick={handleExport}
                       className="px-4 py-2 rounded-xl font-medium text-white flex items-center gap-2 text-sm shadow-md"
                       style={{ background: viewerTheme.primary }}
                     >
                       <Download size={14} /> Download Original
                     </motion.button>
                  </div>
                  
                  {pptxSlides.map((text, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.05, 0.5) }}
                      className="bg-white rounded-xl shadow-lg aspect-video p-6 sm:p-12 flex flex-col items-center justify-center text-center relative overflow-hidden"
                    >
                       <div className="absolute top-4 left-4 text-xs font-bold text-gray-300">Slide {idx + 1}</div>
                       <p className="text-gray-700 whitespace-pre-wrap leading-relaxed max-w-2xl overflow-y-auto w-full h-full pt-6 scrollbar-hide">{text}</p>
                    </motion.div>
                  ))}
                </div>
              ) : !isLoading && (
                <div className="flex flex-col items-center justify-center h-full max-w-md mx-auto text-center">
                  <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
                    <File size={32} style={{ color: viewerTheme.primary }} />
                  </div>
                  <h2 className="text-xl font-bold text-gray-800 mb-2">{fileName}</h2>
                  <p className="text-gray-500 mb-6">Could not extract slides for preview.</p>
                  <motion.button
                    onClick={handleExport}
                    className="px-5 py-2.5 rounded-xl font-medium text-white flex items-center gap-2 mx-auto shadow-md"
                    style={{ background: viewerTheme.primary }}
                  >
                    <Download size={16} /> Download to View
                  </motion.button>
                </div>
              )}
            </div>
          </div>
        );
      
      // Image Viewer with Zoom/Pan
      case 'image':
        return (
          <div className="flex-1 overflow-hidden bg-black/90 relative">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            )}
            
            {fileUrl ? (
              <div
                className="w-full h-full flex items-center justify-center cursor-move"
                onMouseDown={handleImageMouseDown}
                onMouseMove={handleImageMouseMove}
                onMouseUp={handleImageMouseUp}
                onMouseLeave={handleImageMouseUp}
              >
                <motion.img
                  src={fileUrl}
                  alt={fileName}
                  className="max-w-none select-none"
                  style={{
                    transform: `translate(${imagePosition.x}px, ${imagePosition.y}px) scale(${imageScale})`,
                    transition: isDragging ? 'none' : 'transform 0.2s ease-out',
                  }}
                  onLoad={() => setIsLoading(false)}
                  draggable={false}
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full">
                <ImageIcon size={64} className="text-white/30 mb-4" />
                <p className="text-white/50">Image not available</p>
              </div>
            )}
            
            {/* Zoom controls */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-4 py-2">
              <button
                onClick={() => handleImageZoom(-0.25)}
                className="p-2 rounded-full hover:bg-white/10 text-white"
              >
                <Minus size={18} />
              </button>
              <span className="text-white text-sm min-w-[60px] text-center">
                {Math.round(imageScale * 100)}%
              </span>
              <button
                onClick={() => handleImageZoom(0.25)}
                className="p-2 rounded-full hover:bg-white/10 text-white"
              >
                <Plus size={18} />
              </button>
              <div className="w-px h-4 bg-white/30 mx-1" />
              <button
                onClick={handleImageReset}
                className="p-2 rounded-full hover:bg-white/10 text-white"
              >
                <Target size={18} />
              </button>
            </div>
          </div>
        );
      
      // Video Player - Full-featured native player
      case 'video':
        return (
          <div className="flex-1 flex flex-col items-center justify-center bg-black relative">
            {fileUrl ? (
              <video
                ref={videoRef}
                src={fileUrl}
                controls
                playsInline
                className="w-full h-full object-contain"
                style={{ maxHeight: 'calc(100vh - 120px)' }}
                onLoadedData={() => setIsLoading(false)}
                onError={() => setIsLoading(false)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-4 text-white/60">
                <Video size={64} className="opacity-40" />
                <p>Video not available</p>
              </div>
            )}
          </div>
        );
      
        // Audio Player - Premium with wired controls
      case 'audio':
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-8" style={{ background: viewerTheme.bg }}>
            <motion.div
              animate={isPlaying ? { scale: [1, 1.05, 1] } : {}}
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-48 h-48 rounded-full flex items-center justify-center mb-8 shadow-2xl"
              style={{ 
                background: `linear-gradient(135deg, ${viewerTheme.primary}20, ${viewerTheme.primary}40)`,
                boxShadow: `0 20px 40px ${viewerTheme.primary}30`,
              }}
            >
              <Music size={64} style={{ color: viewerTheme.primary }} />
            </motion.div>
            
            <h2 className="text-xl font-bold text-gray-800 mb-1">{fileName}</h2>
            <p className="text-sm text-gray-400 mb-6">
              {note.fileSize ? formatFileSize(note.fileSize) : 'Audio file'}
            </p>
            
            {fileUrl ? (
              <div className="w-full max-w-sm">
                {/* Progress bar */}
                <div className="mb-4">
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    value={currentTime}
                    onChange={handleAudioSeek}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{ accentColor: viewerTheme.primary }}
                  />
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-gray-400">{formatTime(currentTime)}</span>
                    <span className="text-xs text-gray-400">{formatTime(duration)}</span>
                  </div>
                </div>
                
                {/* Controls */}
                <div className="flex items-center justify-center gap-6">
                  <motion.button
                    onClick={() => { if (audioRef.current) audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 10); }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-3 rounded-full"
                    style={{ background: viewerTheme.secondary }}
                    title="-10s"
                  >
                    <SkipBack size={20} style={{ color: viewerTheme.primary }} />
                  </motion.button>
                  
                  <motion.button
                    onClick={handleAudioPlayPause}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-5 rounded-full shadow-lg"
                    style={{ background: viewerTheme.primary }}
                  >
                    {isPlaying ? (
                      <Pause size={28} className="text-white" />
                    ) : (
                      <Play size={28} className="text-white ml-1" />
                    )}
                  </motion.button>
                  
                  <motion.button
                    onClick={() => { if (audioRef.current) audioRef.current.currentTime = Math.min(duration, audioRef.current.currentTime + 10); }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-3 rounded-full"
                    style={{ background: viewerTheme.secondary }}
                    title="+10s"
                  >
                    <SkipForward size={20} style={{ color: viewerTheme.primary }} />
                  </motion.button>
                </div>
                
                <audio
                  ref={audioRef}
                  src={fileUrl}
                  onLoadedData={(e) => setDuration(e.currentTarget.duration)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onEnded={() => setIsPlaying(false)}
                />
              </div>
            ) : (
              <p className="text-gray-400">Audio not available</p>
            )}
          </div>
        );
      
      // Text File - Clean prose viewer
      case 'text':
        return (
          <div className="flex-1 overflow-auto" style={{ background: viewerTheme.bg }}>
            <div className="max-w-3xl mx-auto p-6 sm:p-10">
              {/* Document chrome */}
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: viewerTheme.secondary }}>
                  <FileText size={20} style={{ color: viewerTheme.primary }} />
                </div>
                <div>
                  <h1 className="font-bold text-gray-800">{fileName}</h1>
                  <p className="text-xs text-gray-400">{note.fileSize ? formatFileSize(note.fileSize) : 'Text file'}</p>
                </div>
              </div>
              
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-10">
                {isLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="w-8 h-8 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
                  </div>
                ) : txtContent ? (
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed font-mono break-words">{txtContent}</pre>
                ) : (
                  <p className="text-gray-400 text-center py-12">No content to display.</p>
                )}
              </div>
            </div>
          </div>
        );
      
      // Default/Other
      default:
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-8" style={{ background: viewerTheme.bg }}>
            <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: viewerTheme.secondary }}>
              <File size={40} style={{ color: viewerTheme.primary }} />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-1">{fileName}</h2>
            <p className="text-sm text-gray-400 mb-4">
              {note.fileSize ? formatFileSize(note.fileSize) : 'Unknown size'}
            </p>
            <p className="text-sm text-gray-500 text-center max-w-sm mb-6">
              Preview not available for this file type. You can download or share the file.
            </p>
            <motion.button
              onClick={handleExport}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-3 rounded-xl font-medium text-white flex items-center gap-2"
              style={{ background: viewerTheme.primary }}
            >
              <Download size={18} />
              Download File
            </motion.button>
          </div>
        );
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[400] flex flex-col bg-white"
    >
      {/* Top Bar */}
      <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-white">
        <div className="flex items-center gap-3">
          <motion.button
            onClick={handleClose}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="p-2 rounded-full hover:bg-gray-100"
          >
            <ChevronRight className="rotate-180" size={22} style={{ color: viewerTheme.primary }} />
          </motion.button>
          
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: viewerTheme.secondary }}
            >
              {getFileIcon(fileType)}
            </div>
            <div>
              <h1 className="font-semibold text-gray-800 text-sm line-clamp-1 max-w-[200px]">
                {fileName}
              </h1>
              <p className="text-xs text-gray-400">
                {note.fileSize ? formatFileSize(note.fileSize) : fileType.toUpperCase()}
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <motion.button
            onClick={() => {
              const newTitle = window.prompt('Rename file:', note.title || note.fileName);
              if (newTitle && newTitle !== (note.title || note.fileName)) {
                updateNote(note.id, { title: newTitle });
                toast.success('Renamed successfully');
              }
            }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="p-2 rounded-full hover:bg-gray-100"
            title="Rename"
          >
            <Edit3 size={18} className="text-gray-500" />
          </motion.button>
          
          <motion.button
            onClick={handleShare}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="p-2 rounded-full hover:bg-gray-100"
          >
            <Share2 size={18} className="text-gray-500" />
          </motion.button>
          
          <motion.button
            onClick={() => setShowActions(!showActions)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="p-2 rounded-full hover:bg-gray-100"
          >
            <MoreVertical size={18} className="text-gray-500" />
          </motion.button>
        </div>
      </div>
      
      {/* Content Area */}
      {renderContent()}
      
      {/* Bottom Action Bar */}
      <div className="shrink-0 flex items-center justify-around py-3 px-4 border-t border-gray-100 bg-white">
        <motion.button
          onClick={handleBookmark}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="flex flex-col items-center gap-1 p-2"
        >
          <Bookmark 
            size={20} 
            fill={isBookmarked ? viewerTheme.primary : 'none'}
            style={{ color: isBookmarked ? viewerTheme.primary : '#9CA3AF' }}
          />
          <span className="text-[10px] text-gray-500">Bookmark</span>
        </motion.button>
        
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="flex flex-col items-center gap-1 p-2"
        >
          <FolderOpen size={20} className="text-gray-400" />
          <span className="text-[10px] text-gray-500">Move</span>
        </motion.button>
        
        <motion.button
          onClick={handleLock}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="flex flex-col items-center gap-1 p-2"
        >
          {isLocked ? (
            <Lock size={20} style={{ color: viewerTheme.primary }} />
          ) : (
            <Unlock size={20} className="text-gray-400" />
          )}
          <span className="text-[10px] text-gray-500">{isLocked ? 'Locked' : 'Lock'}</span>
        </motion.button>
        
        <motion.button
          onClick={handleExport}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="flex flex-col items-center gap-1 p-2"
        >
          <Download size={20} style={{ color: viewerTheme.primary }} />
          <span className="text-[10px] text-gray-500">Export</span>
        </motion.button>
      </div>
      
      {/* Actions Menu */}
      <AnimatePresence>
        {showActions && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-14 right-4 z-50 p-2 rounded-2xl shadow-xl bg-white border border-gray-100"
          >
            <button
              onClick={handleExport}
              className="w-full px-4 py-2.5 rounded-xl text-left text-sm flex items-center gap-3 hover:bg-gray-50"
            >
              <Download size={16} className="text-gray-400" />
              Download
            </button>
            <button
              onClick={handleShare}
              className="w-full px-4 py-2.5 rounded-xl text-left text-sm flex items-center gap-3 hover:bg-gray-50"
            >
              <Share2 size={16} className="text-gray-400" />
              Share
            </button>
            <div className="h-px bg-gray-100 my-1" />
            <button
              onClick={handleDelete}
              className="w-full px-4 py-2.5 rounded-xl text-left text-sm flex items-center gap-3 hover:bg-red-50 text-red-500"
            >
              <Trash2 size={16} />
              Delete
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

// ============================================
// UPLOADS TAB CONTENT - With Universal Multi-Select
// ============================================
const UploadsContent = memo(function UploadsContent() {
  const { 
    notes, isLoading, searchQuery, theme, createNote, deleteNote, loadNotes,
    // Use global multi-select state for universal behavior
    isMultiSelectMode, selectedNotes, toggleNoteSelection, enterMultiSelectMode, 
    toggleNoteSelectionOnly, selectAllNotes, clearMultiSelect
  } = useNotesStore();
  const currentTheme = themes[theme];
  const [previewNote, setPreviewNote] = useState<Note | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Handle URL parameters for imported files
  useEffect(() => {
    const handleSharedFile = async () => {
      const params = new URLSearchParams(window.location.search);
      const sharedFileName = params.get('sharedFileName');
      const sharedFileData = params.get('sharedFileData');
      const sharedMimeType = params.get('sharedMimeType');
      const sharedFileSize = params.get('sharedFileSize');
      const importSource = params.get('importSource') as FileImportSource | null;
      const importedFrom = params.get('importedFrom');
      
      if (sharedFileName && sharedMimeType) {
        // Create a file object from the base64 data
        if (sharedFileData) {
          try {
            const byteCharacters = atob(sharedFileData);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const file = new File([byteArray], sharedFileName, { type: sharedMimeType });
            
            // Create the uploaded file note
            await createUploadedFileNote(file, importSource || 'share-target', importedFrom || undefined);
            toast.success('File imported successfully');
            
            // Refresh the uploads list immediately
            await loadNotes('uploads');
            
            // Clear URL parameters
            window.history.replaceState({}, '', '/');
          } catch (error) {
            console.error('Failed to import file:', error);
            toast.error('Failed to import file');
          }
        } else {
          // File was too large for URL params, show info
          toast.info(`Large file "${sharedFileName}" needs manual import`);
        }
      }
    };
    
    handleSharedFile();
  }, [createNote, loadNotes]);
  
  // Strict whitelist: only these MIME type prefixes and extensions are allowed
  const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.mp3', '.wav', '.ogg', '.flac', '.aac', '.m4a', '.mp4', '.webm', '.mov', '.mkv', '.avi']);
  const ALLOWED_MIME_PREFIXES = ['application/pdf', 'text/plain', 'audio/', 'video/'];

  const isFileAllowed = (file: File): boolean => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    const mimeOk = ALLOWED_MIME_PREFIXES.some(prefix => file.type.startsWith(prefix));
    const extOk = ALLOWED_EXTENSIONS.has(ext);
    return mimeOk || extOk;
  };

  // Handle file upload with strict JS validation
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    for (const file of Array.from(files)) {
      if (!isFileAllowed(file)) {
        toast.error(`❌ "${file.name}" is not allowed. Only PDF, TXT, Audio, and Video files are supported.`);
        continue;
      }
      try {
        await createUploadedFileNote(file, 'manual-upload');
        toast.success(`Imported: ${file.name}`);
        hapticSuccess();
      } catch (error) {
        console.error('Failed to upload file:', error);
        toast.error(`Failed to import: ${file.name}`);
      }
    }
    
    // Refresh the uploads list immediately
    await loadNotes('uploads');
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [loadNotes]);
  
  // Trigger file picker
  const handlePickFiles = () => {
    fileInputRef.current?.click();
  };
  
  // Delete selected files using global store
  const deleteSelectedFiles = useCallback(async () => {
    const count = selectedNotes.length;
    for (const id of selectedNotes) {
      await deleteNote(id);
    }
    clearMultiSelect();
    toast.success(`${count} file${count !== 1 ? 's' : ''} deleted`);
  }, [selectedNotes, deleteNote, clearMultiSelect]);
  
  // Enter multi-select mode for a specific file
  const handleEnterMultiSelect = useCallback((id: string) => {
    hapticSelection();
    enterMultiSelectMode();
    toggleNoteSelectionOnly(id);
  }, [enterMultiSelectMode, toggleNoteSelectionOnly]);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-[88px] rounded-2xl bg-gray-100/50 animate-pulse" />
        ))}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-200 to-purple-300 flex items-center justify-center mb-3">
          <FolderOpen className="text-purple-600" size={28} />
        </div>
        <p className={`${currentTheme.text} opacity-60 font-medium text-lg`}>No files yet</p>
        <p className={`text-sm ${currentTheme.text} opacity-40 mt-1 mb-4`}>Import files from other apps</p>
        <button
          onClick={handlePickFiles}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-medium shadow-lg shadow-purple-500/30 hover:opacity-90 transition-opacity"
        >
          <FilePlus size={18} />
          Import Files
        </button>
        <p className="text-xs text-gray-400 mt-2">PDF, Audio, Video, TXT only</p>
        <input
          id="global-file-upload-input"
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.txt,audio/*,video/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Edit Mode Toggle */}
      <div className="flex items-center justify-between">
        <p className={`text-xs font-medium ${currentTheme.text} opacity-50`}>
          {searchQuery ? `Found ${notes.length} file${notes.length !== 1 ? 's' : ''}` : `${notes.length} files imported`}
        </p>
        
        <div className="flex items-center gap-2">
          {isMultiSelectMode ? (
            <>
              <button
                onClick={selectAllNotes}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors shadow-sm`}
              >
                <CheckSquare size={14} />
                Select All
              </button>
              <button
                onClick={clearMultiSelect}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors shadow-sm`}
              >
                <X size={14} />
                Done
              </button>
            </>
          ) : (
            <>
              <button
                onClick={enterMultiSelectMode}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ${currentTheme.text} bg-black/5 hover:bg-black/10 transition-colors shadow-sm`}
              >
                <Edit3 size={14} />
                Edit
              </button>
              <button
                onClick={handlePickFiles}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ${currentTheme.text} bg-black/5 hover:bg-black/10 transition-colors shadow-sm`}
              >
                <FilePlus size={14} />
                Import
              </button>
            </>
          )}
          <input
            id="global-file-upload-input"
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.txt,audio/*,video/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      </div>
      
      {/* Multi-select action bar */}
      <AnimatePresence>
        {isMultiSelectMode && selectedNotes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 bg-gradient-to-r from-red-500/10 to-orange-500/10 rounded-2xl border border-red-500/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                    <Trash2 size={16} className="text-red-500" />
                  </div>
                  <div>
                    <span className="text-sm text-red-600 font-semibold">
                      {selectedNotes.length} selected
                    </span>
                    <p className="text-xs text-gray-500">Hold to select more files</p>
                  </div>
                </div>
                <button
                  onClick={deleteSelectedFiles}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600 transition-colors"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Instructions when in multi-select mode */}
      {isMultiSelectMode && selectedNotes.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-3 bg-blue-50 rounded-2xl border border-blue-200"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <CheckCircle2 size={16} className="text-blue-500" />
            </div>
            <div>
              <span className="text-sm text-blue-600 font-medium">Select Mode</span>
              <p className="text-xs text-gray-500">Tap files to select, or hold to select multiple</p>
            </div>
            <button onClick={clearMultiSelect} className="ml-auto p-1.5 rounded-lg hover:bg-blue-100">
              <X size={16} className="text-blue-500" />
            </button>
          </div>
        </motion.div>
      )}
      
      {/* File list */}
      <div className="space-y-2">
        {notes.map((note, index) => (
          <UploadedFileCard 
            key={note.id} 
            note={note} 
            index={index}
            onPreview={setPreviewNote}
            isMultiSelectMode={isMultiSelectMode}
            selectedFiles={selectedNotes}
            onToggleSelect={toggleNoteSelection}
            onEnterMultiSelect={handleEnterMultiSelect}
          />
        ))}
      </div>
      
      {/* File viewer - keyed to force full remount on each file, preventing media freeze */}
      <FileViewer 
        key={previewNote?.id ?? 'no-file'}
        note={previewNote} 
        onClose={() => setPreviewNote(null)} 
      />
    </div>
  );
});

// ============================================
// MAIN APP COMPONENT
// ============================================
export default function GravityNotesApp() {
  const { activeSection, setActiveSection, loadNotes, loadDatesWithNotes, theme, setTheme, isLoading, showWidgetMode, createNote, listenForChanges } = useNotesStore();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [mounted, setMounted] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const navigationRef = useRef<string>(activeSection);

  // Initialize theme from localStorage on mount to prevent hydration mismatch
  useEffect(() => {
    const savedTheme = localStorage.getItem('gravity-notes-theme');
    if (savedTheme && ['light', 'dark', 'sepia', 'ocean', 'forest', 'sunset', 'lavender', 'mint', 'rose', 'midnight'].includes(savedTheme)) {
      // Set theme silently without haptic feedback on initial load
      useNotesStore.setState({ theme: savedTheme as ThemeType });
    }
    // Use queueMicrotask to defer setState outside of the effect
    queueMicrotask(() => {
      setMounted(true);
    });
    initializeSampleData();
  }, []);

  // Navigation history management for proper back gesture support
  useEffect(() => {
    // Push initial state
    const sectionOrder = ['notes', 'ideas', 'journal', 'projects', 'uploads', 'settings'] as const;
    const currentIndex = sectionOrder.indexOf('notes');
    const state = { section: 'notes', index: currentIndex };
    window.history.replaceState(state, '', '/');
    
    const handlePopState = (e: PopStateEvent) => {
      if (e.state?.section) {
        // User navigated back - restore the section
        setActiveSection(e.state.section);
        navigationRef.current = e.state.section;
      } else {
        // No state - go to previous section in order
        const currentIndex = sectionOrder.indexOf(navigationRef.current as typeof sectionOrder[number]);
        if (currentIndex > 0) {
          const prevSection = sectionOrder[currentIndex - 1];
          setActiveSection(prevSection);
          navigationRef.current = prevSection;
        }
      }
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setActiveSection]);

  useEffect(() => {
    loadNotes('notes');
    loadDatesWithNotes();
    
    // Check for widget mode preference
    const savedWidgetMode = localStorage.getItem('gravity-notes-widget-mode');
    if (savedWidgetMode === 'true') {
      useNotesStore.getState().setWidgetMode(true);
    }
    
    // Set up cross-tab sync listener
    const cleanup = listenForChanges();
    return cleanup;
  }, [loadNotes, loadDatesWithNotes, listenForChanges]);
  
  // Handle URL action parameter on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action === 'new') {
      // Use a microtask to avoid setState in effect
      queueMicrotask(() => {
        setShowQuickCapture(true);
        window.history.replaceState({}, '', '/');
      });
    }
  }, []);

  const handleSectionChange = useCallback((section: typeof activeSection) => {
    if (section === activeSection) return;
    hapticSelection();
    
    // Push history state for navigation
    const sectionOrder = ['notes', 'ideas', 'journal', 'projects', 'uploads', 'settings'] as const;
    const newIndex = sectionOrder.indexOf(section as typeof sectionOrder[number]);
    window.history.pushState({ section, index: newIndex }, '', '/');
    navigationRef.current = section;
    
    setIsTransitioning(true);
    setTimeout(() => {
      setActiveSection(section);
      setIsTransitioning(false);
    }, 120);
  }, [activeSection, setActiveSection]);
  
  // Handle quick capture save
  const handleQuickCaptureSave = useCallback(async (title: string, content: string) => {
    await createNote({
      title,
      content,
      type: 'text',
      section: 'notes',
    });
    toast.success('Note saved');
  }, [createNote]);
  
  // Widget mode handlers
  const handleWidgetOpen = useCallback(() => {
    useNotesStore.getState().setWidgetMode(false);
  }, []);
  
  const handleWidgetQuickCapture = useCallback(() => {
    setShowQuickCapture(true);
  }, []);

  const tabs = [
    { id: 'notes' as const, label: 'Notes', emoji: '📝' },
    { id: 'ideas' as const, label: 'Ideas', emoji: '💡' },
    { id: 'journal' as const, label: 'Journal', emoji: '📖' },
    { id: 'projects' as const, label: 'Projects', emoji: '🚀' },
    { id: 'uploads' as const, label: 'Uploads', emoji: '📁' },
    { id: 'settings' as const, label: 'Settings', emoji: '⚙️' },
  ];

  const currentTheme = themes[theme];

  // Show neutral loading state until mounted to prevent hydration mismatch
  // Use a theme-neutral background that doesn't cause hydration mismatch
  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }
  
  // Widget mode view
  if (showWidgetMode) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'linear-gradient(180deg, #0d0d12 0%, #141419 100%)' }}>
        <div className="w-full max-w-[280px]">
          <NotesWidget 
            onOpen={handleWidgetOpen}
            onQuickCapture={handleWidgetQuickCapture}
          />
        </div>
        <QuickCaptureModal 
          isOpen={showQuickCapture}
          onClose={() => setShowQuickCapture(false)}
          onSave={handleQuickCaptureSave}
        />
      </div>
    );
  }

  return (
    <div className={`min-h-[100dvh] bg-gradient-to-br ${currentTheme.bg} flex items-center justify-center sm:p-2 transition-all duration-300`}>
      <style jsx global>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @keyframes cardFadeIn { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: scale(1); } }
        
        /* GPU-accelerated transitions for 60fps - reduced from 150ms to 100ms */
        .note-card { transition: transform 0.1s ease, opacity 0.1s ease; will-change: transform; }
        .note-card:active { transform: scale(0.98); }
        
        .btn-bounce { transition: transform 0.08s ease; will-change: transform; }
        .btn-bounce:active { transform: scale(0.95); }
        
        .modal-overlay { animation: fadeIn 0.12s ease-out; }
        .content-transition { transition: opacity 0.08s ease-out, transform 0.08s ease-out; }
        .content-enter { animation: fadeSlideIn 0.12s ease-out forwards; }
        
        /* Hardware acceleration for animations */
        .gpu-accelerated { transform: translateZ(0); backface-visibility: hidden; }
        .will-change-transform { will-change: transform; }
        .will-change-opacity { will-change: opacity; }
        
        /* Smooth scroll for 60fps */
        .smooth-scroll { scroll-behavior: smooth; -webkit-overflow-scrolling: touch; }
        
        /* Faster card animations */
        .card-animate { animation: cardFadeIn 0.15s ease-out forwards; }
        
        /* Reduce motion for accessibility */
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
      
      <div className={`w-full sm:max-w-[400px] h-[100dvh] sm:h-[92vh] sm:max-h-[850px] ${currentTheme.card} sm:rounded-[32px] shadow-2xl relative overflow-hidden gpu-accelerated`}>
        {/* Right Tabs */}
        <div className="absolute right-0 top-0 w-12 h-full flex flex-col py-14 z-30">
          {tabs.map((tab) => {
            const isActive = activeSection === tab.id;
            const colors = tabColors[tab.id];
            return (
              <button
                key={tab.id}
                onClick={() => handleSectionChange(tab.id)}
                className={`flex-1 flex items-center justify-center cursor-pointer relative transition-all duration-200 btn-bounce ${colors.bg} ${colors.text} ${isActive ? 'w-14 rounded-l-2xl shadow-lg' : 'w-12 rounded-l-xl opacity-80 hover:opacity-100'}`}
              >
                <span className="transform rotate-90 whitespace-nowrap font-bold text-[10px] tracking-wider flex items-center gap-1">
                  <span className="text-xs">{tab.emoji}</span>
                  <span>{tab.label}</span>
                </span>
                {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-white/60 rounded-r-full shadow-sm" />}
              </button>
            );
          })}
        </div>

        {/* Main Content – AnimatePresence removes the blue flash */}
        <div className={`absolute inset-0 pr-14 ${currentTheme.card}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              ref={contentRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1, ease: 'easeOut' }}
              className="h-full overflow-y-auto overflow-x-hidden px-4 pt-12 pb-28 no-scrollbar"
            >
              <Header />
              <div className="mt-3"><Content /></div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* FABs */}
        <div className="absolute bottom-5 right-4 flex items-center gap-2.5 z-[100]">
          {activeSection !== 'settings' && activeSection !== 'uploads' && (
            <>
              <VoiceRecordButton />
              <AddNoteButton />
            </>
          )}
          {activeSection === 'uploads' && <UploadsFAB />}
        </div>
        
        <UniversalComposer />
        
        {/* Journal Viewer */}
        <JournalViewerWrapper />
        
        {/* Project Viewer */}
        <ProjectViewerWrapper />
        
        {/* PIN Modal for Private Journals */}
        <PinModalWrapper />
      </div>
    </div>
  );
}

// ============================================
// MODAL WRAPPERS - Reactive state
// ============================================
const JournalViewerWrapper = memo(function JournalViewerWrapper() {
  const { isJournalViewerOpen, closeJournalViewer, viewingJournal } = useNotesStore();
  return (
    <JournalEditor 
      isOpen={isJournalViewerOpen}
      onClose={closeJournalViewer}
      journal={viewingJournal}
    />
  );
});

const ProjectViewerWrapper = memo(function ProjectViewerWrapper() {
  const { composerMode, composerItem, closeComposer } = useNotesStore();
  const isOpen = composerMode === 'view' && composerItem?.section === 'projects';
  return (
    <ProjectViewer
      isOpen={isOpen}
      onClose={closeComposer}
      project={composerItem?.section === 'projects' ? composerItem : null}
    />
  );
});

const PinModalWrapper = memo(function PinModalWrapper() {
  const { isPinModalOpen, closePinModal, openViewer, pinModalJournal } = useNotesStore();
  return (
    <PinModal
      isOpen={isPinModalOpen}
      onClose={closePinModal}
      onSuccess={() => {
        if (pinModalJournal) {
          openViewer(pinModalJournal);
        }
      }}
      journal={pinModalJournal}
    />
  );
});

// ============================================
// HEADER
// ============================================
const Header = memo(function Header() {
  const { activeSection, datesWithNotes, setSelectedDate, selectedDate, loadNotes, loadNotesByDate, theme, notes } = useNotesStore();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const currentTheme = themes[theme];
  
  const today = new Date();
  const monthYear = today.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const dayName = today.toLocaleDateString('en-US', { weekday: 'short' });
  const dayNum = today.getDate();

  const titles = {
    notes: { sub: 'All your', main: 'Notes' },
    ideas: { sub: 'My', main: `Ideas (${notes.length})` },
    journal: { sub: 'Your', main: `Journals (${notes.length})` },
    projects: { sub: 'Your', main: `Projects (${notes.length})` },
    uploads: { sub: 'Uploaded', main: 'Files' },
    settings: { sub: 'App', main: 'Settings' }
  };

  const { sub, main } = titles[activeSection];

  const handleDateSelect = useCallback((date: Date | undefined) => {
    if (date) { setSelectedDate(date); loadNotesByDate(date); }
    else { setSelectedDate(null); loadNotes(activeSection as Note['section']); }
    setCalendarOpen(false);
  }, [setSelectedDate, loadNotesByDate, loadNotes, activeSection]);

  return (
    <div className="mb-3">
      <div className="flex justify-between items-start mb-1">
        <div>
          {activeSection !== 'settings' ? (
            <>
              <p className={`text-xs font-semibold ${currentTheme.text} opacity-60`}>{monthYear}</p>
              <h1 className={`text-5xl font-serif ${currentTheme.text} tracking-tight`}>{dayNum}<span className="text-2xl">.{dayName}</span></h1>
            </>
          ) : (
            <>
              <p className={`text-sm font-semibold ${currentTheme.text} mb-0.5`}>{sub}</p>
              <h1 className={`text-4xl font-serif ${currentTheme.text}`}>{main}</h1>
            </>
          )}
        </div>
        {activeSection !== 'settings' && (
          <div className="flex gap-1">
            <button className={`p-2.5 rounded-xl hover:bg-black/5 btn-bounce ${currentTheme.text}`}><Cloud className="opacity-50" size={20} /></button>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <button className={`p-2.5 rounded-xl hover:bg-black/5 btn-bounce ${currentTheme.text}`}><CalendarIcon size={20} /></button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 z-50" align="end">
                <Calendar mode="single" selected={selectedDate || undefined} onSelect={handleDateSelect} modifiers={{ hasNote: Array.from(datesWithNotes).map(d => new Date(d)) }} modifiersStyles={{ hasNote: { background: 'linear-gradient(135deg, #4A7DFF22, #4A7DFF11)', borderRadius: '50%' } }} />
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>
      <div className={`w-full h-[2px] bg-gradient-to-r from-transparent via-current to-transparent ${currentTheme.text} opacity-10 mt-3 rounded-full`} />
      {/* Hide global SearchBar for Ideas tab - using unified search in IdeasContent */}
      {activeSection !== 'settings' && activeSection !== 'ideas' && <div className="mt-3"><SearchBar placeholder={`Search ${activeSection}...`} /></div>}
    </div>
  );
});

// ============================================
// CONTENT
// ============================================
const Content = memo(function Content() {
  const { activeSection, notes, isLoading, selectedDate, theme, selectedNotes, isMultiSelectMode, searchQuery } = useNotesStore();
  const currentTheme = themes[theme];

  if (activeSection === 'ideas') return <IdeasContent />;
  if (activeSection === 'journal') return <JournalContent />;
  if (activeSection === 'projects') return <ProjectsContent />;
  if (activeSection === 'uploads') return <UploadsContent />;
  if (activeSection === 'settings') return <SettingsContent />;

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center h-40">
      <div className="w-8 h-8 border-2 border-current/20 border-t-current rounded-full animate-spin" />
      <p className={`mt-3 text-sm ${currentTheme.text} opacity-50`}>Loading...</p>
    </div>
  );

  if (notes.length === 0) return (
    <div className="flex flex-col items-center justify-center h-48">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-400/20 to-blue-400/20 flex items-center justify-center mb-3">
        <Sparkles className={`${currentTheme.text} opacity-50`} size={28} />
      </div>
      <p className={`${currentTheme.text} opacity-60 font-medium text-lg`}>{searchQuery ? 'No results found' : 'No entries yet'}</p>
      <p className={`text-sm ${currentTheme.text} opacity-40 mt-1`}>{searchQuery ? 'Try a different search term' : 'Tap + to create your first note'}</p>
    </div>
  );

  return (
    <div className="space-y-2.5">
      {selectedDate && (
        <div className={`flex items-center gap-2 text-sm ${currentTheme.text} opacity-50 mb-3 p-2 rounded-xl bg-black/5`}>
          <CalendarIcon size={14} />
          <span>{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        </div>
      )}
      {isMultiSelectMode && (
        <div className="p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl mb-3 border border-blue-500/20 modal-content">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-blue-500" />
              <span className="text-sm text-blue-600 font-semibold">{selectedNotes.length} selected</span>
            </div>
            <button onClick={() => useNotesStore.getState().selectAllNotes()} className="text-xs text-blue-500 px-3 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 btn-bounce font-medium">Select All</button>
          </div>
          <div className="flex gap-2">
            <button onClick={() => useNotesStore.getState().clearMultiSelect()} className="flex-1 text-xs text-gray-600 py-2 rounded-lg bg-white/70 hover:bg-white btn-bounce font-medium">Cancel</button>
            <button onClick={async () => { const count = selectedNotes.length; for (const id of selectedNotes) { await useNotesStore.getState().deleteNote(id); } useNotesStore.getState().clearMultiSelect(); toast.success(`${count} notes deleted`); }} className="flex-1 text-xs text-white py-2 rounded-lg bg-red-500 hover:bg-red-600 btn-bounce font-medium">Delete ({selectedNotes.length})</button>
          </div>
        </div>
      )}
      {notes.map((note) => <NoteCard key={note.id} note={note} />)}
    </div>
  );
});

// ============================================
// NOTE CARD
// ============================================
const NoteCard = memo(function NoteCard({ note }: { note: Note }) {
  const { theme, selectedNotes, isMultiSelectMode, toggleNoteSelection, openViewer, enterMultiSelectMode, toggleNoteSelectionOnly } = useNotesStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const currentTheme = themes[theme];
  const isSelected = selectedNotes.includes(note.id);

  const dateStr = useMemo(() => {
    const noteDate = new Date(note.createdAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (noteDate.toDateString() === today.toDateString()) return noteDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    if (noteDate.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return noteDate.toLocaleDateString('en-US', { weekday: 'short' });
  }, [note.createdAt]);

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (audioRef.current && note.audioBlob) {
      if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
      else { audioRef.current.play(); setIsPlaying(true); }
    }
  };

  const handleTap = () => {
    if (isMultiSelectMode) toggleNoteSelection(note.id);
    else openViewer(note);
  };

  const longPress = useLongPress(() => { enterMultiSelectMode(); toggleNoteSelectionOnly(note.id); }, isMultiSelectMode, 400);

  return (
    <div onClick={handleTap} {...longPress} className={`note-card relative p-3.5 rounded-2xl cursor-pointer ${currentTheme.card} ${isSelected ? 'ring-2 ring-offset-2 scale-[1.02]' : 'hover:shadow-md'} ${isMultiSelectMode ? 'pl-12' : ''} shadow-sm border border-black/5`} style={{ borderColor: isSelected ? themes[theme].accent + '40' : undefined }}>
      {isMultiSelectMode && (
        <button onClick={(e) => { e.stopPropagation(); toggleNoteSelection(note.id); }} className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all btn-bounce" style={{ borderColor: isSelected ? themes[theme].accent : '#ccc', background: isSelected ? themes[theme].accent : 'transparent' }}>
          {isSelected && <Check className="text-white" size={14} />}
        </button>
      )}
      <div className="flex justify-between items-start mb-1.5">
        <h3 className={`font-bold ${currentTheme.text} text-base truncate flex-1 mr-2`}>
          {note.title || 'Untitled'}
          {note.type === 'uploaded' && <FileText size={12} className="inline ml-1.5 opacity-40" />}
          {note.type === 'voice' && <Mic size={12} className="inline ml-1.5 opacity-40" />}
        </h3>
        <span className="text-xs text-gray-400 font-medium shrink-0">{dateStr}</span>
      </div>
      {note.type === 'voice' && note.audioBlob ? (
        <VoicePlayer note={note} isPlaying={isPlaying} onPlay={handlePlay} audioRef={audioRef} onEnded={() => setIsPlaying(false)} />
      ) : (
        <p className={`text-sm ${currentTheme.text} opacity-60 line-clamp-2 leading-relaxed`}>{note.content}</p>
      )}
    </div>
  );
});

// ============================================
// VOICE PLAYER
// ============================================
const VoicePlayer = memo(function VoicePlayer({ note, isPlaying, onPlay, audioRef, onEnded }: { note: Note; isPlaying: boolean; onPlay: (e: React.MouseEvent) => void; audioRef: React.RefObject<HTMLAudioElement | null>; onEnded: () => void }) {
  const audioUrl = useMemo(() => note.audioBlob ? URL.createObjectURL(note.audioBlob) : '', [note.audioBlob]);
  useEffect(() => { return () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }; }, [audioUrl]);
  const duration = note.audioDuration ? formatDuration(note.audioDuration) : '00:00';

  return (
    <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-2.5 flex items-center gap-2.5 border border-gray-200/50">
      {audioUrl && <audio ref={audioRef} src={audioUrl} onEnded={onEnded} preload="metadata" />}
      <button onClick={onPlay} className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FFB347] to-[#FFA500] flex items-center justify-center text-white shrink-0 shadow-md btn-bounce shadow-orange-500/30">
        {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>
      <div className="flex-1 flex items-center gap-[3px] h-5">
        {[3, 5, 4, 7, 6, 4, 8, 5, 3, 6, 4, 5, 7, 3, 5, 4, 6, 8, 4, 3].map((h, i) => (
          <div key={i} className="flex-1 bg-gradient-to-t from-[#2D2B52] to-[#4A4A7A] rounded-full origin-bottom" style={{ height: `${h * 10}%`, animation: isPlaying ? `waveMove 0.4s ease-in-out infinite ${i * 0.05}s` : 'none', opacity: isPlaying ? 0.8 : 0.4 }} />
        ))}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <Volume2 size={10} className="text-[#2D2B52] opacity-40" />
        <span className="text-[10px] font-bold text-[#2D2B52] opacity-60">{duration}</span>
      </div>
    </div>
  );
});

// ============================================
// VOICE RECORD BUTTON
// ============================================
function VoiceRecordButton() {
  const [isRecording, setIsRecording] = useState(false);
  const [showNameDialog, setShowNameDialog] = useState(false);
  const [voiceTitle, setVoiceTitle] = useState('');
  const [recorder] = useState(() => new AudioRecorder());
  const [duration, setDuration] = useState(0);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const { createNote, activeSection, theme } = useNotesStore();
  const currentTheme = themes[theme];

  const handleClick = async () => {
    if (isRecording) {
      const blob = await recorder.stop();
      if (blob) {
        setPendingBlob(blob);
        setVoiceTitle(`Voice Note ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`);
        setShowNameDialog(true);
      }
      setIsRecording(false);
      setDuration(0);
      setWaveformData([]);
    } else {
      try {
        await recorder.start((state) => { setDuration(state.duration); setWaveformData(state.waveformData); });
        setIsRecording(true);
      } catch { toast.error('Microphone access denied'); }
    }
  };

  const handleSaveVoice = async () => {
    if (pendingBlob) {
      await createNote({
        title: voiceTitle.trim() || `Voice Note ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`,
        content: '',
        type: 'voice',
        audioBlob: pendingBlob,
        audioDuration: duration,
        section: activeSection as Note['section'],
      });
      toast.success('Voice note saved');
    }
    setShowNameDialog(false);
    setPendingBlob(null);
    setVoiceTitle('');
  };

  return (
    <>
      <button onClick={handleClick} className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg btn-bounce bg-gradient-to-br ${isRecording ? 'from-red-500 to-red-600 shadow-red-500/40' : 'from-[#FFB347] to-[#FFA500] shadow-orange-500/40'}`}>
        {isRecording ? (
          <div className="flex items-center gap-[2px] h-5">
            {waveformData.slice(0, 5).map((h, i) => <div key={i} className="w-[3px] bg-white rounded-full" style={{ height: Math.max(6, h * 5) }} />)}
          </div>
        ) : (
          <Mic className={currentTheme.text} size={20} />
        )}
      </button>
      {showNameDialog && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 modal-overlay" onClick={() => setShowNameDialog(false)}>
          <div className={`${currentTheme.card} rounded-3xl p-5 w-full max-w-xs shadow-2xl modal-content`} onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FFB347] to-[#FFA500] flex items-center justify-center"><Mic className="text-white" size={20} /></div>
              <div>
                <h3 className={`${currentTheme.text} font-bold text-lg`}>Voice Note</h3>
                <p className="text-xs text-gray-400">Give it a name</p>
              </div>
            </div>
            <Input value={voiceTitle} onChange={(e) => setVoiceTitle(e.target.value)} placeholder="Enter title..." className="mb-4 h-12" autoFocus />
            <div className="flex gap-2">
              <button onClick={() => setShowNameDialog(false)} className={`flex-1 py-3 rounded-xl font-medium ${currentTheme.text} bg-gray-100 btn-bounce`}>Cancel</button>
              <button onClick={handleSaveVoice} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#3D3B5C] to-[#4A4878] text-white font-medium btn-bounce shadow-lg">Save</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ============================================
// ADD NOTE BUTTON - Uses Unified Composer
// ============================================
function AddNoteButton() {
  const { openComposer, activeSection, theme } = useNotesStore();
  const currentTheme = themes[theme];

  const handleClick = () => {
    openComposer('create', activeSection as Note['section']);
  };

  return (
    <motion.button 
      onClick={handleClick} 
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="w-14 h-14 bg-gradient-to-br from-[#3D3B5C] to-[#4A4878] rounded-full flex items-center justify-center shadow-xl shadow-indigo-500/40"
      style={{ animation: 'float 2s ease-in-out infinite' }}
    >
      <Plus className="text-white" size={26} />
    </motion.button>
  );
}

// ============================================
// UPLOADS FAB
// ============================================
function UploadsFAB() {
  const { loadNotes } = useNotesStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.mp3', '.wav', '.ogg', '.flac', '.aac', '.m4a', '.mp4', '.webm', '.mov', '.mkv', '.avi']);
  const ALLOWED_MIME_PREFIXES = ['application/pdf', 'text/plain', 'audio/', 'video/'];

  const isFileAllowed = (file: File): boolean => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    const mimeOk = ALLOWED_MIME_PREFIXES.some(prefix => file.type.startsWith(prefix));
    const extOk = ALLOWED_EXTENSIONS.has(ext);
    return mimeOk || extOk;
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    for (const file of Array.from(files)) {
      if (!isFileAllowed(file)) {
        toast.error(`❌ "${file.name}" is not allowed. Only PDF, TXT, Audio, and Video files are supported.`);
        continue;
      }
      try {
        await createUploadedFileNote(file, 'manual-upload');
        toast.success(`Imported: ${file.name}`);
        hapticSuccess();
      } catch (error) {
        console.error('Failed to upload file:', error);
        toast.error(`Failed to import: ${file.name}`);
      }
    }
    
    // Refresh the uploads list immediately
    await loadNotes('uploads');
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <>
      <motion.button 
        onClick={handleClick} 
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center shadow-xl shadow-purple-500/40"
      >
        <FilePlus className="text-white" size={26} />
      </motion.button>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.txt,audio/*,video/*"
        onChange={handleFileUpload}
        className="hidden"
      />
    </>
  );
}

// ============================================
// SETTINGS CONTENT
// ============================================
const SettingsContent = memo(function SettingsContent() {
  const { theme, setTheme, notes, showWidgetMode, setWidgetMode } = useNotesStore();
  const [lastSync, setLastSync] = useState<string | null>(null);
  const currentTheme = themes[theme];

  useEffect(() => {
    const syncTime = localStorage.getItem('gravity-notes-last-sync');
    if (syncTime) setLastSync(new Date(parseInt(syncTime)).toLocaleString());
  }, []);

  const handleExportTxt = async () => {
    const { exportNotesAsTxt } = await import('@/lib/db-notes');
    const content = await exportNotesAsTxt();
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gravity-notes-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    localStorage.setItem('gravity-notes-last-sync', Date.now().toString());
    setLastSync(new Date().toLocaleString());
    toast.success('Notes exported');
  };

  const handleImportFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.md';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const text = await file.text();
        const { importNotesFromTxt } = await import('@/lib/db-notes');
        await importNotesFromTxt(text, file.name);
        localStorage.setItem('gravity-notes-last-sync', Date.now().toString());
        setLastSync(new Date().toLocaleString());
        toast.success('File imported');
      }
    };
    input.click();
  };

  const themeOptions: { id: ThemeType; label: string; icon: React.ReactNode; bg: string }[] = [
    { id: 'light', label: 'Light', icon: <Sun size={14} />, bg: 'bg-white border border-gray-200' },
    { id: 'dark', label: 'Dark', icon: <Moon size={14} />, bg: 'bg-gray-800' },
    { id: 'sepia', label: 'Sepia', icon: <FileText size={14} />, bg: 'bg-[#f5ead8]' },
    { id: 'ocean', label: 'Ocean', icon: <Droplet size={14} />, bg: 'bg-[#d0e8f0]' },
    { id: 'forest', label: 'Forest', icon: <Leaf size={14} />, bg: 'bg-[#d8e8dc]' },
    { id: 'sunset', label: 'Sunset', icon: <Flame size={14} />, bg: 'bg-[#ffe0e0]' },
    { id: 'lavender', label: 'Lavender', icon: <Star size={14} />, bg: 'bg-[#e8daef]' },
    { id: 'mint', label: 'Mint', icon: <Zap size={14} />, bg: 'bg-[#d5f5e3]' },
    { id: 'rose', label: 'Rose', icon: <Heart size={14} />, bg: 'bg-[#fadbd8]' },
    { id: 'midnight', label: 'Night', icon: <Moon size={14} />, bg: 'bg-[#2c3e50]' },
  ];

  return (
    <div className="space-y-5 mt-2">
      {/* Widget Mode Toggle */}
      <div>
        <h3 className={`text-xs font-bold ${currentTheme.text} opacity-50 mb-3 flex items-center gap-1.5 uppercase tracking-wide`}><Sparkles size={12} /> Widget Mode</h3>
        <button 
          onClick={() => setWidgetMode(!showWidgetMode)} 
          className={`
            w-full flex items-center gap-3 p-4 rounded-2xl btn-bounce border border-black/5
            ${showWidgetMode 
              ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-purple-300/30' 
              : 'hover:bg-black/5'
            }
          `}
        >
          <div 
            className={`
              w-10 h-10 rounded-xl flex items-center justify-center
              ${showWidgetMode 
                ? 'bg-gradient-to-br from-purple-500 to-pink-500' 
                : 'bg-gradient-to-br from-gray-100 to-gray-200'
              }
            `}
          >
            <Sparkles size={18} className={showWidgetMode ? 'text-white' : 'text-gray-500'} />
          </div>
          <div className="flex-1">
            <span className={`text-sm font-medium ${currentTheme.text}`}>Show Widget View</span>
            <p className={`text-[10px] ${currentTheme.text} opacity-50`}>Minimal home screen widget experience</p>
          </div>
          <div 
            className={`
              w-12 h-7 rounded-full p-1 transition-colors duration-200
              ${showWidgetMode ? 'bg-purple-500' : 'bg-gray-200'}
            `}
          >
            <div 
              className={`
                w-5 h-5 rounded-full bg-white shadow transition-transform duration-200
                ${showWidgetMode ? 'translate-x-5' : 'translate-x-0'}
              `} 
            />
          </div>
        </button>
      </div>
      
      <div>
        <h3 className={`text-xs font-bold ${currentTheme.text} opacity-50 mb-3 flex items-center gap-1.5 uppercase tracking-wide`}><Palette size={12} /> Themes</h3>
        <div className="grid grid-cols-5 gap-1.5">
          {themeOptions.map((t) => (
            <button key={t.id} onClick={() => setTheme(t.id)} className={`p-2.5 rounded-xl flex flex-col items-center gap-1 btn-bounce ${t.bg} ${theme === t.id ? 'ring-2 ring-offset-1 shadow-md' : 'hover:scale-105'}`} style={{ ringColor: themes[theme].accent }}>
              <div className={t.id === 'dark' || t.id === 'midnight' ? 'text-white' : 'text-gray-600'}>{t.icon}</div>
              <span className={`text-[8px] font-bold ${t.id === 'dark' || t.id === 'midnight' ? 'text-white' : 'text-gray-500'}`}>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={`w-full h-[1px] bg-gradient-to-r from-transparent via-current to-transparent ${currentTheme.text} opacity-10`} />
      <div>
        <h3 className={`text-xs font-bold ${currentTheme.text} opacity-50 mb-3 flex items-center gap-1.5 uppercase tracking-wide`}><Cloud size={12} /> Storage</h3>
        <div className={`p-4 rounded-2xl mb-3 bg-gradient-to-r ${theme === 'dark' || theme === 'midnight' ? 'from-gray-700/30 to-gray-600/30' : 'from-gray-50 to-gray-100'} border border-black/5`}>
          <div className="flex justify-between items-center">
            <span className={`text-sm ${currentTheme.text} font-medium`}>Notes saved locally</span>
            <span className={`font-bold text-lg ${currentTheme.text}`}>{notes.length}</span>
          </div>
        </div>
        <div className="space-y-2">
          <button onClick={handleExportTxt} className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-black/5 btn-bounce border border-black/5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center"><Download size={18} className="text-green-600" /></div>
            <span className={`text-sm font-medium ${currentTheme.text}`}>Export as TXT</span>
            <ChevronRight size={14} className="text-gray-300 ml-auto" />
          </button>
          <button onClick={handleImportFile} className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-black/5 btn-bounce border border-black/5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center"><Upload size={18} className="text-blue-600" /></div>
            <span className={`text-sm font-medium ${currentTheme.text}`}>Import File</span>
            <ChevronRight size={14} className="text-gray-300 ml-auto" />
          </button>
        </div>
        {lastSync && <p className="text-[10px] text-gray-400 text-center mt-3">Last export: {lastSync}</p>}
      </div>
      <div className={`w-full h-[1px] bg-gradient-to-r from-transparent via-current to-transparent ${currentTheme.text} opacity-10`} />
      <div className={`p-4 rounded-2xl bg-gradient-to-r ${theme === 'dark' || theme === 'midnight' ? 'from-gray-700/20 to-gray-600/20' : 'from-gray-50 to-gray-100'} border border-black/5`}>
        <p className={`text-xs ${currentTheme.text} opacity-60 text-center`}>💡 <strong>Tip:</strong> Long press on a note to select multiple notes for batch deletion</p>
      </div>
      <div className={`p-4 rounded-2xl bg-gradient-to-r ${theme === 'dark' || theme === 'midnight' ? 'from-gray-700/20 to-gray-600/20' : 'from-gray-50 to-gray-100'} border border-black/5`}>
        <div className="flex items-center justify-center gap-2 mb-1">
          <Sparkles size={14} style={{ color: themes[theme].accent }} />
          <span className={`font-bold ${currentTheme.text}`}>Gravity Notes</span>
        </div>
        <p className={`text-[10px] ${currentTheme.text} opacity-40 text-center`}>All data stored locally on device • Works offline</p>
      </div>
    </div>
  );
});
// Force recompile: 1774159958
