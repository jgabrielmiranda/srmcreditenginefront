"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { idempotentMutationRetry } from "@/lib/api/idempotent";
import type { Currency, ReceivableFilter, ReceivableStatus, RegisterReceivableRequest } from "@/lib/api/types";
import { receivablesApi } from "./api";

export const receivableKeys = {
  all: ["receivables"] as const,
  search: (filter: ReceivableFilter, page: number, size: number) => ["receivables", "search", filter, page, size] as const,
  detail: (id: string) => ["receivables", "detail", id] as const,
  audit: (id: string) => ["receivables", "audit", id] as const,
  settlement: (id: string) => ["receivables", "settlement", id] as const,
};

export function useReceivableSearch(filter: ReceivableFilter, page: number, size: number) {
  return useQuery({
    queryKey: receivableKeys.search(filter, page, size),
    queryFn: () => receivablesApi.search(filter, page, size),
    placeholderData: keepPreviousData,
  });
}

export function useReceivable(id: string) {
  return useQuery({ queryKey: receivableKeys.detail(id), queryFn: () => receivablesApi.get(id) });
}

export function useAuditTrail(id: string) {
  return useQuery({ queryKey: receivableKeys.audit(id), queryFn: () => receivablesApi.auditTrail(id) });
}

export function useSettlement(id: string, status: ReceivableStatus | undefined) {
  return useQuery({
    queryKey: receivableKeys.settlement(id),
    queryFn: () => receivablesApi.settlement(id),
    enabled: status === "SETTLED",
  });
}

export function useRegisterReceivable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ request, idempotencyKey }: { request: RegisterReceivableRequest; idempotencyKey: string }) =>
      receivablesApi.register(request, idempotencyKey),
    // "Em processamento" é repetido com a mesma chave até o backend concluir (ver idempotent.ts).
    ...idempotentMutationRetry,
    // Também em erro: com resultado indefinido (rede), o cadastro pode ter sido gravado.
    onSettled: () => queryClient.invalidateQueries({ queryKey: receivableKeys.all }),
  });
}

export function useSettleReceivable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, paymentCurrency, idempotencyKey }: { id: string; paymentCurrency: Currency; idempotencyKey: string }) =>
      receivablesApi.settle(id, paymentCurrency, idempotencyKey),
    ...idempotentMutationRetry,
    // Roda uma vez, depois do último retry: sucesso, conflito (outro operador liquidou antes) ou resultado
    // indefinido. Em todos o estado no servidor pode ter mudado.
    onSettled: () => queryClient.invalidateQueries({ queryKey: receivableKeys.all }),
  });
}
