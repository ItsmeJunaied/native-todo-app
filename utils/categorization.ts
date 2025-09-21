import { CategorizedData, Category } from '../types';

const expenseKeywords = [
  'spent', 'spend', 'cost', 'paid', 'bought', 'purchase', 'expense', 'bill',
  'taka', 'dollar', 'dollars', 'rupee', 'rupees', 'tk', '$', '₹', '৳'
];

const taskKeywords = [
  'remind', 'reminder', 'call', 'meet', 'meeting', 'appointment', 'schedule',
  'todo', 'task', 'do', 'need to', 'have to', 'should', 'must', 'deadline'
];

const timeKeywords = [
  'today', 'tomorrow', 'yesterday', 'morning', 'afternoon', 'evening', 'night',
  'am', 'pm', 'o\'clock', 'at', 'by', 'before', 'after'
];

const currencyPatterns = [
  /(\d+(?:\.\d{2})?)\s*(taka|tk|৳)/gi,
  /(\d+(?:\.\d{2})?)\s*(dollar|dollars|\$)/gi,
  /(\d+(?:\.\d{2})?)\s*(rupee|rupees|₹)/gi,
  /(\d+(?:\.\d{2})?)\s*(tk)/gi
];

const timePatterns = [
  /(\d{1,2}):(\d{2})\s*(am|pm)/gi,
  /(\d{1,2})\s*(am|pm)/gi,
  /(\d{1,2})\s*o\'?clock/gi,
  /at\s+(\d{1,2}):?(\d{2})?\s*(am|pm)?/gi
];

const datePatterns = [
  /(today|tomorrow|yesterday)/gi,
  /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/gi,
  /(\d{1,2})-(\d{1,2})-(\d{2,4})/gi
];

export function categorizeInput(input: string): CategorizedData {
  const lowerInput = input.toLowerCase();
  
  const expenseScore = calculateScore(lowerInput, expenseKeywords);
  const taskScore = calculateScore(lowerInput, taskKeywords);
  
  let category: Category;
  let title = '';
  let amount: number | undefined;
  let currency = 'taka';
  let date: Date | undefined;
  let time: string | undefined;
  let content = input;
  
  if (expenseScore > taskScore && expenseScore > 0) {
    category = 'Expense';
    const extractedAmount = extractAmount(input);
    if (extractedAmount) {
      amount = extractedAmount.value;
      currency = extractedAmount.currency;
    }
    
    const extractedDate = extractDate(input);
    if (extractedDate) {
      date = extractedDate;
    }
    
    title = extractTitle(input, 'expense');
  } else if (taskScore > 0) {
    category = 'Task';
    const extractedTime = extractTime(input);
    if (extractedTime) {
      time = extractedTime;
    }
    
    const extractedDate = extractDate(input);
    if (extractedDate) {
      date = extractedDate;
    }
    
    title = extractTitle(input, 'task');
  } else {
    category = 'Note';
    title = input.length > 50 ? input.substring(0, 50) + '...' : input;
  }
  
  return {
    category,
    title,
    amount,
    currency,
    date,
    time,
    content: category === 'Note' ? input : undefined,
    description: category !== 'Note' ? input : undefined
  };
}

function calculateScore(text: string, keywords: string[]): number {
  return keywords.reduce((score, keyword) => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    const matches = text.match(regex);
    return score + (matches ? matches.length : 0);
  }, 0);
}

function extractAmount(input: string): { value: number; currency: string } | null {
  for (const pattern of currencyPatterns) {
    const match = input.match(pattern);
    if (match) {
      const value = parseFloat(match[1]);
      const currency = match[2].toLowerCase();
      return { value, currency };
    }
  }
  
  const numberMatch = input.match(/(\d+(?:\.\d{2})?)/);
  if (numberMatch) {
    return { value: parseFloat(numberMatch[1]), currency: 'taka' };
  }
  
  return null;
}

function extractTime(input: string): string | undefined {
  for (const pattern of timePatterns) {
    const match = input.match(pattern);
    if (match) {
      return match[0];
    }
  }
  
  for (const keyword of timeKeywords) {
    if (input.toLowerCase().includes(keyword)) {
      return keyword;
    }
  }
  
  return undefined;
}

function extractDate(input: string): Date | undefined {
  const now = new Date();
  
  for (const pattern of datePatterns) {
    const match = input.match(pattern);
    if (match) {
      const dateStr = match[0].toLowerCase();
      
      if (dateStr === 'today') {
        return now;
      } else if (dateStr === 'tomorrow') {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow;
      } else if (dateStr === 'yesterday') {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        return yesterday;
      } else if (match.length >= 4) {
        const month = parseInt(match[1]);
        const day = parseInt(match[2]);
        const year = parseInt(match[3]);
        return new Date(year, month - 1, day);
      }
    }
  }
  
  return undefined;
}

function extractTitle(input: string, type: 'expense' | 'task'): string {
  let title = input;
  
  if (type === 'expense') {
    const expenseWords = ['spent', 'spend', 'cost', 'paid', 'bought', 'purchase'];
    for (const word of expenseWords) {
      const index = title.toLowerCase().indexOf(word);
      if (index !== -1) {
        title = title.substring(index + word.length).trim();
        break;
      }
    }
    
    const onIndex = title.toLowerCase().indexOf(' on ');
    if (onIndex !== -1) {
      title = title.substring(onIndex + 4).trim();
    }
  } else if (type === 'task') {
    const taskWords = ['remind', 'call', 'meet', 'todo', 'task', 'do'];
    for (const word of taskWords) {
      const index = title.toLowerCase().indexOf(word);
      if (index !== -1) {
        title = title.substring(index + word.length).trim();
        break;
      }
    }
    
    const toIndex = title.toLowerCase().indexOf(' to ');
    if (toIndex !== -1) {
      title = title.substring(toIndex + 4).trim();
    }
  }
  
  const timeIndex = title.search(/\d{1,2}:\d{2}|\d{1,2}\s*(am|pm)|today|tomorrow|yesterday/gi);
  if (timeIndex !== -1) {
    title = title.substring(0, timeIndex).trim();
  }
  
  const amountIndex = title.search(/\d+(?:\.\d{2})?\s*(taka|tk|dollar|rupee)/gi);
  if (amountIndex !== -1) {
    title = title.substring(0, amountIndex).trim();
  }
  
  return title || input.substring(0, 30);
}
