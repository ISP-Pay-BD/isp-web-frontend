'use client';

import type { ReactNode } from 'react';
import { useCan, type PermissionCode } from './can';

interface CanProps {
  code: PermissionCode;
  fallback?: ReactNode;
  children: ReactNode;
}

export function Can({ code, fallback = null, children }: CanProps) {
  return useCan()(code) ? children : fallback;
}
