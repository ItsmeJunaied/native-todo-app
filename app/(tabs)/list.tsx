import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { StorageService } from '@/services/storage';
import { Category, SnapTaskEntry } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    Alert,
    FlatList,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';

export default function ListScreen() {
  const router = useRouter();
  const [entries, setEntries] = useState<SnapTaskEntry[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<SnapTaskEntry[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadEntries = async () => {
    try {
      const allEntries = await StorageService.getAllEntries();
      const sortedEntries = allEntries.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setEntries(sortedEntries);
      filterEntries(sortedEntries, selectedCategory);
    } catch (error) {
      Alert.alert('Error', `Failed to load entries: ${error}`);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const filterEntries = (entriesList: SnapTaskEntry[], category: Category | 'All') => {
    if (category === 'All') {
      setFilteredEntries(entriesList);
    } else {
      setFilteredEntries(entriesList.filter(entry => entry.category === category));
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadEntries();
  };

  const handleDeleteEntry = (entryId: string) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await StorageService.deleteEntry(entryId);
              loadEntries();
            } catch (error) {
              Alert.alert('Error', `Failed to delete entry: ${error}`);
            }
          },
        },
      ]
    );
  };

  const handleEditEntry = (entry: SnapTaskEntry) => {
    router.push({
      pathname: '/form',
      params: {
        editMode: 'true',
        entryId: entry.id,
        type: entry.category,
        title: entry.title,
        ...(entry.category === 'Expense' && {
          amount: entry.amount?.toString(),
          currency: entry.currency,
          date: entry.date?.toISOString(),
        }),
        ...(entry.category === 'Task' && {
          dueDate: entry.dueDate?.toISOString(),
          dueTime: entry.dueTime,
          description: entry.description,
        }),
        ...(entry.category === 'Note' && {
          content: entry.content,
          isVoiceNote: entry.isVoiceNote?.toString(),
          audioUri: entry.audioUri,
        }),
      },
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

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const renderEntry = ({ item }: { item: SnapTaskEntry }) => (
    <TouchableOpacity
      style={styles.entryCard}
      onPress={() => handleEditEntry(item)}
      activeOpacity={0.8}
    >
      <ThemedView style={styles.entryHeader}>
        <ThemedView style={[styles.entryIconContainer, { backgroundColor: getCategoryColor(item.category) + '20' }]}>
          <Ionicons
            name={getCategoryIcon(item.category)}
            size={24}
            color={getCategoryColor(item.category)}
          />
        </ThemedView>
        <ThemedView style={styles.entryContent}>
          <ThemedText style={styles.entryTitle} numberOfLines={1}>
            {item.title}
          </ThemedText>
          <ThemedText style={styles.entryDate}>
            {formatDate(item.createdAt)}
          </ThemedText>
        </ThemedView>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteEntry(item.id)}
        >
          <Ionicons name="trash" size={20} color="#FF4444" />
        </TouchableOpacity>
      </ThemedView>

      {item.category === 'Expense' && 'amount' in item && (
        <ThemedView style={styles.expenseDetails}>
          <ThemedText style={[styles.expenseAmount, { color: getCategoryColor(item.category) }]}>
            {item.amount} {item.currency}
          </ThemedText>
          {item.date && (
            <ThemedText style={styles.expenseDate}>
              {item.date.toLocaleDateString()}
            </ThemedText>
          )}
        </ThemedView>
      )}

      {item.category === 'Task' && 'dueDate' in item && (
        <ThemedView style={styles.taskDetails}>
          {item.dueDate && (
            <ThemedText style={[styles.taskDueDate, { color: getCategoryColor(item.category) }]}>
              Due: {item.dueDate.toLocaleDateString()}
            </ThemedText>
          )}
          {item.dueTime && (
            <ThemedText style={styles.taskDueTime}>
              {item.dueTime}
            </ThemedText>
          )}
        </ThemedView>
      )}

      {item.category === 'Note' && 'content' in item && (
        <ThemedText style={styles.noteContent} numberOfLines={2}>
          {item.content}
        </ThemedText>
      )}

      {item.description && (
        <ThemedText style={styles.entryDescription} numberOfLines={2}>
          {item.description}
        </ThemedText>
      )}
    </TouchableOpacity>
  );

  const renderCategoryFilter = () => (
    <ThemedView style={styles.filterContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {(['All', 'Expense', 'Task', 'Note'] as const).map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.filterButton,
              selectedCategory === category && styles.selectedFilter
            ]}
            onPress={() => {
              setSelectedCategory(category);
              filterEntries(entries, category);
            }}
          >
            <ThemedText
              style={[
                styles.filterText,
                selectedCategory === category && styles.selectedFilterText
              ]}
            >
              {category}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </ThemedView>
  );

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText style={styles.loadingText}>Loading entries...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <ThemedText style={styles.headerTitle}>All Entries</ThemedText>
        <ThemedView style={styles.placeholder} />
      </ThemedView>

      {renderCategoryFilter()}

      <FlatList
        data={filteredEntries}
        renderItem={renderEntry}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <ThemedView style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={64} color="#666" />
            <ThemedText style={styles.emptyText}>
              No entries found
            </ThemedText>
            <ThemedText style={styles.emptySubtext}>
              {selectedCategory === 'All' 
                ? 'Create your first entry from the home screen'
                : `No ${selectedCategory.toLowerCase()} entries found`
              }
            </ThemedText>
          </ThemedView>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
  },
  loadingText: {
    fontSize: 16,
    color: '#B0B0B0',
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
  filterContainer: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#1A1A1A',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#2A2A2A',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  selectedFilter: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF6B35',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#B0B0B0',
  },
  selectedFilterText: {
    color: '#FFFFFF',
  },
  listContainer: {
    padding: 20,
  },
  entryCard: {
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  entryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  entryContent: {
    flex: 1,
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#FFFFFF',
  },
  entryDate: {
    fontSize: 12,
    color: '#B0B0B0',
  },
  deleteButton: {
    padding: 8,
  },
  expenseDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  expenseDate: {
    fontSize: 12,
    color: '#B0B0B0',
  },
  taskDetails: {
    marginBottom: 8,
  },
  taskDueDate: {
    fontSize: 14,
    marginBottom: 2,
    fontWeight: '500',
  },
  taskDueTime: {
    fontSize: 12,
    color: '#B0B0B0',
  },
  noteContent: {
    fontSize: 14,
    color: '#B0B0B0',
    marginBottom: 8,
    lineHeight: 20,
  },
  entryDescription: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#B0B0B0',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});