"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, EmptyState, ErrorAlert, Field, Input, Pagination, Select, Stat, Table, td, th } from "@/components/ui";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { RECEIVABLE_TYPE_LABEL, type Currency, type StatementFilter } from "@/lib/api/types";
import { formatDate, formatDateTime, formatDocument, formatFxRate, formatMoney, onlyDigits, todayIso } from "@/lib/format";
import { useStatement } from "./api";

const PAGE_SIZE = 20;

export function StatementPanel() {
  const today = todayIso();
  const [filter, setFilter] = useState<StatementFilter>({ from: `${today.slice(0, 8)}01`, to: today });
  const [page, setPage] = useState(0);
  const debounced = useDebouncedValue(filter, 300);
  const statement = useStatement(debounced, page, PAGE_SIZE);

  const update = (patch: Partial<StatementFilter>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <Card title="Filtros">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="De">
            <Input type="date" value={filter.from} onChange={(e) => e.target.value && update({ from: e.target.value })} />
          </Field>
          <Field label="Até">
            <Input type="date" value={filter.to} onChange={(e) => e.target.value && update({ to: e.target.value })} />
          </Field>
          <Field label="CNPJ/CPF do cedente">
            <Input
              inputMode="numeric"
              value={filter.assignorDocument ?? ""}
              onChange={(e) => update({ assignorDocument: onlyDigits(e.target.value) || undefined })}
            />
          </Field>
          <Field label="Moeda de pagamento">
            <Select value={filter.currency ?? ""} onChange={(e) => update({ currency: (e.target.value || undefined) as Currency | undefined })}>
              <option value="">Todas</option>
              <option value="BRL">BRL</option>
              <option value="USD">USD</option>
            </Select>
          </Field>
        </div>
      </Card>

      <ErrorAlert error={statement.error} title="Não foi possível gerar o extrato" />

      {statement.data && statement.data.totals.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {statement.data.totals.map((total) => (
            <Card key={total.paymentCurrency} title={`Totais pagos em ${total.paymentCurrency}`}>
              <dl className="grid grid-cols-2 gap-4">
                <Stat emphasis label="Valor pago" value={formatMoney(total.paymentAmount, total.paymentCurrency)} />
                <Stat label="Liquidações" value={total.count} />
                <Stat label="Valor de face" value={formatMoney(total.faceValue)} />
                <Stat label="Deságio" value={formatMoney(total.discountBrl)} />
              </dl>
            </Card>
          ))}
        </div>
      )}

      <Card title="Liquidações">
        {statement.data && statement.data.content.length === 0 && <EmptyState>Nenhuma liquidação no período.</EmptyState>}
        {statement.data && statement.data.content.length > 0 && (
          <Table>
            <thead>
              <tr>
                <th className={th}>Liquidado em</th>
                <th className={th}>Cedente</th>
                <th className={th}>Tipo</th>
                <th className={th}>Vencimento</th>
                <th className={`${th} text-right`}>Face</th>
                <th className={`${th} text-right`}>Deságio</th>
                <th className={`${th} text-right`}>Pago</th>
              </tr>
            </thead>
            <tbody className={statement.isPlaceholderData ? "opacity-60" : ""}>
              {statement.data.content.map((line) => (
                <tr key={line.settlementId} className="hover:bg-surface-muted">
                  <td className={td}>
                    <Link href={`/recebiveis/${line.receivableId}`} className="text-accent hover:underline">
                      {formatDateTime(line.settledAt)}
                    </Link>
                  </td>
                  <td className={td}>
                    {line.assignorName}
                    <span className="block text-xs text-muted">{formatDocument(line.assignorDocument)}</span>
                  </td>
                  <td className={td}>{RECEIVABLE_TYPE_LABEL[line.receivableType]}</td>
                  <td className={td}>
                    {formatDate(line.dueDate)}
                    <span className="block text-xs text-muted">{line.termMonths} meses</span>
                  </td>
                  <td className={`${td} text-right`}>{formatMoney(line.faceValue)}</td>
                  <td className={`${td} text-right`}>{formatMoney(line.discountBrl)}</td>
                  <td className={`${td} text-right`}>
                    {formatMoney(line.paymentAmount, line.paymentCurrency)}
                    {line.fxRate && <span className="block text-xs text-muted">@ {formatFxRate(line.fxRate)}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {statement.data && (
          <Pagination
            page={statement.data.page}
            totalPages={statement.data.totalPages}
            totalElements={statement.data.totalElements}
            onChange={setPage}
            disabled={statement.isFetching}
          />
        )}
      </Card>
    </div>
  );
}
