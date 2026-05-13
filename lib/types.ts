// Core types for QA Cashier Testing Application

export type UserRole = 'admin' | 'cashier';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface Denomination {
  id: string;
  value: number;
  label: string;
  currencyId: string;
}

export interface Currency {
  id: string;
  code: string;
  name: string;
  symbol: string;
  denominations: Denomination[];
  allowNegativeBalance: boolean;
  allowDecimalDenominations: boolean;
  exchangeRate: number; // Value of 1 unit of this currency in base currency (e.g., 3.68)
}

export type TransactionType = 'float' | 'pay-in' | 'pay-out' | 'drop' | 'transfer';

export interface TransactionDenomination {
  denominationId: string;
  denominationValue: number;
  denominationLabel: string;
  quantity: number;
  total: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  userId: string;
  targetUserId?: string;
  currencyId: string;
  currencyCode: string;
  denominations: TransactionDenomination[];
  cardAmount?: number;
  walletAmount?: number;
  totalAmount: number;
  timestamp: string;
  notes?: string;
}

export interface CashBalance {
  currencyId: string;
  currencyCode: string;
  currencySymbol: string;
  denominations: {
    denominationId: string;
    denominationValue: number;
    denominationLabel: string;
    quantity: number;
    total: number;
  }[];
  totalBalance: number;
  cardBalance: number;
  walletBalance: number;
  totalCombinedBalance: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
}

export interface Settings {
  allowNegativeBalances: boolean;
  allowDecimalDenominations: boolean;
  defaultCurrency: string;
  baseCurrencyId: string; // The currency used as a base for conversion totals
  highlightDiscrepancies: boolean;
}

export interface AppState {
  users: User[];
  currencies: Currency[];
  transactions: Transaction[];
  notes: Note[];
  settings: Settings;
  currentUser: User | null;
}

// Test scenario for import/export
export interface TestScenario {
  name: string;
  description: string;
  transactions: Omit<Transaction, 'id' | 'timestamp'>[];
}
