import { http } from "@/lib/api/http";
import type { ExchangeRate, Page, RegisterExchangeRateRequest } from "@/lib/api/types";

export const fxApi = {
  current: () => http.get<ExchangeRate>("/api/v1/exchange-rates/current", { base: "USD", quote: "BRL" }),
  history: (page: number, size: number) =>
    http.get<Page<ExchangeRate>>("/api/v1/exchange-rates", { base: "USD", quote: "BRL", page, size }),
  register: (request: RegisterExchangeRateRequest) => http.post<ExchangeRate>("/api/v1/exchange-rates", request),
};
