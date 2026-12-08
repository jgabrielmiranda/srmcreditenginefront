"use client";

import { Badge } from "@/components/ui";
import type { AuditEvent } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";

const LABEL: Record<AuditEvent["eventType"], string> = {
  RECEIVABLE_REGISTERED: "Recebível cadastrado",
  RECEIVABLE_SETTLED: "Recebível liquidado",
};

/** Trilha de auditoria imutável: eventos em ordem cronológica com o snapshot gravado no momento. */
export function AuditTimeline({ events }: { events: AuditEvent[] }) {
  return (
    <ol className="relative space-y-5 border-l border-border pl-5">
      {events.map((event) => (
        <li key={event.id}>
          <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-accent" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{LABEL[event.eventType]}</span>
            <Badge>{formatDateTime(event.occurredAt)}</Badge>
          </div>
          <details className="mt-1 text-xs">
            <summary className="cursor-pointer text-muted">Snapshot e rastreio</summary>
            <pre className="mt-2 overflow-x-auto rounded-md bg-surface-muted p-3">{JSON.stringify(event.payload, null, 2)}</pre>
            <p className="mt-1 text-muted">
              Idempotency-Key: <code>{event.idempotencyKey ?? "—"}</code> · Correlation: <code>{event.correlationId ?? "—"}</code>
            </p>
          </details>
        </li>
      ))}
    </ol>
  );
}
