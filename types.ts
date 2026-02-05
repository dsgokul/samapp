
export enum View {
  DASHBOARD = 'DASHBOARD',
  RESEARCH = 'RESEARCH',
  QUIZ = 'QUIZ',
  LIVE_TUTOR = 'LIVE_TUTOR',
  WRITER = 'WRITER',
  TASKS = 'TASKS',
  FILES = 'FILES',
  TIMERS = 'TIMERS',
  TRACKER = 'TRACKER',
  COLLEGE = 'COLLEGE',
  FLASHCARDS = 'FLASHCARDS',
  SCHEDULE = 'SCHEDULE'
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface Quiz {
  topic: string;
  difficulty: string;
  questions: QuizQuestion[];
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface SearchResult {
  text: string;
  sources: GroundingChunk[];
}

export interface StudySession {
  date: string;
  durationMinutes: number;
  score?: number;
  topic: string;
  type: 'QUIZ' | 'RESEARCH' | 'LIVE' | 'WRITING' | 'FOCUS' | 'FLASHCARDS';
  subjectId?: string; // New: Link to specific subject
}

export interface WritingAssistResult {
  content: string;
  suggestions?: string[];
}

export interface Task {
  id: string;
  title: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  completed: boolean;
  dueDate?: string;
  tags: string[];
}

export interface FileItem {
  id: string;
  name: string;
  type: 'FILE' | 'FOLDER';
  parentId: string | null; 
  size?: string; 
  dateAdded: string;
  content?: string; 
}

// --- Ultra Advanced Tracker Types ---

export interface Subject {
  id: string;
  name: string;
  color: string; // Hex code
  weeklyGoalMinutes: number;
}

export interface UserProfile {
  name: string;
  level: number;
  xp: number; // Minutes studied = XP
  subjects: Subject[];
}

// --- College Log Types ---

export interface CollegeLogEntry {
  id: string;
  date: string; // ISO String
  subjectId: string;
  subjectName: string; // Fallback in case subject is deleted
  topic: string;
  content: string; // Notes
  tags?: string[];
}

// --- Flashcards ---

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  // SRS Metadata
  box: number; // 0-5
  nextReview: string; // ISO Date String
  lastReviewed?: string;
}

export interface Deck {
  id: string;
  title: string;
  subjectId?: string;
  cards: Flashcard[];
  lastStudied?: string;
}

// --- Schedule ---

export interface ScheduleEvent {
  id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startTime: string; // "09:00"
  endTime: string;   // "10:30"
  subjectId: string;
  room?: string;
  type: 'LECTURE' | 'LAB' | 'CLINIC';
}
