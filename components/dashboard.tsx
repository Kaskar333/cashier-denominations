'use client';

import { useApp } from '@/lib/app-context';
import { formatAmount } from '@/lib/store';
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
import { cn } from '@/lib/utils';
import {
  Coins,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  AlertTriangle,
} from 'lucide-react';

export function Dashboard() {
  const { state, balances } = useApp();
  const { transactions, currencies, settings } = state;

  // Recent transactions (last 10)
  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10);

  // Calculate stats
  const totalTransactions = transactions.length;
  const totalFloats = transactions.filter((t) => t.type === 'float').length;
  const totalPayIns = transactions.filter((t) => t.type === 'pay-in').length;
  const totalPayOuts = transactions.filter((t) => t.type === 'pay-out').length;
  const totalDrops = transactions.filter((t) => t.type === 'drop').length;

  // Check for negative balances
  const hasNegativeBalances = balances.some((b) =>
    b.denominations.some((d) => d.quantity < 0)
  );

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
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of cash balances and recent transactions
        </p>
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
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Transactions
            </CardTitle>
            <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTransactions}</div>
            <p className="text-xs text-muted-foreground">
              {totalFloats} floats, {totalPayIns} pay-ins
            </p>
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
            <div className="text-2xl font-bold text-success">{totalPayIns}</div>
            <p className="text-xs text-muted-foreground">Cash received</p>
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
            <p className="text-xs text-muted-foreground">Cash dispensed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Drops
            </CardTitle>
            <Coins className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{totalDrops}</div>
            <p className="text-xs text-muted-foreground">Cash removed</p>
          </CardContent>
        </Card>
      </div>

      {/* Balance Cards */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Cash Balances by Currency</h2>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {balances.map((balance) => {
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
                    <span
                      className={cn(
                        'text-xl font-bold',
                        balance.totalBalance < 0 ? 'text-destructive' : 'text-foreground'
                      )}
                    >
                      {formatAmount(balance.totalBalance, balance.currencySymbol)}
                    </span>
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
                        <TableCell className="text-right font-mono">
                          {formatAmount(tx.totalAmount, currency?.symbol || '')}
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
