'use client';
import { PageHero, PageContent } from '@/components/motion/PageHero';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, UploadCloud, FileSpreadsheet, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { saveBlob } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';
import { useImportCustomers } from '../hooks/use-customers';
import { customersApi } from '../api/customers.api';
import type { ImportHandoff, ImportInspection, ImportPreview, ImportResult } from '../types';

/** Header row of the template: the server recognises these names and suggests the mapping. */
const IMPORT_HEADERS = [
  'ID',
  'Customer Name',
  'Mobile',
  'PackageName',
  'Router name',
  'Email',
  'PPPoE Secret',
  'PPPoE Password',
  'Subscription. Status',
  'Acc. Status',
  'Area',
  'Address',
  'Bandwidth',
  'WillExpire(m/d/y)',
];

/** Field keys of the server's column mapping (`HEADER_ALIASES`). */
const FIELDS: [key: string, label: string][] = [
  ['name', 'Customer name'],
  ['mobile', 'Mobile'],
  ['package', 'Package'],
  ['routername', 'Router'],
  ['email', 'Email'],
  ['pppoeSecret', 'PPPoE secret'],
  ['pppoePassword', 'PPPoE password'],
  ['connectionStatus', 'Subscription status'],
  ['Status', 'Account status'],
  ['area', 'Area'],
  ['address', 'Address'],
  ['pppoe_profile', 'PPPoE profile'],
  ['will_expire', 'Expiry date'],
];

const SELECT_CLASS = 'h-9 w-full rounded-md border border-input bg-background px-2 text-sm';

const ACCEPT = '.xlsx,.xls,.csv';
const MAX_BYTES = 10 * 1024 * 1024;

