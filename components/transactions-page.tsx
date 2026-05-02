'use client';

import { useState } from 'react';
import { useApp } from '@/lib/app-context';
import { formatAmount, formatDateTime, exportToCSV, downloadFile } from '@/lib/store';
import { TransactionForm } from './transaction-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  Download,
  Trash2,
  Search,
  ArrowRightLeft,
  History,
  Eye,
  Filter,
} from 'lucide-react';
import type { Transaction, TransactionType } from '@/lib/types';

export function TransactionsPage() {
  const { state, deleteTransaction, clearTransactions, isAdmin } = useApp();
  const { transactions, currencies, users } = state;

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [currencyFilter, setCurrencyFilter] = useState<string>('all');
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(
    null
  );

  // Filter transactions
  const filteredTransactions = transactions
    .filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (currencyFilter !== 'all' && t.currencyId !== currencyFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const user = users.find((u) => u.id === t.userId);
        return (
          t.currencyCode.toLowerCase().includes(query) ||
          t.type.toLowerCase().includes(query) ||
          t.notes?.toLowerCase().includes(query) ||
          user?.name.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const handleExportCSV = () => {
    const csv = exportToCSV(filteredTransactions, currencies);
    downloadFile(csv, `transactions-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
  };

  const getTransactionTypeColor = (type: TransactionType) => {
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
        <h1 className="text-2xl font-semibold text-foreground">Transactions</h1>
        <p className="text-sm text-muted-foreground">
          Record cash operations and view transaction history
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="new" className="space-y-6">
        <TabsList>
          <TabsTrigger value="new" className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            New Transaction
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            History ({transactions.length})
          </TabsTrigger>
        </TabsList>

        {/* New Transaction Tab */}
        <TabsContent value="new">
          <TransactionForm />
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="py-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex flex-1 items-center gap-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search transactions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <Select
                    value={typeFilter}
                    onValueChange={(v) => setTypeFilter(v as TransactionType | 'all')}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="float">Float</SelectItem>
                      <SelectItem value="pay-in">Pay In</SelectItem>
                      <SelectItem value="pay-out">Pay Out</SelectItem>
                      <SelectItem value="drop">Drop</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={currencyFilter}
                    onValueChange={setCurrencyFilter}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Currencies</SelectItem>
                      {currencies.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCSV}
                    disabled={filteredTransactions.length === 0}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Export CSV
                  </Button>
                  {isAdmin && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          disabled={transactions.length === 0}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Clear All
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Clear All Transactions</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete all {transactions.length}{' '}
                            transactions. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={clearTransactions}
                            className="bg-destructive text-destructive-foreground"
                          >
                            Clear All
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transactions Table */}
          <Card>
            <CardContent className="p-0">
              {filteredTransactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <History className="mb-3 h-10 w-10 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    {transactions.length === 0
                      ? 'No transactions recorded yet'
                      : 'No transactions match your filters'}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Currency</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.map((tx) => {
                      const currency = currencies.find((c) => c.id === tx.currencyId);
                      const user = users.find((u) => u.id === tx.userId);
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
                          <TableCell className="text-right font-mono font-medium">
                            {formatAmount(tx.totalAmount, currency?.symbol || '')}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {user?.name || 'Unknown'}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDateTime(tx.timestamp)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Dialog
                                open={viewingTransaction?.id === tx.id}
                                onOpenChange={(open) =>
                                  !open && setViewingTransaction(null)
                                }
                              >
                                <DialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => setViewingTransaction(tx)}
                                  >
                                    <Eye className="h-3 w-3" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Transaction Details</DialogTitle>
                                    <DialogDescription>
                                      {formatDateTime(tx.timestamp)}
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                      <div>
                                        <span className="text-muted-foreground">
                                          Type
                                        </span>
                                        <p className="font-medium capitalize">
                                          {tx.type.replace('-', ' ')}
                                        </p>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">
                                          Currency
                                        </span>
                                        <p className="font-medium">{tx.currencyCode}</p>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">
                                          User
                                        </span>
                                        <p className="font-medium">
                                          {user?.name || 'Unknown'}
                                        </p>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">
                                          Total
                                        </span>
                                        <p className="font-mono font-medium">
                                          {formatAmount(
                                            tx.totalAmount,
                                            currency?.symbol || ''
                                          )}
                                        </p>
                                      </div>
                                    </div>
                                    <div>
                                      <span className="text-sm text-muted-foreground">
                                        Denominations
                                      </span>
                                      <div className="mt-2 rounded-md border">
                                        <Table>
                                          <TableHeader>
                                            <TableRow>
                                              <TableHead className="h-8">Denom</TableHead>
                                              <TableHead className="h-8 text-right">
                                                Qty
                                              </TableHead>
                                              <TableHead className="h-8 text-right">
                                                Total
                                              </TableHead>
                                            </TableRow>
                                          </TableHeader>
                                          <TableBody>
                                            {tx.denominations.map((d) => (
                                              <TableRow key={d.denominationId}>
                                                <TableCell className="py-1.5 font-mono">
                                                  {currency?.symbol}
                                                  {d.denominationLabel}
                                                </TableCell>
                                                <TableCell className="py-1.5 text-right font-mono">
                                                  {d.quantity}
                                                </TableCell>
                                                <TableCell className="py-1.5 text-right font-mono">
                                                  {formatAmount(
                                                    d.total,
                                                    currency?.symbol || ''
                                                  )}
                                                </TableCell>
                                              </TableRow>
                                            ))}
                                          </TableBody>
                                        </Table>
                                      </div>
                                    </div>
                                    {tx.notes && (
                                      <div>
                                        <span className="text-sm text-muted-foreground">
                                          Notes
                                        </span>
                                        <p className="mt-1 text-sm">{tx.notes}</p>
                                      </div>
                                    )}
                                  </div>
                                </DialogContent>
                              </Dialog>
                              {isAdmin && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 text-destructive"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Delete Transaction
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Delete this {tx.type} transaction of{' '}
                                        {formatAmount(tx.totalAmount, currency?.symbol || '')}{' '}
                                        {tx.currencyCode}?
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deleteTransaction(tx.id)}
                                        className="bg-destructive text-destructive-foreground"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
