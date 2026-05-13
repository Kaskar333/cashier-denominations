import type {
  User,
  Currency,
  Transaction,
  Settings,
  AppState,
  CashBalance,
  Denomination,
} from './types';

const STORAGE_KEY = 'qa-cashier-app-state';

// Default currencies with denominations
const defaultCurrencies: Currency[] = [
  {
    id: 'aed',
    code: 'AED',
    name: 'UAE Dirham',
    symbol: 'د.إ',
    allowNegativeBalance: false,
    allowDecimalDenominations: false,
    exchangeRate: 3.68,
    denominations: [
      { id: 'aed-1000', value: 1000, label: '1000', currencyId: 'aed' },
      { id: 'aed-500', value: 500, label: '500', currencyId: 'aed' },
      { id: 'aed-200', value: 200, label: '200', currencyId: 'aed' },
      { id: 'aed-100', value: 100, label: '100', currencyId: 'aed' },
      { id: 'aed-50', value: 50, label: '50', currencyId: 'aed' },
      { id: 'aed-20', value: 20, label: '20', currencyId: 'aed' },
      { id: 'aed-10', value: 10, label: '10', currencyId: 'aed' },
      { id: 'aed-5', value: 5, label: '5', currencyId: 'aed' },
      { id: 'aed-1', value: 1, label: '1', currencyId: 'aed' },
      { id: 'aed-050', value: 0.5, label: '0.50', currencyId: 'aed' },
      { id: 'aed-025', value: 0.25, label: '0.25', currencyId: 'aed' },
    ],
  },
  {
    id: 'usd',
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    allowNegativeBalance: false,
    allowDecimalDenominations: false,
    exchangeRate: 1.0,
    denominations: [
      { id: 'usd-100', value: 100, label: '100', currencyId: 'usd' },
      { id: 'usd-50', value: 50, label: '50', currencyId: 'usd' },
      { id: 'usd-20', value: 20, label: '20', currencyId: 'usd' },
      { id: 'usd-10', value: 10, label: '10', currencyId: 'usd' },
      { id: 'usd-5', value: 5, label: '5', currencyId: 'usd' },
      { id: 'usd-1', value: 1, label: '1', currencyId: 'usd' },
      { id: 'usd-025', value: 0.25, label: '0.25 (Quarter)', currencyId: 'usd' },
      { id: 'usd-010', value: 0.1, label: '0.10 (Dime)', currencyId: 'usd' },
      { id: 'usd-005', value: 0.05, label: '0.05 (Nickel)', currencyId: 'usd' },
      { id: 'usd-001', value: 0.01, label: '0.01 (Penny)', currencyId: 'usd' },
    ],
  },
  {
    id: 'eur',
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    allowNegativeBalance: false,
    allowDecimalDenominations: false,
    exchangeRate: 0.92,
    denominations: [
      { id: 'eur-500', value: 500, label: '500', currencyId: 'eur' },
      { id: 'eur-200', value: 200, label: '200', currencyId: 'eur' },
      { id: 'eur-100', value: 100, label: '100', currencyId: 'eur' },
      { id: 'eur-50', value: 50, label: '50', currencyId: 'eur' },
      { id: 'eur-20', value: 20, label: '20', currencyId: 'eur' },
      { id: 'eur-10', value: 10, label: '10', currencyId: 'eur' },
      { id: 'eur-5', value: 5, label: '5', currencyId: 'eur' },
      { id: 'eur-2', value: 2, label: '2', currencyId: 'eur' },
      { id: 'eur-1', value: 1, label: '1', currencyId: 'eur' },
      { id: 'eur-050', value: 0.5, label: '0.50', currencyId: 'eur' },
      { id: 'eur-020', value: 0.2, label: '0.20', currencyId: 'eur' },
      { id: 'eur-010', value: 0.1, label: '0.10', currencyId: 'eur' },
      { id: 'eur-005', value: 0.05, label: '0.05', currencyId: 'eur' },
      { id: 'eur-002', value: 0.02, label: '0.02', currencyId: 'eur' },
      { id: 'eur-001', value: 0.01, label: '0.01', currencyId: 'eur' },
    ],
  },
];

const defaultSettings: Settings = {
  allowNegativeBalances: false,
  allowDecimalDenominations: true,
  defaultCurrency: 'aed',
  baseCurrencyId: 'usd',
  highlightDiscrepancies: true,
};

const defaultUser: User = {
  id: 'admin-1',
  name: 'Admin User',
  role: 'admin',
  isActive: true,
  createdAt: new Date().toISOString(),
};

const initialState: AppState = {
  users: [defaultUser],
  currencies: defaultCurrencies,
  transactions: [],
  notes: [],
  settings: defaultSettings,
  currentUser: defaultUser,
};

// Generate unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// Load state from localStorage
export function loadState(): AppState {
  if (typeof window === 'undefined') {
    return initialState;
  }
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as AppState;
      // Ensure all required fields exist
      return {
        ...initialState,
        ...parsed,
        users: (parsed.users || [defaultUser]).map(u => ({
          ...u,
          isActive: u.isActive !== undefined ? u.isActive : true
        })),
        currencies: (parsed.currencies?.length > 0 ? parsed.currencies : defaultCurrencies).map(c => ({
          ...c,
          exchangeRate: c.exchangeRate !== undefined ? c.exchangeRate : 1.0
        })),
        notes: parsed.notes || [],
        settings: { 
          ...defaultSettings, 
          ...parsed.settings,
          baseCurrencyId: parsed.settings?.baseCurrencyId || defaultSettings.baseCurrencyId
        },
      };
    }
  } catch (error) {
    console.error('Failed to load state from localStorage:', error);
  }
  
  return initialState;
}

