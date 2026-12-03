# SRM Credit Engine — Front (painel do operador)

Painel web da mesa de operações do **SRM Credit Engine**. Consome a API do backend ([`srmcreditengine`](https://github.com/jgabrielmiranda/srmcreditengine)) e oferece:

| Tela | Rota | O que faz |
|---|---|---|
| **Painel do operador** | `/` | Simulação do deságio **em tempo real** (tipo, valor, vencimento, moeda de pagamento), cadastro do recebível e liquidação imediata em BRL ou USD |
| **Recebíveis** | `/recebiveis` | Consulta com **paginação no servidor** e filtros (cedente, tipo, status, vencimento) |
| **Detalhe** | `/recebiveis/[id]` | Dados do título, liquidação (registro imutável com a cotação usada), botão de liquidar e **trilha de auditoria** |
| **Câmbio** | `/cambio` | Cotação vigente USD/BRL, cadastro de nova vigência e histórico |
| **Extrato** | `/extrato` | Liquidações por período, cedente e moeda, com totais separados por moeda |

## Stack
- **Next.js 15 (App Router) + React 19 + TypeScript** (tipagem forte ponta a ponta com o contrato da API)
- **TanStack Query** para o estado de servidor (cache, paginação com `keepPreviousData`, invalidação após mutações). Não há estado global: nada além do server state precisa ser compartilhado.
- **react-hook-form + zod** para validação de formulários; os erros por campo da API (`ProblemDetail.errors[]`) são mapeados de volta para os campos.
- **Tailwind CSS 4** (tema claro/escuro via `prefers-color-scheme`, layout responsivo).
- **Vitest** para os testes de formatação e do tradutor de erros.

## Como rodar

Pré-requisitos: **Node.js 20+** e o backend rodando (padrão `http://localhost:8080`; ver README do backend).

```bash
cp .env.example .env.local   # ajuste NEXT_PUBLIC_API_URL se necessário
npm install
npm run dev                  # http://localhost:3000
```

Produção:
```bash
npm run build && npm start
# ou
docker build -t srm-credit-engine-front --build-arg NEXT_PUBLIC_API_URL=http://localhost:8080 .
docker run -p 3000:3000 srm-credit-engine-front
```

Qualidade:
```bash
npm run lint
npm run typecheck
npm test
```

| Variável | Padrão | Descrição |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | URL base da API. É embutida no bundle em tempo de build. |

O backend libera CORS para `http://localhost:3000` por padrão (`CORS_ALLOWED_ORIGINS`).

## Decisões de design
- **Dinheiro nunca vira `number`.** A API envia valores como string decimal (`"92859.94"`). O front só **formata** essas strings (`src/lib/format.ts`, manipulação de texto, sem `parseFloat`) e converte a entrada do usuário (`"100.000,00"`) para o decimal canônico (`"100000.00"`). Todo cálculo financeiro é do backend, então a tela mostra exatamente o valor que será liquidado.
- **Idempotência na UI** (`useIdempotencyKey`): uma `Idempotency-Key` por **intenção** do operador. Duplo clique ou retry com os mesmos dados reutilizam a chave (o backend devolve a resposta original); dados alterados geram uma chave nova. Mutações nunca são repetidas automaticamente (`retry: false`), e os botões ficam desabilitados durante o envio.
- **Simulação em tempo real** com debounce de 400 ms e `keepPreviousData` (o resultado não pisca entre teclas). A simulação é stateless e avisa quando a cotação está vencida; a liquidação reprecifica na data efetiva.
- **Separação apresentação × lógica:** `features/*/api.ts` (chamadas HTTP), `features/*/hooks.ts` (queries e mutações), componentes de apresentação (`SimulationResult`, `AuditTimeline`) e `components/ui` sem regra de negócio. As páginas em `app/` só compõem.
- **Erros:** `lib/api/http.ts` converte RFC 7807 em `ApiError` (status, `code` estável, erros por campo, `correlationId`). O `ErrorAlert` traduz os códigos de negócio (`ALREADY_SETTLED`, `CONCURRENT_MODIFICATION`, `FX_RATE_UNAVAILABLE`…) em mensagens para o operador e mostra o código de suporte.

## Estrutura
```
src/
  app/                 rotas (páginas finas)
  components/          Sidebar e componentes de UI genéricos
  features/
    pricing/           simulação (api, hooks, SimulationResult)
    receivables/       painel, grid, detalhe, liquidação, auditoria
    fx/                câmbio
    settlements/       extrato
  hooks/               useDebouncedValue, useIdempotencyKey
  lib/                 cliente HTTP, tipos do contrato, formatação
```

## Branching
GitHub Flow: `main` protegida, uma branch por funcionalidade, PR com CI verde (lint, typecheck, testes e build). Veja a justificativa no README do backend.
