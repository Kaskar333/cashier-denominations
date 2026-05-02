'use client';

import { useState, useMemo } from 'react';
import { useApp } from '@/lib/app-context';
import { formatAmount } from '@/lib/store';
import type { TransactionType, TransactionDenomination } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Plus,
  Minus,
  Banknote,
  ArrowDownToLine,
  ArrowUpFromLine,
  PackageMinus,
  RefreshCw,
} from 'lucide-react';

interface DenominationInput {
  denominationId: string;
  denominationValue: number;
  denominationLabel: string;
  quantity: number;
}

const transactionTypes: {
  value: TransactionType;
  label: string;
  description: string;
  icon: typeof Banknote;
  color: string;
}[] = [
  {
    value: 'float',
    label: 'Float',
    description: 'Opening balance',
    icon: Banknote,
    color: 'text-chart-1',
  },
  {
    value: 'pay-in',
    label: 'Pay In',
    description: 'Cash received',
    icon: ArrowDownToLine,
    color: 'text-success',
  },
  {
    value: 'pay-out',
    label: 'Pay Out',
    description: 'Cash dispensed',
    icon: ArrowUpFromLine,
    color: 'text-warning',
  },
  {
    value: 'drop',
    label: 'Drop',
    description: 'Cash removed',
    icon: PackageMinus,
    color: 'text-destructive',
  },
];

