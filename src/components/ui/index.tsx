"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { forwardRef } from "react";
import { ApiError } from "@/lib/api/http";
import { describeUndeterminedOutcome, isRequestInProgress } from "@/lib/api/idempotent";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions}
    </header>
  );
}

export function Card({ title, children, className = "", actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-lg border border-border bg-surface p-4 md:p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost";
const BUTTON: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:opacity-90",
  secondary: "border border-border bg-surface hover:bg-surface-muted",
  ghost: "hover:bg-surface-muted",
};

export function Button({
  variant = "primary",
  loading = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON[variant]} ${className}`}
    >
      {loading && <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

const CONTROL =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 aria-[invalid=true]:border-danger";

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className = "", ...props }, ref) {
  return <input ref={ref} {...props} className={`${CONTROL} ${className}`} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className = "", children, ...props },
  ref,
) {
  return (
    <select ref={ref} {...props} className={`${CONTROL} ${className}`}>
      {children}
    </select>
  );
});

type Tone = "neutral" | "success" | "warning" | "danger" | "accent";
const BADGE: Record<Tone, string> = {
  neutral: "bg-surface-muted text-muted",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  accent: "bg-accent/15 text-accent",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[tone]}`}>{children}</span>;
}

export function Alert({ tone = "danger", title, children }: { tone?: "danger" | "warning" | "success"; title?: string; children?: ReactNode }) {
  const styles = { danger: "border-danger/40 bg-danger-soft", warning: "border-warning/40 bg-warning-soft", success: "border-success/40 bg-success-soft" };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`rounded-md border p-3 text-sm ${styles[tone]}`}>
      {title && <p className="font-medium">{title}</p>}
      {children && <div className={title ? "mt-1" : ""}>{children}</div>}
    </div>
  );
}

/** Mensagens de negócio para os códigos estáveis da API. */
const CODE_MESSAGES: Record<string, string> = {
  DUPLICATE_RECEIVABLE: "Este título já foi cadastrado para este cedente.",
  ALREADY_SETTLED: "Este recebível já foi liquidado.",
  CONCURRENT_MODIFICATION: "Outro operador alterou este recebível ao mesmo tempo. Atualize a tela antes de tentar de novo.",
  IDEMPOTENCY_KEY_REUSED: "Os dados mudaram desde a última tentativa. Revise e envie novamente.",
  REQUEST_IN_PROGRESS: "A operação anterior ainda está em processamento. Aguarde alguns segundos.",
  FX_RATE_UNAVAILABLE: "Sem cotação USD/BRL válida no momento. Cadastre uma cotação na tela de Câmbio ou tente mais tarde.",
};

export function ErrorAlert({ error, title = "Não foi possível concluir a operação" }: { error: unknown; title?: string }) {
  if (!error) return null;
  if (error instanceof ApiError) {
    return (
      <Alert title={title}>
        <p>{CODE_MESSAGES[error.code] ?? error.message}</p>
        {error.fieldErrors.length > 0 && (
          <ul className="mt-1 list-inside list-disc">
            {error.fieldErrors.map((f) => (
              <li key={f.field + f.message}>
                <strong>{f.field}</strong>: {f.message}
              </li>
            ))}
          </ul>
        )}
        {error.correlationId && <p className="mt-1 text-xs text-muted">Código de suporte: {error.correlationId}</p>}
      </Alert>
    );
  }
  return <Alert title={title}>{(error as Error).message ?? "Erro inesperado"}</Alert>;
}

/**
 * Erro de mutação idempotente (cadastro, liquidação). "Em processamento" e falha de rede NÃO são
 * "não efetuado": o resultado é indefinido e aparece como aviso. Erros definitivos seguem o ErrorAlert.
 */
export function MutationErrorAlert({ error, title }: { error: unknown; title: string }) {
  if (!error) return null;
  const undetermined = describeUndeterminedOutcome(error);
  if (!undetermined) return <ErrorAlert error={error} title={title} />;
  return (
    <Alert tone={undetermined.tone} title={undetermined.title}>
      <p>{undetermined.message}</p>
      {error instanceof ApiError && error.correlationId && <p className="mt-1 text-xs text-muted">Código de suporte: {error.correlationId}</p>}
    </Alert>
  );
}

/** Enquanto a mutação repete um 409 REQUEST_IN_PROGRESS com a mesma chave, aguardando o backend concluir. */
export function InProgressNotice({ pending, failureReason, title }: { pending: boolean; failureReason: unknown; title: string }) {
  if (!pending || !isRequestInProgress(failureReason)) return null;
  return (
    <Alert tone="warning" title={title}>
      Aguardando a confirmação do servidor. Não é preciso clicar de novo.
    </Alert>
  );
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  onChange,
  disabled,
}: {
  page: number;
  totalPages: number;
  totalElements: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-muted">
        {totalElements} registro(s) · página {totalPages === 0 ? 0 : page + 1} de {totalPages}
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={disabled || page <= 0} onClick={() => onChange(page - 1)}>
          Anterior
        </Button>
        <Button variant="secondary" disabled={disabled || page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
          Próxima
        </Button>
      </div>
    </div>
  );
}

export function Stat({ label, value, emphasis = false, hint }: { label: string; value: ReactNode; emphasis?: boolean; hint?: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`tabular mt-0.5 ${emphasis ? "text-2xl font-semibold" : "text-base font-medium"}`}>{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-muted">{hint}</dd>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted">{children}</p>;
}

/** Tabela responsiva: rola na horizontal dentro do card em telas estreitas (a página nunca rola). */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-4 overflow-x-auto md:mx-0">
      <table className="tabular w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  );
}

export const th = "border-b border-border px-3 py-2 text-xs font-semibold text-muted uppercase";
export const td = "border-b border-border px-3 py-2 align-top";
