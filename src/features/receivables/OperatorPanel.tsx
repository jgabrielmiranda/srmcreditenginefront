"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Alert, Button, Card, EmptyState, ErrorAlert, Field, InProgressNotice, Input, MutationErrorAlert, Select } from "@/components/ui";
import { SimulationResult } from "@/features/pricing/SimulationResult";
import { useReceivableTypes, useSimulation } from "@/features/pricing/hooks";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useIdempotencyKey } from "@/hooks/useIdempotencyKey";
import { ApiError } from "@/lib/api/http";
import { RECEIVABLE_TYPE_LABEL, type RegisterReceivableRequest, type SimulationRequest } from "@/lib/api/types";
import { addMonthsIso, formatMoney, onlyDigits, parseMoneyInput, todayIso } from "@/lib/format";
import { useRegisterReceivable } from "./hooks";
import { SettleAction } from "./SettleAction";

const document = z.string().refine((v) => [11, 14].includes(onlyDigits(v).length), "Informe CPF (11) ou CNPJ (14 dígitos)");

const pricingSchema = z.object({
  type: z.enum(["DUPLICATA_MERCANTIL", "CHEQUE_PRE_DATADO"]),
  faceValue: z.string().refine((v) => parseMoneyInput(v) !== null, "Valor inválido (ex.: 100.000,00)"),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de vencimento")
    .refine((d) => d > todayIso(), "O vencimento deve ser posterior a hoje"),
  paymentCurrency: z.enum(["BRL", "USD"]),
});

const schema = pricingSchema.extend({
  documentNumber: z.string().trim().min(1, "Obrigatório").max(60),
  assignorName: z.string().trim().min(1, "Obrigatório").max(200),
  assignorDocument: document,
  debtorName: z.string().trim().min(1, "Obrigatório").max(200),
  debtorDocument: document,
});

type FormValues = z.infer<typeof schema>;

function toSimulationRequest(values: Partial<FormValues>): SimulationRequest | null {
  const parsed = pricingSchema.safeParse(values);
  if (!parsed.success) return null;
  return { ...parsed.data, faceValue: parseMoneyInput(parsed.data.faceValue)! };
}

function toRegisterRequest(values: FormValues): RegisterReceivableRequest {
  return {
    type: values.type,
    documentNumber: values.documentNumber.trim(),
    assignorName: values.assignorName.trim(),
    assignorDocument: onlyDigits(values.assignorDocument),
    debtorName: values.debtorName.trim(),
    debtorDocument: onlyDigits(values.debtorDocument),
    faceValue: parseMoneyInput(values.faceValue)!,
    dueDate: values.dueDate,
  };
}

const FIELD_NAMES = new Set<string>(Object.keys(schema.shape));

