"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Painel do operador", hint: "Simular e cadastrar" },
  { href: "/recebiveis", label: "Recebíveis", hint: "Consulta e liquidação" },
  { href: "/cambio", label: "Câmbio", hint: "Cotações USD/BRL" },
  { href: "/extrato", label: "Extrato", hint: "Liquidações por período" },
];

export function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <aside className="border-b border-border bg-surface md:min-h-screen md:w-64 md:border-r md:border-b-0">
      <div className="px-4 py-4 md:px-5 md:py-6">
        <p className="text-xs font-semibold tracking-widest text-muted uppercase">SRM Asset</p>
        <p className="text-lg font-semibold">Credit Engine</p>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-2 pb-3 md:flex-col md:px-3">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`shrink-0 rounded-md px-3 py-2 text-sm transition-colors ${
              isActive(item.href) ? "bg-accent text-accent-foreground" : "hover:bg-surface-muted"
            }`}
          >
            <span className="block font-medium">{item.label}</span>
            <span className={`hidden text-xs md:block ${isActive(item.href) ? "opacity-80" : "text-muted"}`}>{item.hint}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
