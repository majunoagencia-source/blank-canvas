# Backend — operações e limites

## Estado de publicação

A função Supabase `commercial-api` foi implantada com autorização do proprietário. Ela possui GET público de disponibilidade, OPTIONS para CORS e ações POST autenticadas por `auth.getUser(token)`. `verify_jwt=false` evita a validação legada exclusiva de HS256 no gateway; isso não desabilita a autenticação implementada na função, compatível com as chaves de assinatura atuais.

Nenhuma ação de geração/administração aceita apenas uma chave pública: o token de usuário é verificado no serviço de Auth. Contas anônimas são recusadas. A autorização administrativa usa exclusivamente `app_metadata.role`, consultada pelo servidor. `user_metadata` nunca autoriza operações.

## Créditos

- Cada geração usa 1 crédito; a verificação de configuração acontece antes de reservar.
- `reserve_generation` insere a geração e debita saldo na mesma transação. O ID da solicitação impede repetição do débito.
- `finish_generation` salva texto e uso ou devolve o saldo, com bloqueio da linha e operações idempotentes.
- Reservas expiram em cinco minutos. O job `criarte-expire-credit-reservations` verifica expirações a cada minuto, em lotes de até 100 com SKIP LOCKED.
- No máximo duas gerações pendentes e cinco solicitações novas por minuto por conta.
- As funções RPC são SECURITY INVOKER, com search_path fechado e EXECUTE somente para service_role. Nenhuma chave desse papel é enviada ao frontend.
- `admin_grant_credits` verifica novamente o papel administrativo no banco, registra ator, motivo, saldo posterior e identificador idempotente. service_role recebeu leitura somente de id/raw_app_meta_data em auth.users para essa verificação; usuários autenticados não receberam acesso a essas colunas.

As migrações não destrutivas estão registradas no histórico do Supabase: credit_reservations_and_admin, allow_backend_admin_role_lookup, expire_stale_generation_credits, bound_generation_request_rate e index_credit_actor_and_subscription_plan. O arquivo docs/supabase-credit-system.sql mantém a definição consolidada; não o execute automaticamente em produção durante um build.

## Configuração pendente de IA

O GET publicado retornou `aiConfigured: false`. O serviço exige `LOVABLE_API_KEY` e `LOVABLE_AI_MODEL` como Secrets do Supabase, além das variáveis de serviço fornecidas automaticamente pela plataforma. A chave deve ser a chave do projeto para o gateway, e o modelo deve ser um ID habilitado e verificado no catálogo do workspace. A listagem de modelos pelo conector retornou FORBIDDEN; não foi inventado um ID alternativo.

A chamada é feita apenas a https://ai.gateway.lovable.dev/v1/chat/completions. Ela envia os campos da ferramenta e somente nome/segmento/cidade do negócio, público/estilo/descrição comercial. O proprietário autorizou esse envio. O servidor limita os campos e o tamanho do contexto, não envia senhas, chaves nem dados de pagamento e usa timeout de 45 segundos.

`APP_ALLOWED_ORIGINS` permite configurar os endereços exatos do frontend. O padrão inclui https://criarte-vendas.lovable.app, a prévia oficial e desenvolvimento local. Uma origem de produção diferente deve ser adicionada explicitamente; não use curingas.

## Administração e assinaturas

Na verificação, auth.users continha zero contas e zero administradores. Nenhuma conta foi promovida automaticamente. Após existir a conta indicada pelo proprietário, o papel administrativo precisa ser definido com uma ferramenta de Auth confiável; o navegador não pode definir seu próprio papel.

Os três planos existentes permanecem sem preços/franquias e desabilitados, preservando os dados existentes. O painel permite configurar esses valores e consultar assinaturas. Não há checkout, webhook de pagamento ou renovação automática implantados. É necessário definir o processador e suas credenciais de servidor, além dos valores comerciais, antes de ativar cobrança. Não simular pagamentos aprovados nem criar assinaturas no cliente.

## Verificação

- Testes SQL em supabase/tests/credits.sql executados no projeto externo dentro de transações revertidas: replay, saldo insuficiente, reembolso único, registro de uso único, expiração, concessão administrativa e negação de acesso do cliente.
- Testes de isolamento de proprietário, perfil comercial e produtos também passaram; contas temporárias não permaneceram.
- GET disponibilidade: 200; POST sem token: 401; origem não autorizada: 403.
- Cron: execução observada como succeeded.
- Advisor de segurança: apenas INFO de app_settings com RLS sem política, intencionalmente fechada ao cliente. Não conceder acesso público para silenciar esse aviso.
- Advisor de desempenho: índices adicionados nas chaves estrangeiras actor_id e plan_id. Índices sem uso foram preservados, pois o aplicativo ainda não tem tráfego real.

A entrega real de e-mails, a geração pelo provedor e a operação por um administrador real ainda não foram verificadas ponta a ponta. Não confundir testes com serviços mockados e testes SQL com validação de uma chamada real ao provedor de IA.

## Fotos privadas

O bucket `criarte-product-images` foi criado privado, limitado a JPEG de até 6 MB. As políticas de Storage permitem SELECT/INSERT/DELETE somente na pasta cujo primeiro segmento coincide com auth.uid(); nenhum acesso anônimo nem UPDATE foi concedido. A imagem editada é enviada apenas no clique de salvar; a galeria usa URLs assinadas de cinco minutos e download autenticado para reabrir no editor. As tabelas image_projects continuam protegidas por RLS.

A migração private_product_image_storage e o SQL consolidado docs/supabase-private-images.sql registram essa mudança. O teste SQL confirmou isolamento por conta e rejeição de upload na pasta de outra conta. Testes unitários verificam caminhos, formatos e reconciliação de metadados antes de remover um upload incompleto. Storage e Postgres não compartilham transação: em falha de rede cuja situação não pode ser confirmada, o arquivo é preservado para evitar perda de dados, podendo exigir futura reconciliação de órfãos.

A versão 4 da função está ACTIVE. Nenhuma chamada real de geração foi executada, pois a verificação de configuração permanece falsa. O script consolidado mantém as definições mais recentes das funções.
