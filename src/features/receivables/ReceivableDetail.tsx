"use client";

import { Badge, Card, ErrorAlert, Stat } from "@/components/ui";
import { RECEIVABLE_TYPE_LABEL, STATUS_LABEL } from "@/lib/api/types";
import { formatDate, formatDateTime, formatDocument, formatFxRate, formatMoney, formatRate } from "@/lib/format";
import { AuditTimeline } from "./AuditTimeline";
import { useAuditTrail, useReceivable, useSettlement } from "./hooks";
import { SettleAction } from "./SettleAction";

export function ReceivableDetail({ id }: { id: string }) {
  const receivable = useReceivable(id);
  const settlement = useSettlement(id, receivable.data?.status);
  const audit = useAuditTrail(id);

  if (receivable.error) return <ErrorAlert error={receivable.error} title="Recebível não encontrado" />;
  if (!receivable.data) return <p className="text-sm text-muted">Carregando…</p>;
  const r = receivable.data;
  const s = settlement.data;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        <Card title="Título" actions={<Badge tone={r.status === "SETTLED" ? "success" : "warning"}>{STATUS_LABEL[r.status]}</Badge>}>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Stat label="Tipo" value={RECEIVABLE_TYPE_LABEL[r.type]} />
            <Stat label="Documento" value={r.documentNumber} />
            <Stat label="Valor de face" value={formatMoney(r.faceValue)} />
            <Stat label="Cedente" value={r.assignorName} hint={formatDocument(r.assignorDocument)} />
            <Stat label="Sacado" value={r.debtorName} hint={formatDocument(r.debtorDocument)} />
            <Stat label="Vencimento" value={formatDate(r.dueDate)} />
          </dl>
        </Card>

        {s && (
          <Card title="Liquidação (registro imutável)">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Stat emphasis label={`Valor pago (${s.paymentCurrency})`} value={formatMoney(s.paymentAmount, s.paymentCurrency)} />
              <Stat label="Valor presente (BRL)" value={formatMoney(s.presentValueBrl)} />
              <Stat label="Deságio" value={formatMoney(s.discountBrl)} />
              <Stat label="Prazo" value={`${s.termMonths} meses`} hint={`operação em ${formatDate(s.operationDate)}`} />
              <Stat label="Taxa mensal" value={formatRate(s.monthlyRate)} hint={`base ${formatRate(s.baseMonthlyRate)} + spread ${formatRate(s.monthlySpread)}`} />
              <Stat
                label="Cotação usada"
                value={s.fxRate ? `${formatFxRate(s.fxRate)} BRL/USD` : "—"}
                hint={s.fxRateEffectiveAt ? `vigente desde ${formatDateTime(s.fxRateEffectiveAt)}` : undefined}
              />
              <Stat label="Liquidado em" value={formatDateTime(s.settledAt)} />
            </dl>
          </Card>
        )}
        <ErrorAlert error={settlement.error} title="Não foi possível carregar a liquidação" />
      </div>

      <div className="space-y-6">
        {r.status === "PENDING" && (
          <Card title="Liquidar">
            <SettleAction receivableId={r.id} />
          </Card>
        )}
        <Card title="Trilha de auditoria">
          <ErrorAlert error={audit.error} title="Não foi possível carregar a auditoria" />
          {audit.data && <AuditTimeline events={audit.data} />}
        </Card>
      </div>
    </div>
  );
}
