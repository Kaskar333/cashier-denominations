// Core types for QA Cashier Testing Application

export type UserRole = 'admin' | 'cashier';

export interface User {
  id: string;
  name: string;
  role: UserRole;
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
}

export type TransactionType = 'float' | 'pay-in' | 'pay-out' | 'drop';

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
  currencyId: string;
  currencyCode: string;
  denominations: TransactionDenomination[];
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
}

export interface Settings {
  allowNegativeBalances: boolean;
  allowDecimalDenominations: boolean;
  defaultCurrency: string;
  highlightDiscrepancies: boolean;
}

export interface AppState {
  users: User[];
  currencies: Currency[];
  transactions: Transaction[];
  settings: Settings;
  currentUser: User | null;
}

// Test scenario for import/export
export interface TestScenario {
  name: string;
  description: string;
  transactions: Omit<Transaction, 'id' | 'timestamp'>[];
}
