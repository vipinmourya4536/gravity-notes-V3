// IndexedDB storage layer for Gravity Notes
import { openDB, DBSchema, IDBPDatabase } from 'idb';

// Idea category types with icons
export type IdeaCategory = 
  | 'idea'      // 💡 General idea
  | 'question'  // ❓ Question to explore
  | 'personal'  // 🏡 Personal/life
  | 'design'    // 🎨 Design/creative
  | 'thought'   // 🧠 Random thought
  | 'project';  // 🚀 Project idea

// Idea category configuration
export const ideaCategories: Record<IdeaCategory, { 
  icon: string; 
  label: string; 
  color: string; 
  bg: string;
}> = {
  idea: { icon: '💡', label: 'Idea', color: 'text-amber-600', bg: 'bg-amber-50' },
  question: { icon: '❓', label: 'Question', color: 'text-blue-600', bg: 'bg-blue-50' },
  personal: { icon: '🏡', label: 'Personal', color: 'text-green-600', bg: 'bg-green-50' },
  design: { icon: '🎨', label: 'Design', color: 'text-purple-600', bg: 'bg-purple-50' },
  thought: { icon: '🧠', label: 'Thought', color: 'text-pink-600', bg: 'bg-pink-50' },
  project: { icon: '🚀', label: 'Project', color: 'text-indigo-600', bg: 'bg-indigo-50' },
};

// Idea card types
export type IdeaCardType = 'text' | 'visual' | 'list' | 'question' | 'checklist';

// Checklist item structure
export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

// Journal entry structure
export interface JournalEntry {
  id: string;
  content: string;
  mood: string; // emoji
  createdAt: number;
}

// Project task structure
export interface ProjectTask {
  id: string;
  text: string;
  completed: boolean;
}

// Progress mode for projects
export type ProgressMode = 'manual' | 'auto';

// Mood options for journal entries
export const moodOptions = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😌', label: 'Calm' },
  { emoji: '🤔', label: 'Thoughtful' },
  { emoji: '😢', label: 'Sad' },
  { emoji: '😤', label: 'Frustrated' },
  { emoji: '🥳', label: 'Excited' },
  { emoji: '😴', label: 'Tired' },
  { emoji: '🥰', label: 'Grateful' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '💪', label: 'Motivated' },
];

// Pastel color palette for idea cards
export type IdeaCardColor = 
  | 'yellow'    // #FFF9E6 - Soft yellow
  | 'peach'     // #FFE8D6 - Soft peach
  | 'white'     // #FFFFFF - Clean white
  | 'blue'      // #E6F7FF - Light blue
  | 'green'     // #E6F7E6 - Light green
  | 'pink'      // #FFE6E6 - Soft pink
  | 'lavender'; // #F6E6FF - Light purple

// Journal cover styles - each creates a unique book-like appearance
export type JournalCoverStyle = 
  | 'cloth'      // Cloth-bound book with texture
  | 'leather'    // Leather diary with rich tones
  | 'hardcover'  // Hardcover notebook
  | 'minimal'    // Minimalist paper journal
  | 'travel'     // Travel log with adventure feel
  | 'creative'   // Creative logbook with artistic touches
  | 'archive'    // Archival journal with classic look
  | 'project';   // Project notebook with structured design

// Journal states
export type JournalState = 
  | 'active'     // Currently in use
  | 'archived'   // Archived/completed
  | 'empty'      // New/empty journal
  | 'longterm'   // Long-running journal
  | 'private'    // Private/personal
  | 'project';   // Project-specific

// Journal icons - varied book-related icons
export type JournalIcon = 
  | 'book-open' 
  | 'book-closed' 
  | 'notebook-strap'
  | 'diary-bookmark'
  | 'journal-pen'
  | 'books-stack'
  | 'archive-book'
  | 'travel-compass'
  | 'grid-notebook'
  | 'book-outline';

// Project status types
export type ProjectStatus = 
  | 'in-progress'   // Currently being worked on
  | 'pending-review' // Waiting for review
  | 'due-soon'      // Due within 3 days
  | 'completed'     // Finished
  | 'archived'      // Archived project
  | 'planning'      // In planning phase
  | 'on-hold';      // Temporarily paused

// Project priority levels
export type ProjectPriority = 
  | 'low'
  | 'medium'
  | 'high'
  | 'urgent';

// Project card colors - soft pastels
export type ProjectCardColor = 
  | 'mint'      // #E8F5E9 - Soft green
  | 'peach'     // #FFF3E0 - Soft orange
  | 'sky'       // #E3F2FD - Soft blue
  | 'lavender'  // #F3E5F5 - Soft purple
  | 'rose'      // #FCE4EC - Soft pink
  | 'cream'     // #FFFDE7 - Soft yellow
  | 'coral'     // #FFEBEE - Soft red
  | 'sage';     // #F1F8E9 - Soft sage green

// Uploaded file types
export type UploadedFileType = 
  | 'pdf'
  | 'docx'
  | 'doc'
  | 'pptx'
  | 'ppt'
  | 'image'
  | 'video'
  | 'audio'
  | 'text'
  | 'other';

// File import source
export type FileImportSource = 
  | 'share-target'
  | 'file-handler'
  | 'manual-upload'
  | 'external';

