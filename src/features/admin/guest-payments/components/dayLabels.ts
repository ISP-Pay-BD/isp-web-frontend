import { useLocale } from '@/i18n/locale-context';

/** Short weekday names, 0 = Sunday. */
export function useDayLabels() {
  const { t } = useLocale();
  const names = [
    t('admin.guestPay.day.sun', 'Sun'),
    t('admin.guestPay.day.mon', 'Mon'),
    t('admin.guestPay.day.tue', 'Tue'),
    t('admin.guestPay.day.wed', 'Wed'),
    t('admin.guestPay.day.thu', 'Thu'),
    t('admin.guestPay.day.fri', 'Fri'),
    t('admin.guestPay.day.sat', 'Sat'),
  ];
  return (d: number) => names[d] ?? '';
}
