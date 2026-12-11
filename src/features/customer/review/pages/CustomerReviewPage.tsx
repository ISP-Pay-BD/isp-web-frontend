'use client';

import { Can } from '@/lib/permissions';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MessageSquareHeart, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api/client';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { useAuthStore } from '@/stores/auth-store';
import { useMyReview, useSaveMyReview, type MyReview } from '@/features/admin/my-review/hooks/use-my-review';
import {
  CustomerEmptyState,
  CustomerErrorState,
  CustomerLoadingSkeleton,
  CustomerPageShell,
} from '@/features/customer/shared';
import { customerReviewSchema, type CustomerReviewValues } from '../schemas/review.schema';

/** "Give Review / Feedback" — PHP shows it to every signed-in role (sidebar.php:967); GET/POST /v1/user/review. */
export function CustomerReviewPage() {
  const { t } = useLocale();
  const review = useMyReview();
  const title = t('customer.review.title', 'Give a review');
  const crumbs = [{ label: t('customer.common.crumb', 'Customer'), href: '/customer/dashboard' }, { label: title }];
  const forbidden = review.error instanceof ApiError && review.error.status === 403;

  return (
    <CustomerPageShell
      title={title}
      subtitle={t('customer.review.subtitle', 'Tell others about your internet service. Approved reviews appear on the website.')}
      breadcrumbs={crumbs}
    >
      {review.isLoading ? (
        <CustomerLoadingSkeleton variant="profile" />
      ) : forbidden ? (
        <CustomerEmptyState
          icon={<MessageSquareHeart className="text-muted-foreground/60 h-10 w-10" />}
          title={t('customer.review.unavailable', 'Reviews are not open yet')}
          description={t('customer.review.unavailableHint', 'Customer reviews are not enabled on the server yet. Please try again later.')}
        />
      ) : review.isError ? (
        <CustomerErrorState message={review.error?.message || undefined} onRetry={() => review.refetch()} />
      ) : (
        <ReviewForm saved={review.data ?? null} />
      )}
    </CustomerPageShell>
  );
}

function ReviewForm({ saved }: { saved: MyReview | null }) {
  const { t, te } = useLocale();
  const userName = useAuthStore((s) => s.user?.name ?? '');
  const save = useSaveMyReview();
  const form = useForm<CustomerReviewValues>({
    resolver: zodResolver(customerReviewSchema),
    defaultValues: {
      name: saved?.name || userName,
      role: saved?.role || '',
      company: saved?.company || '',
      quote: saved?.quote || '',
      rating: saved?.rating ?? 5,
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = form;
  const rating = watch('rating');

  const onSubmit = async (values: CustomerReviewValues) => {
    try {
      await save.mutateAsync({
        name: values.name,
        role: values.role || t('customer.review.defaultRole', 'Customer'),
        company: values.company,
        quote: values.quote,
        rating: values.rating,
      });
      toast.success(t('customer.review.saved', 'Thank you! Your review was saved.'));
    } catch (err) {
      handleApiError(err, setError);
    }
  };

  const err = (m?: string) => (m ? <p className="text-destructive text-xs">{te(m)}</p> : null);

  return (
    <Card className="max-w-2xl p-5 sm:p-6">
      {saved ? (
        <p className="text-muted-foreground mb-4 text-sm">
          {saved.isActive
            ? t('customer.review.published', 'Your review is published. You can update it below.')
            : t('customer.review.pending', 'Your review is waiting for approval. You can still edit it.')}
        </p>
      ) : null}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label>{t('customer.review.rating', 'Your rating')}</Label>
          <div role="radiogroup" aria-label={t('customer.review.rating', 'Your rating')} className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={t('customer.review.stars', '{n} stars', { n })}
                onClick={() => setValue('rating', n, { shouldDirty: true, shouldValidate: true })}
                className="rounded-md p-1.5 hover:bg-muted"
              >
                <Star className={`h-7 w-7 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} />
              </button>
            ))}
          </div>
          {err(errors.rating?.message)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="rv-name">{t('customer.review.name', 'Your name *')}</Label>
            <Input id="rv-name" className="h-11" {...register('name')} />
            {err(errors.name?.message)}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rv-role">{t('customer.review.role', 'Occupation')}</Label>
            <Input id="rv-role" className="h-11" placeholder={t('customer.review.rolePh', 'e.g. Student, Business owner')} {...register('role')} />
            {err(errors.role?.message)}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rv-company">{t('customer.review.company', 'Area or organisation')}</Label>
          <Input id="rv-company" className="h-11" {...register('company')} />
          {err(errors.company?.message)}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rv-quote">{t('customer.review.quote', 'Your review *')}</Label>
          <Textarea id="rv-quote" rows={5} {...register('quote')} />
          {err(errors.quote?.message)}
        </div>
        <Can code="Portal.Review.Create">
          <Button type="submit" className="h-11" disabled={isSubmitting}>
            {isSubmitting
              ? t('customer.review.saving', 'Saving…')
              : saved
                ? t('customer.review.update', 'Update review')
                : t('customer.review.submit', 'Submit review')}
          </Button>
        </Can>
      </form>
    </Card>
  );
}
