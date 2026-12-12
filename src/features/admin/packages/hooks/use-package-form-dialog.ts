import { useCallback, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { packageSchema, type PackageFormValues } from '../schemas/package.schema';
import type { IspPackage } from '../types';
import type { usePackageMutations } from './use-packages';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { EMPTY_FORM } from '../components/package-helpers';

/** Create/edit dialog state + react-hook-form wiring for the packages page. */
export function usePackageFormDialog(m: ReturnType<typeof usePackageMutations>) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editPkg, setEditPkg] = useState<IspPackage | null>(null);

  const form = useForm<PackageFormValues>({
    resolver: zodResolver(packageSchema) as Resolver<PackageFormValues>,
    defaultValues: EMPTY_FORM,
  });
  const { reset, setError } = form;

  const openCreate = () => {
    setEditPkg(null);
    reset(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = useCallback(
    (pkg: IspPackage) => {
      setEditPkg(pkg);
      reset({
        package_name: pkg.name,
        bandwidth: pkg.bandwidth,
        price: String(pkg.price),
        selling_price: pkg.sellingPrice !== null ? String(pkg.sellingPrice) : '',
        pricing_type: pkg.pricingType,
        status: pkg.status,
        visibility: pkg.visibility,
        mikrotik_profile: pkg.mikrotikProfile ?? '',
        preview: pkg.preview !== null ? String(pkg.preview) : '',
      });
      setDialogOpen(true);
    },
    [reset],
  );

  const onSubmit = async (values: PackageFormValues) => {
    try {
      if (editPkg) await m.update.mutateAsync({ id: editPkg.id, values });
      else await m.create.mutateAsync(values);
      setDialogOpen(false);
    } catch (err) {
      handleApiError(err, setError);
    }
  };

  return { form, dialogOpen, setDialogOpen, editPkg, openCreate, openEdit, onSubmit };
}
