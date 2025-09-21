export class VoiceToTextService {
  static async convertToText(audioUri: string): Promise<string> {
    // Mock implementation - in a real app, you'd use actual speech-to-text
    // For now, we'll simulate different responses based on the audio URI
    
    const mockResponses = [
      "I spent 200 taka on dinner yesterday",
      "Remind me to call mom at 9 pm",
      "Meeting notes from today's discussion",
      "Buy groceries tomorrow morning",
      "Pay electricity bill next week",
      "Doctor appointment on Friday",
      "Project deadline is next month",
      "Coffee with Sarah at 3 pm",
      "Gym workout at 6 am",
      "Submit report by end of week"
    ];
    
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Return a random mock response
    const randomIndex = Math.floor(Math.random() * mockResponses.length);
    return mockResponses[randomIndex];
  }

  static async isAvailable(): Promise<boolean> {
    // Mock implementation - always return true for now
    return true;
  }

  static async requestPermissions(): Promise<boolean> {
    // Mock implementation - always return true for now
    return true;
  }
}
