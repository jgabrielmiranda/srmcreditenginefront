"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { http } from "@/lib/api/http";
import type { StatementFilter, StatementResponse } from "@/lib/api/types";

export const statementApi = {
  find: (filter: StatementFilter, page: number, size: number) =>
    http.get<StatementResponse>("/api/v1/settlements/statement", { ...filter, page, size }),
};

export function useStatement(filter: StatementFilter, page: number, size: number) {
  return useQuery({
    queryKey: ["statement", filter, page, size],
    queryFn: () => statementApi.find(filter, page, size),
    placeholderData: keepPreviousData,
  });
}
