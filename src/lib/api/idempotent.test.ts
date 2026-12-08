import { describe, expect, it } from "vitest";
import { ApiError } from "./http";
import {
  IN_PROGRESS_MAX_RETRIES,
  describeUndeterminedOutcome,
  idempotentMutationRetry,
  isOutcomeUnknown,
  isRequestInProgress,
} from "./idempotent";

const inProgress = new ApiError(409, "REQUEST_IN_PROGRESS", "em processamento");
const alreadySettled = new ApiError(409, "ALREADY_SETTLED", "já liquidado");
const network = new ApiError(0, "NETWORK_ERROR", "sem conexão");
const gatewayTimeout = new ApiError(504, "HTTP_504", "Erro 504");
const fxUnavailable = new ApiError(503, "FX_RATE_UNAVAILABLE", "sem cotação");

describe("classificação de erros de mutação idempotente", () => {
  it("reconhece 'em processamento' só pelo código, não pelo status 409", () => {
    expect(isRequestInProgress(inProgress)).toBe(true);
    expect(isRequestInProgress(alreadySettled)).toBe(false);
    expect(isRequestInProgress(new Error("REQUEST_IN_PROGRESS"))).toBe(false);
  });

  it("trata falta de resposta do backend como resultado desconhecido", () => {
    expect(isOutcomeUnknown(network)).toBe(true);
    expect(isOutcomeUnknown(gatewayTimeout)).toBe(true);
    // 503 do próprio backend é definitivo: a transação foi revertida.
    expect(isOutcomeUnknown(fxUnavailable)).toBe(false);
    expect(isOutcomeUnknown(alreadySettled)).toBe(false);
  });
});

describe("retry automático", () => {
  it("repete apenas REQUEST_IN_PROGRESS, até o limite", () => {
    expect(idempotentMutationRetry.retry(0, inProgress)).toBe(true);
    expect(idempotentMutationRetry.retry(IN_PROGRESS_MAX_RETRIES - 1, inProgress)).toBe(true);
    expect(idempotentMutationRetry.retry(IN_PROGRESS_MAX_RETRIES, inProgress)).toBe(false);
  });

  it("nunca repete erro definitivo nem resultado desconhecido (decisão do operador)", () => {
    expect(idempotentMutationRetry.retry(0, alreadySettled)).toBe(false);
    expect(idempotentMutationRetry.retry(0, fxUnavailable)).toBe(false);
    expect(idempotentMutationRetry.retry(0, network)).toBe(false);
  });
});

describe("mensagem para resultado indefinido", () => {
  it("'em processamento' vira aviso, nunca 'não efetuado'", () => {
    const d = describeUndeterminedOutcome(inProgress);
    expect(d?.tone).toBe("warning");
    expect(d?.title).toBe("Operação ainda em processamento");
    expect(d?.title).not.toMatch(/não efetuad/i);
  });

  it("falha de rede vira 'resultado não confirmado' e diz que repetir é seguro", () => {
    const d = describeUndeterminedOutcome(network);
    expect(d?.title).toBe("Resultado não confirmado");
    expect(d?.message).toMatch(/seguro/);
  });

  it("erros definitivos seguem o tratamento normal", () => {
    expect(describeUndeterminedOutcome(alreadySettled)).toBeNull();
    expect(describeUndeterminedOutcome(fxUnavailable)).toBeNull();
    expect(describeUndeterminedOutcome(new Error("x"))).toBeNull();
  });
});
