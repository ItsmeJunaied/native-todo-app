# SnapTask - Quick Capture App

SnapTask is a React Native app that allows users to quickly capture reminders, notes, and expenses using text or voice input. The app automatically categorizes your input and provides a clean interface for managing your data.

## Features

### 🎯 Core Functionality
- **Quick Capture**: Type or speak to quickly capture any information
- **Smart Categorization**: Automatically detects whether input is an expense, task, or note
- **Voice Recording**: Record voice notes and reminders
- **Local Storage**: All data stored locally using AsyncStorage
- **Push Notifications**: Automatic reminders for scheduled tasks

### 📱 Screens
- **Home Screen**: Quick action buttons for different entry types
- **Form Screen**: Editable form for captured data with pre-filled fields
- **List View**: View all saved entries with filtering options
- **Expenses Summary**: Daily, weekly, and monthly expense tracking
- **Quick Input**: Text input with automatic categorization

### 🔧 Technical Features
- **TypeScript**: Full type safety throughout the app
- **Expo Router**: File-based navigation
- **NativeWind**: Tailwind CSS for React Native styling
- **AsyncStorage**: Local data persistence
- **Expo Notifications**: Local push notifications
- **Expo AV**: Voice recording and playback

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm start
   ```

## Usage

### Adding Entries

1. **Quick Input**: Tap "Quick Input" and type anything. The app will automatically categorize it.
2. **Voice Recording**: Tap "Record Voice" to record a voice note or reminder.
3. **Manual Entry**: Use the specific buttons for reminders, expenses, or notes.

### Examples

- **Expense**: "I spent 200 taka on dinner yesterday" → Automatically detected as expense with amount and date
- **Task**: "Remind me to call mom at 9 pm" → Automatically detected as task with time
- **Note**: "Meeting notes from today" → Automatically detected as note

### Managing Entries

- **View All**: Browse all entries in the "All Entries" tab
- **Filter**: Filter entries by category (All, Expense, Task, Note)
- **Edit**: Tap any entry to edit its details
- **Delete**: Swipe or tap delete to remove entries

### Expense Tracking

- **Summary**: View daily, weekly, and monthly expense totals
- **Categories**: Automatic expense categorization based on keywords
- **Currency**: Support for multiple currencies (taka, dollar, rupee)

## Data Models

### Expense Entry
```typescript
{
  id: string;
  category: 'Expense';
  title: string;
  amount: number;
  currency: string;
  date: Date;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Task Entry
```typescript
{
  id: string;
  category: 'Task';
  title: string;
  dueDate?: Date;
  dueTime?: string;
  isCompleted: boolean;
  reminderTime?: Date;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Note Entry
```typescript
{
  id: string;
  category: 'Note';
  title: string;
  content: string;
  isVoiceNote: boolean;
  audioUri?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

## Categorization Logic

The app uses regex patterns and keyword matching to automatically categorize input:

- **Expense Keywords**: spent, cost, paid, bought, purchase, taka, dollar, etc.
- **Task Keywords**: remind, call, meet, todo, task, deadline, etc.
- **Amount Detection**: Extracts monetary values and currencies
- **Time Detection**: Recognizes time expressions and dates
- **Date Parsing**: Handles relative dates (today, tomorrow, yesterday)

## Services

### StorageService
- Save, load, update, and delete entries
- Filter entries by category and time period
- Calculate expense totals

### NotificationService
- Schedule task reminders
- Manage notification permissions
- Cancel and reschedule notifications

### VoiceRecordingService
- Record voice notes
- Play and delete recordings
- Handle audio permissions

## Development

### Project Structure
```
app/
├── (tabs)/
│   ├── index.tsx          # Home screen
│   ├── list.tsx           # All entries list
│   └── expenses.tsx       # Expenses summary
├── form.tsx               # Entry form
├── quick-input.tsx        # Quick text input
└── _layout.tsx            # Root layout

components/
├── NotificationSetup.tsx  # Notification initialization
└── ...

services/
├── storage.ts             # Data persistence
├── notifications.ts       # Push notifications
└── voiceRecording.ts      # Voice recording

utils/
└── categorization.ts      # Input categorization logic

types/
└── index.ts               # TypeScript type definitions
```

### Key Dependencies
- `@react-native-async-storage/async-storage`: Local data storage
- `expo-notifications`: Push notifications
- `expo-av`: Audio recording and playback
- `expo-file-system`: File system operations
- `nativewind`: Tailwind CSS for React Native

## License

This project is licensed under the MIT License.