export interface Note {
  id: string;
  title: string;
  content: string;
  type: 'text' | 'voice' | 'uploaded';
  audioBlob?: Blob | null;
  audioDuration?: number | null;
  section: 'notes' | 'ideas' | 'journal' | 'projects' | 'uploads';
  createdAt: number;
  updatedAt: number;
  fileName?: string;
  // File upload fields
  fileType?: UploadedFileType;
  fileMimeType?: string;
  fileSize?: number;
  fileBlob?: Blob | null;
  fileDataUrl?: string;
  importSource?: FileImportSource;
  importedFrom?: string;
  // Idea-specific fields
  tags?: string[];
  cardType?: IdeaCardType;
  cardColor?: IdeaCardColor;
  icon?: string;
  listItems?: string[];
  imageUrl?: string;
  // New idea fields
  ideaCategory?: IdeaCategory;
  checklistItems?: ChecklistItem[];
  isChecklist?: boolean;
  // Journal-specific fields
  coverStyle?: JournalCoverStyle;
  journalState?: JournalState;
  journalIcon?: JournalIcon;
  entryCount?: number;
  lastEntryDate?: number;
  subtitle?: string;
  accentColor?: string;
  spineColor?: string;
  // NEW: Journal privacy & entries
  isPrivate?: boolean;
  pin?: string; // 4-digit PIN
  entries?: JournalEntry[];
  // Project-specific fields
  projectStatus?: ProjectStatus;
  projectPriority?: ProjectPriority;
  projectProgress?: number; // 0-100 percentage
  projectDueDate?: number; // timestamp
  projectColor?: ProjectCardColor;
  projectCategory?: string;
  // NEW: Project tasks & progress mode
  tasks?: ProjectTask[];
  progressMode?: ProgressMode;
}

// Card color mapping for ideas
export const ideaCardColors: Record<IdeaCardColor, { bg: string; border: string; text: string; tag: string }> = {
  yellow: { 
    bg: 'bg-[#FFF9E6]', 
    border: 'border-[#FFE082]', 
    text: 'text-[#5D4E37]',
    tag: 'bg-[#FFE082] text-[#5D4E37]'
  },
  peach: { 
    bg: 'bg-[#FFE8D6]', 
    border: 'border-[#FFCCB3]', 
    text: 'text-[#5D4037]',
    tag: 'bg-[#FFCCB3] text-[#5D4037]'
  },
  white: { 
    bg: 'bg-white', 
    border: 'border-gray-100', 
    text: 'text-[#1A1A1A]',
    tag: 'bg-gray-100 text-gray-600'
  },
  blue: { 
    bg: 'bg-[#E6F7FF]', 
    border: 'border-[#B3E5FC]', 
    text: 'text-[#0277BD]',
    tag: 'bg-[#B3E5FC] text-[#0277BD]'
  },
  green: { 
    bg: 'bg-[#E6F7E6]', 
    border: 'border-[#C8E6C9]', 
    text: 'text-[#2E7D32]',
    tag: 'bg-[#C8E6C9] text-[#2E7D32]'
  },
  pink: { 
    bg: 'bg-[#FFE6E6]', 
    border: 'border-[#FFCDD2]', 
    text: 'text-[#C62828]',
    tag: 'bg-[#FFCDD2] text-[#C62828]'
  },
  lavender: { 
    bg: 'bg-[#F6E6FF]', 
    border: 'border-[#E1BEE7]', 
    text: 'text-[#6A1B9A]',
    tag: 'bg-[#E1BEE7] text-[#6A1B9A]'
  },
};

// Project card colors - soft pastel backgrounds with accents
export const projectCardColors: Record<ProjectCardColor, { 
  bg: string; 
  accent: string; 
  text: string; 
  border: string;
  chip: string;
}> = {
  mint: { 
    bg: 'bg-[#E8F5E9]', 
    accent: '#4CAF50', 
    text: 'text-[#2E7D32]',
    border: 'border-[#A5D6A7]',
    chip: 'bg-[#C8E6C9] text-[#2E7D32]'
  },
  peach: { 
    bg: 'bg-[#FFF3E0]', 
    accent: '#FF9800', 
    text: 'text-[#E65100]',
    border: 'border-[#FFCC80]',
    chip: 'bg-[#FFE0B2] text-[#E65100]'
  },
  sky: { 
    bg: 'bg-[#E3F2FD]', 
    accent: '#2196F3', 
    text: 'text-[#1565C0]',
    border: 'border-[#90CAF9]',
    chip: 'bg-[#BBDEFB] text-[#1565C0]'
  },
  lavender: { 
    bg: 'bg-[#F3E5F5]', 
    accent: '#9C27B0', 
    text: 'text-[#7B1FA2]',
    border: 'border-[#CE93D8]',
    chip: 'bg-[#E1BEE7] text-[#7B1FA2]'
  },
  rose: { 
    bg: 'bg-[#FCE4EC]', 
    accent: '#E91E63', 
    text: 'text-[#C2185B]',
    border: 'border-[#F48FB1]',
    chip: 'bg-[#F8BBD9] text-[#C2185B]'
  },
  cream: { 
    bg: 'bg-[#FFFDE7]', 
    accent: '#FFC107', 
    text: 'text-[#F57F17]',
    border: 'border-[#FFF59D]',
    chip: 'bg-[#FFF9C4] text-[#F57F17]'
  },
  coral: { 
    bg: 'bg-[#FFEBEE]', 
    accent: '#F44336', 
    text: 'text-[#C62828]',
    border: 'border-[#EF9A9A]',
    chip: 'bg-[#FFCDD2] text-[#C62828]'
  },
  sage: { 
    bg: 'bg-[#F1F8E9]', 
    accent: '#8BC34A', 
    text: 'text-[#558B2F]',
    border: 'border-[#C5E1A5]',
    chip: 'bg-[#DCEDC8] text-[#558B2F]'
  },
};

// Project status styling
export const projectStatusStyles: Record<ProjectStatus, { 
  label: string; 
  color: string; 
  dotColor: string;
}> = {
  'in-progress': { label: 'In Progress', color: 'bg-blue-100 text-blue-700', dotColor: 'bg-blue-500' },
  'pending-review': { label: 'Pending Review', color: 'bg-amber-100 text-amber-700', dotColor: 'bg-amber-500' },
  'due-soon': { label: 'Due Soon', color: 'bg-orange-100 text-orange-700', dotColor: 'bg-orange-500' },
  'completed': { label: 'Completed', color: 'bg-green-100 text-green-700', dotColor: 'bg-green-500' },
  'archived': { label: 'Archived', color: 'bg-gray-100 text-gray-600', dotColor: 'bg-gray-400' },
  'planning': { label: 'Planning', color: 'bg-purple-100 text-purple-700', dotColor: 'bg-purple-500' },
  'on-hold': { label: 'On Hold', color: 'bg-rose-100 text-rose-700', dotColor: 'bg-rose-500' },
};

