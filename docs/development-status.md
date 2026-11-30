# Estado técnico — Criarte Vendas

Atualizado em 30/11/2026. Repositório oficial majunoagencia-source/blank-canvas, main.

## Implementado

- Cadastro/login/recuperação com falhas tratadas, bloqueio de envios repetidos, reenvio de confirmação e criação idempotente de perfil básico sem campos de créditos ou privilégios.
- Isolamento de sessões, descarte de respostas de perfil obsoletas e atividades locais por usuário.
- Perfil comercial na tabela business_profiles e catálogo editável de produtos, integrado a anúncios, mensagens, planos de vendas e promoções.
- Biblioteca de conteúdos com edição persistida, busca na página, paginação, exclusão confirmada e nova tentativa.
- Fotos com edição local, validação e limites de tamanho; salvamento explícito em bucket privado com galeria paginada e prévias temporárias por conta.
- Cálculo de promoção em centavos, preço mínimo arredondado para cima, validação de entradas não finitas e limites de cálculo seguro.
- Consulta de planos/assinaturas, extrato de créditos e histórico de gerações com seus estados.
- Créditos transacionais no Supabase, idempotência de débito/reembolso/concessão administrativa, rate limit e expiração com cron.
- Função commercial-api implantada e autenticada para geração e administração. A IA permanece indisponível enquanto faltarem os Secrets exigidos; não há retorno simulado.
- Painel administrativo com autorização no servidor, consulta de contas/saldos/assinaturas, edição dos planos existentes e concessão auditada de créditos.
- Ajustes de responsividade, áreas seguras no celular, acesso por teclado, textos de erro em português e chamadas comerciais adaptadas ao canal.

As 11 tabelas originais foram preservadas com RLS. As alterações adicionaram colunas, índices e funções; não removeram tabelas nem dados de usuários. O proprietário autorizou uso direto do Supabase, sem acionar o agente Lovable, e o deploy com o envio limitado à IA descrito em backend-operations.md.

## Verificado

- 56 testes Vitest, TypeScript e build Vite/Nitro.
- ESLint global sem erros; sete avisos de Fast Refresh em módulos que já exportam componentes e utilitários.
- Testes SQL reais com rollback, isolamento por proprietário e bloqueio de escrita de créditos pelo navegador.
- Endpoint publicado: disponibilidade 200, acesso sem token 401, origem não permitida 403.
- Job de expiração executado com sucesso.
- Inspeção visual e interação no navegador: anúncios e promoções em desktop e largura de celular (390 px), incluindo alerta de desconto abaixo da margem. A prévia local exigiu execução fora do isolamento de rede.

## Dependências reais restantes

1. IA: o endpoint informou aiConfigured=false; faltam os Secrets do gateway e o ID de um modelo habilitado. A listagem de modelos no conector foi negada com FORBIDDEN. Não foram criados nem expostos segredos.
2. Administração: ainda não há usuários cadastrados no projeto externo nem conta indicada para receber o papel de administrador. Nenhum usuário foi promovido por inferência.
3. Cobrança: definir preços/franquias e processador de pagamento; implementar/validar checkout, webhooks, renovação e cancelamento com as credenciais correspondentes. Os planos existentes seguem desabilitados e não há pagamento simulado.
4. Teste de e-mail: validar entrega, confirmação, recuperação, URLs permitidas e expiração em conta controlada.
5. Teste real de upload/download: o bucket privado e as políticas já foram implantados e testados em SQL; o fluxo Storage HTTP ainda precisa de uma conta real para validação completa.

O desenvolvimento segue por commits GitHub sincronizados ao Lovable. O proprietário autorizou a publicação do frontend. A versão funcional foi publicada e conferida em https://criarte-vendas.lovable.app, incluindo a seção de IA nos anúncios. A origem pública também foi liberada no backend. A função Supabase foi publicada separadamente com autorização específica.

O catálogo de plugins contém Stripe disponível, mas não instalado/conectado. Foi apresentada a opção de conexão; nenhum processador foi instalado, habilitado ou cobrado automaticamente.