// Save state to localStorage
export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Failed to save state to localStorage:', error);
  }
}

// Calculate cash balance for a specific currency
export function calculateCashBalance(
  transactions: Transaction[],
  currency: Currency,
  userId?: string
): CashBalance {
  const denominationBalances = new Map<string, number>();
  let totalCardBalance = 0;
  let totalWalletBalance = 0;
  
  // Initialize all denominations with 0
  currency.denominations.forEach((denom) => {
    denominationBalances.set(denom.id, 0);
  });
  
  // Process transactions
  transactions
    .filter((t) => t.currencyId === currency.id && (!userId || t.userId === userId || t.targetUserId === userId))
    .forEach((transaction) => {
      let multiplier = 0;
      const isActor = transaction.userId === userId;
      const isTarget = transaction.targetUserId === userId;

      if (transaction.type === 'transfer') {
        if (!userId) {
          multiplier = 0; // Net zero for global balance
        } else if (isActor && isTarget) {
          multiplier = 0; // Transferring to yourself is a net zero
        } else if (isActor) {
          multiplier = -1; // Sender
        } else if (isTarget) {
          multiplier = 1; // Receiver
        }
      } else {
        const baseMultiplier = (transaction.type === 'float' || transaction.type === 'pay-in') ? 1 : -1;
        
        if (!userId) {
          multiplier = baseMultiplier; // Global balance
        } else {
          if (transaction.targetUserId) {
            // Recorded on behalf of another user
            if (isTarget) {
              multiplier = baseMultiplier;
            } else if (isActor) {
              multiplier = 0; // The person who logged it doesn't get their balance affected
            }
          } else {
            // Normal transaction
            if (isActor) {
              multiplier = baseMultiplier;
            }
          }
        }
      }
      
      transaction.denominations.forEach((td) => {
        const current = denominationBalances.get(td.denominationId) || 0;
        denominationBalances.set(td.denominationId, current + (td.quantity * multiplier));
      });

      if (transaction.cardAmount) {
        totalCardBalance += (transaction.cardAmount * multiplier);
      }

      if (transaction.walletAmount) {
        totalWalletBalance += (transaction.walletAmount * multiplier);
      }
    });
  
  // Build balance object
  const denominations = currency.denominations.map((denom) => {
    const quantity = denominationBalances.get(denom.id) || 0;
    return {
      denominationId: denom.id,
      denominationValue: denom.value,
      denominationLabel: denom.label,
      quantity,
      total: quantity * denom.value,
    };
  });
  
  const totalBalance = denominations.reduce((sum, d) => sum + d.total, 0);
  
  return {
    currencyId: currency.id,
    currencyCode: currency.code,
    currencySymbol: currency.symbol,
    denominations,
    totalBalance,
    cardBalance: totalCardBalance,
    walletBalance: totalWalletBalance,
    totalCombinedBalance: totalBalance + totalCardBalance + totalWalletBalance,
  };
}

// Calculate all cash balances
export function calculateAllBalances(
  transactions: Transaction[],
  currencies: Currency[],
  userId?: string
): CashBalance[] {
  return currencies.map((currency) => calculateCashBalance(transactions, currency, userId));
}

// Format currency amount
export function formatAmount(amount: number, symbol: string): string {
  return `${symbol}${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Format date/time
export function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// Export transactions to CSV
export function exportToCSV(transactions: Transaction[], currencies: Currency[]): string {
  const headers = [
    'ID',
    'Type',
    'Currency',
    'Total Amount',
    'Card Amount',
    'Timestamp',
    'Notes',
    'Denominations',
  ];
  
  const rows = transactions.map((t) => {
    const currency = currencies.find((c) => c.id === t.currencyId);
    const denomDetails = t.denominations
      .filter((d) => d.quantity > 0)
      .map((d) => `${d.denominationLabel}x${d.quantity}`)
      .join('; ');
    
    return [
      t.id,
      t.type,
      t.currencyCode,
      t.totalAmount.toFixed(2),
      (t.cardAmount || 0).toFixed(2),
      t.timestamp,
      t.notes || '',
      denomDetails,
    ];
  });
  
  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');
  
  return csvContent;
}

// Export balances to CSV
export function exportBalancesToCSV(balances: CashBalance[]): string {
  const headers = ['Currency', 'Denomination', 'Quantity', 'Total'];
  
  const rows: string[][] = [];
  
  balances.forEach((balance) => {
    balance.denominations.forEach((d) => {
      rows.push([
        balance.currencyCode,
        d.denominationLabel,
        d.quantity.toString(),
        d.total.toFixed(2),
      ]);
    });
    rows.push([balance.currencyCode, 'TOTAL', '', balance.totalBalance.toFixed(2)]);
  });
  
  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');
  
  return csvContent;
}

// Download file helper
export function downloadFile(content: string, filename: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Reset state to default
export function resetState(): AppState {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
  return initialState;
}
