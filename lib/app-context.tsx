'use client';

import React, { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type {
  User,
  Currency,
  Transaction,
  Settings,
  AppState,
  CashBalance,
  Denomination,
  TransactionType,
  TransactionDenomination,
  TestScenario,
  Note,
} from './types';
import {
  loadState,
  saveState,
  generateId,
  calculateAllBalances,
  resetState as resetStoredState,
} from './store';

// Action types
type AppAction =
  | { type: 'SET_STATE'; payload: AppState }
  | { type: 'SET_CURRENT_USER'; payload: User | null }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'ADD_CURRENCY'; payload: Currency }
  | { type: 'UPDATE_CURRENCY'; payload: Currency }
  | { type: 'DELETE_CURRENCY'; payload: string }
  | { type: 'ADD_DENOMINATION'; payload: { currencyId: string; denomination: Denomination } }
  | { type: 'UPDATE_DENOMINATION'; payload: { currencyId: string; denomination: Denomination } }
  | { type: 'DELETE_DENOMINATION'; payload: { currencyId: string; denominationId: string } }
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'DELETE_TRANSACTION'; payload: string }
  | { type: 'CLEAR_TRANSACTIONS' }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<Settings> }
  | { type: 'IMPORT_SCENARIO'; payload: TestScenario }
  | { type: 'TOGGLE_USER_STATUS'; payload: string }
  | { type: 'ADD_NOTE'; payload: Note }
  | { type: 'UPDATE_NOTE'; payload: Note }
  | { type: 'DELETE_NOTE'; payload: string }
  | { type: 'RESET_STATE' };

// Reducer
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_STATE':
      return action.payload;
    
    case 'SET_CURRENT_USER':
      return { ...state, currentUser: action.payload };
    
    case 'ADD_USER':
      return { ...state, users: [...state.users, action.payload] };
    
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map((u) => (u.id === action.payload.id ? action.payload : u)),
        currentUser: state.currentUser?.id === action.payload.id ? action.payload : state.currentUser,
      };
    
    case 'DELETE_USER':
      return {
        ...state,
        users: state.users.filter((u) => u.id !== action.payload),
        currentUser: state.currentUser?.id === action.payload ? null : state.currentUser,
      };
    
    case 'TOGGLE_USER_STATUS':
      return {
        ...state,
        users: state.users.map((u) => (u.id === action.payload ? { ...u, isActive: !u.isActive } : u)),
      };
    
    case 'ADD_CURRENCY':
      return { ...state, currencies: [...state.currencies, action.payload] };
    
    case 'UPDATE_CURRENCY':
      return {
        ...state,
        currencies: state.currencies.map((c) => (c.id === action.payload.id ? action.payload : c)),
      };
    
    case 'DELETE_CURRENCY':
      return {
        ...state,
        currencies: state.currencies.filter((c) => c.id !== action.payload),
        transactions: state.transactions.filter((t) => t.currencyId !== action.payload),
      };
    
    case 'ADD_DENOMINATION': {
      const { currencyId, denomination } = action.payload;
      return {
        ...state,
        currencies: state.currencies.map((c) =>
          c.id === currencyId
            ? { ...c, denominations: [...c.denominations, denomination].sort((a, b) => b.value - a.value) }
            : c
        ),
      };
    }
    
    case 'UPDATE_DENOMINATION': {
      const { currencyId, denomination } = action.payload;
      return {
        ...state,
        currencies: state.currencies.map((c) =>
          c.id === currencyId
            ? {
                ...c,
                denominations: c.denominations
                  .map((d) => (d.id === denomination.id ? denomination : d))
                  .sort((a, b) => b.value - a.value),
              }
            : c
        ),
      };
    }
    
    case 'DELETE_DENOMINATION': {
      const { currencyId, denominationId } = action.payload;
      return {
        ...state,
        currencies: state.currencies.map((c) =>
          c.id === currencyId
            ? { ...c, denominations: c.denominations.filter((d) => d.id !== denominationId) }
            : c
        ),
      };
    }
    
    case 'ADD_TRANSACTION':
      return { ...state, transactions: [...state.transactions, action.payload] };
    
    case 'DELETE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.payload),
      };
    
    case 'CLEAR_TRANSACTIONS':
      return { ...state, transactions: [] };
    
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    
    case 'IMPORT_SCENARIO': {
      const scenario = action.payload;
      const newTransactions: Transaction[] = scenario.transactions.map((t) => ({
        ...t,
        id: generateId(),
        timestamp: new Date().toISOString(),
      }));
      return { ...state, transactions: [...state.transactions, ...newTransactions] };
    }
    
    case 'ADD_NOTE':
      return { ...state, notes: [action.payload, ...state.notes] };
    
    case 'UPDATE_NOTE':
      return {
        ...state,
        notes: state.notes.map((n) => (n.id === action.payload.id ? action.payload : n)),
      };
    
    case 'DELETE_NOTE':
      return { ...state, notes: state.notes.filter((n) => n.id !== action.payload) };
    
    case 'RESET_STATE':
      return resetStoredState();
    
    default:
      return state;
  }
}

