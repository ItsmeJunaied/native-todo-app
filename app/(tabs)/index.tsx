import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { StorageService } from '@/services/storage';
import { VoiceRecordingService } from '@/services/voiceRecording';
import { Category, SnapTaskEntry } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Dimensions, FlatList, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const [isRecording, setIsRecording] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [greeting, setGreeting] = useState('');
  const [recentEntries, setRecentEntries] = useState<SnapTaskEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('Good Morning');
    } else if (hour < 18) {
      setGreeting('Good Afternoon');
    } else {
      setGreeting('Good Evening');
    }

    loadRecentEntries();

    return () => clearInterval(timer);
  }, []);

  const loadRecentEntries = async () => {
    try {
      const allEntries = await StorageService.getAllEntries();
      const sortedEntries = allEntries
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6); // Show only 6 most recent
      setRecentEntries(sortedEntries);
    } catch (error) {
      console.error('Failed to load recent entries:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceRecording = async () => {
    try {
      if (isRecording) {
        const recording = await VoiceRecordingService.stopRecording();
        if (recording) {
          // Convert voice to text
          const transcribedText = await VoiceRecordingService.convertToText(recording.uri);
          
          // Show the transcribed text in an alert
          Alert.alert(
            'Voice Transcribed',
            `"${transcribedText}"`,
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Use This Text', 
                onPress: () => {
                  router.push({
                    pathname: '/quick-input',
                    params: { preFilledText: transcribedText }
                  });
                }
              }
            ]
          );
        }
        setIsRecording(false);
      } else {
        await VoiceRecordingService.startRecording();
        setIsRecording(true);
      }
    } catch (error) {
      Alert.alert('Error', `Failed to ${isRecording ? 'stop' : 'start'} recording: ${error}`);
      setIsRecording(false);
    }
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'add-reminder':
        router.push('/form?type=task');
        break;
      case 'add-expense':
        router.push('/form?type=expense');
        break;
      case 'add-note':
        router.push('/form?type=note');
        break;
      case 'quick-input':
        router.push('/quick-input');
        break;
      case 'view-all':
        router.push('/list');
        break;
      case 'expenses-summary':
        router.push('/expenses');
        break;
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'long',
      month: 'long', 
      day: 'numeric' 
    });
  };

  const getCategoryIcon = (category: Category) => {
    switch (category) {
      case 'Expense':
        return 'card';
      case 'Task':
        return 'checkmark-circle';
      case 'Note':
        return 'document-text';
      default:
        return 'ellipse';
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
        return '#666';
    }
  };

  const formatEntryDate = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const renderFeatureCard = ({ 
    icon, 
    title, 
    subtitle, 
    onPress, 
    color = '#FF6B35',
    isPrimary = false 
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    onPress: () => void;
    color?: string;
    isPrimary?: boolean;
  }) => (
    <TouchableOpacity
      style={[
        styles.featureCard,
        isPrimary && styles.primaryFeatureCard,
        { borderLeftColor: color }
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <ThemedView style={styles.featureIconContainer}>
        <Ionicons 
          name={icon} 
          size={isPrimary ? 28 : 24} 
          color={isPrimary ? '#1A1A1A' : color} 
        />
      </ThemedView>
      <ThemedView style={styles.featureContent}>
        <ThemedText style={[
          styles.featureTitle,
          isPrimary && styles.primaryFeatureTitle
        ]}>
          {title}
        </ThemedText>
        <ThemedText style={[
          styles.featureSubtitle,
          isPrimary && styles.primaryFeatureSubtitle
        ]}>
          {subtitle}
        </ThemedText>
      </ThemedView>
    </TouchableOpacity>
  );

  const renderRecentEntry = ({ item }: { item: SnapTaskEntry }) => (
    <TouchableOpacity
      style={styles.recentEntryCard}
      onPress={() => router.push('/list')}
      activeOpacity={0.8}
    >
      <ThemedView style={[styles.recentEntryIcon, { backgroundColor: getCategoryColor(item.category) + '20' }]}>
        <Ionicons
          name={getCategoryIcon(item.category)}
          size={16}
          color={getCategoryColor(item.category)}
        />
      </ThemedView>
      <ThemedView style={styles.recentEntryContent}>
        <ThemedText style={styles.recentEntryTitle} numberOfLines={1}>
          {item.title}
        </ThemedText>
        <ThemedText style={styles.recentEntryTime}>
          {formatEntryDate(item.createdAt)}
        </ThemedText>
      </ThemedView>
      {item.category === 'Expense' && 'amount' in item && (
        <ThemedText style={[styles.recentEntryAmount, { color: getCategoryColor(item.category) }]}>
          {item.amount} {item.currency}
        </ThemedText>
      )}
    </TouchableOpacity>
  );

  const renderCategorySection = (category: Category, entries: SnapTaskEntry[]) => {
    const categoryEntries = entries.filter(entry => entry.category === category);
    if (categoryEntries.length === 0) return null;

    return (
      <ThemedView key={category} style={styles.categorySection}>
        <ThemedView style={styles.categoryHeader}>
          <ThemedView style={[styles.categoryIcon, { backgroundColor: getCategoryColor(category) + '20' }]}>
            <Ionicons
              name={getCategoryIcon(category)}
              size={20}
              color={getCategoryColor(category)}
            />
          </ThemedView>
          <ThemedText style={styles.categoryTitle}>{category}s</ThemedText>
          <TouchableOpacity onPress={() => router.push('/list')}>
            <ThemedText style={styles.viewAllText}>View All</ThemedText>
          </TouchableOpacity>
        </ThemedView>
        <FlatList
          data={categoryEntries.slice(0, 3)}
          renderItem={renderRecentEntry}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
        />
      </ThemedView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <ThemedView style={styles.header}>
          <ThemedView style={styles.timeContainer}>
            <ThemedText style={styles.timeText}>{formatTime(currentTime)}</ThemedText>
            <ThemedText style={styles.dateText}>{formatDate(currentTime)}</ThemedText>
          </ThemedView>
          <ThemedView style={styles.headerActions}>
            <TouchableOpacity style={styles.headerButton}>
              <Ionicons name="search" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerButton}>
              <Ionicons name="notifications" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </ThemedView>
        </ThemedView>

        {/* Greeting */}
        <ThemedView style={styles.greetingContainer}>
          <ThemedText style={styles.greetingText}>
            {greeting} 👋
          </ThemedText>
          <ThemedText style={styles.subGreetingText}>
            Let's capture your thoughts and tasks
          </ThemedText>
        </ThemedView>

        {/* Voice Recording Button */}
        <ThemedView style={styles.voiceSection}>
          <TouchableOpacity
            style={[styles.voiceButton, isRecording && styles.recordingButton]}
            onPress={handleVoiceRecording}
            activeOpacity={0.8}
          >
            <Ionicons 
              name={isRecording ? "stop-circle" : "mic"} 
              size={32} 
              color="#FFFFFF" 
            />
            <ThemedText style={styles.voiceButtonText}>
              {isRecording ? 'Stop Recording' : 'Record Voice'}
            </ThemedText>
            {isRecording && (
              <ThemedView style={styles.recordingIndicator}>
                <ThemedText style={styles.recordingText}>●</ThemedText>
              </ThemedView>
            )}
          </TouchableOpacity>
        </ThemedView>

        {/* Feature Cards */}
        <ThemedView style={styles.featuresSection}>
          <ThemedText style={styles.sectionTitle}>Quick Actions</ThemedText>
          <ThemedView style={styles.featuresGrid}>
            {renderFeatureCard({
              icon: "add-circle",
              title: "Add Reminder",
              subtitle: "Schedule a task",
              onPress: () => handleQuickAction('add-reminder'),
              color: "#FF6B35",
              isPrimary: true
            })}
            
            {renderFeatureCard({
              icon: "card",
              title: "Add Expense",
              subtitle: "Track spending",
              onPress: () => handleQuickAction('add-expense'),
              color: "#4ECDC4"
            })}
            
            {renderFeatureCard({
              icon: "document-text",
              title: "Add Note",
              subtitle: "Quick text note",
              onPress: () => handleQuickAction('add-note'),
              color: "#45B7D1"
            })}
            
            {renderFeatureCard({
              icon: "text",
              title: "Quick Input",
              subtitle: "Type anything",
              onPress: () => handleQuickAction('quick-input'),
              color: "#9B59B6"
            })}
          </ThemedView>
        </ThemedView>

        {/* Recent Entries by Category */}
        <ThemedView style={styles.recentSection}>
          <ThemedText style={styles.sectionTitle}>Recent Entries</ThemedText>
          {isLoading ? (
            <ThemedView style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading...</ThemedText>
            </ThemedView>
          ) : (
            <>
              {renderCategorySection('Expense', recentEntries)}
              {renderCategorySection('Task', recentEntries)}
              {renderCategorySection('Note', recentEntries)}
            </>
          )}
        </ThemedView>

        {/* Bottom Actions */}
        <ThemedView style={styles.bottomActions}>
          <TouchableOpacity
            style={styles.bottomButton}
            onPress={() => handleQuickAction('view-all')}
          >
            <Ionicons name="list" size={20} color="#FF6B35" />
            <ThemedText style={styles.bottomButtonText}>View All</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.bottomButton}
            onPress={() => handleQuickAction('expenses-summary')}
          >
            <Ionicons name="analytics" size={20} color="#FF6B35" />
            <ThemedText style={styles.bottomButtonText}>Expenses</ThemedText>
          </TouchableOpacity>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  timeContainer: {
    flex: 1,
  },
  timeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 16,
    color: '#B0B0B0',
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  greetingText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subGreetingText: {
    fontSize: 16,
    color: '#B0B0B0',
    lineHeight: 22,
  },
  voiceSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  voiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recordingButton: {
    backgroundColor: '#FF4444',
    shadowColor: '#FF4444',
  },
  voiceButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
  recordingIndicator: {
    marginLeft: 12,
  },
  recordingText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  featuresSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  featuresGrid: {
    gap: 16,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryFeatureCard: {
    backgroundColor: '#FF6B35',
    borderLeftWidth: 0,
  },
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  primaryFeatureTitle: {
    color: '#1A1A1A',
  },
  featureSubtitle: {
    fontSize: 14,
    color: '#B0B0B0',
    lineHeight: 20,
  },
  primaryFeatureSubtitle: {
    color: 'rgba(26, 26, 26, 0.7)',
  },
  recentSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  viewAllText: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '500',
  },
  recentEntryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  recentEntryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  recentEntryContent: {
    flex: 1,
  },
  recentEntryTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  recentEntryTime: {
    fontSize: 12,
    color: '#B0B0B0',
  },
  recentEntryAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#B0B0B0',
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  bottomButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 53, 0.3)',
  },
  bottomButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B35',
  },
});