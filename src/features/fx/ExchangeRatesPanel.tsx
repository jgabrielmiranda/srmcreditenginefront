"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, Badge, Button, Card, EmptyState, ErrorAlert, Field, Input, Pagination, Stat, Table, td, th } from "@/components/ui";
import { ApiError } from "@/lib/api/http";
import type { RateSource } from "@/lib/api/types";
import { formatDateTime, formatFxRate } from "@/lib/format";
import { useCurrentRate, useRateHistory, useRegisterRate } from "./hooks";

const SOURCE_LABEL: Record<RateSource, string> = { SEED: "Carga inicial", MANUAL: "Manual", EXTERNAL_PROVIDER: "Provedor externo" };

const schema = z.object({
  rate: z
    .string()
    .trim()
    .transform((v) => v.replace(",", "."))
    .refine((v) => /^\d{1,10}(\.\d{1,8})?$/.test(v) && /[1-9]/.test(v), "Cotação positiva com até 8 casas (ex.: 5,4321)"),
  effectiveAt: z.string().optional(),
});
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

const PAGE_SIZE = 10;

export function ExchangeRatesPanel() {
  const [page, setPage] = useState(0);
  const current = useCurrentRate();
  const history = useRateHistory(page, PAGE_SIZE);
  const registerRate = useRegisterRate();
  const { register, handleSubmit, formState, reset } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { rate: "", effectiveAt: "" },
  });

  const onSubmit = handleSubmit((values) => {
    registerRate.mutate(
      {
        baseCurrency: "USD",
        quoteCurrency: "BRL",
        rate: values.rate,
        // datetime-local é hora local do navegador; converte para instante ISO (UTC).
        effectiveAt: values.effectiveAt ? new Date(values.effectiveAt).toISOString() : undefined,
      },
      { onSuccess: () => reset({ rate: "", effectiveAt: "" }) },
    );
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Cotação vigente USD/BRL">
          {current.data ? (
            <dl className="space-y-3">
              <Stat emphasis label="1 USD =" value={`R$ ${formatFxRate(current.data.rate)}`} />
              <Stat label="Vigente desde" value={formatDateTime(current.data.effectiveAt)} hint={SOURCE_LABEL[current.data.source]} />
            </dl>
          ) : current.error instanceof ApiError && current.error.status === 404 ? (
            <Alert tone="warning" title="Sem cotação vigente">
              Liquidações em USD ficarão indisponíveis até que uma cotação seja cadastrada.
            </Alert>
          ) : (
            <ErrorAlert error={current.error} />
          )}
        </Card>

        <Card title="Nova vigência">
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <Field label="Cotação (R$ por US$ 1)" error={formState.errors.rate?.message}>
              <Input inputMode="decimal" placeholder="5,4321" aria-invalid={!!formState.errors.rate} {...register("rate")} />
            </Field>
            <Field label="Início da vigência" hint="Deixe em branco para valer a partir de agora.">
              <Input type="datetime-local" {...register("effectiveAt")} />
            </Field>
            <ErrorAlert error={registerRate.error} title="Cotação não registrada" />
            {registerRate.isSuccess && <Alert tone="success">Cotação registrada. O histórico anterior é preservado.</Alert>}
            <Button type="submit" loading={registerRate.isPending}>
              Registrar cotação
            </Button>
          </form>
        </Card>
      </div>

      <Card title="Histórico (imutável)">
        <ErrorAlert error={history.error} />
        {history.data && history.data.content.length === 0 && <EmptyState>Nenhuma cotação registrada.</EmptyState>}
        {history.data && history.data.content.length > 0 && (
          <Table>
            <thead>
              <tr>
                <th className={th}>Vigente desde</th>
                <th className={`${th} text-right`}>Cotação</th>
                <th className={th}>Origem</th>
                <th className={th}>Registrada em</th>
              </tr>
            </thead>
            <tbody>
              {history.data.content.map((rate) => (
                <tr key={rate.id}>
                  <td className={td}>{formatDateTime(rate.effectiveAt)}</td>
                  <td className={`${td} text-right`}>{formatFxRate(rate.rate)}</td>
                  <td className={td}>
                    <Badge tone={rate.source === "EXTERNAL_PROVIDER" ? "accent" : "neutral"}>{SOURCE_LABEL[rate.source]}</Badge>
                  </td>
                  <td className={td}>{formatDateTime(rate.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {history.data && (
          <Pagination
            page={history.data.page}
            totalPages={history.data.totalPages}
            totalElements={history.data.totalElements}
            onChange={setPage}
            disabled={history.isFetching}
          />
        )}
      </Card>
    </div>
  );
}
