import { VoiceRecording } from '../types';
import { VoiceToTextService } from './voiceToText';

export class VoiceRecordingService {
  private static isRecording = false;
  private static recordingTimeout: NodeJS.Timeout | null = null;

  static async requestPermissions(): Promise<boolean> {
    // Mock implementation - in a real app, you'd implement proper permission handling
    return true;
  }

  static async startRecording(): Promise<void> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Audio recording permission not granted');
      }

      if (this.isRecording) {
        throw new Error('Recording is already in progress');
      }

      // Simulate recording start with a timeout
      this.isRecording = true;
      
      // Auto-stop recording after 30 seconds
      this.recordingTimeout = setTimeout(() => {
        if (this.isRecording) {
          this.stopRecording();
        }
      }, 30000);
      
    } catch (error) {
      throw new Error(`Failed to start recording: ${error}`);
    }
  }

  static async stopRecording(): Promise<VoiceRecording | null> {
    try {
      if (!this.isRecording) {
        throw new Error('No recording in progress');
      }

      // Clear the timeout
      if (this.recordingTimeout) {
        clearTimeout(this.recordingTimeout);
        this.recordingTimeout = null;
      }

      // Simulate recording stop and return a mock recording
      const mockRecording: VoiceRecording = {
        uri: `mock://recording-${Date.now()}.m4a`,
        duration: Math.floor(Math.random() * 30000) + 5000, // 5-35 seconds
        size: Math.floor(Math.random() * 500000) + 100000, // 100KB-600KB
      };

      this.isRecording = false;
      return mockRecording;
    } catch (error) {
      this.isRecording = false;
      if (this.recordingTimeout) {
        clearTimeout(this.recordingTimeout);
        this.recordingTimeout = null;
      }
      throw new Error(`Failed to stop recording: ${error}`);
    }
  }

  static async convertToText(audioUri: string): Promise<string> {
    try {
      return await VoiceToTextService.convertToText(audioUri);
    } catch (error) {
      throw new Error(`Failed to convert voice to text: ${error}`);
    }
  }

  static async cancelRecording(): Promise<void> {
    this.isRecording = false;
    if (this.recordingTimeout) {
      clearTimeout(this.recordingTimeout);
      this.recordingTimeout = null;
    }
  }

  static isCurrentlyRecording(): boolean {
    return this.isRecording;
  }

  static async playRecording(uri: string): Promise<void> {
    // Mock implementation - in a real app, you'd use actual audio playback
    console.log(`Playing recording: ${uri}`);
    // Simulate playback time
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  static async deleteRecording(uri: string): Promise<void> {
    // Mock implementation - in a real app, you'd delete the actual file
    console.log(`Deleting recording: ${uri}`);
  }

  static async getRecordingDuration(uri: string): Promise<number> {
    // Mock implementation - return a mock duration
    return Math.floor(Math.random() * 30) + 5; // 5-35 seconds
  }
}