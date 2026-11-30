<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Auth/profiles use the user's external Supabase via VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY (src/lib/supabase.ts); do not enable Lovable Cloud without user confirmation.
- Promotion maths lives in src/lib/promo.ts and stays deterministic with tests in src/test/promo.test.ts.
- Tool texts are deterministic templates (src/lib/templates.ts); no simulated AI.

## Workflow obrigatório
- Use exclusivamente o repositório majunoagencia-source/blank-canvas para alterações do Criarte Vendas.
- Registre toda alteração em commits descritivos e sincronize a branch main com o projeto Lovable existente, preservando mudanças concorrentes.
- Valide build e testes quando possível; confira a sincronização e a prévia do Lovable após cada atualização. Informe qualquer falha ou limitação. Não publique em produção sem autorização.

## Autorizações do proprietário — 30/11/2026

- Continuar pelo código e por commits GitHub na main, sem acionar o agente Lovable.
- O proprietário autorizou explicitamente alterações não destrutivas diretamente no Supabase conectado, substituindo a exigência acima de encaminhar mudanças de schema ao agente Lovable. Registrar o SQL e as verificações no repositório e no histórico de migrações.
- O proprietário autorizou o deploy da função commercial-api e, no clique em Gerar com IA, o envio dos campos da ferramenta e nome/segmento/cidade/público/estilo/descrição do negócio ao gateway Lovable. Não enviar senhas, chaves ou dados de pagamento.
- Preservar o Supabase externo e o histórico Git. A autorização do backend não implica novo publish do frontend de produção nem habilitação de Lovable Cloud.

- O proprietário autorizou a publicação do frontend no Lovable durante esta fase de desenvolvimento, informando que ainda não há clientes no site. Publicação inicial desta etapa: https://criarte-vendas.lovable.app.