// Project priority styling
export const projectPriorityStyles: Record<ProjectPriority, { 
  label: string; 
  color: string;
  icon: string;
}> = {
  low: { label: 'Low', color: 'text-gray-500', icon: '○' },
  medium: { label: 'Medium', color: 'text-blue-500', icon: '◐' },
  high: { label: 'High', color: 'text-orange-500', icon: '◑' },
  urgent: { label: 'Urgent', color: 'text-red-500', icon: '●' },
};

// Journal cover styles - each with unique visual personality
export const journalCoverStyles: Record<JournalCoverStyle, {
  bg: string;
  bgGradient: string;
  border: string;
  text: string;
  spine: string;
  texture: string;
  shadow: string;
}> = {
  cloth: {
    bg: 'bg-[#E8D5C4]',
    bgGradient: 'bg-gradient-to-br from-[#E8D5C4] via-[#DCD0C0] to-[#D4C4B0]',
    border: 'border-[#C4A882]',
    text: 'text-[#4A3728]',
    spine: 'bg-[#C4A882]',
    texture: 'bg-[url("data:image/svg+xml,%3Csvg width=\'20\' height=\'20\' viewBox=\'0 0 20 20\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%23C4A882\' fill-opacity=\'0.15\'%3E%3Cpath d=\'M0 0h1v1H0zM2 0h1v1H2zM4 0h1v1H4zM6 0h1v1H6zM8 0h1v1H8zM10 0h1v1h-1z\'/%3E%3C/g%3E%3C/svg%3E")]',
    shadow: 'shadow-[0_4px_12px_rgba(74,55,40,0.15)]',
  },
  leather: {
    bg: 'bg-[#8B4513]',
    bgGradient: 'bg-gradient-to-br from-[#8B4513] via-[#7A3E11] to-[#6B350F]',
    border: 'border-[#5D2E0D]',
    text: 'text-[#F5E6D3]',
    spine: 'bg-[#5D2E0D]',
    texture: 'bg-[url("data:image/svg+xml,%3Csvg width=\'40\' height=\'40\' viewBox=\'0 0 40 40\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M0 0h40v40H0V0zm1 1v38h38V1H1z\' fill=\'%235D2E0D\' fill-opacity=\'0.1\'/%3E%3C/svg%3E")]',
    shadow: 'shadow-[0_4px_16px_rgba(93,46,13,0.3)]',
  },
  hardcover: {
    bg: 'bg-[#2C3E50]',
    bgGradient: 'bg-gradient-to-br from-[#2C3E50] via-[#34495E] to-[#2C3E50]',
    border: 'border-[#1A252F]',
    text: 'text-[#ECF0F1]',
    spine: 'bg-[#1A252F]',
    texture: '',
    shadow: 'shadow-[0_4px_14px_rgba(26,37,47,0.25)]',
  },
  minimal: {
    bg: 'bg-[#FAFAFA]',
    bgGradient: 'bg-gradient-to-br from-[#FAFAFA] to-[#F5F5F5]',
    border: 'border-[#E0E0E0]',
    text: 'text-[#212121]',
    spine: 'bg-[#BDBDBD]',
    texture: '',
    shadow: 'shadow-[0_2px_8px_rgba(0,0,0,0.06)]',
  },
  travel: {
    bg: 'bg-[#D4E6F1]',
    bgGradient: 'bg-gradient-to-br from-[#D4E6F1] via-[#C8DFF0] to-[#B8D4EA]',
    border: 'border-[#7FB3D5]',
    text: 'text-[#1A5276]',
    spine: 'bg-[#7FB3D5]',
    texture: '',
    shadow: 'shadow-[0_4px_12px_rgba(31,97,141,0.15)]',
  },
  creative: {
    bg: 'bg-[#F5EEF8]',
    bgGradient: 'bg-gradient-to-br from-[#F5EEF8] via-[#E8DAEF] to-[#D7BDE2]',
    border: 'border-[#AF7AC5]',
    text: 'text-[#5B2C6F]',
    spine: 'bg-[#AF7AC5]',
    texture: '',
    shadow: 'shadow-[0_4px_12px_rgba(91,44,111,0.15)]',
  },
  archive: {
    bg: 'bg-[#F4ECF0]',
    bgGradient: 'bg-gradient-to-br from-[#F4ECF0] via-[#E8DDE3] to-[#DCD0D8]',
    border: 'border-[#9B8198]',
    text: 'text-[#4A3F4C]',
    spine: 'bg-[#9B8198]',
    texture: '',
    shadow: 'shadow-[0_4px_10px_rgba(74,63,76,0.12)]',
  },
  project: {
    bg: 'bg-[#E8F6F3]',
    bgGradient: 'bg-gradient-to-br from-[#E8F6F3] via-[#D1F2EB] to-[#A3E4D7]',
    border: 'border-[#48C9B0]',
    text: 'text-[#0E6655]',
    spine: 'bg-[#48C9B0]',
    texture: '',
    shadow: 'shadow-[0_4px_12px_rgba(14,102,85,0.12)]',
  },
};

