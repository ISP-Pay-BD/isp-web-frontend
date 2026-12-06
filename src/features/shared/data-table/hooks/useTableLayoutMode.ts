'use client';

import { useEffect, useState } from 'react';
import { STORAGE_KEYS } from '@/lib/constants/status';
import { useThemeCustomizerStore } from '@/stores/theme-store';
import type { TableLayoutMode } from '../lib/types';

/** Full-width vs centered table layout, seeded from localStorage / the theme store and kept in sync with both. */
export function useTableLayoutMode(defaultLayoutMode: TableLayoutMode) {
  const globalTableLayout = useThemeCustomizerStore((s) => s.tableLayout);
  const setGlobalTableLayout = useThemeCustomizerStore((s) => s.setTableLayout);
  const [layoutMode, setLayoutMode] = useState<TableLayoutMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.tableLayout);
      if (saved === 'centered' || saved === 'full') return saved;
    }
    return globalTableLayout || defaultLayoutMode || 'full';
  });

  // Sync when global theme setting changes
  useEffect(() => {
    if (globalTableLayout) {
      setLayoutMode(globalTableLayout);
    }
  }, [globalTableLayout]);

  const handleLayoutModeToggle = (mode: TableLayoutMode) => {
    setLayoutMode(mode);
    setGlobalTableLayout(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.tableLayout, mode);
    }
  };

  return { layoutMode, handleLayoutModeToggle };
}
