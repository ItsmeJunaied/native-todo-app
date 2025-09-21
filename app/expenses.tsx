import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { StorageService } from '@/services/storage';
import { SnapTaskEntry } from '@/types';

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
        <Ionicons name="analytics" size={24} color="#4ECDC4" />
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
            <Ionicons name="trash" size={16} color="#FF6B6B" />
          </TouchableOpacity>
        </ThemedView>
      </ThemedView>
    );
  };

  const renderEmptyState = () => (
    <ThemedView style={styles.emptyContainer}>
      <Ionicons name="card-outline" size={64} color="#ccc" />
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
        <ThemedText>Loading expenses...</ThemedText>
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
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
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
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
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
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  periodButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  selectedPeriod: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  periodText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  selectedPeriodText: {
    color: 'white',
  },
  totalCard: {
    backgroundColor: 'white',
    margin: 20,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  totalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    color: '#333',
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4ECDC4',
    marginBottom: 4,
  },
  totalCount: {
    fontSize: 14,
    color: '#666',
  },
  expensesList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#333',
  },
  expenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  expenseIconContainer: {
    marginRight: 12,
  },
  expenseContent: {
    flex: 1,
  },
  expenseTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#333',
  },
  expenseDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  expenseDescription: {
    fontSize: 12,
    color: '#999',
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
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});
