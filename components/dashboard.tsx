'use client';

import { useState, useMemo } from 'react';
import { useApp } from '@/lib/app-context';
import { formatAmount, calculateAllBalances } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  Coins,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  AlertTriangle,
  CircleDollarSign,
} from 'lucide-react';

export function Dashboard() {
  const { state } = useApp();
  const { transactions, currencies, settings, users, currentUser } = state;

  const [selectedUserId, setSelectedUserId] = useState<string>('all');

  // Filter transactions based on selected user
  const filteredTransactions = useMemo(() => {
    if (selectedUserId === 'all') return transactions;
    return transactions.filter((t) => t.userId === selectedUserId);
  }, [transactions, selectedUserId]);

  // Calculate balances for the selected user(s)
  const dashboardBalances = useMemo(() => {
    return calculateAllBalances(
      transactions,
      currencies,
      selectedUserId === 'all' ? undefined : selectedUserId
    );
  }, [transactions, currencies, selectedUserId]);

  // Recent transactions (last 10)
  const recentTransactions = [...filteredTransactions]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10);

  // Calculate stats
  const totalTransactions = filteredTransactions.length;
  const totalFloats = filteredTransactions.filter((t) => t.type === 'float').length;
  const totalPayIns = filteredTransactions.filter((t) => t.type === 'pay-in').length;
  const totalPayOuts = filteredTransactions.filter((t) => t.type === 'pay-out').length;
  const totalDrops = filteredTransactions.filter((t) => t.type === 'drop').length;

  // Check for negative balances
  const hasNegativeBalances = dashboardBalances.some((b) =>
    b.denominations.some((d) => d.quantity < 0)
  );

  const baseCurrency = currencies.find(c => c.id === settings.baseCurrencyId) || currencies[0];
  const baseRate = baseCurrency?.exchangeRate || 1;

  const totalNetWorthBase = useMemo(() => {
    return dashboardBalances.reduce((sum, balance) => {
      const currency = currencies.find(c => c.id === balance.currencyId);
      const rate = currency?.exchangeRate || 1;
      // Conversion: Value in Base = Value in Current * Rate (Price of 1 Unit in Base)
      return sum + (balance.totalCombinedBalance * rate);
    }, 0);
  }, [dashboardBalances, currencies]);

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'float':
        return 'bg-chart-1/20 text-chart-1 border-chart-1/30';
      case 'pay-in':
        return 'bg-success/20 text-success border-success/30';
      case 'pay-out':
        return 'bg-warning/20 text-warning-foreground border-warning/30';
      case 'drop':
        return 'bg-destructive/20 text-destructive border-destructive/30';
      case 'transfer':
        return 'bg-blue-500/20 text-blue-500 border-blue-500/30';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of cash balances and recent transactions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">User:</span>
          <Select
            value={selectedUserId}
            onValueChange={setSelectedUserId}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Users" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {users.map(u => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name} {currentUser?.id === u.id ? '(You)' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Warning Banner */}
      {hasNegativeBalances && settings.highlightDiscrepancies && (
        <div className="flex items-center gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <div>
            <p className="text-sm font-medium text-destructive">
              Negative Balance Detected
            </p>
            <p className="text-xs text-destructive/80">
              Some denominations have negative quantities. Check the balance tables below.
            </p>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-primary">
              Portfolio Total ({baseCurrency?.code})
            </CardTitle>
            <CircleDollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {formatAmount(totalNetWorthBase, baseCurrency?.symbol || '')}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              Combined value in {baseCurrency?.name}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Transactions
            </CardTitle>
            <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTransactions}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pay Ins
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPayIns}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pay Outs
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPayOuts}</div>
          </CardContent>
        </Card>
      </div>

      {/* Balance Cards */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Cash Balances by Currency</h2>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {dashboardBalances.map((balance) => {
            const currency = currencies.find((c) => c.id === balance.currencyId);
            const hasNegative = balance.denominations.some((d) => d.quantity < 0);

            return (
              <Card
                key={balance.currencyId}
                className={cn(
                  hasNegative && settings.highlightDiscrepancies && 'border-destructive/50'
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {balance.currencyCode} - {currency?.name}
                    </CardTitle>
                    <div className="text-right">
                      <div className="text-sm font-semibold">
                        {formatAmount(balance.totalCombinedBalance, balance.currencySymbol)}
                      </div>
                      <div className="text-xs text-primary">
                        {formatAmount(balance.totalCombinedBalance * (currency?.exchangeRate || 1), baseCurrency?.symbol || '')} {baseCurrency?.code}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="max-h-48 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="text-xs">
                          <TableHead className="h-8">Denomination</TableHead>
                          <TableHead className="h-8 text-right">Qty</TableHead>
                          <TableHead className="h-8 text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {balance.denominations.map((d) => (
                          <TableRow
                            key={d.denominationId}
                            className={cn(
                              'text-sm',
                              d.quantity < 0 &&
                                settings.highlightDiscrepancies &&
                                'bg-destructive/10'
                            )}
                          >
                            <TableCell className="py-1.5 font-mono">
                              {balance.currencySymbol}
                              {d.denominationLabel}
                            </TableCell>
                            <TableCell
                              className={cn(
                                'py-1.5 text-right font-mono',
                                d.quantity < 0 && 'text-destructive font-semibold'
                              )}
                            >
                              {d.quantity}
                            </TableCell>
                            <TableCell
                              className={cn(
                                'py-1.5 text-right font-mono',
                                d.total < 0 && 'text-destructive'
                              )}
                            >
                              {formatAmount(d.total, balance.currencySymbol)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Recent Transactions */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Recent Transactions</h2>
        <Card>
          <CardContent className="p-0">
            {recentTransactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <ArrowRightLeft className="mb-3 h-10 w-10 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">No transactions yet</p>
                <p className="text-xs text-muted-foreground/70">
                  Start by adding a float or performing a transaction
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right text-primary">{baseCurrency?.code} Equiv.</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((tx) => {
                    const currency = currencies.find((c) => c.id === tx.currencyId);
                    return (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              'capitalize',
                              getTransactionTypeColor(tx.type)
                            )}
                          >
                            {tx.type.replace('-', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono">{tx.currencyCode}</TableCell>
                        <TableCell className="text-right font-mono font-bold">
                          {formatAmount(tx.totalAmount, currency?.symbol || '')}
                        </TableCell>
                        <TableCell className="text-right font-mono text-primary font-medium">
                          {formatAmount(tx.totalAmount * (currency?.exchangeRate || 1), baseCurrency?.symbol || '')}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(tx.timestamp).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
