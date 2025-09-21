import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { categorizeInput } from '@/utils/categorization';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    TextInput,
    TouchableOpacity,
} from 'react-native';

export default function QuickInputScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [inputText, setInputText] = useState(params.preFilledText as string || '');

  const handleProcessInput = () => {
    if (!inputText.trim()) {
      Alert.alert('Error', 'Please enter some text');
      return;
    }

    const categorized = categorizeInput(inputText);
    
    router.push({
      pathname: '/form',
      params: {
        type: categorized.category,
        title: categorized.title,
        amount: categorized.amount?.toString(),
        currency: categorized.currency,
        date: categorized.date?.toISOString(),
        time: categorized.time,
        content: categorized.content,
        description: categorized.description,
      },
    });
  };

  const handleVoiceInput = () => {
    router.push('/form?type=note&isVoiceNote=true');
  };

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
        <ThemedText style={styles.headerTitle}>Quick Input</ThemedText>
        <ThemedView style={styles.placeholder} />
      </ThemedView>

      <ThemedView style={styles.content}>
        <ThemedView style={styles.instructionContainer}>
          <ThemedText style={styles.instructionText}>
            Type or speak your reminder, expense, or note. SnapTask will automatically categorize it for you.
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="e.g., I spent 200 taka on dinner yesterday"
            placeholderTextColor="#666"
            multiline
            numberOfLines={4}
            autoFocus
          />
        </ThemedView>

        <ThemedView style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.voiceButton}
            onPress={handleVoiceInput}
          >
            <Ionicons name="mic" size={20} color="#FFFFFF" />
            <ThemedText style={styles.voiceButtonText}>Record Voice</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.processButton, !inputText.trim() && styles.disabledButton]}
            onPress={handleProcessInput}
            disabled={!inputText.trim()}
          >
            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
            <ThemedText style={styles.processButtonText}>Process</ThemedText>
          </TouchableOpacity>
        </ThemedView>

        <ThemedView style={styles.examplesContainer}>
          <ThemedText style={styles.examplesTitle}>Examples:</ThemedText>
          <ThemedView style={styles.exampleItem}>
            <ThemedView style={[styles.exampleIcon, { backgroundColor: '#4ECDC420' }]}>
              <Ionicons name="card" size={16} color="#4ECDC4" />
            </ThemedView>
            <ThemedText style={styles.exampleText}>
              "I spent 200 taka on dinner yesterday" → Expense
            </ThemedText>
          </ThemedView>
          
          <ThemedView style={styles.exampleItem}>
            <ThemedView style={[styles.exampleIcon, { backgroundColor: '#FF6B3520' }]}>
              <Ionicons name="checkmark-circle" size={16} color="#FF6B35" />
            </ThemedView>
            <ThemedText style={styles.exampleText}>
              "Remind me to call mom at 9 pm" → Task
            </ThemedText>
          </ThemedView>
          
          <ThemedView style={styles.exampleItem}>
            <ThemedView style={[styles.exampleIcon, { backgroundColor: '#45B7D120' }]}>
              <Ionicons name="document-text" size={16} color="#45B7D1" />
            </ThemedView>
            <ThemedText style={styles.exampleText}>
              "Meeting notes from today" → Note
            </ThemedText>
          </ThemedView>
        </ThemedView>
      </ThemedView>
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
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  instructionContainer: {
    marginBottom: 30,
  },
  instructionText: {
    fontSize: 16,
    color: '#B0B0B0',
    textAlign: 'center',
    lineHeight: 22,
  },
  inputContainer: {
    marginBottom: 30,
  },
  textInput: {
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    padding: 20,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#333',
    minHeight: 120,
    textAlignVertical: 'top',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 40,
  },
  voiceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#96CEB4',
    paddingVertical: 16,
    borderRadius: 12,
  },
  voiceButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  processButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    paddingVertical: 16,
    borderRadius: 12,
  },
  disabledButton: {
    backgroundColor: '#666',
  },
  processButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  examplesContainer: {
    backgroundColor: '#2A2A2A',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  examplesTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    color: '#FFFFFF',
  },
  exampleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  exampleIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  exampleText: {
    flex: 1,
    fontSize: 14,
    color: '#B0B0B0',
    lineHeight: 20,
  },
});