"use client";

import { useCallback, useRef } from "react";

/**
 * Uma Idempotency-Key por **intenção** do operador, não por clique:
 * - mesmo payload (duplo clique, retry após timeout) -> mesma chave -> o backend devolve a resposta original;
 * - payload alterado -> nova chave (é outra intenção);
 * - após sucesso, `reset()` -> a próxima operação ganha chave nova.
 */
export function useIdempotencyKey() {
  const state = useRef<{ fingerprint: string; key: string } | null>(null);

  const keyFor = useCallback((payload: unknown): string => {
    const fingerprint = JSON.stringify(payload);
    if (!state.current || state.current.fingerprint !== fingerprint) {
      state.current = { fingerprint, key: crypto.randomUUID() };
    }
    return state.current.key;
  }, []);

  const reset = useCallback(() => {
    state.current = null;
  }, []);

  return { keyFor, reset };
}
