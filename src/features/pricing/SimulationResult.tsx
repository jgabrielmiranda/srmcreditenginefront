"use client";

import { Alert, Badge, Stat } from "@/components/ui";
import type { SimulationResponse } from "@/lib/api/types";
import { formatDate, formatDateTime, formatFxRate, formatMoney, formatRate } from "@/lib/format";

/** Apresentação pura do resultado da simulação (sem estado, sem chamadas). */
export function SimulationResult({ simulation, updating }: { simulation: SimulationResponse; updating: boolean }) {
  const usd = simulation.paymentCurrency === "USD";
  return (
    <div className={`space-y-4 transition-opacity ${updating ? "opacity-60" : ""}`} aria-live="polite">
      <dl>
        <Stat
          emphasis
          label={`Valor líquido ao cedente (${simulation.paymentCurrency})`}
          value={formatMoney(simulation.paymentAmount, simulation.paymentCurrency)}
          hint={usd ? `Convertido de ${formatMoney(simulation.presentValue)} a ${formatFxRate(simulation.fxRate)} BRL/USD` : undefined}
        />
      </dl>
      <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4">
        <Stat label="Valor de face" value={formatMoney(simulation.faceValue)} />
        <Stat label="Deságio" value={formatMoney(simulation.discount)} />
        <Stat label="Valor presente (BRL)" value={formatMoney(simulation.presentValue)} />
        <Stat label="Prazo" value={`${simulation.termMonths} ${simulation.termMonths === 1 ? "mês" : "meses"}`} hint={`até ${formatDate(simulation.dueDate)}`} />
        <Stat
          label="Taxa mensal"
          value={formatRate(simulation.monthlyRate)}
          hint={`base ${formatRate(simulation.baseMonthlyRate)} + spread ${formatRate(simulation.monthlySpread)}`}
        />
        {usd && <Stat label="Cotação USD/BRL" value={formatFxRate(simulation.fxRate)} hint={`vigente desde ${formatDateTime(simulation.fxRateEffectiveAt)}`} />}
      </dl>
      {usd && simulation.fxRateStale && (
        <Alert tone="warning" title="Cotação vencida">
          A cotação vigente tem mais de 24h. Na liquidação, o sistema tentará atualizá-la no provedor; o valor pago pode mudar.
        </Alert>
      )}
      <p className="text-xs text-muted">
        <Badge>Simulação</Badge> Valores na data de hoje ({formatDate(simulation.operationDate)}). A liquidação reprecifica na data em que for efetivada.
      </p>
    </div>
  );
}
