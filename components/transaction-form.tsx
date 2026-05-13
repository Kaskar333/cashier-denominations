'use client';

import { useState, useMemo } from 'react';
import { useApp } from '@/lib/app-context';
import { formatAmount, calculateCashBalance, calculateAllBalances } from '@/lib/store';
import type { TransactionType, TransactionDenomination } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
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
  TableFooter,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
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
  ArrowRightLeft,
  CreditCard,
  Wallet,
  Copy,
  AlertCircle,
  CheckCircle,
  Coins,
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
    {
      value: 'transfer',
      label: 'Transfer',
      description: 'Send cash',
      icon: ArrowRightLeft,
      color: 'text-blue-500',
    },
  ];

export function TransactionForm() {
  const { state, addTransaction } = useApp();
  const { currencies, currentUser, transactions, settings } = state;

  const [selectedType, setSelectedType] = useState<TransactionType>('float');
  const [selectedCurrencyId, setSelectedCurrencyId] = useState<string>(
    currencies[0]?.id || ''
  );
  const [sourceUserId, setSourceUserId] = useState<string>('myself');
  const [targetUserId, setTargetUserId] = useState<string>('myself');
  const [denominationInputs, setDenominationInputs] = useState<DenominationInput[]>([]);
  const [cardAmount, setCardAmount] = useState<number>(0);
  const [walletAmount, setWalletAmount] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [calcAmount, setCalcAmount] = useState<string>('');
  const [comboTarget, setComboTarget] = useState<string>('');

  const selectedCurrency = currencies.find((c) => c.id === selectedCurrencyId);

  const currentBalance = useMemo(() => {
    if (!selectedCurrency || !currentUser) return null;
    const balanceUserId = sourceUserId !== 'myself' ? sourceUserId : currentUser.id;
    return calculateCashBalance(transactions, selectedCurrency, balanceUserId);
  }, [transactions, selectedCurrency, currentUser, sourceUserId]);

  const targetBalance = useMemo(() => {
    if (!selectedCurrency || !targetUserId || targetUserId === 'myself') return null;
    return calculateCashBalance(transactions, selectedCurrency, targetUserId);
  }, [transactions, selectedCurrency, targetUserId]);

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
          let newQuantity = Math.max(0, d.quantity + delta);

          if (delta > 0 && (selectedType === 'transfer' || selectedType === 'pay-out' || selectedType === 'drop' || selectedType === 'float')) {
            const availableQty = currentBalance?.denominations.find(ad => ad.denominationId === denominationId)?.quantity || 0;
            newQuantity = Math.min(newQuantity, availableQty);
          }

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
          let newQuantity = Math.max(0, numValue);

          if (selectedType === 'transfer' || selectedType === 'pay-out' || selectedType === 'drop' || selectedType === 'float') {
            const availableQty = currentBalance?.denominations.find(ad => ad.denominationId === denominationId)?.quantity || 0;
            newQuantity = Math.min(newQuantity, availableQty);
          }

          return { ...d, quantity: newQuantity };
        }
        return d;
      })
    );
  };

  const cashAmount = denominationInputs.reduce(
    (sum, d) => sum + d.quantity * d.denominationValue,
    0
  );

  const sourceUserBalances = useMemo(
    () => calculateAllBalances(state.transactions, state.currencies, sourceUserId),
    [state.transactions, state.currencies, sourceUserId]
  );

  const foreignBalances = sourceUserBalances.filter(
    (b) => b.currencyId !== settings.baseCurrencyId && b.totalCombinedBalance !== 0
  );

  const totalAmount = cashAmount + cardAmount + walletAmount;
  const baseCurrency = currencies.find(c => c.id === settings.baseCurrencyId) || currencies[0];
  const baseRate = baseCurrency?.exchangeRate || 1;
  const totalInBase = Math.floor(totalAmount * (selectedCurrency?.exchangeRate || 1));

  const totalForeignInBase = useMemo(() => {
    return foreignBalances.reduce((sum, balance) => {
      const currency = currencies.find(c => c.id === balance.currencyId);
      const rate = currency?.exchangeRate || 1;
      return sum + Math.floor(balance.totalCombinedBalance * rate);
    }, 0);
  }, [foreignBalances, currencies]);

  const grandTotalInBase = totalInBase + totalForeignInBase;



  const handleSubmit = () => {
    if (!selectedCurrency || !currentUser || totalAmount === 0) return;

    const finalTargetUserId = (targetUserId === '' || targetUserId === 'myself') ? undefined : targetUserId;
    if (selectedType === 'transfer' && !finalTargetUserId) return;

    const transactionDenominations: TransactionDenomination[] = denominationInputs
      .filter((d) => d.quantity > 0)
      .map((d) => ({
        denominationId: d.denominationId,
        denominationValue: d.denominationValue,
        denominationLabel: d.denominationLabel,
        quantity: d.quantity,
        total: d.quantity * d.denominationValue,
      }));

    const finalSourceUserId = (sourceUserId === '' || sourceUserId === 'myself') ? undefined : sourceUserId;

    addTransaction(
      selectedType,
      selectedCurrencyId,
      transactionDenominations,
      notes || undefined,
      finalTargetUserId,
      finalSourceUserId,
      cardAmount > 0 ? cardAmount : undefined,
      walletAmount > 0 ? walletAmount : undefined
    );

    // Reset form
    setDenominationInputs((prev) => prev.map((d) => ({ ...d, quantity: 0 })));
    setCardAmount(0);
    setWalletAmount(0);
    setNotes('');
  };

  const handleReset = () => {
    setDenominationInputs((prev) => prev.map((d) => ({ ...d, quantity: 0 })));
    setCardAmount(0);
    setWalletAmount(0);
    setNotes('');
  };

  const handleTransferAll = () => {
    if (!currentBalance) return;
    setDenominationInputs((prev) =>
      prev.map((d) => {
        const availableQty = currentBalance.denominations.find(
          (ad) => ad.denominationId === d.denominationId
        )?.quantity || 0;
        return { ...d, quantity: availableQty };
      })
    );
    setCardAmount(currentBalance.cardBalance || 0);
    setWalletAmount(currentBalance.walletBalance || 0);
  };

  const comboResult = useMemo(() => {
    const target = parseFloat(comboTarget);
    if (isNaN(target) || target <= 0 || !currentBalance) return { possible: false, combination: null };

    const denoms = currentBalance.denominations.map(d => ({
      id: d.denominationId,
      value: d.denominationValue,
      quantity: d.quantity
    }));

    // Backtracking with memoization to find the combination
    const memo = new Map<string, Record<string, number> | null>();
    const check = (rem: number, index: number): Record<string, number> | null => {
      // Handle floating point precision
      if (Math.abs(rem) < 0.001) return {};
      if (index >= denoms.length || rem < -0.001) return null;

      const key = `${Math.round(rem * 100)}-${index}`;
      if (memo.has(key)) return memo.get(key)!;

      const d = denoms[index];
      const maxQty = Math.min(Math.floor((rem + 0.001) / d.value), d.quantity);

      for (let q = maxQty; q >= 0; q--) {
        const subResult = check(rem - q * d.value, index + 1);
        if (subResult !== null) {
          const combo = { ...subResult };
          if (q > 0) combo[d.id] = q;
          memo.set(key, combo);
          return combo;
        }
      }

      memo.set(key, null);
      return null;
    };

    const result = check(target, 0);
    return { possible: result !== null, combination: result };
  }, [comboTarget, currentBalance]);

  const handleApplyCombination = () => {
    if (!comboResult.combination) return;
    setDenominationInputs(prev =>
      prev.map(d => ({
        ...d,
        quantity: comboResult.combination![d.denominationId] || 0
      }))
    );
    setComboTarget('');
  };

  const selectedTypeInfo = transactionTypes.find((t) => t.value === selectedType);

  return (
    <div className="space-y-6">
      {/* Transaction Type Tabs */}
      <Tabs
        value={selectedType}
        onValueChange={(v) => setSelectedType(v as TransactionType)}
      >
        <TabsList className="grid w-full grid-cols-5">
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

              {/* Source User */}
              <div className="space-y-2">
                <Label>From User (Sender)</Label>
                <Select value={sourceUserId} onValueChange={setSourceUserId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Myself (Default)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="myself">Myself (Default)</SelectItem>
                    {state.users
                      .filter((user) => user.isActive)
                      .map((user) => (
                        <SelectItem key={`src-${user.id}`} value={user.id}>
                          {user.name} {user.id === currentUser?.id ? '(Me)' : ''}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Target User */}
              <div className="space-y-2">
                <Label>To User (Recipient)</Label>
                <Select value={targetUserId} onValueChange={setTargetUserId}>
                  <SelectTrigger>
                    <SelectValue placeholder={selectedType === 'transfer' ? 'Select user to transfer to' : 'Myself (Default)'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="myself">None (Default)</SelectItem>
                    {state.users
                      .filter((user) => user.isActive)
                      .map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.name} {user.id === currentUser?.id ? '(Me)' : ''}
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
                    <div className="flex gap-2">
                      {selectedType === 'transfer' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleTransferAll}
                          className="h-7 text-xs text-blue-500 hover:text-blue-600 hover:bg-blue-50"
                        >
                          <Copy className="mr-1 h-3 w-3" />
                          Transfer All
                        </Button>
                      )}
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
                  </div>
                  <div className="rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[100px]">Denom</TableHead>
                          <TableHead className="text-center">Available</TableHead>
                          <TableHead className="text-right">Avail. Total</TableHead>
                          {targetBalance && (
                            <>
                              <TableHead className="text-center">Recipient Has</TableHead>
                              <TableHead className="text-right">Rec. Total</TableHead>
                            </>
                          )}
                          <TableHead className="text-center">
                            {selectedType === 'transfer' ? 'Transfer Qty' : 'Quantity'}
                          </TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {denominationInputs.map((denom) => {
                          const availableQty = currentBalance?.denominations.find(d => d.denominationId === denom.denominationId)?.quantity || 0;
                          const recipientQty = targetBalance?.denominations.find(d => d.denominationId === denom.denominationId)?.quantity || 0;
                          return (
                            <TableRow key={denom.denominationId}>
                              <TableCell className="font-mono font-medium">
                                {selectedCurrency.symbol}
                                {denom.denominationLabel}
                              </TableCell>
                              <TableCell className="text-center font-mono text-muted-foreground bg-muted/5">
                                {availableQty}
                              </TableCell>
                              <TableCell className="text-right font-mono text-muted-foreground bg-muted/5">
                                {formatAmount(availableQty * denom.denominationValue, selectedCurrency.symbol)}
                              </TableCell>
                              {targetBalance && (
                                <>
                                  <TableCell className="text-center font-mono text-muted-foreground bg-muted/10">
                                    {recipientQty}
                                  </TableCell>
                                  <TableCell className="text-right font-mono text-muted-foreground bg-muted/10">
                                    {formatAmount(recipientQty * denom.denominationValue, selectedCurrency.symbol)}
                                  </TableCell>
                                </>
                              )}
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
                                    disabled={
                                      (selectedType === 'transfer' || selectedType === 'pay-out' || selectedType === 'drop' || selectedType === 'float') &&
                                      denom.quantity >= availableQty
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
                          );
                        })}
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell className="font-bold">Cash Total</TableCell>
                          <TableCell className="text-center font-bold">
                            {currentBalance?.denominations.reduce((sum, d) => sum + d.quantity, 0) || 0}
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold">
                            {formatAmount(currentBalance?.totalBalance || 0, selectedCurrency.symbol)}
                          </TableCell>
                          {targetBalance && (
                            <>
                              <TableCell className="text-center font-bold">
                                {targetBalance.denominations.reduce((sum, d) => sum + d.quantity, 0)}
                              </TableCell>
                              <TableCell className="text-right font-mono font-bold">
                                {formatAmount(targetBalance.totalBalance, selectedCurrency.symbol)}
                              </TableCell>
                            </>
                          )}
                          <TableCell className="text-center font-bold">
                            {denominationInputs.reduce((sum, d) => sum + d.quantity, 0)}
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold">
                            {formatAmount(cashAmount, selectedCurrency.symbol)}
                          </TableCell>
                        </TableRow>
                        {((currentBalance?.cardBalance || 0) !== 0 || (targetBalance?.cardBalance || 0) !== 0 || cardAmount !== 0) && (
                          <>
                            <TableRow className="text-muted-foreground/80">
                              <TableCell className="font-medium py-1">Card Total</TableCell>
                              <TableCell className="py-1" />
                              <TableCell className="text-right font-mono py-1">
                                {formatAmount(currentBalance?.cardBalance || 0, selectedCurrency.symbol)}
                              </TableCell>
                              {targetBalance && (
                                <>
                                  <TableCell className="py-1" />
                                  <TableCell className="text-right font-mono py-1">
                                    {formatAmount(targetBalance.cardBalance, selectedCurrency.symbol)}
                                  </TableCell>
                                </>
                              )}
                              <TableCell className="py-1" />
                              <TableCell className="text-right font-mono py-1">
                                {formatAmount(cardAmount, selectedCurrency.symbol)}
                              </TableCell>
                            </TableRow>
                            {((currentBalance?.walletBalance || 0) !== 0 || (targetBalance?.walletBalance || 0) !== 0 || walletAmount !== 0) && (
                              <TableRow className="text-muted-foreground/80">
                                <TableCell className="font-medium py-1">Wallet Total</TableCell>
                                <TableCell className="py-1" />
                                <TableCell className="text-right font-mono py-1">
                                  {formatAmount(currentBalance?.walletBalance || 0, selectedCurrency.symbol)}
                                </TableCell>
                                {targetBalance && (
                                  <>
                                    <TableCell className="py-1" />
                                    <TableCell className="text-right font-mono py-1">
                                      {formatAmount(targetBalance.walletBalance, selectedCurrency.symbol)}
                                    </TableCell>
                                  </>
                                )}
                                <TableCell className="py-1" />
                                <TableCell className="text-right font-mono py-1">
                                  {formatAmount(walletAmount, selectedCurrency.symbol)}
                                </TableCell>
                              </TableRow>
                            )}
                            <TableRow className="bg-muted/50">
                              <TableCell className="font-bold py-2 text-primary">Grand Total</TableCell>
                              <TableCell className="py-2" />
                              <TableCell className="text-right font-mono font-bold py-2 text-primary">
                                {formatAmount(currentBalance?.totalCombinedBalance || 0, selectedCurrency.symbol)}
                              </TableCell>
                              {targetBalance && (
                                <>
                                  <TableCell className="py-2" />
                                  <TableCell className="text-right font-mono font-bold py-2 text-primary">
                                    {formatAmount(targetBalance.totalCombinedBalance, selectedCurrency.symbol)}
                                  </TableCell>
                                </>
                              )}
                              <TableCell className="py-2" />
                              <TableCell className="text-right font-mono font-bold py-2 text-primary">
                                {formatAmount(totalAmount, selectedCurrency.symbol)}
                              </TableCell>
                            </TableRow>
                          </>
                        )}
                      </TableFooter>
                    </Table>
                  </div>
                </div>
              )}

              {/* Card Amount Section - For Pay In, Transfer, Float, Drop */}
              {(selectedType === 'pay-in' || selectedType === 'transfer' || selectedType === 'float' || selectedType === 'drop') && (
                <div className="space-y-4 border rounded-lg p-4 bg-muted/5">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <CreditCard className="h-4 w-4" />
                    <span>Card Amount</span>
                  </div>
                  <div className="grid gap-2">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        {selectedCurrency?.symbol}
                      </span>
                      <Input
                        type="number"
                        placeholder="0.00"
                        className="pl-7 font-mono"
                        value={cardAmount || ''}
                        onChange={(e) => {
                          const rawVal = parseFloat(e.target.value) || 0;
                          const val = Math.ceil(Math.max(0, rawVal));
                          if (selectedType === 'transfer' || selectedType === 'float' || selectedType === 'drop') {
                            const availableCard = currentBalance?.cardBalance || 0;
                            setCardAmount(Math.min(val, availableCard));
                          } else {
                            setCardAmount(val);
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Wallet Amount Section - ONLY for Pay In */}
              {selectedType === 'pay-in' && (
                <div className="space-y-4 border rounded-lg p-4 bg-muted/5">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Wallet className="h-4 w-4" />
                    <span>Wallet Amount</span>
                  </div>
                  <div className="grid gap-2">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        {selectedCurrency?.symbol}
                      </span>
                      <Input
                        type="number"
                        placeholder="0.00"
                        className="pl-7 font-mono"
                        value={walletAmount || ''}
                        onChange={(e) => {
                          const rawVal = parseFloat(e.target.value) || 0;
                          const val = Math.ceil(Math.max(0, rawVal));
                          setWalletAmount(val);
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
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
                {cardAmount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <CreditCard className="h-3 w-3" />
                      Card Payment
                    </span>
                    <span className="font-mono">
                      {formatAmount(cardAmount, selectedCurrency?.symbol || '')}
                    </span>
                  </div>
                )}
                {walletAmount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Wallet className="h-3 w-3" />
                      Wallet Payment
                    </span>
                    <span className="font-mono">
                      {formatAmount(walletAmount, selectedCurrency?.symbol || '')}
                    </span>
                  </div>
                )}

                {foreignBalances.length > 0 && <Separator className="my-2 opacity-50" />}

                {foreignBalances.map((balance) => {
                  const currency = currencies.find(c => c.id === balance.currencyId);
                  const rate = currency?.exchangeRate || 1;
                  const convertedTotal = Math.floor(balance.totalCombinedBalance * rate);

                  return (
                    <TooltipProvider key={balance.currencyId}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex items-center justify-between text-sm cursor-help hover:bg-muted/30 p-1 -mx-1 rounded transition-colors group">
                            <span className="text-muted-foreground flex items-center gap-1 group-hover:text-primary transition-colors">
                              <Coins className="h-3 w-3" />
                              {balance.currencyCode} Balance
                            </span>
                            <span className="font-mono text-primary font-medium">
                              ≈ {formatAmount(convertedTotal, baseCurrency?.symbol || '')}
                            </span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="p-3 w-64 bg-card border-primary/20 shadow-xl">
                          <div className="space-y-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b pb-1 mb-2">
                              {balance.currencyCode} Breakdown
                            </p>
                            <div className="space-y-1">
                              {balance.denominations.filter(d => d.quantity !== 0).map(d => (
                                <div key={d.denominationId} className="flex justify-between text-[11px]">
                                  <span className="text-muted-foreground">{d.denominationLabel} x {d.quantity}</span>
                                  <span className="font-mono text-muted-foreground">{formatAmount(d.total, balance.currencySymbol)}</span>
                                </div>
                              ))}
                              {balance.cardBalance !== 0 && (
                                <div className="flex justify-between text-[11px]">
                                  <span className="text-muted-foreground">Card Balance</span>
                                  <span className="font-mono">{formatAmount(balance.cardBalance, balance.currencySymbol)}</span>
                                </div>
                              )}
                              {balance.walletBalance !== 0 && (
                                <div className="flex justify-between text-[11px]">
                                  <span className="text-muted-foreground">Wallet Balance</span>
                                  <span className="font-mono">{formatAmount(balance.walletBalance, balance.currencySymbol)}</span>
                                </div>
                              )}
                            </div>
                            <div className="pt-1.5 mt-1 border-t flex justify-between font-bold text-xs text-primary">
                              <span>Total {balance.currencyCode}</span>
                              <span>{formatAmount(balance.totalCombinedBalance, balance.currencySymbol)}</span>
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
                {denominationInputs.filter((d) => d.quantity > 0).length === 0 && cardAmount === 0 && walletAmount === 0 && (
                  <p className="text-center text-sm text-muted-foreground">
                    No items selected
                  </p>
                )}
              </div>
              <div className="border-t pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-lg">
                    {foreignBalances.length > 0 ? 'Grand Total' : 'Total'}
                  </span>
                  <div className="flex flex-col items-end">
                    <span className="text-2xl font-bold leading-tight">
                      {selectedCurrency?.id === settings.baseCurrencyId 
                        ? formatAmount(grandTotalInBase, baseCurrency?.symbol || '')
                        : formatAmount(totalAmount, selectedCurrency?.symbol || '')}
                    </span>
                    {selectedCurrency?.id !== settings.baseCurrencyId && (
                      <div className="text-xs text-muted-foreground font-medium">
                        ≈ {formatAmount(totalInBase, baseCurrency?.symbol || '')} ({baseCurrency?.code})
                      </div>
                    )}
                    {foreignBalances.length > 0 && selectedCurrency?.id !== settings.baseCurrencyId && (
                      <div className="text-xs text-primary font-bold mt-1">
                        Overall ≈ {formatAmount(grandTotalInBase, baseCurrency?.symbol || '')} ({baseCurrency?.code})
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <Button
                className="w-full"
                size="lg"
                onClick={handleSubmit}
                disabled={totalAmount === 0 || !currentUser || (selectedType === 'transfer' && (!targetUserId || targetUserId === 'myself' || targetUserId === sourceUserId))}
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
                      (selectedType === 'pay-out' || selectedType === 'drop' || selectedType === 'transfer'
                        ? currentBalance.totalBalance - totalAmount
                        : currentBalance.totalBalance + totalAmount) < 0 &&
                      'text-destructive'
                    )}
                  >
                    {formatAmount(
                      selectedType === 'pay-out' || selectedType === 'drop' || selectedType === 'transfer'
                        ? currentBalance.totalBalance - totalAmount
                        : currentBalance.totalBalance + totalAmount,
                      currentBalance.currencySymbol
                    )}
                  </span>
                </p>
              </CardContent>
            </Card>
          )}

          {/* Target User Balance */}
          {targetBalance && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Recipient's {selectedCurrency?.code} Balance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className={cn(
                    'text-2xl font-bold',
                    targetBalance.totalBalance < 0 && 'text-destructive'
                  )}
                >
                  {formatAmount(
                    targetBalance.totalBalance,
                    targetBalance.currencySymbol
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  After this transaction:{' '}
                  <span
                    className={cn(
                      'font-mono font-medium',
                      targetBalance.totalBalance + totalAmount < 0 &&
                      'text-destructive'
                    )}
                  >
                    {formatAmount(
                      targetBalance.totalBalance + totalAmount,
                      targetBalance.currencySymbol
                    )}
                  </span>
                </p>
              </CardContent>
            </Card>
          )}
          {/* Fee Calculator Card */}
          <Card className="border-primary/20 bg-primary/5 mt-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Fee Calculator (+2%)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="fee-calc-input" className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Base Amount</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                    {selectedCurrency?.symbol}
                  </span>
                  <Input
                    id="fee-calc-input"
                    type="number"
                    value={calcAmount}
                    onChange={(e) => setCalcAmount(e.target.value)}
                    placeholder="0.00"
                    className="pl-7 h-8 font-mono text-sm"
                  />
                </div>
              </div>

              {calcAmount && (
                <div className="space-y-1.5 pt-2 border-t border-primary/10">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">Fee (2% Ceil):</span>
                    <span className="font-mono text-success">+{formatAmount(Math.ceil((parseFloat(calcAmount) || 0) * 0.02), selectedCurrency?.symbol || '')}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Total:</span>
                    <span className="font-mono text-primary">
                      {formatAmount((parseFloat(calcAmount) || 0) + Math.ceil((parseFloat(calcAmount) || 0) * 0.02), selectedCurrency?.symbol || '')}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-[10px] bg-background hover:bg-primary hover:text-primary-foreground border-primary/30 transition-colors"
                      onClick={() => {
                        const base = parseFloat(calcAmount) || 0;
                        const fee = Math.ceil(base * 0.02);
                        const totalWithFee = base + fee;
                        setCardAmount(totalWithFee);
                        setCalcAmount('');
                      }}
                    >
                      Apply to Card
                    </Button>
                    {selectedType === 'pay-in' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[10px] bg-background hover:bg-purple-600 hover:text-white border-purple-500/30 transition-colors"
                        onClick={() => {
                          const base = parseFloat(calcAmount) || 0;
                          const fee = Math.ceil(base * 0.02);
                          const totalWithFee = base + fee;
                          setWalletAmount(totalWithFee);
                          setCalcAmount('');
                        }}
                      >
                        Apply to Wallet
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Combination Checker Card */}
          <Card className="border-muted bg-muted/5 mt-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Banknote className="h-4 w-4" />
                Combination Checker
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="combo-target-input" className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Target Combination</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                    {selectedCurrency?.symbol}
                  </span>
                  <Input
                    id="combo-target-input"
                    type="number"
                    value={comboTarget}
                    onChange={(e) => setComboTarget(e.target.value)}
                    placeholder="Enter amount..."
                    className="pl-7 h-8 font-mono text-sm"
                  />
                </div>
              </div>

              {comboTarget && (
                <div className={cn(
                  "flex flex-col gap-2 p-2 rounded-md border text-xs font-medium animate-in fade-in slide-in-from-top-1",
                  comboResult.possible
                    ? "bg-success/10 border-success/30 text-success"
                    : "bg-destructive/10 border-destructive/30 text-destructive"
                )}>
                  <div className="flex items-center gap-2">
                    {comboResult.possible ? (
                      <>
                        <CheckCircle className="h-4 w-4 shrink-0" />
                        <span>Yes! You have a combination for this amount.</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>No exact combination possible with your current cash.</span>
                      </>
                    )}
                  </div>

                  {comboResult.possible && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleApplyCombination}
                      className="w-full h-7 text-[10px] mt-1 bg-success text-success-foreground hover:bg-success/90 border-success/30 transition-colors"
                    >
                      <Plus className="mr-1 h-3 w-3" />
                      Select Deno
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
