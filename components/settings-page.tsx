'use client';

import { useState, useRef } from 'react';
import { useApp } from '@/lib/app-context';
import {
  exportToCSV,
  exportBalancesToCSV,
  downloadFile,
  calculateAllBalances,
} from '@/lib/store';
import type { TestScenario } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import {
  Settings,
  Download,
  Upload,
  Trash2,
  RefreshCw,
  Shield,
  AlertTriangle,
  FileJson,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';

export function SettingsPage() {
  const { state, updateSettings, importScenario, resetState, isAdmin, balances } = useApp();
  const { settings, transactions, currencies } = state;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [scenarioJson, setScenarioJson] = useState('');

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Shield className="mb-4 h-12 w-12 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Admin Access Required</h2>
        <p className="text-sm text-muted-foreground">
          You need admin privileges to access settings.
        </p>
      </div>
    );
  }

  const handleExportTransactions = () => {
    const csv = exportToCSV(transactions, currencies);
    downloadFile(
      csv,
      `transactions-${new Date().toISOString().split('T')[0]}.csv`,
      'text/csv'
    );
  };

  const handleExportBalances = () => {
    const csv = exportBalancesToCSV(balances);
    downloadFile(
      csv,
      `balances-${new Date().toISOString().split('T')[0]}.csv`,
      'text/csv'
    );
  };

  const handleExportScenario = () => {
    const scenario: TestScenario = {
      name: `Export ${new Date().toISOString().split('T')[0]}`,
      description: `Exported from QA Cashier Testing on ${new Date().toLocaleDateString()}`,
      transactions: transactions.map((t) => ({
        type: t.type,
        userId: t.userId,
        currencyId: t.currencyId,
        currencyCode: t.currencyCode,
        denominations: t.denominations,
        totalAmount: t.totalAmount,
        notes: t.notes,
      })),
    };
    downloadFile(
      JSON.stringify(scenario, null, 2),
      `scenario-${new Date().toISOString().split('T')[0]}.json`,
      'application/json'
    );
  };

  const handleImportScenario = () => {
    setImportError(null);
    setImportSuccess(null);

    try {
      const scenario = JSON.parse(scenarioJson) as TestScenario;

      if (!scenario.name || !Array.isArray(scenario.transactions)) {
        throw new Error('Invalid scenario format');
      }

      importScenario(scenario);
      setImportSuccess(
        `Imported "${scenario.name}" with ${scenario.transactions.length} transactions`
      );
      setScenarioJson('');
      setIsImportDialogOpen(false);
    } catch {
      setImportError('Invalid JSON format. Please check your input.');
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setScenarioJson(content);
    };
    reader.readAsText(file);
  };

  // Sample scenario for reference
  const sampleScenario: TestScenario = {
    name: 'Sample Test Scenario',
    description: 'A sample scenario for testing basic operations',
    transactions: [
      {
        type: 'float',
        userId: 'admin-1',
        currencyId: 'aed',
        currencyCode: 'AED',
        denominations: [
          {
            denominationId: 'aed-100',
            denominationValue: 100,
            denominationLabel: '100',
            quantity: 10,
            total: 1000,
          },
        ],
        totalAmount: 1000,
        notes: 'Opening float',
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure application settings and manage data
        </p>
      </div>

      {/* Success/Error Alerts */}
      {importSuccess && (
        <Alert className="border-success/50 bg-success/10">
          <CheckCircle2 className="h-4 w-4 text-success" />
          <AlertTitle className="text-success">Import Successful</AlertTitle>
          <AlertDescription className="text-success/80">
            {importSuccess}
          </AlertDescription>
        </Alert>
      )}

      {/* Testing Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Testing Settings
          </CardTitle>
          <CardDescription>
            Configure settings for QA testing scenarios
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Allow Negative Balances</Label>
              <p className="text-sm text-muted-foreground">
                Enable testing with negative denomination quantities
              </p>
            </div>
            <Switch
              checked={settings.allowNegativeBalances}
              onCheckedChange={(checked) =>
                updateSettings({ allowNegativeBalances: checked })
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Allow Decimal Denominations</Label>
              <p className="text-sm text-muted-foreground">
                Enable decimal values for denominations (e.g., 0.25, 0.50)
              </p>
            </div>
            <Switch
              checked={settings.allowDecimalDenominations}
              onCheckedChange={(checked) =>
                updateSettings({ allowDecimalDenominations: checked })
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Highlight Discrepancies</Label>
              <p className="text-sm text-muted-foreground">
                Visually highlight negative balances and issues
              </p>
            </div>
            <Switch
              checked={settings.highlightDiscrepancies}
              onCheckedChange={(checked) =>
                updateSettings({ highlightDiscrepancies: checked })
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Default Currency</Label>
              <p className="text-sm text-muted-foreground">
                Default currency for new transactions
              </p>
            </div>
            <Select
              value={settings.defaultCurrency}
              onValueChange={(value) => updateSettings({ defaultCurrency: value })}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Base Currency for Conversion</Label>
              <p className="text-sm text-muted-foreground">
                Reference currency for total valuations across the app
              </p>
            </div>
            <Select
              value={settings.baseCurrencyId}
              onValueChange={(value) => updateSettings({ baseCurrencyId: value })}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Export Data */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Data
          </CardTitle>
          <CardDescription>Download transaction data and balances</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <Button
              variant="outline"
              className="justify-start"
              onClick={handleExportTransactions}
              disabled={transactions.length === 0}
            >
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Transactions (CSV)
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              onClick={handleExportBalances}
              disabled={currencies.length === 0}
            >
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Balances (CSV)
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              onClick={handleExportScenario}
              disabled={transactions.length === 0}
            >
              <FileJson className="mr-2 h-4 w-4" />
              Test Scenario (JSON)
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Import Data */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Import Test Scenarios
          </CardTitle>
          <CardDescription>
            Load pre-defined test scenarios from JSON files
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="mr-2 h-4 w-4" />
                Import Scenario
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Import Test Scenario</DialogTitle>
                <DialogDescription>
                  Paste JSON or upload a scenario file to import transactions
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="file"
                    accept=".json"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="mr-2 h-3 w-3" />
                    Upload File
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setScenarioJson(JSON.stringify(sampleScenario, null, 2))
                    }
                  >
                    Load Sample
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label>Scenario JSON</Label>
                  <Textarea
                    value={scenarioJson}
                    onChange={(e) => setScenarioJson(e.target.value)}
                    placeholder="Paste your scenario JSON here..."
                    className="font-mono text-sm"
                    rows={12}
                  />
                </div>
                {importError && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Import Error</AlertTitle>
                    <AlertDescription>{importError}</AlertDescription>
                  </Alert>
                )}
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsImportDialogOpen(false);
                    setScenarioJson('');
                    setImportError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleImportScenario}
                  disabled={!scenarioJson.trim()}
                >
                  Import Scenario
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="rounded-lg border bg-muted/30 p-4">
            <h4 className="mb-2 text-sm font-medium">Scenario Format</h4>
            <pre className="overflow-auto rounded bg-background p-3 text-xs">
              {JSON.stringify(
                {
                  name: 'Scenario Name',
                  description: 'Description of the test scenario',
                  transactions: [
                    {
                      type: 'float | pay-in | pay-out | drop',
                      currencyId: 'currency-id',
                      currencyCode: 'AED',
                      denominations: [
                        {
                          denominationId: 'denom-id',
                          denominationValue: 100,
                          denominationLabel: '100',
                          quantity: 5,
                          total: 500,
                        },
                      ],
                      totalAmount: 500,
                      notes: 'Optional notes',
                    },
                  ],
                },
                null,
                2
              )}
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Danger Zone
          </CardTitle>
          <CardDescription>
            Irreversible actions that will affect all data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-destructive">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reset All Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset All Data</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will reset all users, transactions, and settings to their
                    default values. Currencies will be restored to the default set.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={resetState}
                    className="bg-destructive text-destructive-foreground"
                  >
                    Reset Everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
