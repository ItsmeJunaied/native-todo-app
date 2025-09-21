import { TaskEntry } from '../types';

export class SimpleNotificationService {
  static async requestPermissions(): Promise<boolean> {
    // Mock implementation - always return true for now
    return true;
  }

  static async scheduleTaskReminder(task: TaskEntry): Promise<string | null> {
    // Mock implementation - just log the reminder
    console.log(`Scheduled reminder for task: ${task.title} at ${task.reminderTime}`);
    return `mock-notification-${Date.now()}`;
  }

  static async scheduleCustomReminder(
    title: string,
    body: string,
    scheduledTime: Date,
    data?: Record<string, any>
  ): Promise<string | null> {
    // Mock implementation - just log the reminder
    console.log(`Scheduled custom reminder: ${title} - ${body} at ${scheduledTime}`);
    return `mock-notification-${Date.now()}`;
  }

  static async cancelNotification(notificationId: string): Promise<void> {
    // Mock implementation - just log the cancellation
    console.log(`Cancelled notification: ${notificationId}`);
  }

  static async cancelAllNotifications(): Promise<void> {
    // Mock implementation - just log the cancellation
    console.log('Cancelled all notifications');
  }

  static async getScheduledNotifications(): Promise<any[]> {
    // Mock implementation - return empty array
    return [];
  }

  static async createNotificationChannel(): Promise<void> {
    // Mock implementation - just log
    console.log('Created notification channel');
  }

  static addNotificationListener(callback: (notification: any) => void): any {
    // Mock implementation - return empty subscription
    return { remove: () => {} };
  }

  static addNotificationResponseListener(callback: (response: any) => void): any {
    // Mock implementation - return empty subscription
    return { remove: () => {} };
  }
}
