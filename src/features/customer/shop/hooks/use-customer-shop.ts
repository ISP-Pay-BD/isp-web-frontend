'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { shopService, type PlaceOrderPayload } from '@/lib/api/services/shop.service';

export const customerShopKeys = {
  products: ['customer', 'shop', 'products'] as const,
  orders: ['customer', 'shop', 'orders'] as const,
};

/** GET /v1/customer/shop/products */
export function useCustomerShopProducts() {
  return useQuery({
    queryKey: customerShopKeys.products,
    queryFn: ({ signal }) => shopService.getCustomerProducts(undefined, signal),
  });
}

/** GET /v1/customer/shop/orders */
export function useCustomerShopOrders() {
  return useQuery({
    queryKey: customerShopKeys.orders,
    queryFn: ({ signal }) => shopService.getCustomerOrders(signal),
  });
}

/** POST /v1/customer/shop/order — stays pending until the orders list has refetched. Toasts are the caller's. */
export function usePlaceShopOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PlaceOrderPayload) => shopService.placeCustomerOrder(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: customerShopKeys.orders }),
    meta: { silent: true },
  });
}

/** POST /v1/customer/shop/order/cancel/{id} */
export function useCancelShopOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: number) => shopService.cancelCustomerOrder(orderId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: customerShopKeys.orders });
    },
    meta: { silent: true },
  });
}
