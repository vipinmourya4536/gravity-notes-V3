// Re-export everything from db-notes to force Turbopack cache refresh
// Updated: force rebuild v3
export * from './db-notes';
export { initializeSampleData as initializeSampleIdeas } from './db-notes';
export { 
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
  // New idea system exports
  ideaCategories,
  type IdeaCategory,
  type ChecklistItem,
  // Journal & Project exports
  type JournalEntry,
  type ProjectTask,
  type ProgressMode,
  moodOptions,
} from './db-notes';
