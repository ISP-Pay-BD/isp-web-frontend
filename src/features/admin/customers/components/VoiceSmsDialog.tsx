'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { useVoiceTemplates } from '@/features/admin/voice-sms/hooks/use-voice-sms';
import { useCustomerActions } from '../hooks/use-customers';
import { voiceSmsSchema, type VoiceSmsValues } from '../schemas/bulk.schema';

interface VoiceSmsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ids: string[];
  onDone?: () => void;
}

/** Voice SMS to the selected customers (PHP customers list → `voice-sms/new?ids=`). */
export function VoiceSmsDialog({ open, onOpenChange, ids, onDone }: VoiceSmsDialogProps) {
  const { t, te } = useLocale();
  const { sendVoice } = useCustomerActions();
  const templates = useVoiceTemplates({ page: 1, pageSize: 100 });
  const items = templates.data?.items ?? [];

  const { handleSubmit, setValue, watch, reset, formState } = useForm<VoiceSmsValues>({
    resolver: zodResolver(voiceSmsSchema),
    defaultValues: { templateId: '' },
  });
  const templateId = watch('templateId');

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const onSubmit = (v: VoiceSmsValues) =>
    sendVoice.mutate(
      { ids, templateId: v.templateId },
      {
        onSuccess: () => {
          onOpenChange(false);
          onDone?.();
        },
      },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-violet-500" />
            {t('admin.customers.voice.title', 'Send Voice SMS')}
          </DialogTitle>
          <DialogDescription>
            {t('admin.customers.voice.hint', 'Call {n} selected customer(s) with a recorded voice message.', { n: ids.length })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="voiceTemplate" className="text-xs font-semibold">
              {t('admin.customers.voice.template', 'Voice template')}
            </Label>
            <Select
              items={Object.fromEntries(items.map((v) => [v.id, v.name]))}
              value={templateId || null}
              onValueChange={(v) => setValue('templateId', String(v ?? ''), { shouldValidate: true })}
            >
              <SelectTrigger id="voiceTemplate" className="h-10 text-xs">
                <SelectValue
                  placeholder={templates.isLoading ? t('admin.customers.voice.loading', 'Loading templates…') : t('admin.customers.voice.select', 'Select template')}
                />
              </SelectTrigger>
              <SelectContent>
                {items.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formState.errors.templateId && <p className="text-destructive text-xs">{te(formState.errors.templateId.message ?? '')}</p>}
            {!templates.isLoading && items.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t('admin.customers.voice.none', 'No voice templates yet.')}{' '}
                <Link href="/admin/voice-sms" className="text-primary underline">
                  {t('admin.customers.voice.manage', 'Create one')}
                </Link>
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" size="sm" disabled={ids.length === 0 || sendVoice.isPending} className="gap-1">
              <Phone className="h-3.5 w-3.5" />
              {sendVoice.isPending ? t('admin.customers.voice.sending', 'Queuing…') : t('admin.customers.voice.send', 'Send voice SMS')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
