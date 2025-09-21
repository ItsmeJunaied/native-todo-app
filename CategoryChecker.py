#!/usr/bin/env python3
"""
Enhanced Text Category Detector with Information Extraction
Automatically categorizes user input and extracts relevant details
"""

import spacy
import re
from datetime import datetime, timedelta
from typing import Dict, Optional, List
import json

import utils.transport
import utils.session
class EnhancedTextCategorizer:
    def __init__(self):
        """Initialize the categorizer with spaCy model and keyword sets."""
        try:
            # Load English language model
            self.nlp = spacy.load("en_core_web_sm")
        except OSError:
            print("Error: spaCy English model not found.")
            print("Please install it with: python -m spacy download en_core_web_sm")
            exit(1)
        
        # Define keyword sets for each category
        self.expense_keywords = {
            'spent', 'spend', 'spending', 'bought', 'buy', 'purchase', 'purchased',
            'paid', 'pay', 'paying', 'cost', 'costs', 'costed', 'price', 'priced',
            'bill', 'bills', 'invoice', 'receipt', 'expense', 'expenses',
            'money', 'cash', 'card', 'credit', 'debit', 'transaction',
            'dollar', 'dollars', 'euro', 'euros', 'pound', 'pounds',
            'cent', 'cents', 'fee', 'fees', 'charge', 'charged'
        }
        
        self.task_keywords = {
            'remind', 'reminder', 'remember', 'schedule', 'scheduled', 'appointment',
            'meeting', 'call', 'email', 'text', 'message', 'contact',
            'todo', 'task', 'tasks', 'deadline', 'due', 'finish', 'complete',
            'work', 'project', 'assignment', 'homework', 'study',
            'tomorrow', 'today', 'later', 'tonight', 'morning', 'afternoon',
            'evening', 'weekly', 'daily', 'monthly', 'urgent', 'important',
            'alarm', 'alert', 'notify', 'notification'
        }
        
        # Time-related patterns
        self.time_patterns = [
            r'\b\d{1,2}:\d{2}\s*(am|pm)?\b',  # Time format (5:30, 5:30pm)
            r'\b\d{1,2}\s*(am|pm)\b',         # Time format (5pm, 10am)
            r'\bat\s+\d{1,2}',                # "at 5", "at 10"
        ]
        
        # Money-related patterns with groups for extraction
        self.money_patterns = [
            r'\$(\d+\.?\d*)',                 # $10, $10.50
            r'(\d+\.?\d*)\s*dollars?',        # 10 dollars, 5 dollar
            r'(\d+\.?\d*)\s*cents?',          # 50 cents, 25 cent
            r'(\d+\.?\d*)\s*bucks?',          # 10 bucks
            r'(\d+\.\d{2})',                  # 10.50 (likely money)
        ]
        
        # Relative time mappings
        self.relative_time_map = {
            'today': 0,
            'tomorrow': 1,
            'tonight': 0,
            'morning': 0,
            'afternoon': 0,
            'evening': 0,
            'next week': 7,
            'next monday': None,  # Calculated dynamically
            'next tuesday': None,
            'next wednesday': None,
            'next thursday': None,
            'next friday': None,
            'next saturday': None,
            'next sunday': None,
        }

    def extract_amount(self, text: str) -> Optional[str]:
        """Extract monetary amount from text."""
        text_lower = text.lower()
        
        # Try each money pattern
        for pattern in self.money_patterns:
            match = re.search(pattern, text_lower)
            if match:
                amount = match.group(1)
                
                # Determine currency/unit
                if '$' in text or 'dollar' in text_lower:
                    return f"${amount}"
                elif 'cent' in text_lower:
                    return f"{amount} cents"
                elif 'buck' in text_lower:
                    return f"{amount} bucks"
                elif 'euro' in text_lower:
                    return f"€{amount}"
                elif 'pound' in text_lower:
                    return f"£{amount}"
                else:
                    return f"${amount}"  # Default to dollars
        
        return None

    def extract_datetime(self, text: str) -> Optional[str]:
        """Extract date and time information from text."""
        text_lower = text.lower()
        doc = self.nlp(text_lower)
        
        extracted_parts = []
        
        # Extract time patterns
        for pattern in self.time_patterns:
            match = re.search(pattern, text_lower)
            if match:
                extracted_parts.append(match.group(0))
        
        # Extract date-related entities and keywords
        for ent in doc.ents:
            if ent.label_ in ['TIME', 'DATE']:
                extracted_parts.append(ent.text)
        
        # Look for relative time words
        relative_times = []
        for word in ['today', 'tomorrow', 'tonight', 'morning', 'afternoon', 'evening']:
            if word in text_lower:
                relative_times.append(word)
        
        # Look for days of the week
        days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
        for day in days:
            if day in text_lower:
                if 'next' in text_lower:
                    extracted_parts.append(f"next {day}")
                else:
                    extracted_parts.append(day)
        
        # Combine all extracted time information
        all_parts = extracted_parts + relative_times
        if all_parts:
            return " ".join(set(all_parts))
        
        return None

    def extract_alarm_time(self, text: str) -> Optional[str]:
        """Extract alarm or notification time from text."""
        text_lower = text.lower()
        
        # Look for alarm/notification keywords with time
        alarm_keywords = ['alarm', 'alert', 'notify', 'notification', 'remind', 'reminder']
        
        # Check if text contains alarm-related keywords
        has_alarm_keyword = any(keyword in text_lower for keyword in alarm_keywords)
        
        if has_alarm_keyword:
            # Extract time information when alarm keywords are present
            datetime_info = self.extract_datetime(text)
            if datetime_info:
                return datetime_info
        
        # Look for specific alarm patterns like "set alarm for 7am"
        alarm_patterns = [
            r'(?:set\s+)?(?:alarm|alert|reminder)\s+(?:for\s+)?(\d{1,2}:\d{2}\s*(?:am|pm)?)',
            r'(?:set\s+)?(?:alarm|alert|reminder)\s+(?:for\s+)?(\d{1,2}\s*(?:am|pm))',
            r'(?:wake\s+me\s+up|remind\s+me)\s+(?:at\s+)?(\d{1,2}:\d{2}\s*(?:am|pm)?)',
            r'(?:wake\s+me\s+up|remind\s+me)\s+(?:at\s+)?(\d{1,2}\s*(?:am|pm))',
        ]
        
        for pattern in alarm_patterns:
            match = re.search(pattern, text_lower)
            if match:
                return match.group(1)
        
        return None

    def detect_category(self, text: str) -> str:
        """Detect the category of the input text."""
        if not text or not text.strip():
            return "Note"
        
        text_lower = text.lower().strip()
        doc = self.nlp(text_lower)
        
        # Extract tokens and lemmas
        tokens = set(token.lemma_.lower() for token in doc if not token.is_stop and not token.is_punct)
        words = set(text_lower.split())
        
        # Check for money patterns first (high confidence indicator)
        for pattern in self.money_patterns:
            if re.search(pattern, text_lower):
                return "Expense"
        
        # Check for expense keywords
        expense_matches = len(self.expense_keywords.intersection(tokens)) + \
                         len(self.expense_keywords.intersection(words))
        
        # Check for time patterns
        time_pattern_found = any(re.search(pattern, text_lower) for pattern in self.time_patterns)
        
        # Check for task keywords
        task_matches = len(self.task_keywords.intersection(tokens)) + \
                      len(self.task_keywords.intersection(words))
        
        # Enhanced detection using spaCy entities
        entities = [ent.label_ for ent in doc.ents]
        
        # Check for money-related entities
        if any(label in ['MONEY', 'CARDINAL'] for label in entities):
            if expense_matches > 0 or any(re.search(pattern, text_lower) for pattern in self.money_patterns):
                return "Expense"
        
        # Check for time-related entities
        if any(label in ['TIME', 'DATE'] for label in entities) or time_pattern_found:
            if task_matches > 0:
                return "Task"
            action_words = {'remind', 'call', 'meet', 'do', 'go', 'visit', 'attend', 'finish', 'complete'}
            if any(word in words for word in action_words):
                return "Task"
        
        # Decision logic
        if expense_matches >= 2:
            return "Expense"
        elif task_matches >= 2 or (task_matches >= 1 and time_pattern_found):
            return "Task"
        elif expense_matches > 0 and expense_matches > task_matches:
            return "Expense"
        elif task_matches > 0 and task_matches > expense_matches:
            return "Task"
        
        return "Note"

    def analyze_text(self, text: str) -> Dict:
        """
        Comprehensive analysis of input text.
        
        Returns:
            Dict with category, amount, datetime, alarm_time, and note_text
        """
        result = {
            "category": self.detect_category(text),
            "amount": None,
            "datetime": None,
            "alarm_time": None,
            "note_text": text.strip()
        }
        
        # Extract specific information based on category
        if result["category"] == "Expense":
            result["amount"] = self.extract_amount(text)
        
        if result["category"] == "Task":
            result["datetime"] = self.extract_datetime(text)
            result["alarm_time"] = self.extract_alarm_time(text)
        
        # For any category, check for alarm information
        if not result["alarm_time"]:
            result["alarm_time"] = self.extract_alarm_time(text)
        
        return result

