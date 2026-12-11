'use client';

import { NewCustomerPage } from '@/features/admin/customers/pages/NewCustomerPage';

/**
 * Employee quick action "Add customer": the admin Add Customer form (`POST /v1/reseller/customers/create/{rid}` →
 * Rust `create_customer`), which the API opens with `Customers.Create` (also the page's route permission).
 */
export function EmployeeNewCustomerPage() {
  return <NewCustomerPage listHref="/employee/dashboard" />;
}
