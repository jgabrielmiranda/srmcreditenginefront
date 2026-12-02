import { http } from "@/lib/api/http";
import type {
  AuditEvent,
  Currency,
  Page,
  Receivable,
  ReceivableFilter,
  RegisterReceivableRequest,
  Settlement,
} from "@/lib/api/types";

export const receivablesApi = {
  register: (request: RegisterReceivableRequest, idempotencyKey: string) =>
    http.post<Receivable>("/api/v1/receivables", request, idempotencyKey),
  search: (filter: ReceivableFilter, page: number, size: number) =>
    http.get<Page<Receivable>>("/api/v1/receivables", { ...filter, page, size }),
  get: (id: string) => http.get<Receivable>(`/api/v1/receivables/${id}`),
  auditTrail: (id: string) => http.get<AuditEvent[]>(`/api/v1/receivables/${id}/audit-trail`),
  settle: (id: string, paymentCurrency: Currency, idempotencyKey: string) =>
    http.post<Settlement>(`/api/v1/receivables/${id}/settlements`, { paymentCurrency }, idempotencyKey),
  settlement: (id: string) => http.get<Settlement>(`/api/v1/receivables/${id}/settlement`),
};