// Sample ideas for demo
const sampleIdeas: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Interactive Story Concept',
    content: 'A branching narrative where choices shape the outcome and character development.',
    type: 'text',
    section: 'ideas',
    tags: ['#idea', '#fiction'],
    cardType: 'text',
    cardColor: 'yellow',
    icon: 'feather',
    ideaCategory: 'idea',
  },
  {
    title: 'Home Studio Layout',
    content: 'Reorganize the creative corner with ambient lighting and acoustic panels.',
    type: 'text',
    section: 'ideas',
    tags: ['#design', '#personal'],
    cardType: 'visual',
    cardColor: 'peach',
    icon: 'home',
    ideaCategory: 'design',
  },
  {
    title: 'Brand Naming Ideas',
    content: 'Brainstorming session for the new product line naming convention.',
    type: 'text',
    section: 'ideas',
    tags: ['#design', '#branding'],
    cardType: 'checklist',
    cardColor: 'white',
    icon: 'lightbulb',
    ideaCategory: 'project',
    isChecklist: true,
    checklistItems: [
      { id: '1', text: 'NovaFlow', completed: false },
      { id: '2', text: 'PrismLink', completed: true },
      { id: '3', text: 'EchoWave', completed: false },
      { id: '4', text: 'ZenithCore', completed: true },
    ],
  },
  {
    title: 'What if users could customize everything?',
    content: 'Exploring the possibility of full dashboard customization for power users.',
    type: 'text',
    section: 'ideas',
    tags: ['#ux', '#research'],
    cardType: 'question',
    cardColor: 'blue',
    icon: 'help-circle',
    ideaCategory: 'question',
  },
  {
    title: 'Morning Routine Optimization',
    content: 'Design a more intentional morning routine that includes meditation, reading, and planning.',
    type: 'text',
    section: 'ideas',
    tags: ['#personal', '#wellness'],
    cardType: 'checklist',
    cardColor: 'green',
    icon: 'sun',
    ideaCategory: 'personal',
    isChecklist: true,
    checklistItems: [
      { id: '1', text: '5 min meditation', completed: true },
      { id: '2', text: 'Read 10 pages', completed: false },
      { id: '3', text: 'Plan the day', completed: true },
    ],
  },
  {
    title: 'Random Thought: Color Psychology',
    content: 'How does color influence decision making in e-commerce checkout flows? Need to research.',
    type: 'text',
    section: 'ideas',
    tags: ['#research', '#ux'],
    cardType: 'text',
    cardColor: 'pink',
    icon: 'brain',
    ideaCategory: 'thought',
  },
];

// Helper to generate sample tasks
const generateSampleTasks = (completed: number, total: number): ProjectTask[] => {
  const taskTexts = [
    'Research and planning',
    'Design mockups',
    'Implementation',
    'Testing',
    'Documentation',
    'Code review',
    'Deploy to staging',
    'User feedback',
    'Bug fixes',
    'Final deployment',
    'Create wireframes',
    'Set up environment',
    'Database schema',
    'API endpoints',
    'Frontend components',
    'Integration tests',
    'Performance optimization',
    'Security audit',
    'User training',
    'Launch preparation',
  ];
  
  return taskTexts.slice(0, total).map((text, i) => ({
    id: `task-${i}`,
    text,
    completed: i < completed,
  }));
};

// Sample projects - each with unique card personality and real tasks
const sampleProjects: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Website Redesign',
    content: 'Complete overhaul of the company website with new branding and improved UX',
    type: 'text',
    section: 'projects',
    projectStatus: 'in-progress',
    projectPriority: 'high',
    projectProgress: 65,
    projectDueDate: Date.now() + 5 * 24 * 60 * 60 * 1000, // 5 days from now
    projectColor: 'sky',
    projectCategory: 'Development',
    tasks: generateSampleTasks(13, 20),
    progressMode: 'auto',
    tags: ['#frontend', '#ux'],
  },
  {
    title: 'Mobile App Launch',
    content: 'Launch the iOS and Android app with core features and initial user onboarding flow',
    type: 'text',
    section: 'projects',
    projectStatus: 'planning',
    projectPriority: 'urgent',
    projectProgress: 22,
    projectDueDate: Date.now() + 14 * 24 * 60 * 60 * 1000, // 14 days from now
    projectColor: 'lavender',
    projectCategory: 'Product',
    tasks: generateSampleTasks(4, 18),
    progressMode: 'auto',
    tags: ['#mobile', '#launch'],
  },
  {
    title: 'Q4 Marketing Campaign',
    content: 'Holiday season marketing campaign across social media and email channels',
    type: 'text',
    section: 'projects',
    projectStatus: 'pending-review',
    projectPriority: 'medium',
    projectProgress: 85,
    projectDueDate: Date.now() + 2 * 24 * 60 * 60 * 1000, // 2 days from now
    projectColor: 'rose',
    projectCategory: 'Marketing',
    tasks: generateSampleTasks(17, 20),
    progressMode: 'auto',
    tags: ['#marketing', '#holiday'],
  },
  {
    title: 'Database Migration',
    content: 'Migrate legacy database to new cloud infrastructure with zero downtime',
    type: 'text',
    section: 'projects',
    projectStatus: 'completed',
    projectPriority: 'high',
    projectProgress: 100,
    projectColor: 'mint',
    projectCategory: 'Infrastructure',
    tasks: generateSampleTasks(10, 10),
    progressMode: 'auto',
    tags: ['#backend', '#cloud'],
  },
  {
    title: 'User Research Study',
    content: 'Conduct user interviews and surveys to inform product roadmap decisions',
    type: 'text',
    section: 'projects',
    projectStatus: 'in-progress',
    projectPriority: 'medium',
    projectProgress: 40,
    projectDueDate: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days from now
    projectColor: 'peach',
    projectCategory: 'Research',
    tasks: generateSampleTasks(8, 20),
    progressMode: 'auto',
    tags: ['#ux', '#research'],
  },
  {
    title: 'API Documentation',
    content: 'Write comprehensive API docs with examples and interactive playground',
    type: 'text',
    section: 'projects',
    projectStatus: 'on-hold',
    projectPriority: 'low',
    projectProgress: 30,
    projectColor: 'sage',
    projectCategory: 'Documentation',
    tasks: generateSampleTasks(6, 20),
    progressMode: 'auto',
    tags: ['#docs', '#api'],
  },
];

