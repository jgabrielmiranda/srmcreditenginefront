"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Card, EmptyState, ErrorAlert, Field, Input, Pagination, Select, Table, td, th } from "@/components/ui";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { RECEIVABLE_TYPE_LABEL, STATUS_LABEL, type ReceivableFilter, type ReceivableStatus, type ReceivableType } from "@/lib/api/types";
import { formatDate, formatDocument, formatMoney } from "@/lib/format";
import { useReceivableSearch } from "./hooks";

const PAGE_SIZE = 10;

/** Grid com paginação e filtros no servidor: o cliente nunca carrega a base inteira. */
export function ReceivablesGrid() {
  const [filter, setFilter] = useState<ReceivableFilter>({});
  const [page, setPage] = useState(0);
  const debouncedFilter = useDebouncedValue(filter, 300);
  const query = useReceivableSearch(debouncedFilter, page, PAGE_SIZE);

  const update = (patch: Partial<ReceivableFilter>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <Card title="Filtros">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Cedente">
            <Input placeholder="Nome ou CNPJ" value={filter.assignor ?? ""} onChange={(e) => update({ assignor: e.target.value || undefined })} />
          </Field>
          <Field label="Tipo">
            <Select value={filter.type ?? ""} onChange={(e) => update({ type: (e.target.value || undefined) as ReceivableType | undefined })}>
              <option value="">Todos</option>
              {Object.entries(RECEIVABLE_TYPE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={filter.status ?? ""}
              onChange={(e) => update({ status: (e.target.value || undefined) as ReceivableStatus | undefined })}
            >
              <option value="">Todos</option>
              <option value="PENDING">Pendente</option>
              <option value="SETTLED">Liquidado</option>
            </Select>
          </Field>
          <Field label="Vencimento de">
            <Input type="date" value={filter.dueFrom ?? ""} onChange={(e) => update({ dueFrom: e.target.value || undefined })} />
          </Field>
          <Field label="até">
            <Input type="date" value={filter.dueTo ?? ""} onChange={(e) => update({ dueTo: e.target.value || undefined })} />
          </Field>
        </div>
      </Card>

      <Card title="Recebíveis cadastrados">
        <ErrorAlert error={query.error} title="Não foi possível carregar os recebíveis" />
        {query.data && query.data.content.length === 0 && <EmptyState>Nenhum recebível encontrado com esses filtros.</EmptyState>}
        {query.data && query.data.content.length > 0 && (
          <Table>
            <thead>
              <tr>
                <th className={th}>Documento</th>
                <th className={th}>Tipo</th>
                <th className={th}>Cedente</th>
                <th className={`${th} text-right`}>Valor de face</th>
                <th className={th}>Vencimento</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className={query.isPlaceholderData ? "opacity-60" : ""}>
              {query.data.content.map((r) => (
                <tr key={r.id} className="hover:bg-surface-muted">
                  <td className={td}>
                    <Link href={`/recebiveis/${r.id}`} className="font-medium text-accent hover:underline">
                      {r.documentNumber}
                    </Link>
                  </td>
                  <td className={td}>{RECEIVABLE_TYPE_LABEL[r.type]}</td>
                  <td className={td}>
                    {r.assignorName}
                    <span className="block text-xs text-muted">{formatDocument(r.assignorDocument)}</span>
                  </td>
                  <td className={`${td} text-right`}>{formatMoney(r.faceValue)}</td>
                  <td className={td}>{formatDate(r.dueDate)}</td>
                  <td className={td}>
                    <Badge tone={r.status === "SETTLED" ? "success" : "warning"}>{STATUS_LABEL[r.status]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {query.data && (
          <Pagination
            page={query.data.page}
            totalPages={query.data.totalPages}
            totalElements={query.data.totalElements}
            onChange={setPage}
            disabled={query.isFetching}
          />
        )}
      </Card>
    </div>
  );
}
