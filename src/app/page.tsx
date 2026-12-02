import { PageHeader } from "@/components/ui";
import { OperatorPanel } from "@/features/receivables/OperatorPanel";

export default function OperatorPage() {
  return (
    <>
      <PageHeader
        title="Painel do operador"
        description="Simule o deságio em tempo real, cadastre o recebível e liquide em BRL ou USD."
      />
      <OperatorPanel />
    </>
  );
}
