# Criarte Vendas

Aplicativo comercial para artesãs, confeiteiras e negócios de produtos personalizados. Interface em rosa antigo, rosa claro, bege e branco, construída sobre o projeto existente em TanStack Start, React e Supabase externo.

## Desenvolvimento

```sh
bun install --frozen-lockfile
bun run dev
bun run test
bun run typecheck
bun run lint
bun run build
```

O frontend usa somente `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. As configurações públicas padrão apontam para o projeto externo `uiqrhpxaftzzebwixajz`. Nunca coloque chaves privadas em variáveis `VITE_*`.

## Funcionalidades

- Cadastro, login, reenvio de confirmação, recuperação de senha e perfis por conta.
- Perfil comercial, catálogo de produtos e seleção nas ferramentas.
- Modelos de anúncios e atendimento, checklist de vendas, calculadora determinística de promoções e editor local de fotos com salvamento opcional em armazenamento privado.
- Biblioteca de textos com edição, busca e paginação.
- Histórico de gerações, extrato de créditos, consulta de planos e assinaturas.
- Backend autenticado de IA com reservas transacionais e reembolso.
- Área `/administracao` para contas com `app_metadata.role = admin`, validada novamente no servidor.

O backend de IA não retorna textos simulados quando falta configuração. A disponibilidade é consultada na função `commercial-api` e a interface mantém os modelos gratuitos disponíveis. Contratação/pagamentos ainda não estão integrados a um processador.

## Backend

Veja [estado técnico](docs/development-status.md), [operações](docs/backend-operations.md), [SQL das funções de créditos](docs/supabase-credit-system.sql) e [testes SQL](supabase/tests/credits.sql).

O proprietário autorizou alterações não destrutivas pelo Supabase e o deploy da função autenticada. Os commits da `main` sincronizam com o [projeto Lovable](https://lovable.dev/projects/4d9f84b3-528c-4ec0-aa5e-a75bc67b5ceb). Não reescreva o histórico publicado e não publique o frontend em produção sem autorização.
