import type { RouteRules } from './types';

/** Permission of every page under `app/(portal)/employee`. A page that is not listed is denied. */
export const employeeRoutes: RouteRules = {
  '/employee/advance-salary': 'Self.Advance.View',
  '/employee/attendance': 'Self.Attendance.View',
  '/employee/collect-payment': 'Payments.Collect',
  '/employee/customers/new': 'Customers.Create',
  '/employee/dashboard': 'Dashboard.View',
  '/employee/installations': 'Self.Jobs.View',
  '/employee/jobs': 'Self.Jobs.View',
  '/employee/profile': 'Profile.View',
  '/employee/salaries': 'Self.Salary.View',
  '/employee/tickets': 'Tickets.View',
  '/employee/tickets/[id]': 'Tickets.View',
};
