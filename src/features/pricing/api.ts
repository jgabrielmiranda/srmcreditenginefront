import { http } from "@/lib/api/http";
import type { ReceivableTypeInfo, SimulationRequest, SimulationResponse } from "@/lib/api/types";

export const pricingApi = {
  simulate: (request: SimulationRequest) => http.post<SimulationResponse>("/api/v1/pricing/simulations", request),
  types: () => http.get<ReceivableTypeInfo[]>("/api/v1/receivable-types"),
};
