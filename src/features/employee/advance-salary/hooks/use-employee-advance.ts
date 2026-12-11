'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from '@/i18n/locale-context';
import { employeeService } from '@/lib/api/services/employee.service';
import { employeeKeys } from '@/features/employee/shared/keys';
import { mapAdvance } from '@/features/employee/shared/lib/mappers';
import type { AdvanceRequestFormValues } from '../schemas/advance-request.schema';

export function useEmployeeAdvanceRequests(page: number, perPage: number, status: string) {
  return useQuery({
    queryKey: [...employeeKeys.advances, { page, perPage, status }],
    queryFn: async ({ signal }) => {
      const res = await employeeService.advances({
        page,
        per_page: perPage,
        status: status !== 'all' ? status : undefined,
      }, signal);
      return { items: res.items.map(mapAdvance), meta: res.meta };
    },
    placeholderData: keepPreviousData,
  });
}

/** The backend takes paisa (`PortalAdvanceRequest.amount_cents`); the form is in taka. */
export function toAdvanceBody(values: AdvanceRequestFormValues) {
  return { amount_cents: Math.round(values.amount * 100), reason: values.reason.trim() };
}

export function useRequestAdvanceSalary() {
  const queryClient = useQueryClient();
  const t = useTranslations();

  return useMutation({
    mutationFn: (payload: AdvanceRequestFormValues) =>
      employeeService.requestAdvance(toAdvanceBody(payload)),
    onSuccess: () => {
      toast.success(t('employee.advanceSalary.submitted', 'Advance salary request submitted'));
      queryClient.invalidateQueries({ queryKey: employeeKeys.advances });
      queryClient.invalidateQueries({ queryKey: employeeKeys.summary });
    },
  });
}