export function OperatorPanel() {
  const types = useReceivableTypes();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      type: "DUPLICATA_MERCANTIL",
      faceValue: "100.000,00",
      dueDate: addMonthsIso(todayIso(), 3),
      paymentCurrency: "BRL",
      documentNumber: "",
      assignorName: "",
      assignorDocument: "",
      debtorName: "",
      debtorDocument: "",
    },
  });
  const { register, handleSubmit, formState, setError, reset, control } = form;
  const errors = formState.errors;

  // Simulação em tempo real: deriva do formulário, aguarda 400 ms sem digitação.
  const watched = useWatch({ control });
  const simulationRequest = useMemo(() => toSimulationRequest(watched), [watched]);
  const debouncedRequest = useDebouncedValue(simulationRequest, 400);
  const simulation = useSimulation(debouncedRequest);

  const registerMutation = useRegisterReceivable();
  const idempotency = useIdempotencyKey();

  const onSubmit = handleSubmit((values) => {
    const request = toRegisterRequest(values);
    registerMutation.mutate(
      { request, idempotencyKey: idempotency.keyFor(request) },
      {
        onSuccess: () => idempotency.reset(),
        onError: (error) => {
          if (error instanceof ApiError) {
            error.fieldErrors.filter((f) => FIELD_NAMES.has(f.field)).forEach((f) => setError(f.field as keyof FormValues, { message: f.message }));
          }
        },
      },
    );
  });

  const registered = registerMutation.data;
  const startNew = () => {
    registerMutation.reset();
    reset({ ...form.getValues(), documentNumber: "" });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <Card title="Título">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de recebível" error={errors.type?.message}>
              <Select {...register("type")}>
                {(types.data ?? []).map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.description}
                  </option>
                ))}
                {!types.data &&
                  Object.entries(RECEIVABLE_TYPE_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Valor de face (R$)" error={errors.faceValue?.message} hint="Ex.: 100.000,00">
              <Input inputMode="decimal" autoComplete="off" aria-invalid={!!errors.faceValue} {...register("faceValue")} />
            </Field>
            <Field label="Vencimento" error={errors.dueDate?.message}>
              <Input type="date" min={todayIso()} aria-invalid={!!errors.dueDate} {...register("dueDate")} />
            </Field>
            <Field label="Moeda de pagamento" error={errors.paymentCurrency?.message}>
              <Select {...register("paymentCurrency")}>
                <option value="BRL">BRL — Real</option>
                <option value="USD">USD — Dólar</option>
              </Select>
            </Field>
          </div>
        </Card>

        <Card title="Partes e documento">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nº do documento" error={errors.documentNumber?.message}>
              <Input aria-invalid={!!errors.documentNumber} {...register("documentNumber")} />
            </Field>
            <div className="hidden sm:block" />
            <Field label="Cedente" error={errors.assignorName?.message}>
              <Input aria-invalid={!!errors.assignorName} {...register("assignorName")} />
            </Field>
            <Field label="CPF/CNPJ do cedente" error={errors.assignorDocument?.message}>
              <Input inputMode="numeric" aria-invalid={!!errors.assignorDocument} {...register("assignorDocument")} />
            </Field>
            <Field label="Sacado" error={errors.debtorName?.message}>
              <Input aria-invalid={!!errors.debtorName} {...register("debtorName")} />
            </Field>
            <Field label="CPF/CNPJ do sacado" error={errors.debtorDocument?.message}>
              <Input inputMode="numeric" aria-invalid={!!errors.debtorDocument} {...register("debtorDocument")} />
            </Field>
          </div>
        </Card>

        {!registered && (
          <div className="space-y-3">
            <InProgressNotice pending={registerMutation.isPending} failureReason={registerMutation.failureReason} title="Cadastro em processamento" />
            <MutationErrorAlert error={registerMutation.error} title="Cadastro não efetuado" />
            <Button type="submit" loading={registerMutation.isPending} className="w-full sm:w-auto">
              Cadastrar recebível
            </Button>
          </div>
        )}
      </form>

      <div className="space-y-6 lg:sticky lg:top-8 lg:self-start">
        <Card title="Simulação em tempo real">
          {simulation.data ? (
            <SimulationResult simulation={simulation.data} updating={simulation.isFetching || simulationRequest !== debouncedRequest} />
          ) : simulation.error ? null : (
            <EmptyState>Preencha tipo, valor, vencimento e moeda para simular.</EmptyState>
          )}
          {simulation.error && <ErrorAlert error={simulation.error} title="Simulação indisponível" />}
        </Card>

        {registered && (
          <Card title="Recebível cadastrado">
            <div className="space-y-4">
              <Alert tone="success">
                {registered.documentNumber} · {formatMoney(registered.faceValue)} · status pendente.{" "}
                <Link className="underline" href={`/recebiveis/${registered.id}`}>
                  Ver detalhe e auditoria
                </Link>
              </Alert>
              <SettleAction receivableId={registered.id} defaultCurrency={form.getValues("paymentCurrency")} />
              <Button variant="secondary" onClick={startNew} className="w-full">
                Novo recebível
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
