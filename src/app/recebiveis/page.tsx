import { PageHeader } from "@/components/ui";
import { ReceivablesGrid } from "@/features/receivables/ReceivablesGrid";

export default function ReceivablesPage() {
  return (
    <>
      <PageHeader title="Recebíveis" description="Consulta dos recebíveis cadastrados, com filtros e paginação no servidor." />
      <ReceivablesGrid />
    </>
  );
}
