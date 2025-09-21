import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SimpleNotificationService } from '@/services/simpleNotifications';
import { StorageService } from '@/services/storage';
import { VoiceRecordingService } from '@/services/voiceRecording';
import { CategorizedData, Category, SnapTaskEntry } from '@/types';
import { categorizeInput } from '@/utils/categorization';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
} from 'react-native';

export default function FormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [formData, setFormData] = useState<CategorizedData>({
    category: (params.type as Category) || 'Note',
    title: '',
    amount: undefined,
    currency: 'taka',
    date: new Date(),
    time: undefined,
    content: '',
    description: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceNote, setIsVoiceNote] = useState(params.isVoiceNote === 'true');
  const [audioUri, setAudioUri] = useState(params.audioUri as string || '');

  useEffect(() => {
    if (params.text) {
      const categorized = categorizeInput(params.text as string);
      setFormData(categorized);
    }
  }, [params.text]);

  const handleSave = async () => {
    try {
      setIsLoading(true);
      
      const entry: SnapTaskEntry = {
        id: Date.now().toString(),
        category: formData.category,
        title: formData.title,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...(formData.category === 'Expense' && {
          amount: formData.amount || 0,
          currency: formData.currency || 'taka',
          date: formData.date || new Date(),
          description: formData.description,
        }),
        ...(formData.category === 'Task' && {
          dueDate: formData.dueDate,
          dueTime: formData.time,
          isCompleted: false,
          reminderTime: formData.dueDate,
          description: formData.description,
        }),
        ...(formData.category === 'Note' && {
          content: formData.content || formData.title,
          isVoiceNote,
          audioUri: audioUri || undefined,
        }),
      };

      await StorageService.saveEntry(entry);

      if (formData.category === 'Task' && formData.dueDate) {
        await SimpleNotificationService.scheduleTaskReminder(entry as any);
      }

      Alert.alert('Success', 'Entry saved successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Error', `Failed to save entry: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayRecording = async () => {
    if (audioUri) {
      try {
        await VoiceRecordingService.playRecording(audioUri);
      } catch (error) {
        Alert.alert('Error', `Failed to play recording: ${error}`);
      }
    }
  };

  const handleDeleteRecording = async () => {
    if (audioUri) {
      try {
        await VoiceRecordingService.deleteRecording(audioUri);
        setAudioUri('');
        setIsVoiceNote(false);
      } catch (error) {
        Alert.alert('Error', `Failed to delete recording: ${error}`);
      }
    }
  };

  const getCategoryColor = (category: Category) => {
    switch (category) {
      case 'Expense':
        return '#4ECDC4';
      case 'Task':
        return '#FF6B35';
      case 'Note':
        return '#45B7D1';
      default:
        return '#FF6B35';
    }
  };

  const renderExpenseFields = () => (
    <>
      <ThemedView style={styles.fieldContainer}>
        <ThemedText style={styles.fieldLabel}>Amount</ThemedText>
        <TextInput
          style={styles.textInput}
          value={formData.amount?.toString() || ''}
          onChangeText={(text) => setFormData(prev => ({ 
            ...prev, 
            amount: parseFloat(text) || undefined 
          }))}
          placeholder="Enter amount"
          placeholderTextColor="#666"
          keyboardType="numeric"
        />
      </ThemedView>
      
      <ThemedView style={styles.fieldContainer}>
        <ThemedText style={styles.fieldLabel}>Currency</ThemedText>
        <TextInput
          style={styles.textInput}
          value={formData.currency || 'taka'}
          onChangeText={(text) => setFormData(prev => ({ ...prev, currency: text }))}
          placeholder="Currency"
          placeholderTextColor="#666"
        />
      </ThemedView>
      
      <ThemedView style={styles.fieldContainer}>
        <ThemedText style={styles.fieldLabel}>Date</ThemedText>
        <TextInput
          style={styles.textInput}
          value={formData.date?.toLocaleDateString() || ''}
          onChangeText={(text) => {
            const date = new Date(text);
            if (!isNaN(date.getTime())) {
              setFormData(prev => ({ ...prev, date }));
            }
          }}
          placeholder="MM/DD/YYYY"
          placeholderTextColor="#666"
        />
      </ThemedView>
    </>
  );

  const renderTaskFields = () => (
    <>
      <ThemedView style={styles.fieldContainer}>
        <ThemedText style={styles.fieldLabel}>Due Date</ThemedText>
        <TextInput
          style={styles.textInput}
          value={formData.dueDate?.toLocaleDateString() || ''}
          onChangeText={(text) => {
            const date = new Date(text);
            if (!isNaN(date.getTime())) {
              setFormData(prev => ({ ...prev, dueDate: date }));
            }
          }}
          placeholder="MM/DD/YYYY"
          placeholderTextColor="#666"
        />
      </ThemedView>
      
      <ThemedView style={styles.fieldContainer}>
        <ThemedText style={styles.fieldLabel}>Time</ThemedText>
        <TextInput
          style={styles.textInput}
          value={formData.time || ''}
          onChangeText={(text) => setFormData(prev => ({ ...prev, time: text }))}
          placeholder="e.g., 9:00 PM, tomorrow"
          placeholderTextColor="#666"
        />
      </ThemedView>
    </>
  );

  const renderNoteFields = () => (
    <>
      {isVoiceNote && audioUri && (
        <ThemedView style={styles.voiceNoteContainer}>
          <ThemedText style={styles.fieldLabel}>Voice Recording</ThemedText>
          <ThemedView style={styles.voiceControls}>
            <TouchableOpacity
              style={styles.voiceButton}
              onPress={handlePlayRecording}
            >
              <Ionicons name="play" size={20} color="#FF6B35" />
              <ThemedText style={styles.voiceButtonText}>Play</ThemedText>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.voiceButton, styles.deleteButton]}
              onPress={handleDeleteRecording}
            >
              <Ionicons name="trash" size={20} color="#FFFFFF" />
              <ThemedText style={[styles.voiceButtonText, { color: '#FFFFFF' }]}>Delete</ThemedText>
            </TouchableOpacity>
          </ThemedView>
        </ThemedView>
      )}
      
      <ThemedView style={styles.fieldContainer}>
        <ThemedText style={styles.fieldLabel}>Content</ThemedText>
        <TextInput
          style={[styles.textInput, styles.multilineInput]}
          value={formData.content || ''}
          onChangeText={(text) => setFormData(prev => ({ ...prev, content: text }))}
          placeholder="Enter your note content"
          placeholderTextColor="#666"
          multiline
          numberOfLines={4}
        />
      </ThemedView>
    </>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ThemedView style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <ThemedText style={styles.headerTitle}>Edit Entry</ThemedText>
        <TouchableOpacity
          style={[styles.saveButton, isLoading && styles.disabledButton]}
          onPress={handleSave}
          disabled={isLoading}
        >
          <ThemedText style={styles.saveButtonText}>
            {isLoading ? 'Saving...' : 'Save'}
          </ThemedText>
        </TouchableOpacity>
      </ThemedView>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <ThemedView style={styles.fieldContainer}>
          <ThemedText style={styles.fieldLabel}>Category</ThemedText>
          <ThemedView style={styles.categoryContainer}>
            {(['Expense', 'Task', 'Note'] as Category[]).map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  formData.category === category && styles.selectedCategory,
                  { borderColor: getCategoryColor(category) }
                ]}
                onPress={() => setFormData(prev => ({ ...prev, category }))}
              >
                <ThemedText
                  style={[
                    styles.categoryText,
                    formData.category === category && styles.selectedCategoryText
                  ]}
                >
                  {category}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.fieldContainer}>
          <ThemedText style={styles.fieldLabel}>Title</ThemedText>
          <TextInput
            style={styles.textInput}
            value={formData.title}
            onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
            placeholder="Enter title"
            placeholderTextColor="#666"
          />
        </ThemedView>

        {formData.category === 'Expense' && renderExpenseFields()}
        {formData.category === 'Task' && renderTaskFields()}
        {formData.category === 'Note' && renderNoteFields()}

        <ThemedView style={styles.fieldContainer}>
          <ThemedText style={styles.fieldLabel}>Description</ThemedText>
          <TextInput
            style={[styles.textInput, styles.multilineInput]}
            value={formData.description || ''}
            onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
            placeholder="Additional details"
            placeholderTextColor="#666"
            multiline
            numberOfLines={3}
          />
        </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 60,
    backgroundColor: '#1A1A1A',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  disabledButton: {
    backgroundColor: '#666',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  fieldContainer: {
    marginBottom: 24,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#FFFFFF',
  },
  textInput: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#333',
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  categoryButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    alignItems: 'center',
  },
  selectedCategory: {
    backgroundColor: '#FF6B35',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#B0B0B0',
  },
  selectedCategoryText: {
    color: '#FFFFFF',
  },
  voiceNoteContainer: {
    marginBottom: 24,
  },
  voiceControls: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  voiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF6B35',
  },
  deleteButton: {
    backgroundColor: '#FF4444',
    borderColor: '#FF4444',
  },
  voiceButtonText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '500',
  },
});