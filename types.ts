
export type View = 'dashboard' | 'tasks' | 'goals' | 'docs' | 'calendar' | 'email' | 'tracker' | 'feed' | 'finance' | 'mindfulness' | 'settings' | 'assistant' | 'critical_alerts' | 'learning';

export type TaskStatus = 'todo' | 'in-progress' | 'hold' | 'stuck' | 'done' | 'archived';

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: 'doc' | 'sheet' | 'slide' | 'pdf';
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  project?: string; 
  platform: 'local' | 'clickup';
  priority: 'low' | 'medium' | 'high';
  tags: string[];
  deadline?: string; 
  reminder?: string; 
  timeTracked: number; 
  estimatedTime?: number; 
  checklist?: ChecklistItem[];
  attachments: Attachment[];
}

export interface Habit {
  id: string;
  name: string;
  streak: number;
  completedToday: boolean;
  history?: boolean[]; // Last 7 days status
}

export interface RoutineItem {
    id: string;
    time: string; // e.g. "07:00"
    activity: string;
    completed: boolean;
    category: 'health' | 'work' | 'learning' | 'break';
}

export interface GoalTarget {
  id: string;
  title: string;
  type: 'number' | 'currency' | 'boolean';
  current: number;
  target: number;
  unit?: string; 
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  status: 'on_track' | 'at_risk' | 'behind' | 'completed';
  deadline: string; 
  color: string; 
  progress: number; 
  targets: GoalTarget[];
}

export interface FollowingItem {
    id: string;
    name: string;
    type: 'person' | 'page' | 'topic';
    avatar?: string;
}

export interface FeedSource {
  title: string;
  uri: string;
  platform?: 'facebook' | 'twitter' | 'linkedin' | 'instagram' | 'youtube' | 'general';
  snippet?: string;
  date?: string;
  type?: 'topic' | 'person' | 'page'; 
}

export interface FeedData {
  content: string; 
  sources: FeedSource[];
  lastUpdated?: string;
}

export interface CourseModule {
    id: string;
    title: string;
    isCompleted: boolean;
    resources: string[]; // URLs or summaries
}

export interface LearningPath {
    id: string;
    topic: string;
    description: string;
    progress: number;
    totalModules: number;
    modules: CourseModule[];
}

export interface NotebookEntry {
    id: string;
    title: string;
    content: string;
    summary?: string;
    chatHistory?: { role: 'user' | 'model', text: string }[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  time: string; 
  endTime?: string; 
  type: 'meeting' | 'reminder' | 'focus' | 'out-of-office';
  source: 'local' | 'google' | 'outlook';
  attendees?: string[];
  description?: string;
  location?: string;
  color?: string; 
}

export interface DocumentItem {
    id: string; 
    title: string; 
    type: 'doc' | 'sheet' | 'note' | 'slide';
    source: 'google' | 'local' | 'notion';
    lastModified: string;
    preview?: string; 
    url?: string;
    owner?: string;
}

export interface EmailAccount {
    id: string;
    email: string;
    provider: 'gmail' | 'outlook' | 'custom';
    accountType?: 'personal' | 'workspace';
    avatar?: string;
    unreadCount: number;
    color: string;
}

export interface EmailMessage {
    id: string;
    accountId: string; 
    sender: string;
    senderEmail: string;
    subject: string;
    snippet: string;
    date: string;
    isRead: boolean;
    isStarred: boolean;
    labels: string[];
}

export interface SocialAccount {
    id: string;
    platform: string;
    username: string;
    avatar?: string;
}

export interface FinanceItem {
  id: string;
  type: 'income' | 'expense' | 'debt' | 'investment' | 'savings';
  amount: number;
  category: string;
  date: string;
}

export interface MindfulnessSession {
  id: string;
  type: 'meditation' | 'vent';
  duration?: number; 
  content?: string; 
  date: string;
}

export interface GratitudeEntry {
  id: string;
  date: string;
  items: string[];
}

export interface Persona {
  id: string;
  name: string;
  language: string;
  tone: 'professional' | 'friendly' | 'witty' | 'strict' | 'empathetic';
  customInstructions: string;
}

export interface UserSettings {
  theme: 'dark' | 'light';
  is2FAEnabled: boolean;
  persona: Persona;
  savedPersonas: Persona[];
  wakeWordEnabled: boolean;
  integrations: {
    google: boolean;
    clickup: boolean;
    slack: boolean;
    notion: boolean;
    twitter: boolean;
    linkedin: boolean;
    facebook: boolean;
    instagram: boolean;
    whatsapp: boolean;
    reddit: boolean;
    youtube: boolean;
    gmail: boolean; 
    outlook: boolean; 
  };
  memoryEnabled: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; 
  timestamp: string;
}

export interface AppState {
  currentView: View;
  tasks: Task[];
  habits: Habit[];
  routine: RoutineItem[];
  goals: Goal[];
  documents: DocumentItem[];
  emailAccounts: EmailAccount[]; 
  emails: EmailMessage[]; 
  socialAccounts: SocialAccount[];
  emailsChecked: boolean;
  feedData: FeedData;
  following: FollowingItem[]; 
  learningPaths: LearningPath[]; 
  notebookEntries: NotebookEntry[]; 
  calendarEvents: CalendarEvent[];
  financeItems: FinanceItem[];
  mindfulnessSessions: MindfulnessSession[];
  gratitudeEntries: GratitudeEntry[]; 
  settings: UserSettings;
}

export interface AudioQueueItem {
  buffer: AudioBuffer;
  duration: number;
}