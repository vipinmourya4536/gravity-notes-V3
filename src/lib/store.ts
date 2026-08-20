import { create } from 'zustand';
import { Note, IdeaCategory, IdeaCardColor, ChecklistItem, JournalEntry, ProjectTask, ProgressMode } from '@/lib/db-notes-index';
import * as db from '@/lib/db-notes-index';
import { hapticThemeChange, hapticDelete } from '@/lib/haptics';

export type ThemeType = 'light' | 'dark' | 'sepia' | 'ocean' | 'forest' | 'sunset' | 'lavender' | 'mint' | 'rose' | 'midnight';

// Theme is always 'light' on initial render to prevent hydration mismatch
// The actual saved theme is loaded in the main component via useEffect

// Unified composer mode
export type ComposerMode = 'create' | 'edit' | 'view' | null;

// Storage event key for cross-tab sync
const STORAGE_SYNC_KEY = 'gravity-notes-sync';
const SYNC_EVENT = 'gravity-notes-data-changed';

interface NotesState {
  notes: Note[];
  selectedNote: Note | null;
  activeSection: Note['section'] | 'settings';
  isLoading: boolean;
  datesWithNotes: Set<string>;
  selectedDate: Date | null;
  theme: ThemeType;
  editingNote: Note | null;
  selectedNotes: string[];
  isMultiSelectMode: boolean;
  // Search state
  searchQuery: string;
  isSearching: boolean;
  // Widget mode
  showWidgetMode: boolean;
  // Unified composer state
  composerMode: ComposerMode;
  composerItem: Note | null;
  // Journal viewer state
  viewingJournal: Note | null;
  isJournalViewerOpen: boolean;
  // PIN modal state
  pinModalJournal: Note | null;
  isPinModalOpen: boolean;
  // Sync version for cross-tab consistency
  syncVersion: number;
  
  // Actions
  loadNotes: (section?: Note['section']) => Promise<void>;
  loadDatesWithNotes: () => Promise<void>;
  createNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Note>;
  updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  selectNote: (note: Note | null) => void;
  setActiveSection: (section: Note['section'] | 'settings') => void;
  setSelectedDate: (date: Date | null) => void;
  loadNotesByDate: (date: Date) => Promise<void>;
  setTheme: (theme: ThemeType) => void;
  setEditingNote: (note: Note | null) => void;
  openNoteEditor: (note: Note) => void;
  toggleNoteSelection: (id: string) => void;
  toggleNoteSelectionOnly: (id: string) => void;
  selectAllNotes: () => void;
  enterMultiSelectMode: () => void;
  clearMultiSelect: () => void;
  // Search actions
  setSearchQuery: (query: string) => void;
  searchNotes: (query: string) => Promise<void>;
  clearSearch: () => void;
  // Widget actions
  setWidgetMode: (show: boolean) => void;
  // Unified composer actions
  openComposer: (mode: 'create', section: Note['section']) => void;
  openViewer: (note: Note) => void;
  openEditor: (note: Note) => void;
  closeComposer: () => void;
  // Journal actions
  openJournalViewer: (journal: Note) => void;
  closeJournalViewer: () => void;
  addJournalEntry: (journalId: string, entry: Omit<JournalEntry, 'id' | 'createdAt'>) => Promise<void>;
  deleteJournalEntry: (journalId: string, entryId: string) => Promise<void>;
  // PIN actions
  openPinModal: (journal: Note) => void;
  closePinModal: () => void;
  verifyPin: (pin: string) => boolean;
  // Project actions
  addProjectTask: (projectId: string, task: Omit<ProjectTask, 'id'>) => Promise<void>;
  toggleProjectTask: (projectId: string, taskId: string) => Promise<void>;
  deleteProjectTask: (projectId: string, taskId: string) => Promise<void>;
  updateProjectProgress: (projectId: string, progress: number) => Promise<void>;
  setProjectProgressMode: (projectId: string, mode: ProgressMode) => Promise<void>;
  calculateAutoProgress: (tasks: ProjectTask[]) => number;
  // Cross-tab sync
  broadcastChange: () => void;
  listenForChanges: () => () => void;
}

