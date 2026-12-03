import { PageHeader } from "@/components/ui";
import { ExchangeRatesPanel } from "@/features/fx/ExchangeRatesPanel";

export default function ExchangePage() {
  return (
    <>
      <PageHeader
        title="Gestão de câmbio"
        description="Cotações USD/BRL com vigência. Corrigir uma cotação é registrar uma nova vigência; o histórico usado nas liquidações nunca muda."
      />
      <ExchangeRatesPanel />
    </>
  );
}
