import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { StorageService } from '@/services/storage';
import { SnapTaskEntry } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';

type Period = 'daily' | 'weekly' | 'monthly';

export default function ExpensesScreen() {
  const router = useRouter();
  const [expenses, setExpenses] = useState<SnapTaskEntry[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('daily');
  const [totalAmount, setTotalAmount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadExpenses = async () => {
    try {
      const periodExpenses = await StorageService.getExpensesByPeriod(selectedPeriod);
      const total = await StorageService.getTotalExpenses(selectedPeriod);
      
      setExpenses(periodExpenses);
      setTotalAmount(total);
    } catch (error) {
      Alert.alert('Error', `Failed to load expenses: ${error}`);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [selectedPeriod])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadExpenses();
  };

  const handleDeleteExpense = (expenseId: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await StorageService.deleteEntry(expenseId);
              loadExpenses();
            } catch (error) {
              Alert.alert('Error', `Failed to delete expense: ${error}`);
            }
          },
        },
      ]
    );
  };

  const formatCurrency = (amount: number, currency: string) => {
    return `${amount.toFixed(2)} ${currency}`;
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const getPeriodLabel = (period: Period) => {
    switch (period) {
      case 'daily':
        return 'Today';
      case 'weekly':
        return 'This Week';
      case 'monthly':
        return 'This Month';
      default:
        return 'Today';
    }
  };

  const getExpenseCategoryIcon = (title: string) => {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes('food') || lowerTitle.includes('dinner') || lowerTitle.includes('lunch')) {
      return 'restaurant';
    } else if (lowerTitle.includes('transport') || lowerTitle.includes('taxi') || lowerTitle.includes('bus')) {
      return 'car';
    } else if (lowerTitle.includes('shopping') || lowerTitle.includes('store')) {
      return 'bag';
    } else if (lowerTitle.includes('medical') || lowerTitle.includes('doctor') || lowerTitle.includes('medicine')) {
      return 'medical';
    } else if (lowerTitle.includes('entertainment') || lowerTitle.includes('movie') || lowerTitle.includes('game')) {
      return 'game-controller';
    } else {
      return 'receipt';
    }
  };

  const renderPeriodSelector = () => (
    <ThemedView style={styles.periodSelector}>
      {(['daily', 'weekly', 'monthly'] as Period[]).map((period) => (
        <TouchableOpacity
          key={period}
          style={[
            styles.periodButton,
            selectedPeriod === period && styles.selectedPeriod
          ]}
          onPress={() => setSelectedPeriod(period)}
        >
          <ThemedText
            style={[
              styles.periodText,
              selectedPeriod === period && styles.selectedPeriodText
            ]}
          >
            {getPeriodLabel(period)}
          </ThemedText>
        </TouchableOpacity>
      ))}
    </ThemedView>
  );

  const renderTotalCard = () => (
    <ThemedView style={styles.totalCard}>
      <ThemedView style={styles.totalHeader}>
        <ThemedView style={styles.totalIconContainer}>
          <Ionicons name="analytics" size={24} color="#4ECDC4" />
        </ThemedView>
        <ThemedText style={styles.totalLabel}>
          Total {getPeriodLabel(selectedPeriod)}
        </ThemedText>
      </ThemedView>
      <ThemedText style={styles.totalAmount}>
        {formatCurrency(totalAmount, 'taka')}
      </ThemedText>
      <ThemedText style={styles.totalCount}>
        {expenses.length} expense{expenses.length !== 1 ? 's' : ''}
      </ThemedText>
    </ThemedView>
  );

  const renderExpenseItem = (item: SnapTaskEntry) => {
    if (item.category !== 'Expense' || !('amount' in item)) return null;

    return (
      <ThemedView key={item.id} style={styles.expenseItem}>
        <ThemedView style={styles.expenseIconContainer}>
          <Ionicons
            name={getExpenseCategoryIcon(item.title)}
            size={24}
            color="#4ECDC4"
          />
        </ThemedView>
        
        <ThemedView style={styles.expenseContent}>
          <ThemedText style={styles.expenseTitle} numberOfLines={1}>
            {item.title}
          </ThemedText>
          <ThemedText style={styles.expenseDate}>
            {formatDate(item.createdAt)}
          </ThemedText>
          {item.description && (
            <ThemedText style={styles.expenseDescription} numberOfLines={1}>
              {item.description}
            </ThemedText>
          )}
        </ThemedView>
        
        <ThemedView style={styles.expenseAmountContainer}>
          <ThemedText style={styles.expenseAmount}>
            {formatCurrency(item.amount, item.currency)}
          </ThemedText>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteExpense(item.id)}
          >
            <Ionicons name="trash" size={16} color="#FF4444" />
          </TouchableOpacity>
        </ThemedView>
      </ThemedView>
    );
  };

  const renderEmptyState = () => (
    <ThemedView style={styles.emptyContainer}>
      <Ionicons name="card-outline" size={64} color="#666" />
      <ThemedText style={styles.emptyText}>
        No expenses found
      </ThemedText>
      <ThemedText style={styles.emptySubtext}>
        {selectedPeriod === 'daily' 
          ? 'No expenses recorded today'
          : `No expenses recorded ${getPeriodLabel(selectedPeriod).toLowerCase()}`
        }
      </ThemedText>
    </ThemedView>
  );

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText style={styles.loadingText}>Loading expenses...</ThemedText>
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
        <ThemedText style={styles.headerTitle}>Expenses Summary</ThemedText>
        <ThemedView style={styles.placeholder} />
      </ThemedView>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderPeriodSelector()}
        {renderTotalCard()}
        
        <ThemedView style={styles.expensesList}>
          <ThemedText style={styles.listTitle}>Expenses</ThemedText>
          {expenses.length > 0 ? (
            expenses.map(renderExpenseItem)
          ) : (
            renderEmptyState()
          )}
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
  content: {
    flex: 1,
  },
  periodSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#1A1A1A',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  periodButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#2A2A2A',
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  selectedPeriod: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  periodText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#B0B0B0',
  },
  selectedPeriodText: {
    color: '#FFFFFF',
  },
  totalCard: {
    backgroundColor: '#2A2A2A',
    margin: 20,
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  totalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4ECDC420',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  totalAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#4ECDC4',
    marginBottom: 8,
  },
  totalCount: {
    fontSize: 14,
    color: '#B0B0B0',
  },
  expensesList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#FFFFFF',
  },
  expenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  expenseIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4ECDC420',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  expenseContent: {
    flex: 1,
  },
  expenseTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#FFFFFF',
  },
  expenseDate: {
    fontSize: 12,
    color: '#B0B0B0',
    marginBottom: 2,
  },
  expenseDescription: {
    fontSize: 12,
    color: '#666',
  },
  expenseAmountContainer: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
    marginBottom: 4,
  },
  deleteButton: {
    padding: 4,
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