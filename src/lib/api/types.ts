/**
 * Contrato da API do SRM Credit Engine.
 * Valores monetários e taxas são `Decimal`: strings decimais ("92859.94", "0.025000").
 * O frontend nunca converte esses valores para `number` — apenas formata para exibição.
 */
export type Decimal = string;

export type Currency = "BRL" | "USD";
export type ReceivableType = "DUPLICATA_MERCANTIL" | "CHEQUE_PRE_DATADO";
export type ReceivableStatus = "PENDING" | "SETTLED";
export type RateSource = "SEED" | "MANUAL" | "EXTERNAL_PROVIDER";

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ReceivableTypeInfo {
  type: ReceivableType;
  description: string;
  baseMonthlyRate: Decimal;
  monthlySpread: Decimal;
  monthlyRate: Decimal;
}

export interface SimulationRequest {
  type: ReceivableType;
  faceValue: Decimal;
  dueDate: string;
  paymentCurrency: Currency;
}

export interface SimulationResponse {
  type: ReceivableType;
  faceValue: Decimal;
  operationDate: string;
  dueDate: string;
  termMonths: number;
  baseMonthlyRate: Decimal;
  monthlySpread: Decimal;
  monthlyRate: Decimal;
  presentValue: Decimal;
  discount: Decimal;
  paymentCurrency: Currency;
  paymentAmount: Decimal;
  fxRate: Decimal | null;
  fxRateEffectiveAt: string | null;
  fxRateStale: boolean;
}

export interface ExchangeRate {
  id: string;
  baseCurrency: Currency;
  quoteCurrency: Currency;
  rate: Decimal;
  effectiveAt: string;
  source: RateSource;
  createdAt: string;
}

export interface RegisterExchangeRateRequest {
  baseCurrency: Currency;
  quoteCurrency: Currency;
  rate: Decimal;
  effectiveAt?: string;
}

export interface RegisterReceivableRequest {
  type: ReceivableType;
  documentNumber: string;
  assignorName: string;
  assignorDocument: string;
  debtorName: string;
  debtorDocument: string;
  faceValue: Decimal;
  dueDate: string;
}

export interface Receivable {
  id: string;
  type: ReceivableType;
  documentNumber: string;
  assignorName: string;
  assignorDocument: string;
  debtorName: string;
  debtorDocument: string;
  faceValue: Decimal;
  dueDate: string;
  status: ReceivableStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ReceivableFilter {
  type?: ReceivableType;
  status?: ReceivableStatus;
  assignor?: string;
  dueFrom?: string;
  dueTo?: string;
}

export interface Settlement {
  id: string;
  receivableId: string;
  receivableType: ReceivableType;
  assignorName: string;
  assignorDocument: string;
  operationDate: string;
  dueDate: string;
  termMonths: number;
  faceValue: Decimal;
  baseMonthlyRate: Decimal;
  monthlySpread: Decimal;
  monthlyRate: Decimal;
  presentValueBrl: Decimal;
  discountBrl: Decimal;
  paymentCurrency: Currency;
  paymentAmount: Decimal;
  fxRateId: string | null;
  fxRate: Decimal | null;
  fxRateEffectiveAt: string | null;
  idempotencyKey: string;
  settledAt: string;
}

export type AuditEventType = "RECEIVABLE_REGISTERED" | "RECEIVABLE_SETTLED";

export interface AuditEvent {
  id: string;
  receivableId: string;
  eventType: AuditEventType;
  payload: Record<string, unknown>;
  idempotencyKey: string | null;
  correlationId: string | null;
  occurredAt: string;
}

export interface StatementFilter {
  from: string;
  to: string;
  assignorDocument?: string;
  currency?: Currency;
}

export interface StatementLine {
  settlementId: string;
  receivableId: string;
  receivableType: ReceivableType;
  assignorName: string;
  assignorDocument: string;
  dueDate: string;
  termMonths: number;
  faceValue: Decimal;
  presentValueBrl: Decimal;
  discountBrl: Decimal;
  paymentCurrency: Currency;
  paymentAmount: Decimal;
  fxRate: Decimal | null;
  settledAt: string;
}

export interface StatementTotal {
  paymentCurrency: Currency;
  count: number;
  faceValue: Decimal;
  presentValueBrl: Decimal;
  discountBrl: Decimal;
  paymentAmount: Decimal;
}

export interface StatementResponse extends Page<StatementLine> {
  totals: StatementTotal[];
}

export const RECEIVABLE_TYPE_LABEL: Record<ReceivableType, string> = {
  DUPLICATA_MERCANTIL: "Duplicata Mercantil",
  CHEQUE_PRE_DATADO: "Cheque Pré-datado",
};

export const STATUS_LABEL: Record<ReceivableStatus, string> = {
  PENDING: "Pendente",
  SETTLED: "Liquidado",
};
