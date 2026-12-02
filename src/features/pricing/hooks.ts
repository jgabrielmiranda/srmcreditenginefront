"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { SimulationRequest } from "@/lib/api/types";
import { pricingApi } from "./api";

export function useReceivableTypes() {
  return useQuery({ queryKey: ["receivable-types"], queryFn: pricingApi.types, staleTime: 5 * 60_000 });
}

/**
 * Simulação em tempo real: a request só sai quando o formulário é válido e o operador para de digitar
 * (o debounce é aplicado pelo chamador). keepPreviousData evita "piscar" o resultado entre teclas.
 */
export function useSimulation(request: SimulationRequest | null) {
  return useQuery({
    queryKey: ["simulation", request],
    queryFn: () => pricingApi.simulate(request!),
    enabled: request !== null,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
