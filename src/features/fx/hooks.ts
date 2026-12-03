"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RegisterExchangeRateRequest } from "@/lib/api/types";
import { fxApi } from "./api";

export function useCurrentRate() {
  return useQuery({ queryKey: ["fx", "current"], queryFn: fxApi.current, retry: false });
}

export function useRateHistory(page: number, size: number) {
  return useQuery({ queryKey: ["fx", "history", page, size], queryFn: () => fxApi.history(page, size), placeholderData: keepPreviousData });
}

export function useRegisterRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: RegisterExchangeRateRequest) => fxApi.register(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fx"] });
      // a simulação depende da cotação vigente
      queryClient.invalidateQueries({ queryKey: ["simulation"] });
    },
  });
}