def main():
    """Main function to run the enhanced text categorizer."""
    print("🔍 Enhanced Text Category Detector & Information Extractor")
    print("Enter text to categorize and extract information")
    print("Type 'exit' to quit\n")
    
    categorizer = EnhancedTextCategorizer()
    
    while True:
        try:
            user_input = input("Enter text: ").strip()
            
            if user_input.lower() == 'exit':
                print("👋 Goodbye!")
                break
            
            if not user_input:
                print("Please enter some text.\n")
                continue
            
            # Analyze the text
            result = categorizer.analyze_text(user_input)
            
            # Display results
            print(f"\n📊 Analysis Results:")
            print(f"Category: {result['category']}")
            
            if result['amount']:
                print(f"Amount: {result['amount']}")
            
            if result['datetime']:
                print(f"Date/Time: {result['datetime']}")
            
            if result['alarm_time']:
                print(f"Alarm/Notification Time: {result['alarm_time']}")
            
            print(f"Note Text: {result['note_text']}")
            print("-" * 50)
            
        except KeyboardInterrupt:
            print("\n👋 Goodbye!")
            break
        except Exception as e:
            print(f"Error processing text: {e}\n")

# Test function to demonstrate capabilities
def test_examples():
    """Test the categorizer with example inputs."""
    categorizer = EnhancedTextCategorizer()
    
    test_cases = [
        "I spent 10 dollars on lunch",
        "Tomorrow at 5pm remind me to call mom", 
        "Set alarm for 7:30am tomorrow",
        "Wifi password is abcd1234",
        "Meeting with client at 2pm next Tuesday",
        "Bought coffee for $4.50 this morning",
        "Remind me to pay bills tonight",
        "Come and move that in my direction"
    ]
    
    print("🧪 Test Results:\n")
    for test_case in test_cases:
        result = categorizer.analyze_text(test_case)
        print(f"Input: '{test_case}'")
        print(f"Result: {json.dumps(result, indent=2)}")
        print("-" * 60)

if __name__ == "__main__":
    main()
    # Uncomment the line below to run tests instead
    # test_examples()