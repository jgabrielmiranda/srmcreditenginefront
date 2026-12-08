import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ReceivableDetail } from "@/features/receivables/ReceivableDetail";

export default async function ReceivableDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <PageHeader
        title="Detalhe do recebível"
        actions={
          <Link href="/recebiveis" className="text-sm text-accent hover:underline">
            ← Voltar para a lista
          </Link>
        }
      />
      <ReceivableDetail id={id} />
    </>
  );
}