export function TransactionForm() {
  const { state, addTransaction, balances } = useApp();
  const { currencies, currentUser } = state;

  const [selectedType, setSelectedType] = useState<TransactionType>('float');
  const [selectedCurrencyId, setSelectedCurrencyId] = useState<string>(
    currencies[0]?.id || ''
  );
  const [denominationInputs, setDenominationInputs] = useState<DenominationInput[]>([]);
  const [notes, setNotes] = useState('');

  const selectedCurrency = currencies.find((c) => c.id === selectedCurrencyId);
  const currentBalance = balances.find((b) => b.currencyId === selectedCurrencyId);

  // Initialize denomination inputs when currency changes
  useMemo(() => {
    if (selectedCurrency) {
      setDenominationInputs(
        selectedCurrency.denominations.map((d) => ({
          denominationId: d.id,
          denominationValue: d.value,
          denominationLabel: d.label,
          quantity: 0,
        }))
      );
    }
  }, [selectedCurrency]);

  const handleQuantityChange = (denominationId: string, delta: number) => {
    setDenominationInputs((prev) =>
      prev.map((d) => {
        if (d.denominationId === denominationId) {
          const newQuantity = Math.max(0, d.quantity + delta);
          return { ...d, quantity: newQuantity };
        }
        return d;
      })
    );
  };

  const handleQuantityInput = (denominationId: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setDenominationInputs((prev) =>
      prev.map((d) => {
        if (d.denominationId === denominationId) {
          return { ...d, quantity: Math.max(0, numValue) };
        }
        return d;
      })
    );
  };

  const totalAmount = denominationInputs.reduce(
    (sum, d) => sum + d.quantity * d.denominationValue,
    0
  );

  const handleSubmit = () => {
    if (!selectedCurrency || !currentUser || totalAmount === 0) return;

    const transactionDenominations: TransactionDenomination[] = denominationInputs
      .filter((d) => d.quantity > 0)
      .map((d) => ({
        denominationId: d.denominationId,
        denominationValue: d.denominationValue,
        denominationLabel: d.denominationLabel,
        quantity: d.quantity,
        total: d.quantity * d.denominationValue,
      }));

    addTransaction(selectedType, selectedCurrencyId, transactionDenominations, notes || undefined);

    // Reset form
    setDenominationInputs((prev) => prev.map((d) => ({ ...d, quantity: 0 })));
    setNotes('');
  };

  const handleReset = () => {
    setDenominationInputs((prev) => prev.map((d) => ({ ...d, quantity: 0 })));
    setNotes('');
  };

  const selectedTypeInfo = transactionTypes.find((t) => t.value === selectedType);

  return (
    <div className="space-y-6">
      {/* Transaction Type Tabs */}
      <Tabs
        value={selectedType}
        onValueChange={(v) => setSelectedType(v as TransactionType)}
      >
        <TabsList className="grid w-full grid-cols-4">
          {transactionTypes.map((type) => (
            <TabsTrigger
              key={type.value}
              value={type.value}
              className="flex items-center gap-2"
            >
              <type.icon className={cn('h-4 w-4', type.color)} />
              <span className="hidden sm:inline">{type.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Form */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {selectedTypeInfo && (
                    <selectedTypeInfo.icon
                      className={cn('h-5 w-5', selectedTypeInfo.color)}
                    />
                  )}
                  <CardTitle className="text-lg">
                    {selectedTypeInfo?.label} Transaction
                  </CardTitle>
                </div>
                <Badge variant="outline">{selectedTypeInfo?.description}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Currency Selection */}
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select
                  value={selectedCurrencyId}
                  onValueChange={setSelectedCurrencyId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {currencies.map((currency) => (
                      <SelectItem key={currency.id} value={currency.id}>
                        <span className="font-mono">{currency.code}</span> -{' '}
                        {currency.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Denomination Inputs */}
              {selectedCurrency && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Denominations</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleReset}
                      className="h-7 text-xs"
                    >
                      <RefreshCw className="mr-1 h-3 w-3" />
                      Reset
                    </Button>
                  </div>
                  <div className="rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[100px]">Denom</TableHead>
                          <TableHead className="text-center">Quantity</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {denominationInputs.map((denom) => (
                          <TableRow key={denom.denominationId}>
                            <TableCell className="font-mono font-medium">
                              {selectedCurrency.symbol}
                              {denom.denominationLabel}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-2">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() =>
                                    handleQuantityChange(denom.denominationId, -1)
                                  }
                                  disabled={denom.quantity === 0}
                                >
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <Input
                                  type="number"
                                  min="0"
                                  className="h-8 w-16 text-center font-mono"
                                  value={denom.quantity}
                                  onChange={(e) =>
                                    handleQuantityInput(
                                      denom.denominationId,
                                      e.target.value
                                    )
                                  }
                                />
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() =>
                                    handleQuantityChange(denom.denominationId, 1)
                                  }
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {formatAmount(
                                denom.quantity * denom.denominationValue,
                                selectedCurrency.symbol
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea
                  placeholder="Add any notes for this transaction..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Summary */}
        <div className="space-y-4">
          {/* Transaction Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Transaction Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {denominationInputs
                  .filter((d) => d.quantity > 0)
                  .map((d) => (
                    <div
                      key={d.denominationId}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-muted-foreground">
                        {selectedCurrency?.symbol}
                        {d.denominationLabel} x {d.quantity}
                      </span>
                      <span className="font-mono">
                        {formatAmount(
                          d.quantity * d.denominationValue,
                          selectedCurrency?.symbol || ''
                        )}
                      </span>
                    </div>
                  ))}
                {denominationInputs.filter((d) => d.quantity > 0).length === 0 && (
                  <p className="text-center text-sm text-muted-foreground">
                    No items selected
                  </p>
                )}
              </div>
              <div className="border-t pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Total</span>
                  <span className="text-2xl font-bold">
                    {formatAmount(totalAmount, selectedCurrency?.symbol || '')}
                  </span>
                </div>
              </div>
              <Button
                className="w-full"
                size="lg"
                onClick={handleSubmit}
                disabled={totalAmount === 0 || !currentUser}
              >
                {selectedTypeInfo && (
                  <selectedTypeInfo.icon className="mr-2 h-4 w-4" />
                )}
                Submit {selectedTypeInfo?.label}
              </Button>
            </CardContent>
          </Card>

          {/* Current Balance */}
          {currentBalance && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Current {selectedCurrency?.code} Balance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className={cn(
                    'text-2xl font-bold',
                    currentBalance.totalBalance < 0 && 'text-destructive'
                  )}
                >
                  {formatAmount(
                    currentBalance.totalBalance,
                    currentBalance.currencySymbol
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  After this transaction:{' '}
                  <span
                    className={cn(
                      'font-mono font-medium',
                      (selectedType === 'pay-out' || selectedType === 'drop'
                        ? currentBalance.totalBalance - totalAmount
                        : currentBalance.totalBalance + totalAmount) < 0 &&
                        'text-destructive'
                    )}
                  >
                    {formatAmount(
                      selectedType === 'pay-out' || selectedType === 'drop'
                        ? currentBalance.totalBalance - totalAmount
                        : currentBalance.totalBalance + totalAmount,
                      currentBalance.currencySymbol
                    )}
                  </span>
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