// Helper to broadcast changes to other tabs
const broadcastDataChange = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_SYNC_KEY, JSON.stringify({
      event: SYNC_EVENT,
      timestamp: Date.now(),
      version: Math.random().toString(36).substring(7),
    }));
    // Remove it immediately so we can detect future changes
    setTimeout(() => localStorage.removeItem(STORAGE_SYNC_KEY), 100);
  }
};

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  selectedNote: null,
  activeSection: 'notes',
  isLoading: true,
  datesWithNotes: new Set(),
  selectedDate: null,
  theme: 'light', // Always start with 'light' to prevent hydration mismatch
  editingNote: null,
  selectedNotes: [],
  isMultiSelectMode: false,
  searchQuery: '',
  isSearching: false,
  showWidgetMode: false,
  composerMode: null,
  composerItem: null,
  viewingJournal: null,
  isJournalViewerOpen: false,
  pinModalJournal: null,
  isPinModalOpen: false,
  syncVersion: 0,

  // Broadcast change to other tabs
  broadcastChange: () => {
    broadcastDataChange();
  },

  // Listen for changes from other tabs
  listenForChanges: () => {
    if (typeof window === 'undefined') return () => {};
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_SYNC_KEY && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          if (data.event === SYNC_EVENT) {
            const { activeSection } = get();
            // Reload data from IndexedDB
            if (activeSection !== 'settings') {
              get().loadNotes(activeSection as Note['section']);
            }
            get().loadDatesWithNotes();
            set({ syncVersion: get().syncVersion + 1 });
          }
        } catch {
          // Ignore parse errors
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  },

  loadNotes: async (section) => {
    const { notes } = get();
    // Only show full loading spinner if we don't have notes to prevent flashing
    set({ isLoading: notes.length === 0, searchQuery: '', isSearching: false });
    try {
      const dbNotes = section 
        ? await db.getNotesBySection(section)
        : await db.getAllNotes();
      set({ notes: dbNotes.sort((a, b) => b.createdAt - a.createdAt) });
    } catch (error) {
      console.error('Failed to load notes:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  loadDatesWithNotes: async () => {
    try {
      const dates = await db.getDatesWithNotes();
      set({ datesWithNotes: dates });
    } catch (error) {
      console.error('Failed to load dates with notes:', error);
    }
  },

  createNote: async (noteData) => {
    const note = await db.createNote(noteData);
    const { activeSection, searchQuery } = get();
    
    // Broadcast change to other tabs
    broadcastDataChange();
    
    if (searchQuery) {
      await get().searchNotes(searchQuery);
    } else if (activeSection !== 'settings') {
      await get().loadNotes(activeSection as Note['section']);
    }
    
    await get().loadDatesWithNotes();
    
    return note;
  },

  updateNote: async (id, updates) => {
    await db.updateNote(id, updates);
    const { activeSection, editingNote, searchQuery, composerItem, viewingJournal } = get();
    
    // Broadcast change to other tabs
    broadcastDataChange();
    
    if (searchQuery) {
      await get().searchNotes(searchQuery);
    } else if (activeSection !== 'settings') {
      await get().loadNotes(activeSection as Note['section']);
    }
    
    if (editingNote?.id === id) {
      const updated = await db.getNote(id);
      set({ editingNote: updated || null });
    }

    if (composerItem?.id === id) {
      const updated = await db.getNote(id);
      set({ composerItem: updated || null });
    }
    
    if (viewingJournal?.id === id) {
      const updated = await db.getNote(id);
      set({ viewingJournal: updated || null });
    }
    
    await get().loadDatesWithNotes();
  },

  deleteNote: async (id) => {
    hapticDelete();
    await db.deleteNote(id);
    const { activeSection, editingNote, selectedNotes, searchQuery, composerItem, viewingJournal } = get();
    
    // Broadcast change to other tabs
    broadcastDataChange();
    
    if (editingNote?.id === id) {
      set({ editingNote: null });
    }
    
    if (composerItem?.id === id) {
      set({ composerMode: null, composerItem: null });
    }
    
    if (viewingJournal?.id === id) {
      set({ viewingJournal: null, isJournalViewerOpen: false });
    }
    
    if (selectedNotes.includes(id)) {
      set({ selectedNotes: selectedNotes.filter(nid => nid !== id) });
    }
    
    if (searchQuery) {
      await get().searchNotes(searchQuery);
    } else if (activeSection !== 'settings') {
      await get().loadNotes(activeSection as Note['section']);
    }
    
    await get().loadDatesWithNotes();
  },

  selectNote: (note) => {
    set({ selectedNote: note });
  },

  setActiveSection: (section) => {
    set({ 
      activeSection: section, 
      selectedNote: null, 
      selectedDate: null, 
      editingNote: null, 
      isMultiSelectMode: false, 
      selectedNotes: [],
      searchQuery: '',
      isSearching: false,
      showWidgetMode: false,
      composerMode: null,
      composerItem: null,
      viewingJournal: null,
      isJournalViewerOpen: false,
    });
    if (section !== 'settings') {
      get().loadNotes(section as Note['section']);
    }
  },

  setSelectedDate: (date) => {
    set({ selectedDate: date });
  },

  loadNotesByDate: async (date) => {
    set({ isLoading: true });
    try {
      const notes = await db.getNotesByDate(date);
      set({ notes, selectedDate: date });
    } catch (error) {
      console.error('Failed to load notes by date:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setTheme: (theme) => {
    hapticThemeChange();
    set({ theme });
    if (typeof window !== 'undefined') {
      localStorage.setItem('gravity-notes-theme', theme);
    }
  },

  setEditingNote: (note) => {
    set({ editingNote: note });
  },

  openNoteEditor: (note) => {
    set({ editingNote: note, isMultiSelectMode: false, selectedNotes: [], composerMode: 'view', composerItem: note });
  },

  toggleNoteSelection: (id) => {
    const { selectedNotes, isMultiSelectMode } = get();
    
    if (!isMultiSelectMode) {
      set({ isMultiSelectMode: true, selectedNotes: [id] });
    } else {
      if (selectedNotes.includes(id)) {
        const newSelected = selectedNotes.filter(nid => nid !== id);
        if (newSelected.length === 0) {
          set({ isMultiSelectMode: false, selectedNotes: [] });
        } else {
          set({ selectedNotes: newSelected });
        }
      } else {
        set({ selectedNotes: [...selectedNotes, id] });
      }
    }
  },

  toggleNoteSelectionOnly: (id) => {
    const { selectedNotes } = get();
    if (selectedNotes.includes(id)) {
      set({ selectedNotes: selectedNotes.filter(nid => nid !== id) });
    } else {
      set({ selectedNotes: [...selectedNotes, id] });
    }
  },

  selectAllNotes: () => {
    const { notes, selectedNotes } = get();
    const allIds = notes.map(n => n.id);
    
    if (selectedNotes.length === allIds.length) {
      set({ selectedNotes: [], isMultiSelectMode: false });
    } else {
      set({ selectedNotes: allIds, isMultiSelectMode: true });
    }
  },

  enterMultiSelectMode: () => {
    set({ isMultiSelectMode: true, selectedNotes: [] });
  },

  clearMultiSelect: () => {
    set({ isMultiSelectMode: false, selectedNotes: [] });
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
  },

  searchNotes: async (query) => {
    const { activeSection } = get();
    // Don't set isLoading: true to prevent UI flashing
    set({ isSearching: true, searchQuery: query });
    
    try {
      const notes = await db.searchNotes(query, activeSection !== 'settings' ? activeSection as Note['section'] : undefined);
      set({ notes });
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      // Keep isSearching true until cleared by clearSearch
      set({ isLoading: false });
    }
  },

  clearSearch: () => {
    const { activeSection } = get();
    set({ searchQuery: '', isSearching: false });
    if (activeSection !== 'settings') {
      get().loadNotes(activeSection as Note['section']);
    }
  },

  setWidgetMode: (show) => {
    set({ showWidgetMode: show });
    if (typeof window !== 'undefined') {
      localStorage.setItem('gravity-notes-widget-mode', show.toString());
    }
  },

  // Unified composer actions
  openComposer: (mode, section) => {
    set({ 
      composerMode: mode, 
      composerItem: null,
      activeSection: section,
      editingNote: null
    });
  },

  openViewer: (note) => {
    set({ 
      composerMode: 'view', 
      composerItem: note,
      editingNote: note
    });
  },

  openEditor: (note) => {
    set({ 
      composerMode: 'edit', 
      composerItem: note,
      editingNote: note
    });
  },

  closeComposer: () => {
    set({ 
      composerMode: null, 
      composerItem: null,
      editingNote: null
    });
  },

  // Journal actions
  openJournalViewer: (journal) => {
    set({ 
      viewingJournal: journal, 
      isJournalViewerOpen: true 
    });
  },

  closeJournalViewer: () => {
    set({ 
      viewingJournal: null, 
      isJournalViewerOpen: false 
    });
  },

  addJournalEntry: async (journalId, entry) => {
    const journal = await db.getNote(journalId);
    if (!journal) return;
    
    const newEntry: JournalEntry = {
      id: crypto.randomUUID(),
      content: entry.content,
      mood: entry.mood,
      createdAt: Date.now(),
    };
    
    const entries = journal.entries || [];
    const updatedEntries = [newEntry, ...entries];
    
    await get().updateNote(journalId, {
      entries: updatedEntries,
      entryCount: updatedEntries.length,
      lastEntryDate: Date.now(),
      journalState: journal.journalState === 'empty' ? 'active' : journal.journalState,
    });
    
    // Update viewing journal if it's the same
    const { viewingJournal } = get();
    if (viewingJournal?.id === journalId) {
      const updated = await db.getNote(journalId);
      set({ viewingJournal: updated || null });
    }
  },

  deleteJournalEntry: async (journalId, entryId) => {
    const journal = await db.getNote(journalId);
    if (!journal || !journal.entries) return;
    
    const updatedEntries = journal.entries.filter(e => e.id !== entryId);
    
    await get().updateNote(journalId, {
      entries: updatedEntries,
      entryCount: updatedEntries.length,
    });
    
    // Update viewing journal if it's the same
    const { viewingJournal } = get();
    if (viewingJournal?.id === journalId) {
      const updated = await db.getNote(journalId);
      set({ viewingJournal: updated || null });
    }
  },

  // PIN actions
  openPinModal: (journal) => {
    set({ 
      pinModalJournal: journal, 
      isPinModalOpen: true 
    });
  },

  closePinModal: () => {
    set({ 
      pinModalJournal: null, 
      isPinModalOpen: false 
    });
  },

  verifyPin: (pin) => {
    const { pinModalJournal } = get();
    if (!pinModalJournal) return false;
    return pinModalJournal.pin === pin;
  },

  // Project actions
  addProjectTask: async (projectId, task) => {
    const project = await db.getNote(projectId);
    if (!project) return;
    
    const newTask: ProjectTask = {
      id: crypto.randomUUID(),
      text: task.text,
      completed: task.completed,
    };
    
    const tasks = project.tasks || [];
    const updatedTasks = [...tasks, newTask];
    
    // Calculate auto progress if in auto mode
    const progressMode = project.progressMode || 'auto';
    const progress = progressMode === 'auto' 
      ? get().calculateAutoProgress(updatedTasks)
      : project.projectProgress || 0;
    
    await get().updateNote(projectId, {
      tasks: updatedTasks,
      projectProgress: progress,
    });
  },

  toggleProjectTask: async (projectId, taskId) => {
    const project = await db.getNote(projectId);
    if (!project || !project.tasks) return;
    
    const updatedTasks = project.tasks.map(t => 
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    
    // Calculate auto progress if in auto mode
    const progressMode = project.progressMode || 'auto';
    const progress = progressMode === 'auto' 
      ? get().calculateAutoProgress(updatedTasks)
      : project.projectProgress || 0;
    
    await get().updateNote(projectId, {
      tasks: updatedTasks,
      projectProgress: progress,
    });
  },

  deleteProjectTask: async (projectId, taskId) => {
    const project = await db.getNote(projectId);
    if (!project || !project.tasks) return;
    
    const updatedTasks = project.tasks.filter(t => t.id !== taskId);
    
    // Calculate auto progress if in auto mode
    const progressMode = project.progressMode || 'auto';
    const progress = progressMode === 'auto' 
      ? get().calculateAutoProgress(updatedTasks)
      : project.projectProgress || 0;
    
    await get().updateNote(projectId, {
      tasks: updatedTasks,
      projectProgress: progress,
    });
  },

  updateProjectProgress: async (projectId, progress) => {
    await get().updateNote(projectId, {
      projectProgress: Math.min(100, Math.max(0, progress)),
    });
  },

  setProjectProgressMode: async (projectId, mode) => {
    const project = await db.getNote(projectId);
    if (!project) return;
    
    // If switching to auto mode, calculate progress from tasks
    const progress = mode === 'auto' && project.tasks
      ? get().calculateAutoProgress(project.tasks)
      : project.projectProgress || 0;
    
    await get().updateNote(projectId, {
      progressMode: mode,
      projectProgress: progress,
    });
  },

  calculateAutoProgress: (tasks) => {
    if (!tasks || tasks.length === 0) return 0;
    const completed = tasks.filter(t => t.completed).length;
    return Math.round((completed / tasks.length) * 100);
  },
}));
