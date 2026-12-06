'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  shopService,
  type SaveProductPayload,
  type UpdateOrderStatusPayload,
} from '@/lib/api/services/shop.service';

export const adminShopKeys = {
  products: ['admin', 'shop', 'products'] as const,
  orders: ['admin', 'shop', 'orders'] as const,
};

/** GET /v1/shop/products */
export function useAdminShopProducts() {
  return useQuery({
    queryKey: adminShopKeys.products,
    queryFn: ({ signal }) => shopService.getAdminProducts(undefined, signal),
  });
}

/** GET /v1/shop/orders */
export function useAdminShopOrders() {
  return useQuery({
    queryKey: adminShopKeys.orders,
    queryFn: ({ signal }) => shopService.getAdminOrders(undefined, signal),
  });
}

/** PUT /v1/shop/products/{id} when `id` is set, else POST /v1/shop/products. Toasts are the caller's. */
export function useSaveShopProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: SaveProductPayload }) =>
      id != null ? shopService.updateProduct(id, payload) : shopService.createProduct(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminShopKeys.products });
    },
    meta: { silent: true },
  });
}

/** DELETE /v1/shop/products/{id} */
export function useDeleteShopProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => shopService.deleteProduct(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminShopKeys.products });
    },
    meta: { silent: true },
  });
}

/** PUT /v1/shop/orders/{id} */
export function useUpdateShopOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateOrderStatusPayload }) =>
      shopService.updateOrderStatus(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: adminShopKeys.orders });
    },
    meta: { silent: true },
  });
}
