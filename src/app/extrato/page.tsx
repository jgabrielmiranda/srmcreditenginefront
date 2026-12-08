import { PageHeader } from "@/components/ui";
import { StatementPanel } from "@/features/settlements/StatementPanel";

export default function StatementPage() {
  return (
    <>
      <PageHeader title="Extrato de liquidações" description="Liquidações por período, cedente e moeda, com totais separados por moeda de pagamento." />
      <StatementPanel />
    </>
  );
}
