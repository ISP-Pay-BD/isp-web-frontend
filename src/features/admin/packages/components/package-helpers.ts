import type { PackageFormValues } from '../schemas/package.schema';
import type { IspPackage } from '../types';

export type StatusFilter = 'all' | 'active' | 'inactive';

export type VisibilityFilter = 'all' | 'visible' | 'hidden';

export type PackageViewMode = 'table' | 'grid';

export type CycleLabelMap = Record<IspPackage['pricingType'], string>;

export type StatusLabelFn = (status: IspPackage['status']) => string;

export const EMPTY_FORM: PackageFormValues = {
  package_name: '',
  bandwidth: '',
  price: '',
  selling_price: '',
  pricing_type: 'monthly',
  status: 'active',
  visibility: 'visible',
  mikrotik_profile: '',
  preview: '',
};

export const priceOf = (pkg: IspPackage) => pkg.sellingPrice ?? pkg.price;
