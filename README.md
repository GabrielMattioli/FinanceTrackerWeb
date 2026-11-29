# Finance Tracker Web

Controle financeiro pessoal a partir dos extratos do banco: importe o CSV, categorize o que entrou e saiu e acompanhe o mês no dashboard.

Feito com React, TypeScript e Supabase. Interface em português.

## Funcionalidades

- **Importação de extratos CSV** — N26, Nubank e Sparkasse (Excel CSV-CAMT V2/V8) são reconhecidos automaticamente; outros formatos permitem escolher as colunas. Transações já importadas são ignoradas, então o mesmo extrato pode ser importado de novo sem duplicar.
- **Pendentes** — o que ainda não tem categoria fica numa fila para categorizar uma a uma ou em lote.
- **Regras automáticas** — palavras-chave que categorizam transações na importação e nas pendentes.
- **Categorias com tipo** — Entrada principal, Despesa essencial (contas fixas), Economia/Investimento ou Despesa variável.
- **Dashboard** — entradas, saídas e valor poupado do mês com comparação ao mesmo período do mês anterior, margem de segurança ("livre para gastar"), acompanhamento das contas fixas, ritmo de gastos e gasto por categoria.
- **Histórico** — filtros por mês, categoria, tipo e status, busca e ordenação; todos os filtros ficam na URL.
- **Tema claro/escuro** e layout responsivo.

## Stack

- [React 19](https://react.dev/) + TypeScript, [Vite 8](https://vite.dev/)
- [TanStack Query](https://tanstack.com/query) para dados do servidor
- [Supabase](https://supabase.com/) (PostgreSQL, Auth e Row Level Security)
- [Recharts](https://recharts.org/), [Lucide](https://lucide.dev/), [React Hot Toast](https://react-hot-toast.com/)
- [Vitest](https://vitest.dev/) e ESLint; deploy na [Vercel](https://vercel.com/)

## Como rodar localmente

Pré-requisitos: Node.js 22 ou mais novo e um projeto no Supabase.

```bash
git clone https://github.com/GabrielMattioli/FinanceTrackerWeb.git
cd FinanceTrackerWeb
npm install
```

Crie um arquivo `.env.local` na raiz com as credenciais do projeto (Supabase → Project Settings → API):

```env
VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<sua-anon-key>
```

```bash
npm run dev      # http://localhost:5173
```

## Banco de dados

- `supabase_schema.sql` — schema de referência para criar um projeto novo do zero (tabelas, índices e políticas de RLS).
- `supabase/migrations/` — alterações aplicadas a um banco existente, em ordem cronológica.
- `src/types/supabase.ts` — tipos gerados a partir do banco de produção; gere de novo em vez de editar à mão.

Todas as tabelas usam Row Level Security: cada usuário só acessa os próprios dados. As funções do banco usam `auth.uid()` e não aceitam o ID do usuário como parâmetro.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos + build de produção |
| `npm run lint` | ESLint |
| `npm test` | Testes (Vitest) |
| `npm run preview` | Serve o build localmente |

O CI (`.github/workflows/ci.yml`) roda lint, testes e build em cada push e pull request para `main`.
