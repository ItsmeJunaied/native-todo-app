import AsyncStorage from '@react-native-async-storage/async-storage';
import { SnapTaskEntry, Category } from '../types';

const STORAGE_KEYS = {
  ENTRIES: 'snaptask_entries',
  SETTINGS: 'snaptask_settings'
};

export class StorageService {
  static async saveEntry(entry: SnapTaskEntry): Promise<void> {
    try {
      const existingEntries = await this.getAllEntries();
      const updatedEntries = [...existingEntries, entry];
      await AsyncStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(updatedEntries));
    } catch (error) {
      throw new Error(`Failed to save entry: ${error}`);
    }
  }

  static async getAllEntries(): Promise<SnapTaskEntry[]> {
    try {
      const entriesJson = await AsyncStorage.getItem(STORAGE_KEYS.ENTRIES);
      if (!entriesJson) return [];
      
      const entries = JSON.parse(entriesJson);
      return entries.map((entry: any) => ({
        ...entry,
        createdAt: new Date(entry.createdAt),
        updatedAt: new Date(entry.updatedAt),
        ...(entry.date && { date: new Date(entry.date) }),
        ...(entry.dueDate && { dueDate: new Date(entry.dueDate) }),
        ...(entry.reminderTime && { reminderTime: new Date(entry.reminderTime) })
      }));
    } catch (error) {
      throw new Error(`Failed to load entries: ${error}`);
    }
  }

  static async getEntriesByCategory(category: Category): Promise<SnapTaskEntry[]> {
    try {
      const allEntries = await this.getAllEntries();
      return allEntries.filter(entry => entry.category === category);
    } catch (error) {
      throw new Error(`Failed to load entries by category: ${error}`);
    }
  }

  static async updateEntry(updatedEntry: SnapTaskEntry): Promise<void> {
    try {
      const existingEntries = await this.getAllEntries();
      const entryIndex = existingEntries.findIndex(entry => entry.id === updatedEntry.id);
      
      if (entryIndex === -1) {
        throw new Error('Entry not found');
      }
      
      existingEntries[entryIndex] = {
        ...updatedEntry,
        updatedAt: new Date()
      };
      
      await AsyncStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(existingEntries));
    } catch (error) {
      throw new Error(`Failed to update entry: ${error}`);
    }
  }

  static async deleteEntry(entryId: string): Promise<void> {
    try {
      const existingEntries = await this.getAllEntries();
      const filteredEntries = existingEntries.filter(entry => entry.id !== entryId);
      await AsyncStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(filteredEntries));
    } catch (error) {
      throw new Error(`Failed to delete entry: ${error}`);
    }
  }

  static async getExpensesByPeriod(period: 'daily' | 'weekly' | 'monthly'): Promise<SnapTaskEntry[]> {
    try {
      const expenseEntries = await this.getEntriesByCategory('Expense');
      const now = new Date();
      
      return expenseEntries.filter(entry => {
        if (entry.category !== 'Expense') return false;
        
        const entryDate = entry.date || entry.createdAt;
        
        switch (period) {
          case 'daily':
            return isSameDay(entryDate, now);
          case 'weekly':
            return isSameWeek(entryDate, now);
          case 'monthly':
            return isSameMonth(entryDate, now);
          default:
            return false;
        }
      });
    } catch (error) {
      throw new Error(`Failed to get expenses by period: ${error}`);
    }
  }

  static async getTotalExpenses(period: 'daily' | 'weekly' | 'monthly'): Promise<number> {
    try {
      const expenses = await this.getExpensesByPeriod(period);
      return expenses.reduce((total, entry) => {
        if (entry.category === 'Expense') {
          return total + entry.amount;
        }
        return total;
      }, 0);
    } catch (error) {
      throw new Error(`Failed to calculate total expenses: ${error}`);
    }
  }

  static async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([STORAGE_KEYS.ENTRIES, STORAGE_KEYS.SETTINGS]);
    } catch (error) {
      throw new Error(`Failed to clear data: ${error}`);
    }
  }
}

function isSameDay(date1: Date, date2: Date): boolean {
  return date1.getDate() === date2.getDate() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getFullYear() === date2.getFullYear();
}

function isSameWeek(date1: Date, date2: Date): boolean {
  const startOfWeek1 = getStartOfWeek(date1);
  const startOfWeek2 = getStartOfWeek(date2);
  return isSameDay(startOfWeek1, startOfWeek2);
}

function isSameMonth(date1: Date, date2: Date): boolean {
  return date1.getMonth() === date2.getMonth() &&
         date1.getFullYear() === date2.getFullYear();
}

function getStartOfWeek(date: Date): Date {
  const startOfWeek = new Date(date);
  const day = startOfWeek.getDay();
  const diff = startOfWeek.getDate() - day;
  startOfWeek.setDate(diff);
  startOfWeek.setHours(0, 0, 0, 0);
  return startOfWeek;
}