// Helper to generate sample journal entries
const generateSampleEntries = (count: number, type: 'daily' | 'travel' | 'creative' | 'work' | 'dream' | 'gratitude' | 'recipe' | 'memory'): JournalEntry[] => {
  const entryTemplates: Record<string, { content: string; mood: string }[]> = {
    daily: [
      { content: 'Started the day with a 10-minute meditation. Feeling centered and ready for the challenges ahead.', mood: '😌' },
      { content: 'Had a great conversation with a colleague today. Sometimes the best insights come from unexpected places.', mood: '😊' },
      { content: 'Feeling a bit overwhelmed with the workload, but taking it one step at a time.', mood: '🤔' },
      { content: 'Took a walk during lunch break. The fresh air really helped clear my mind.', mood: '😌' },
      { content: 'Grateful for the small wins today. Progress is progress, no matter how small.', mood: '🥰' },
    ],
    travel: [
      { content: 'Visited an amazing local café today. The architecture was stunning and the coffee was perfect!', mood: '🥳' },
      { content: 'Got lost in the old town and discovered a hidden gem of a bookstore. Best detour ever!', mood: '😊' },
      { content: 'Sunset at the beach was absolutely breathtaking. Photos do not do it justice.', mood: '🥰' },
      { content: 'Met some wonderful locals who shared stories about the history of this place.', mood: '😊' },
    ],
    creative: [
      { content: 'Experimented with watercolors today. The color blending is so satisfying to watch!', mood: '🥳' },
      { content: 'Had a breakthrough on that design concept I\'ve been stuck on. Sometimes stepping away helps.', mood: '😊' },
      { content: 'Created a series of quick sketches. Not perfect, but that\'s the point of practice.', mood: '😌' },
      { content: 'Found inspiration in an unexpected place today - the patterns in fallen leaves.', mood: '🤔' },
    ],
    work: [
      { content: 'Completed the project milestone ahead of schedule. Team effort paid off!', mood: '💪' },
      { content: 'Interesting meeting today about the new product direction. Lots to think about.', mood: '🤔' },
      { content: 'Finally solved that tricky bug that\'s been haunting me all week.', mood: '🥳' },
      { content: 'Good progress on documentation. Slow but steady work.', mood: '😌' },
    ],
    dream: [
      { content: 'Dreamt about flying over mountains. Woke up feeling incredibly free.', mood: '😌' },
      { content: 'A recurring dream about an old house. Wonder what my subconscious is trying to tell me.', mood: '🤔' },
      { content: 'Vivid colors in tonight\'s dream - deep purples and golds. Very unusual.', mood: '😊' },
      { content: 'Dreamt I could speak a language I don\'t know. Fascinating experience.', mood: '🤔' },
    ],
    gratitude: [
      { content: 'Grateful for the warm cup of coffee this morning and the quiet moment it provided.', mood: '🥰' },
      { content: 'Thankful for supportive friends who listen without judgment.', mood: '😊' },
      { content: 'Appreciating the beautiful weather today - perfect for outdoor activities.', mood: '😌' },
      { content: 'Grateful for good health and the ability to pursue my passions.', mood: '💪' },
    ],
    recipe: [
      { content: 'Tried a new pasta recipe tonight. Added extra garlic and it was delicious!', mood: '😊' },
      { content: 'Perfect sourdough loaf finally achieved! The crust is exactly right.', mood: '🥳' },
      { content: 'Experimented with Thai curry. Need to adjust the spice level next time.', mood: '🤔' },
      { content: 'Grandma\'s cookie recipe turned out perfectly. Brings back so many memories.', mood: '🥰' },
    ],
    memory: [
      { content: 'Found old photos from that amazing road trip. What wonderful memories!', mood: '🥰' },
      { content: 'Celebrated a milestone with family today. Moments like these are precious.', mood: '😊' },
      { content: 'Revisited the place where I had my first job. So much has changed since then.', mood: '🤔' },
      { content: 'Recorded stories from grandparents. These are treasures to keep forever.', mood: '🥰' },
    ],
  };

  const templates = entryTemplates[type] || entryTemplates.daily;
  const entries: JournalEntry[] = [];
  
  for (let i = 0; i < count; i++) {
    const template = templates[i % templates.length];
    const daysAgo = count - i - 1;
    const timestamp = Date.now() - daysAgo * 24 * 60 * 60 * 1000 + (Math.random() * 12 * 60 * 60 * 1000);
    
    entries.push({
      id: `entry-${type}-${i}`,
      content: template.content,
      mood: template.mood,
      createdAt: Math.floor(timestamp),
    });
  }
  
  return entries;
};

// Sample journals - each with unique book-cover personality and real entries
const sampleJournals: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Daily Reflections',
    content: 'Personal thoughts and daily mindfulness practice',
    type: 'text',
    section: 'journal',
    coverStyle: 'leather',
    journalState: 'active',
    journalIcon: 'diary-bookmark',
    entryCount: 5,
    subtitle: 'Mindfulness',
    accentColor: '#D4A574',
    spineColor: '#5D2E0D',
    entries: generateSampleEntries(5, 'daily'),
  },
  {
    title: 'Travel Adventures',
    content: 'Exploring new places and cultures around the world',
    type: 'text',
    section: 'journal',
    coverStyle: 'travel',
    journalState: 'active',
    journalIcon: 'travel-compass',
    entryCount: 4,
    subtitle: 'Wanderlust',
    accentColor: '#7FB3D5',
    spineColor: '#1A5276',
    entries: generateSampleEntries(4, 'travel'),
  },
  {
    title: 'Creative Sketches',
    content: 'Doodles, drawings, and artistic experiments',
    type: 'text',
    section: 'journal',
    coverStyle: 'creative',
    journalState: 'active',
    journalIcon: 'journal-pen',
    entryCount: 4,
    subtitle: 'Art & Design',
    accentColor: '#AF7AC5',
    spineColor: '#5B2C6F',
    entries: generateSampleEntries(4, 'creative'),
  },
  {
    title: 'Project Notes',
    content: 'Work-related thoughts and project documentation',
    type: 'text',
    section: 'journal',
    coverStyle: 'project',
    journalState: 'project',
    journalIcon: 'grid-notebook',
    entryCount: 4,
    subtitle: 'Productivity',
    accentColor: '#48C9B0',
    spineColor: '#0E6655',
    entries: generateSampleEntries(4, 'work'),
  },
  {
    title: 'Dream Journal',
    content: 'Recording and analyzing dreams and subconscious thoughts',
    type: 'text',
    section: 'journal',
    coverStyle: 'hardcover',
    journalState: 'longterm',
    journalIcon: 'book-closed',
    entryCount: 4,
    subtitle: 'Dreams',
    accentColor: '#5D6D7E',
    spineColor: '#1A252F',
    entries: generateSampleEntries(4, 'dream'),
  },
  {
    title: 'Gratitude Log',
    content: 'Daily moments of gratitude and appreciation',
    type: 'text',
    section: 'journal',
    coverStyle: 'minimal',
    journalState: 'active',
    journalIcon: 'book-open',
    entryCount: 4,
    subtitle: 'Wellness',
    accentColor: '#BDBDBD',
    spineColor: '#757575',
    entries: generateSampleEntries(4, 'gratitude'),
  },
  {
    title: 'Recipe Collection',
    content: 'Favorite recipes and culinary experiments',
    type: 'text',
    section: 'journal',
    coverStyle: 'cloth',
    journalState: 'active',
    journalIcon: 'notebook-strap',
    entryCount: 4,
    subtitle: 'Cooking',
    accentColor: '#C4A882',
    spineColor: '#8B7355',
    entries: generateSampleEntries(4, 'recipe'),
  },
  {
    title: 'Memory Archive',
    content: 'Precious memories and milestones worth preserving',
    type: 'text',
    section: 'journal',
    coverStyle: 'archive',
    journalState: 'archived',
    journalIcon: 'archive-book',
    entryCount: 4,
    subtitle: 'Memories',
    accentColor: '#9B8198',
    spineColor: '#6B5B68',
    entries: generateSampleEntries(4, 'memory'),
  },
  {
    title: 'New Beginnings',
    content: 'Start fresh with this blank journal',
    type: 'text',
    section: 'journal',
    coverStyle: 'minimal',
    journalState: 'empty',
    journalIcon: 'book-outline',
    entryCount: 0,
    subtitle: 'Ready to start',
    accentColor: '#E0E0E0',
    spineColor: '#BDBDBD',
    entries: [],
  },
  {
    title: 'Private Thoughts',
    content: 'Personal reflections and private musings',
    type: 'text',
    section: 'journal',
    coverStyle: 'leather',
    journalState: 'private',
    journalIcon: 'diary-bookmark',
    entryCount: 4,
    subtitle: 'Personal',
    accentColor: '#8B4513',
    spineColor: '#5D2E0D',
    isPrivate: true,
    pin: '1234',
    entries: generateSampleEntries(4, 'daily'),
  },
];

