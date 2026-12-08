"use client";

import { useState } from "react";
import { Alert, Button, Field, InProgressNotice, MutationErrorAlert, Select } from "@/components/ui";
import { useIdempotencyKey } from "@/hooks/useIdempotencyKey";
import type { Currency } from "@/lib/api/types";
import { formatFxRate, formatMoney } from "@/lib/format";
import { useSettleReceivable } from "./hooks";

/**
 * Liquidação de um recebível. A Idempotency-Key fica estável para o mesmo (recebível, moeda):
 * duplo clique ou "tentar de novo" após timeout nunca geram duas liquidações.
 */
export function SettleAction({ receivableId, defaultCurrency = "BRL" }: { receivableId: string; defaultCurrency?: Currency }) {
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [confirming, setConfirming] = useState(false);
  const idempotency = useIdempotencyKey();
  const settle = useSettleReceivable();

  if (settle.isSuccess) {
    const s = settle.data;
    return (
      <Alert tone="success" title="Recebível liquidado">
        Pago {formatMoney(s.paymentAmount, s.paymentCurrency)}
        {s.fxRate && ` (cotação ${formatFxRate(s.fxRate)} BRL/USD)`}. Valor presente {formatMoney(s.presentValueBrl)}, deságio{" "}
        {formatMoney(s.discountBrl)}.
      </Alert>
    );
  }

  const submit = () =>
    settle.mutate(
      { id: receivableId, paymentCurrency: currency, idempotencyKey: idempotency.keyFor({ receivableId, currency }) },
      { onSuccess: () => idempotency.reset() },
    );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40">
          <Field label="Moeda de pagamento">
            <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} disabled={settle.isPending}>
              <option value="BRL">BRL</option>
              <option value="USD">USD</option>
            </Select>
          </Field>
        </div>
        {!confirming ? (
          <Button onClick={() => setConfirming(true)}>Liquidar</Button>
        ) : (
          <>
            <Button onClick={submit} loading={settle.isPending}>
              Confirmar liquidação em {currency}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={settle.isPending}>
              Cancelar
            </Button>
          </>
        )}
      </div>
      {confirming && <p className="text-xs text-muted">A liquidação é definitiva e gera um registro imutável de auditoria.</p>}
      <InProgressNotice pending={settle.isPending} failureReason={settle.failureReason} title="Liquidação em processamento" />
      <MutationErrorAlert error={settle.error} title="Liquidação não efetuada" />
    </div>
  );
}
