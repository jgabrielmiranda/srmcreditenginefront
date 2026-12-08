import { ApiError } from "./http";

/**
 * Política para mutações protegidas por Idempotency-Key (cadastro e liquidação).
 *
 * Dois resultados NÃO significam "a operação falhou":
 * - 409 REQUEST_IN_PROGRESS: a mesma chave ainda está em execução no servidor. Reenviar a MESMA chave é
 *   seguro (o backend devolve a resposta original quando concluir), então repetimos automaticamente.
 * - Falha de rede / gateway (sem resposta do backend): o servidor pode ter gravado. O resultado é
 *   desconhecido, não negativo; tentar de novo é seguro pelo mesmo motivo.
 */
export const IN_PROGRESS_MAX_RETRIES = 8;
export const IN_PROGRESS_RETRY_DELAY_MS = 1500;

export function isRequestInProgress(error: unknown): boolean {
  return error instanceof ApiError && error.code === "REQUEST_IN_PROGRESS";
}

/** Sem resposta do backend: a requisição pode ter sido processada. */
export function isOutcomeUnknown(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 0 || error.status === 502 || error.status === 504);
}

/** Opções de retry do TanStack Query: repete SÓ o "em processamento", sempre com as mesmas variáveis (mesma chave). */
export const idempotentMutationRetry = {
  retry: (failureCount: number, error: unknown) => isRequestInProgress(error) && failureCount < IN_PROGRESS_MAX_RETRIES,
  retryDelay: () => IN_PROGRESS_RETRY_DELAY_MS,
};

export interface MutationErrorDescription {
  tone: "warning";
  title: string;
  message: string;
}

/**
 * Mensagem para os erros cujo resultado é indefinido. Retorna `null` para erros definitivos,
 * que seguem o tratamento normal ("não efetuado" + mensagem do código).
 */
export function describeUndeterminedOutcome(error: unknown): MutationErrorDescription | null {
  if (isRequestInProgress(error)) {
    return {
      tone: "warning",
      title: "Operação ainda em processamento",
      message:
        "O servidor ainda não concluiu a operação e ela pode ser concluída sem nova ação. Consulte o recebível em instantes; " +
        "tentar de novo é seguro e não gera duplicidade.",
    };
  }
  if (isOutcomeUnknown(error)) {
    return {
      tone: "warning",
      title: "Resultado não confirmado",
      message:
        "Não recebemos a resposta do servidor, então a operação pode ter sido concluída. Tentar de novo é seguro: " +
        "a nova tentativa devolve o resultado original, sem duplicidade.",
    };
  }
  return null;
}