interface GravityNotesDB extends DBSchema {
  notes: {
    key: string;
    value: Note;
    indexes: {
      'by-section': string;
      'by-date': number;
      'by-type': string;
    };
  };
}

const DB_NAME = 'gravity-notes-db';
const DB_VERSION = 4;

let dbPromise: Promise<IDBPDatabase<GravityNotesDB>> | null = null;

export async function getDB(): Promise<IDBPDatabase<GravityNotesDB>> {
  if (!dbPromise) {
    dbPromise = openDB<GravityNotesDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const store = db.createObjectStore('notes', { keyPath: 'id' });
          store.createIndex('by-section', 'section');
          store.createIndex('by-date', 'createdAt');
          store.createIndex('by-type', 'type');
        }
      },
    });
  }
  return dbPromise;
}

// Initialize with sample data if empty
export async function initializeSampleData(): Promise<void> {
  const db = await getDB();
  
  // Initialize ideas
  const existingIdeas = await db.getAllFromIndex('notes', 'by-section', 'ideas');
  if (existingIdeas.length === 0) {
    for (const idea of sampleIdeas) {
      const newNote: Note = {
        ...idea,
        id: crypto.randomUUID(),
        createdAt: Date.now() - Math.random() * 86400000 * 7,
        updatedAt: Date.now(),
      };
      await db.add('notes', newNote);
    }
  }
  
  // Initialize journals
  const existingJournals = await db.getAllFromIndex('notes', 'by-section', 'journal');
  if (existingJournals.length === 0) {
    for (const journal of sampleJournals) {
      const newNote: Note = {
        ...journal,
        id: crypto.randomUUID(),
        createdAt: Date.now() - Math.random() * 86400000 * 30,
        updatedAt: Date.now() - Math.random() * 86400000,
        lastEntryDate: Date.now() - Math.random() * 86400000 * 3,
      };
      await db.add('notes', newNote);
    }
  }
  
  // Initialize projects
  const existingProjects = await db.getAllFromIndex('notes', 'by-section', 'projects');
  if (existingProjects.length === 0) {
    for (const project of sampleProjects) {
      const newNote: Note = {
        ...project,
        id: crypto.randomUUID(),
        createdAt: Date.now() - Math.random() * 86400000 * 14,
        updatedAt: Date.now() - Math.random() * 86400000 * 2,
      };
      await db.add('notes', newNote);
    }
  }
  
  // Initialize uploads
  const existingUploads = await db.getAllFromIndex('notes', 'by-section', 'uploads');
  if (existingUploads.length === 0) {
    for (const upload of sampleUploads) {
      const newNote: Note = {
        ...upload,
        id: crypto.randomUUID(),
        createdAt: Date.now() - Math.random() * 86400000 * 5,
        updatedAt: Date.now() - Math.random() * 86400000,
      };
      await db.add('notes', newNote);
    }
  }
}

// Re-export alias for backward compatibility - Turbopack fix
export { initializeSampleData as initializeSampleIdeas };

export async function getAllNotes(): Promise<Note[]> {
  const db = await getDB();
  return db.getAllFromIndex('notes', 'by-date');
}