// Context types
interface AppContextValue {
  state: AppState;
  balances: CashBalance[];
  dispatch: React.Dispatch<AppAction>;
  // User actions
  setCurrentUser: (user: User | null) => void;
  addUser: (name: string, role: 'admin' | 'cashier') => void;
  updateUser: (user: User) => void;
  deleteUser: (id: string) => void;
  // Currency actions
  addCurrency: (code: string, name: string, symbol: string, exchangeRate: number) => void;
  updateCurrency: (currency: Currency) => void;
  deleteCurrency: (id: string) => void;
  // Denomination actions
  addDenomination: (currencyId: string, value: number, label: string) => void;
  updateDenomination: (currencyId: string, denomination: Denomination) => void;
  deleteDenomination: (currencyId: string, denominationId: string) => void;
  // Transaction actions
  addTransaction: (
    type: TransactionType,
    currencyId: string,
    denominations: TransactionDenomination[],
    notes?: string,
    targetUserId?: string,
    sourceUserId?: string,
    cardAmount?: number,
    walletAmount?: number
  ) => void;
  deleteTransaction: (id: string) => void;
  clearTransactions: () => void;
  // Settings actions
  updateSettings: (settings: Partial<Settings>) => void;
  // Import/Export
  importScenario: (scenario: TestScenario) => void;
  toggleUserStatus: (id: string) => void;
  // Note actions
  addNote: (title: string, content: string) => void;
  updateNote: (note: Note) => void;
  deleteNote: (id: string) => void;
  resetState: () => void;
  // Helpers
  isAdmin: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, null, () => {
    // Initialize with default state - will be replaced on mount
    return {
      users: [],
      currencies: [],
      transactions: [],
      notes: [],
      settings: {
        allowNegativeBalances: false,
        allowDecimalDenominations: true,
        defaultCurrency: 'aed',
        baseCurrencyId: 'usd',
        highlightDiscrepancies: true,
      },
      currentUser: null,
    };
  });
  
  const [isInitialized, setIsInitialized] = React.useState(false);
  
  // Load state from localStorage on mount
  useEffect(() => {
    const storedState = loadState();
    dispatch({ type: 'SET_STATE', payload: storedState });
    setIsInitialized(true);
  }, []);
  
  // Save state to localStorage on changes
  useEffect(() => {
    if (isInitialized) {
      saveState(state);
    }
  }, [state, isInitialized]);
  
  // Calculate balances
  const balances = React.useMemo(
    () => calculateAllBalances(state.transactions, state.currencies),
    [state.transactions, state.currencies]
  );
  
  // Action creators
  const setCurrentUser = (user: User | null) => {
    dispatch({ type: 'SET_CURRENT_USER', payload: user });
  };
  
  const addUser = (name: string, role: 'admin' | 'cashier') => {
    const user: User = {
      id: generateId(),
      name,
      role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_USER', payload: user });
  };
  
  const updateUser = (user: User) => {
    dispatch({ type: 'UPDATE_USER', payload: user });
  };
  
  const deleteUser = (id: string) => {
    dispatch({ type: 'DELETE_USER', payload: id });
  };
  
  const addCurrency = (code: string, name: string, symbol: string, exchangeRate: number) => {
    const currencyId = generateId();
    const defaultDenomValues = [1000, 500, 200, 100, 50, 20, 10, 5, 1];
    
    const currency: Currency = {
      id: currencyId,
      code: code.toUpperCase(),
      name,
      symbol,
      denominations: defaultDenomValues.map(val => ({
        id: generateId(),
        value: val,
        label: val.toString(),
        currencyId: currencyId
      })),
      allowNegativeBalance: false,
      allowDecimalDenominations: false,
      exchangeRate,
    };
    dispatch({ type: 'ADD_CURRENCY', payload: currency });
  };
  
  const updateCurrency = (currency: Currency) => {
    dispatch({ type: 'UPDATE_CURRENCY', payload: currency });
  };
  
  const deleteCurrency = (id: string) => {
    dispatch({ type: 'DELETE_CURRENCY', payload: id });
  };
  
  const addDenomination = (currencyId: string, value: number, label: string) => {
    const denomination: Denomination = {
      id: generateId(),
      value,
      label,
      currencyId,
    };
    dispatch({ type: 'ADD_DENOMINATION', payload: { currencyId, denomination } });
  };
  
  const updateDenomination = (currencyId: string, denomination: Denomination) => {
    dispatch({ type: 'UPDATE_DENOMINATION', payload: { currencyId, denomination } });
  };
  
  const deleteDenomination = (currencyId: string, denominationId: string) => {
    dispatch({ type: 'DELETE_DENOMINATION', payload: { currencyId, denominationId } });
  };
  
  const addTransaction = (
    type: TransactionType,
    currencyId: string,
    denominations: TransactionDenomination[],
    notes?: string,
    targetUserId?: string,
    sourceUserId?: string,
    cardAmount?: number,
    walletAmount?: number
  ) => {
    const currency = state.currencies.find((c) => c.id === currencyId);
    if (!currency || !state.currentUser) return;
    
    const cashTotal = denominations.reduce((sum, d) => sum + d.total, 0);
    const totalAmount = cashTotal + (cardAmount || 0) + (walletAmount || 0);
    
    const transaction: Transaction = {
      id: generateId(),
      type,
      userId: sourceUserId || state.currentUser.id,
      targetUserId,
      currencyId,
      currencyCode: currency.code,
      denominations: denominations.filter((d) => d.quantity !== 0),
      cardAmount,
      walletAmount,
      totalAmount,
      timestamp: new Date().toISOString(),
      notes,
    };
    
    dispatch({ type: 'ADD_TRANSACTION', payload: transaction });
  };
  
  const deleteTransaction = (id: string) => {
    dispatch({ type: 'DELETE_TRANSACTION', payload: id });
  };
  
  const clearTransactions = () => {
    dispatch({ type: 'CLEAR_TRANSACTIONS' });
  };
  
  const updateSettings = (settings: Partial<Settings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: settings });
  };
  
  const importScenario = (scenario: TestScenario) => {
    dispatch({ type: 'IMPORT_SCENARIO', payload: scenario });
  };
  
  const toggleUserStatus = (id: string) => {
    dispatch({ type: 'TOGGLE_USER_STATUS', payload: id });
  };
  
  const resetState = () => {
    dispatch({ type: 'RESET_STATE' });
  };
  
  const addNote = (title: string, content: string) => {
    const note: Note = {
      id: generateId(),
      title,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      userId: state.currentUser?.id || 'unknown',
    };
    dispatch({ type: 'ADD_NOTE', payload: note });
  };

  const updateNote = (note: Note) => {
    const updatedNote = {
      ...note,
      updatedAt: new Date().toISOString(),
    };
    dispatch({ type: 'UPDATE_NOTE', payload: updatedNote });
  };

  const deleteNote = (id: string) => {
    dispatch({ type: 'DELETE_NOTE', payload: id });
  };
  
  const isAdmin = state.currentUser?.role === 'admin';
  
  const value: AppContextValue = {
    state,
    balances,
    dispatch,
    setCurrentUser,
    addUser,
    updateUser,
    deleteUser,
    addCurrency,
    updateCurrency,
    deleteCurrency,
    addDenomination,
    updateDenomination,
    deleteDenomination,
    addTransaction,
    deleteTransaction,
    clearTransactions,
    updateSettings,
    importScenario,
    toggleUserStatus,
    resetState,
    addNote,
    updateNote,
    deleteNote,
    isAdmin,
  };
  
  if (!isInitialized) {
    return null;
  }
  
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