export function ImportCustomersPage() {
  const t = useTranslations();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [inspection, setInspection] = useState<ImportInspection | null>(null);
  const [mapping, setMapping] = useState<Record<string, number | null>>({});
  const [defaults, setDefaults] = useState({ router: '', package: '', area: '', expiry: '' });
  const [preview, setPreview] = useState<{ data: ImportPreview; handoff: ImportHandoff } | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const importMutation = useImportCustomers();

  const upload = useMutation({
    mutationFn: (f: File) => {
      const form = new FormData();
      form.append('excel_file', f);
      return customersApi.previewImport<ImportInspection>(form, setProgress);
    },
    onSuccess: (data) => {
      setInspection(data);
      setMapping(Object.fromEntries(FIELDS.map(([key]) => [key, data.suggestedMapping[key] ?? null])));
    },
  });

  const check = useMutation({
    mutationFn: async (handoff: ImportHandoff) => {
      const form = new FormData();
      form.append('is_mapped', '1');
      for (const [key, value] of Object.entries(handoff)) {
        if (value !== undefined) form.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
      }
      return { data: await customersApi.previewImport<ImportPreview>(form), handoff };
    },
    onSuccess: setPreview,
  });

  const reset = () => {
    setFile(null);
    setInspection(null);
    setPreview(null);
    upload.reset();
    check.reset();
    importMutation.reset();
    if (inputRef.current) inputRef.current.value = '';
  };

  const pick = (f: File | undefined) => {
    setResult(null);
    setFileError(null);
    if (!f) return;
    reset();
    if (f.size > MAX_BYTES) {
      setFileError(t('admin.customers.import.tooLarge', 'The file is larger than 10 MB.'));
      return;
    }
    setFile(f);
    setProgress(0);
    upload.mutate(f);
  };

  const checkRows = () => {
    if (!inspection) return;
    check.mutate({
      temp_token: inspection.tempToken,
      mapping,
      default_router_id: Number(defaults.router) || undefined,
      default_package_id: Number(defaults.package) || undefined,
      default_area_id: Number(defaults.area) || undefined,
      default_will_expire: defaults.expiry || undefined,
    });
  };

  const handleImport = () => {
    if (!preview) return;
    importMutation.mutate(
      { handoff: preview.handoff, total: preview.data.readyCount },
      {
        onSuccess: (res) => {
          reset();
          setResult(res);
        },
      },
    );
  };

  /** A changed choice invalidates the checked preview. */
  const choose = (next: typeof defaults) => {
    setDefaults(next);
    setPreview(null);
  };

  const defaultSelects: [key: 'router' | 'package' | 'area', label: string, options: [id: number, name: string][]][] = [
    ['router', t('admin.customers.import.defaultRouter', 'Default router'), inspection?.availableRouters.map((r) => [r.id, r.name]) ?? []],
    ['package', t('admin.customers.import.defaultPackage', 'Default package'), inspection?.availablePackages.map((p) => [p.id, p.package_name]) ?? []],
    ['area', t('admin.customers.import.defaultArea', 'Default area'), inspection?.availableAreas.map((a) => [a.id, a.area_name]) ?? []],
  ];

  const error = upload.error ?? check.error ?? importMutation.error;

  const downloadTemplate = () => {
    saveBlob(new Blob([`${IMPORT_HEADERS.join(',')}\n`], { type: 'text/csv;charset=utf-8' }), 'customer_import_template.csv');
  };

  return (
    <div className="w-full space-y-6 pb-16">
      <PageHero className="flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label={t('admin.customers.import.back', 'Back to customers')} render={<Link href="/admin/customers" />}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('admin.customers.import.title', 'Import Customers via Excel')}</h1>
          <p className="text-muted-foreground text-sm">
            {t('admin.customers.import.subtitle', 'Batch provision subscriber accounts from a spreadsheet (.xlsx / .xls / .csv).')}
          </p>
        </div>
      </PageHero>
      <PageContent className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.customers.import.uploadTitle', 'Upload Spreadsheet File')}</CardTitle>
            <CardDescription>
              {t(
                'admin.customers.import.uploadHint',
                'The first row holds the column names. Each row creates the customer record and the PPPoE secret on its router; package, router and area are matched by name.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => pick(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pick(e.dataTransfer.files?.[0]);
              }}
              className={`w-full border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                file ? 'border-emerald-500 bg-emerald-500/5' : 'border-muted-foreground/30 hover:border-primary/50'
              }`}
            >
              {file ? (
                <div className="flex flex-col items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <FileSpreadsheet className="h-10 w-10" />
                  <div className="font-semibold text-sm">{file.name}</div>
                  <div className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <UploadCloud className="h-10 w-10 text-muted-foreground" />
                  <div className="font-medium text-sm">{t('admin.customers.import.dropHint', 'Click to select or drag and drop file here')}</div>
                  <div className="text-xs text-muted-foreground">{t('admin.customers.import.supports', 'Supports .XLSX, .XLS, .CSV up to 10MB')}</div>
                </div>
              )}
            </button>
            {fileError && <p className="text-xs text-destructive">{fileError}</p>}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{t('admin.customers.import.required', 'Required columns: Customer Name, Mobile, PackageName, Router name')}</span>
              <Button variant="link" size="sm" className="text-xs h-auto p-0" onClick={downloadTemplate}>
                {t('admin.customers.import.template', 'Download Template (CSV)')}
              </Button>
            </div>

            {upload.isPending && <Progress value={progress} />}
            {error && <p className="text-xs text-destructive">{errorMessage(error)}</p>}
          </CardContent>
        </Card>

        {inspection && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('admin.customers.import.mappingTitle', 'Match the columns')}</CardTitle>
              <CardDescription>
                {t('admin.customers.import.mappingHint', '{rows} rows found. Choose which column holds each field, and what to use where a cell is empty.', {
                  rows: inspection.totalRows,
                })}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FIELDS.map(([key, label]) => (
                  <div key={key} className="space-y-1">
                    <Label htmlFor={`map-${key}`} className="text-xs">{t(`admin.customers.import.field.${key}`, label)}</Label>
                    <select
                      id={`map-${key}`}
                      className={SELECT_CLASS}
                      value={mapping[key] ?? ''}
                      onChange={(e) => {
                        setMapping({ ...mapping, [key]: e.target.value === '' ? null : Number(e.target.value) });
                        setPreview(null);
                      }}
                    >
                      <option value="">{t('admin.customers.import.notInFile', 'Not in the file')}</option>
                      {inspection.headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `#${i + 1}`}
                          {inspection.sampleRows[0]?.[i] ? ` (${inspection.sampleRows[0][i]})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
                {defaultSelects.map(([key, label, options]) => (
                  <div key={key} className="space-y-1">
                    <Label htmlFor={`default-${key}`} className="text-xs">{label}</Label>
                    <select
                      id={`default-${key}`}
                      className={SELECT_CLASS}
                      value={defaults[key]}
                      onChange={(e) => choose({ ...defaults, [key]: e.target.value })}
                    >
                      <option value="">{t('admin.customers.import.none', 'None')}</option>
                      {options.map(([id, name]) => (
                        <option key={id} value={id}>{name}</option>
                      ))}
                    </select>
                  </div>
                ))}
                <div className="space-y-1">
                  <Label htmlFor="default-expiry" className="text-xs">{t('admin.customers.import.defaultExpiry', 'Default expiry date')}</Label>
                  <Input id="default-expiry" type="date" value={defaults.expiry} onChange={(e) => choose({ ...defaults, expiry: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" disabled={check.isPending || importMutation.isPending} onClick={reset}>
                  {t('admin.customers.import.clear', 'Clear')}
                </Button>
                <Button onClick={checkRows} disabled={check.isPending || importMutation.isPending}>
                  {t('admin.customers.import.check', 'Check rows')}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {preview && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t('admin.customers.import.previewTitle', '{ready} ready to import · {skipped} skipped', {
                  ready: preview.data.readyCount,
                  skipped: preview.data.skippedCount,
                })}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {preview.data.skippedRows.length > 0 && (
                <ProblemTable rows={preview.data.skippedRows.map((r) => ({ row: r.row, message: [r.name || r.login, r.reason].filter(Boolean).join(': ') }))} />
              )}
              <div className="flex justify-end">
                <Button onClick={handleImport} disabled={preview.data.readyCount === 0 || importMutation.isPending}>
                  {importMutation.isPending
                    ? t('admin.customers.import.importingNow', 'Importing…')
                    : t('admin.customers.import.submit', 'Import Customers')}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {result && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                {result.stopped ? (
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                )}
                {t('admin.customers.import.resultTitle', 'Import Result')}
              </CardTitle>
              <CardDescription>
                {result.stopped
                  ? t('admin.customers.import.stopped', '{created} imported. The next batch had errors and was rolled back; nothing after it was imported.', {
                      created: result.imported,
                    })
                  : t('admin.customers.import.done', '{created} customers imported.', { created: result.imported })}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.errors.length > 0 && <ProblemTable rows={result.errors} />}
              <div className="flex justify-end">
                <Button variant="outline" render={<Link href="/admin/customers" />}>{t('admin.customers.import.back', 'Back to customers')}</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </PageContent>
    </div>
  );
}

function ProblemTable({ rows }: { rows: { row: number; message: string }[] }) {
  const t = useTranslations();
  return (
    <div className="max-h-96 overflow-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-20">{t('admin.customers.import.colRow', 'Row')}</TableHead>
            <TableHead>{t('admin.customers.import.colMessage', 'Message')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i}>
              <TableCell className="font-mono text-xs">{r.row}</TableCell>
              <TableCell className="text-xs break-words whitespace-normal">{r.message}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
