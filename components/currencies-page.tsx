'use client';

import { useState } from 'react';
import { useApp } from '@/lib/app-context';
import type { Currency, Denomination } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import {
  Plus,
  Pencil,
  Trash2,
  Coins,
  Shield,
  Banknote,
  CircleDollarSign,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function CurrenciesPage() {
  const {
    state,
    addCurrency,
    updateCurrency,
    deleteCurrency,
    addDenomination,
    updateDenomination,
    deleteDenomination,
    isAdmin,
  } = useApp();
  const { currencies, settings } = state;
  const baseCurrency = currencies.find(c => c.id === settings.baseCurrencyId) || currencies[0];

  // Currency dialog state
  const [isCurrencyDialogOpen, setIsCurrencyDialogOpen] = useState(false);
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null);
  const [currencyCode, setCurrencyCode] = useState('');
  const [currencyName, setCurrencyName] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [exchangeRate, setExchangeRate] = useState('1.0');

  // Denomination dialog state
  const [isDenomDialogOpen, setIsDenomDialogOpen] = useState(false);
  const [editingDenom, setEditingDenom] = useState<{
    currencyId: string;
    denomination: Denomination | null;
  } | null>(null);
  const [denomValue, setDenomValue] = useState('');
  const [denomLabel, setDenomLabel] = useState('');

  // Currency handlers
  const handleAddCurrency = () => {
    if (!currencyCode.trim() || !currencyName.trim() || !currencySymbol.trim()) return;
    const rate = parseFloat(exchangeRate) || 1.0;
    addCurrency(currencyCode.trim(), currencyName.trim(), currencySymbol.trim(), rate);
    resetCurrencyForm();
  };

  const handleUpdateCurrency = () => {
    if (
      !editingCurrency ||
      !currencyCode.trim() ||
      !currencyName.trim() ||
      !currencySymbol.trim()
    )
      return;
    updateCurrency({
      ...editingCurrency,
      code: currencyCode.trim().toUpperCase(),
      name: currencyName.trim(),
      symbol: currencySymbol.trim(),
      exchangeRate: parseFloat(exchangeRate) || 1.0,
    });
    resetCurrencyForm();
  };

  const openEditCurrencyDialog = (currency: Currency) => {
    setEditingCurrency(currency);
    setCurrencyCode(currency.code);
    setCurrencyName(currency.name);
    setCurrencySymbol(currency.symbol);
    setExchangeRate((currency.exchangeRate ?? 1.0).toString());
  };

  const resetCurrencyForm = () => {
    setEditingCurrency(null);
    setCurrencyCode('');
    setCurrencyName('');
    setCurrencySymbol('');
    setExchangeRate('1.0');
    setIsCurrencyDialogOpen(false);
  };

  // Denomination handlers
  const handleAddDenomination = (currencyId: string) => {
    const value = parseFloat(denomValue);
    if (isNaN(value) || !denomLabel.trim()) return;
    addDenomination(currencyId, value, denomLabel.trim());
    resetDenomForm();
  };

  const handleUpdateDenomination = () => {
    if (!editingDenom?.denomination) return;
    const value = parseFloat(denomValue);
    if (isNaN(value) || !denomLabel.trim()) return;
    updateDenomination(editingDenom.currencyId, {
      ...editingDenom.denomination,
      value,
      label: denomLabel.trim(),
    });
    resetDenomForm();
  };

  const openAddDenomDialog = (currencyId: string) => {
    setEditingDenom({ currencyId, denomination: null });
    setDenomValue('');
    setDenomLabel('');
    setIsDenomDialogOpen(true);
  };

  const openEditDenomDialog = (currencyId: string, denomination: Denomination) => {
    setEditingDenom({ currencyId, denomination });
    setDenomValue(denomination.value.toString());
    setDenomLabel(denomination.label);
    setIsDenomDialogOpen(true);
  };

  const resetDenomForm = () => {
    setEditingDenom(null);
    setDenomValue('');
    setDenomLabel('');
    setIsDenomDialogOpen(false);
  };

  const toggleCurrencyNegativeBalance = (currency: Currency) => {
    updateCurrency({
      ...currency,
      allowNegativeBalance: !currency.allowNegativeBalance,
    });
  };

  const toggleCurrencyDecimalDenominations = (currency: Currency) => {
    updateCurrency({
      ...currency,
      allowDecimalDenominations: !currency.allowDecimalDenominations,
    });
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Shield className="mb-4 h-12 w-12 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Admin Access Required</h2>
        <p className="text-sm text-muted-foreground">
          You need admin privileges to manage currencies.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Currencies</h1>
          <p className="text-sm text-muted-foreground">
            Manage currencies and their denominations
          </p>
        </div>
        <Dialog open={isCurrencyDialogOpen} onOpenChange={setIsCurrencyDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Currency
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Currency</DialogTitle>
              <DialogDescription>
                Create a new currency for cash operations testing.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="code">Currency Code</Label>
                <Input
                  id="code"
                  placeholder="e.g., GBP"
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
                  maxLength={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Currency Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., British Pound"
                  value={currencyName}
                  onChange={(e) => setCurrencyName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="symbol">Symbol</Label>
                <Input
                  id="symbol"
                  placeholder="e.g., £"
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                  maxLength={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="exchangeRate">Exchange Rate (1 {currencyCode || 'Foreign'} = ? {baseCurrency?.code})</Label>
                <Input
                  id="exchangeRate"
                  type="number"
                  step="0.0001"
                  placeholder={`e.g., 3.67`}
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(e.target.value)}
                />
                <p className="text-[10px] text-muted-foreground">
                  Example: If 1 {currencyCode || 'Foreign'} = 3.67 {baseCurrency?.code}, enter 3.67.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={resetCurrencyForm}>
                Cancel
              </Button>
              <Button
                onClick={handleAddCurrency}
                disabled={
                  !currencyCode.trim() || !currencyName.trim() || !currencySymbol.trim()
                }
              >
                Add Currency
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Currencies
            </CardTitle>
            <CircleDollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currencies.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Denominations
            </CardTitle>
            <Banknote className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currencies.reduce((sum, c) => sum + c.denominations.length, 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Negative Balance Enabled
            </CardTitle>
            <Coins className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currencies.filter((c) => c.allowNegativeBalance).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Currencies List */}
      <Accordion type="multiple" className="space-y-4">
        {currencies.map((currency) => (
          <AccordionItem
            key={currency.id}
            value={currency.id}
            className="rounded-lg border bg-card"
          >
            <AccordionTrigger className="px-4 hover:no-underline">
              <div className="flex flex-1 items-center justify-between pr-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold">
                    {currency.symbol}
                  </div>
                  <div className="text-left">
                    <div className="font-semibold">
                      {currency.code} - {currency.name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {currency.denominations.length} denominations • 1 {currency.code} = {currency.exchangeRate} {baseCurrency?.code}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {currency.allowNegativeBalance && (
                    <Badge variant="outline" className="border-warning/30 text-warning">
                      Negative OK
                    </Badge>
                  )}
                  {currency.allowDecimalDenominations && (
                    <Badge variant="outline" className="border-chart-1/30 text-chart-1">
                      Decimals
                    </Badge>
                  )}
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 border-t px-4 pt-4">
                {/* Currency Settings */}
                <div className="flex flex-wrap gap-6 pb-4">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={currency.allowNegativeBalance}
                      onCheckedChange={() => toggleCurrencyNegativeBalance(currency)}
                    />
                    <Label className="text-sm">Allow Negative Balance</Label>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={currency.allowDecimalDenominations}
                      onCheckedChange={() => toggleCurrencyDecimalDenominations(currency)}
                    />
                    <Label className="text-sm">Allow Decimal Denominations</Label>
                  </div>
                  <div className="ml-auto flex gap-2">
                    <Dialog
                      open={editingCurrency?.id === currency.id}
                      onOpenChange={(open) => !open && resetCurrencyForm()}
                    >
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditCurrencyDialog(currency)}
                        >
                          <Pencil className="mr-2 h-3 w-3" />
                          Edit
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Currency</DialogTitle>
                          <DialogDescription>
                            Update currency information.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label>Currency Code</Label>
                            <Input
                              value={currencyCode}
                              onChange={(e) =>
                                setCurrencyCode(e.target.value.toUpperCase())
                              }
                              maxLength={3}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Currency Name</Label>
                            <Input
                              value={currencyName}
                              onChange={(e) => setCurrencyName(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Symbol</Label>
                            <Input
                              value={currencySymbol}
                              onChange={(e) => setCurrencySymbol(e.target.value)}
                              maxLength={3}
                            />
                          </div>
                           <div className="space-y-2">
                             <Label>Exchange Rate (1 {currencyCode || 'Foreign'} = ? {baseCurrency?.code})</Label>
                             <Input
                               type="number"
                               step="0.0001"
                               value={exchangeRate}
                               onChange={(e) => setExchangeRate(e.target.value)}
                             />
                           </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={resetCurrencyForm}>
                            Cancel
                          </Button>
                          <Button onClick={handleUpdateCurrency}>Save Changes</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="text-destructive">
                          <Trash2 className="mr-2 h-3 w-3" />
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Currency</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete {currency.name}? This will
                            also delete all related transactions.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteCurrency(currency.id)}
                            className="bg-destructive text-destructive-foreground"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                {/* Denominations Table */}
                <div className="rounded-md border">
                  <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2">
                    <span className="text-sm font-medium">Denominations</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openAddDenomDialog(currency.id)}
                    >
                      <Plus className="mr-2 h-3 w-3" />
                      Add
                    </Button>
                  </div>
                  {currency.denominations.length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      No denominations configured
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Label</TableHead>
                          <TableHead className="text-right">Value</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currency.denominations.map((denom) => (
                          <TableRow key={denom.id}>
                            <TableCell className="font-mono">
                              {currency.symbol}
                              {denom.label}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {denom.value.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() =>
                                    openEditDenomDialog(currency.id, denom)
                                  }
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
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
                                        Delete Denomination
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Delete the {currency.symbol}
                                        {denom.label} denomination?
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() =>
                                          deleteDenomination(currency.id, denom.id)
                                        }
                                        className="bg-destructive text-destructive-foreground"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {/* Denomination Dialog */}
      <Dialog open={isDenomDialogOpen} onOpenChange={setIsDenomDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingDenom?.denomination ? 'Edit Denomination' : 'Add Denomination'}
            </DialogTitle>
            <DialogDescription>
              {editingDenom?.denomination
                ? 'Update the denomination value and label.'
                : 'Add a new denomination to this currency.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Value</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="e.g., 50"
                value={denomValue}
                onChange={(e) => setDenomValue(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Label</Label>
              <Input
                placeholder="e.g., 50 or 0.50"
                value={denomLabel}
                onChange={(e) => setDenomLabel(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetDenomForm}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                editingDenom?.denomination
                  ? handleUpdateDenomination()
                  : editingDenom && handleAddDenomination(editingDenom.currencyId)
              }
              disabled={!denomValue || !denomLabel.trim()}
            >
              {editingDenom?.denomination ? 'Save Changes' : 'Add Denomination'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