export async function getNotesBySection(section: Note['section']): Promise<Note[]> {
  const db = await getDB();
  const notes = await db.getAllFromIndex('notes', 'by-section', section);
  return notes.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getNotesByDate(date: Date): Promise<Note[]> {
  const db = await getDB();
  const allNotes = await db.getAll('notes');
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  return allNotes
    .filter(note => note.createdAt >= startOfDay.getTime() && note.createdAt <= endOfDay.getTime())
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getDatesWithNotes(): Promise<Set<string>> {
  const db = await getDB();
  const allNotes = await db.getAll('notes');
  const dates = new Set<string>();
  
  allNotes.forEach(note => {
    const date = new Date(note.createdAt);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    dates.add(dateStr);
  });
  
  return dates;
}

export async function createNote(note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): Promise<Note> {
  const db = await getDB();
  const newNote: Note = {
    ...note,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.add('notes', newNote);
  return newNote;
}

export async function updateNote(id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>): Promise<Note | null> {
  const db = await getDB();
  const existing = await db.get('notes', id);
  if (!existing) return null;
  
  const updated: Note = {
    ...existing,
    ...updates,
    updatedAt: Date.now(),
  };
  await db.put('notes', updated);
  return updated;
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('notes', id);
}

export async function getNote(id: string): Promise<Note | undefined> {
  const db = await getDB();
  return db.get('notes', id);
}

// Search functionality
export async function searchNotes(query: string, section?: Note['section']): Promise<Note[]> {
  const db = await getDB();
  let notes = section 
    ? await db.getAllFromIndex('notes', 'by-section', section)
    : await db.getAll('notes');
  
  const searchTerm = query.toLowerCase().trim();
  
  if (!searchTerm) return notes.sort((a, b) => b.createdAt - a.createdAt);
  
  return notes
    .filter(note => {
      const titleMatch = note.title.toLowerCase().includes(searchTerm);
      const contentMatch = note.content.toLowerCase().includes(searchTerm);
      const tagsMatch = note.tags?.some(tag => tag.toLowerCase().includes(searchTerm));
      const fileMatch = note.fileName?.toLowerCase().includes(searchTerm);
      const subtitleMatch = note.subtitle?.toLowerCase().includes(searchTerm);
      return titleMatch || contentMatch || tagsMatch || fileMatch || subtitleMatch;
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

// Export notes as TXT format
export async function exportNotesAsTxt(): Promise<string> {
  const db = await getDB();
  const notes = await db.getAll('notes');
  
  let txtContent = '════════════════════════════════════════\n';
  txtContent += '       GRAVITY NOTES - EXPORTED NOTES\n';
  txtContent += '════════════════════════════════════════\n\n';
  txtContent += `Exported on: ${new Date().toLocaleString()}\n`;
  txtContent += `Total notes: ${notes.length}\n\n`;
  txtContent += '────────────────────────────────────────\n\n';
  
  const sections = ['notes', 'ideas', 'journal', 'projects', 'uploads'] as const;
  
  for (const section of sections) {
    const sectionNotes = notes.filter(n => n.section === section);
    if (sectionNotes.length === 0) continue;
    
    const sectionTitle = section.charAt(0).toUpperCase() + section.slice(1);
    txtContent += `\n【 ${sectionTitle.toUpperCase()} 】\n`;
    txtContent += '────────────────────────────────────────\n\n';
    
    sectionNotes.forEach((note, index) => {
      const date = new Date(note.createdAt).toLocaleString();
      txtContent += `📝 Note #${index + 1}\n`;
      txtContent += `   Title: ${note.title || 'Untitled'}\n`;
      txtContent += `   Type: ${note.type}${note.type === 'voice' ? ' (Voice Note)' : note.type === 'uploaded' ? ' (Uploaded)' : ''}\n`;
      txtContent += `   Created: ${date}\n`;
      if (note.type === 'voice' && note.audioDuration) {
        txtContent += `   Duration: ${Math.floor(note.audioDuration / 60000)}:${String(Math.floor((note.audioDuration % 60000) / 1000)).padStart(2, '0')}\n`;
      }
      if (note.tags && note.tags.length > 0) {
        txtContent += `   Tags: ${note.tags.join(', ')}\n`;
      }
      if (note.entryCount !== undefined) {
        txtContent += `   Entries: ${note.entryCount}\n`;
      }
      txtContent += '\n';
      if (note.content) {
        txtContent += `   Content:\n`;
        const lines = note.content.split('\n');
        lines.forEach(line => {
          txtContent += `   ${line}\n`;
        });
      }
      txtContent += '\n   ────────────────────────────────────\n\n';
    });
  }
  
  txtContent += '\n════════════════════════════════════════\n';
  txtContent += '  Generated by Gravity Notes PWA\n';
  txtContent += '════════════════════════════════════════\n';
  
  return txtContent;
}

// Export single note as TXT
export function exportNoteAsTxt(note: Note): string {
  let txtContent = '════════════════════════════════════════\n';
  txtContent += `  ${note.title || 'Untitled'}\n`;
  txtContent += '════════════════════════════════════════\n\n';
  txtContent += `Type: ${note.type}${note.type === 'voice' ? ' (Voice Note)' : note.type === 'uploaded' ? ' (Uploaded File)' : ''}\n`;
  txtContent += `Section: ${note.section.charAt(0).toUpperCase() + note.section.slice(1)}\n`;
  txtContent += `Created: ${new Date(note.createdAt).toLocaleString()}\n`;
  txtContent += `Updated: ${new Date(note.updatedAt).toLocaleString()}\n`;
  
  if (note.type === 'voice' && note.audioDuration) {
    txtContent += `Duration: ${Math.floor(note.audioDuration / 60000)}:${String(Math.floor((note.audioDuration % 60000) / 1000)).padStart(2, '0')}\n`;
  }
  
  if (note.fileName) {
    txtContent += `Original File: ${note.fileName}\n`;
  }
  
  if (note.tags && note.tags.length > 0) {
    txtContent += `Tags: ${note.tags.join(', ')}\n`;
  }
  
  if (note.entryCount !== undefined) {
    txtContent += `Entry Count: ${note.entryCount}\n`;
  }
  
  txtContent += '\n────────────────────────────────────────\n';
  txtContent += 'CONTENT\n';
  txtContent += '────────────────────────────────────────\n\n';
  
  if (note.content) {
    txtContent += note.content + '\n';
  }
  
  txtContent += '\n════════════════════════════════════════\n';
  txtContent += '  Generated by Gravity Notes PWA\n';
  txtContent += '════════════════════════════════════════\n';
  
  return txtContent;
}

// Import notes from file content
export async function importNotesFromTxt(content: string, fileName: string): Promise<Note> {
  const lines = content.split('\n');
  let title = fileName.replace(/\.(txt|md)$/i, '');
  let noteContent = content;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('Title:')) {
      title = line.replace('Title:', '').trim();
    }
    if (line === 'CONTENT') {
      noteContent = lines.slice(i + 3).join('\n').trim();
      break;
    }
  }
  
  const note = await createNote({
    title,
    content: noteContent,
    type: 'uploaded',
    section: 'uploads',
    fileName,
  });
  
  return note;
}

// ============================================
// FILE HANDLING UTILITIES
// ============================================

// Get file type from mime type
export function getFileTypeFromMime(mimeType: string): UploadedFileType {
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
  if (mimeType === 'application/msword') return 'doc';
  if (mimeType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') return 'pptx';
  if (mimeType === 'application/vnd.ms-powerpoint') return 'ppt';
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.startsWith('text/')) return 'text';
  return 'other';
}

// Get file type icon name
export function getFileTypeIcon(fileType: UploadedFileType): string {
  switch (fileType) {
    case 'pdf': return 'file-text';
    case 'docx':
    case 'doc': return 'file-text';
    case 'pptx':
    case 'ppt': return 'presentation';
    case 'image': return 'image';
    case 'video': return 'video';
    case 'audio': return 'music';
    case 'text': return 'file-text';
    default: return 'file';
  }
}

// Get file extension from filename
export function getFileExtension(fileName: string): string {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
}

// Format file size
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// File type styling configuration
export const fileTypeStyles: Record<UploadedFileType, { 
  color: string; 
  bg: string; 
  icon: string;
  previewable: boolean;
}> = {
  pdf: { 
    color: 'text-red-600', 
    bg: 'bg-red-50 border-red-200', 
    icon: '📄',
    previewable: true 
  },
  docx: { 
    color: 'text-blue-600', 
    bg: 'bg-blue-50 border-blue-200', 
    icon: '📝',
    previewable: false 
  },
  doc: { 
    color: 'text-blue-600', 
    bg: 'bg-blue-50 border-blue-200', 
    icon: '📝',
    previewable: false 
  },
  pptx: { 
    color: 'text-orange-600', 
    bg: 'bg-orange-50 border-orange-200', 
    icon: '📊',
    previewable: false 
  },
  ppt: { 
    color: 'text-orange-600', 
    bg: 'bg-orange-50 border-orange-200', 
    icon: '📊',
    previewable: false 
  },
  image: { 
    color: 'text-purple-600', 
    bg: 'bg-purple-50 border-purple-200', 
    icon: '🖼️',
    previewable: true 
  },
  video: { 
    color: 'text-pink-600', 
    bg: 'bg-pink-50 border-pink-200', 
    icon: '🎬',
    previewable: true 
  },
  audio: { 
    color: 'text-green-600', 
    bg: 'bg-green-50 border-green-200', 
    icon: '🎵',
    previewable: true 
  },
  text: { 
    color: 'text-gray-600', 
    bg: 'bg-gray-50 border-gray-200', 
    icon: '📃',
    previewable: true 
  },
  other: { 
    color: 'text-gray-500', 
    bg: 'bg-gray-50 border-gray-200', 
    icon: '📎',
    previewable: false 
  },
};

// Create uploaded file note from File object
export async function createUploadedFileNote(
  file: File,
  importSource: FileImportSource = 'manual-upload',
  importedFrom?: string
): Promise<Note> {
  const fileType = getFileTypeFromMime(file.type);
  const style = fileTypeStyles[fileType];
  
  // Read file as data URL for storage (small files) or store blob reference
  let fileDataUrl: string | undefined;
  let fileBlob: Blob | null = file;
  
  // No longer converting to bas64 data URL to prevent UI freezing.
  // IndexedDB efficiently stores raw file blobs/buffers.
  
  const title = file.name.replace(/\.[^/.]+$/, ''); // Remove extension
  
  const note = await createNote({
    title,
    content: `Imported from ${importedFrom || 'external source'}`,
    type: 'uploaded',
    section: 'uploads',
    fileName: file.name,
    fileType,
    fileMimeType: file.type,
    fileSize: file.size,
    fileDataUrl,
    fileBlob,
    importSource,
    importedFrom,
    tags: [importSource === 'share-target' ? 'Imported' : 'Uploaded'],
  });
  
  return note;
}

// Sample uploaded files for demo
const sampleUploads: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Project Proposal',
    content: 'Q4 project proposal document',
    type: 'uploaded',
    section: 'uploads',
    fileName: 'project-proposal.pdf',
    fileType: 'pdf',
    fileMimeType: 'application/pdf',
    fileSize: 245000,
    importSource: 'share-target',
    importedFrom: 'WhatsApp',
    tags: ['Imported', 'Work'],
  },
  {
    title: 'Meeting Notes',
    content: 'Weekly standup meeting notes',
    type: 'uploaded',
    section: 'uploads',
    fileName: 'meeting-notes.docx',
    fileType: 'docx',
    fileMimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    fileSize: 45000,
    importSource: 'manual-upload',
    tags: ['Uploaded', 'Meeting'],
  },
  {
    title: 'Presentation Slides',
    content: 'Marketing campaign slides',
    type: 'uploaded',
    section: 'uploads',
    fileName: 'marketing-slides.pptx',
    fileType: 'pptx',
    fileMimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    fileSize: 3200000,
    importSource: 'external',
    importedFrom: 'Google Drive',
    tags: ['Imported', 'Presentation'],
  },
  {
    title: 'Photo',
    content: 'Captured image',
    type: 'uploaded',
    section: 'uploads',
    fileName: 'screenshot.png',
    fileType: 'image',
    fileMimeType: 'image/png',
    fileSize: 1200000,
    importSource: 'share-target',
    importedFrom: 'Gallery',
    tags: ['Imported', 'Photo'],
  },
  {
    title: 'Voice Memo',
    content: 'Recorded audio note',
    type: 'uploaded',
    section: 'uploads',
    fileName: 'voice-memo.mp3',
    fileType: 'audio',
    fileMimeType: 'audio/mpeg',
    fileSize: 850000,
    importSource: 'external',
    importedFrom: 'WhatsApp',
    tags: ['Imported', 'Audio'],
  },
];
