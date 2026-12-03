import type { Currency, Decimal } from "@/lib/api/types";

/**
 * Formatação de decimais vindos da API SEM converter para `number` (IEEE-754).
 * Toda manipulação é sobre a string: o valor exibido é exatamente o valor calculado pelo backend.
 */

const DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;

function groupThousands(integer: string): string {
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "1234567.8" -> "1.234.567,80" (pt-BR), sem arredondar: completa ou mantém as casas existentes até `minDecimals`. */
export function formatDecimal(value: Decimal, minDecimals = 2): string {
  if (!DECIMAL_PATTERN.test(value)) return value;
  const negative = value.startsWith("-");
  const [intPart, decPart = ""] = (negative ? value.slice(1) : value).split(".");
  const integer = groupThousands(intPart.replace(/^0+(?=\d)/, ""));
  const decimals = decPart.padEnd(minDecimals, "0");
  return `${negative ? "-" : ""}${integer}${decimals ? "," + decimals : ""}`;
}

const SYMBOL: Record<Currency, string> = { BRL: "R$", USD: "US$" };

export function formatMoney(value: Decimal | null | undefined, currency: Currency = "BRL"): string {
  if (value === null || value === undefined) return "—";
  return `${SYMBOL[currency]} ${formatDecimal(value, 2)}`;
}

/**
 * Taxa em fração ("0.025000") para percentual ("2,50%"): desloca a vírgula duas casas na própria string.
 * Mostra todas as casas significativas (mínimo 2), sem arredondar.
 */
export function formatRate(fraction: Decimal | null | undefined): string {
  if (!fraction || !DECIMAL_PATTERN.test(fraction)) return "—";
  const negative = fraction.startsWith("-");
  const [intPart, decPart = ""] = (negative ? fraction.slice(1) : fraction).split(".");
  const padded = decPart.padEnd(2, "0");
  const percentInt = (intPart + padded.slice(0, 2)).replace(/^0+(?=\d)/, "");
  const percentDec = padded.slice(2).replace(/0+$/, "").padEnd(2, "0");
  return `${negative ? "-" : ""}${percentInt},${percentDec}%`;
}

/** Cotação: "5.43210000" -> "5,4321" (remove zeros à direita, mínimo 4 casas). */
export function formatFxRate(rate: Decimal | null | undefined): string {
  if (!rate || !DECIMAL_PATTERN.test(rate)) return "—";
  const [intPart, decPart = ""] = rate.split(".");
  const trimmed = decPart.replace(/0+$/, "").padEnd(4, "0");
  return `${groupThousands(intPart)},${trimmed}`;
}

/**
 * Entrada do usuário ("1.234,56", "1234.56", "1234,5") -> decimal canônico da API ("1234.56").
 * Retorna null se não for um valor monetário válido com no máximo 2 casas.
 */
export function parseMoneyInput(input: string): Decimal | null {
  const raw = input.trim().replace(/\s|R\$|US\$/g, "");
  if (!raw) return null;
  let normalized: string;
  if (raw.includes(",")) {
    // formato pt-BR: pontos são milhares, vírgula é decimal
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else {
    normalized = raw;
  }
  if (!/^\d{1,15}(\.\d{1,2})?$/.test(normalized)) return null;
  const [intPart, decPart = ""] = normalized.split(".");
  return `${intPart.replace(/^0+(?=\d)/, "")}.${decPart.padEnd(2, "0")}`;
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatDocument(doc: string): string {
  const d = onlyDigits(doc);
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return doc;
}

/** "2027-03-02" -> "02/03/2027" sem passar por Date (evita deslocamento de fuso). */
export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(instant: string | null | undefined): string {
  if (!instant) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(instant));
}

/** Data de hoje (fuso da mesa) em ISO "yyyy-mm-dd". */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export function addMonthsIso(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}
