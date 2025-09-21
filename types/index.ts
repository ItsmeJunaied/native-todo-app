export type Category = 'Expense' | 'Task' | 'Note';

export interface BaseEntry {
  id: string;
  category: Category;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExpenseEntry extends BaseEntry {
  category: 'Expense';
  amount: number;
  currency: string;
  date: Date;
  description?: string;
}

export interface TaskEntry extends BaseEntry {
  category: 'Task';
  dueDate?: Date;
  dueTime?: string;
  isCompleted: boolean;
  reminderTime?: Date;
  description?: string;
}

export interface NoteEntry extends BaseEntry {
  category: 'Note';
  content: string;
  isVoiceNote: boolean;
  audioUri?: string;
}

export type SnapTaskEntry = ExpenseEntry | TaskEntry | NoteEntry;

export interface CategorizedData {
  category: Category;
  title: string;
  amount?: number;
  currency?: string;
  date?: Date;
  time?: string;
  dueDate?: Date;
  dueTime?: string;
  content?: string;
  description?: string;
  isVoiceNote?: boolean;
  audioUri?: string;
}

export interface VoiceRecording {
  uri: string;
  duration: number;
  size: number;
}

export interface NotificationData {
  id: string;
  title: string;
  body: string;
  scheduledTime: Date;
  data?: Record<string, any>;
}
