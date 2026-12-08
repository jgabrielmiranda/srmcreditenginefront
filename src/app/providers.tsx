"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "@/lib/api/http";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10_000,
            refetchOnWindowFocus: false,
            // Erros 4xx são definitivos (validação, não encontrado): não adianta repetir.
            retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
          },
          // Mutações não são repetidas por padrão: o retry é do operador, com a mesma Idempotency-Key.
          // Única exceção, opt-in por mutação: 409 REQUEST_IN_PROGRESS (ver lib/api/idempotent.ts).
          mutations: { retry: false },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
