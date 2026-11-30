# Estado técnico — Criarte Vendas

Verificação em 30/11/2026. Repositório oficial: majunoagencia-source/blank-canvas, branch main.

## Implementado nesta etapa

- Formulários de autenticação com bloqueio de envios duplicados, tratamento de falhas de rede, mensagens acessíveis e preenchimento automático adequado.
- Recuperação sem confirmação falsa de envio quando o Supabase retorna erro; nova senha exige sessão e confirmação coincidente.
- Respostas atrasadas de perfil não restauram dados após sair ou trocar de usuário; estado é limpo na troca de sessão.
- Atividades locais isoladas por usuário e visitante, com validação do armazenamento e tolerância a armazenamento indisponível. O histórico antigo sem proprietário não é importado para uma conta.
- Consulta das tabelas plans, subscriptions, credit_transactions e generations no perfil, com filtros por usuário, limites, erros e nova tentativa. Os dados são consultados sob as políticas RLS existentes.
- Plano de vendas e resumo de promoção podem ser editados, copiados e salvos na conta pelo componente existente.
- Fotos: validação de formato/tamanho, tratamento de erro de decodificação, liberação de URLs temporárias e descarte de carregamentos obsoletos.

## Banco observado

As 11 tabelas informadas existem com RLS habilitado. Políticas das tabelas pessoais filtram auth.uid() pelo proprietário, incluindo WITH CHECK nas escritas. Clientes autenticados têm apenas leitura em generations, subscriptions, credit_transactions e usage_logs. Créditos de profiles não possuem concessão de escrita ao cliente. Não foram feitas mudanças de schema ou escritas em dados de usuários.

O advisor de segurança retornou somente o aviso informativo de app_settings com RLS sem política. Essa tabela permanece fechada ao cliente. Não adicionar política pública para apenas silenciar o aviso.

Os três planos existentes estão desabilitados, sem preço ou franquia configurados. Nenhuma Edge Function está implantada no projeto externo. Assim, não existe ainda serviço real de IA, débito transacional, checkout ou administração privilegiada para o frontend chamar.

## Impedimentos e trabalho restante

O Lovable retornou out_of_credits e recusou send_message. Isso bloqueia apenas a execução do agente Lovable, não o desenvolvimento local nem os commits GitHub. Por orientação do usuário, continuar implementando e validando pelo repositório, sincronizando a main sem acionar o agente Lovable. O AGENTS.md mantém restrições específicas sobre alterações de schema e segredos. Nenhum segredo foi solicitado em chat ou incluído no código.

Ainda faltam: serviço autenticado de IA pelo gateway Lovable, débito/reserva/reembolso atômico e idempotente de créditos, gravação de gerações e uso no servidor, checkout e webhooks verificados, configuração real de preços, autorização administrativa no servidor e painel correspondente. Não conceder ao navegador escrita de créditos/assinaturas nem usar user_metadata para autorização. Não habilitar Lovable Cloud para substituir o Supabase externo.

Autenticação por e-mail ainda precisa de teste ponta a ponta em conta controlada, incluindo entrega de e-mail, URLs permitidas e expiração do link. Não foram criadas contas de teste no banco real. A edição de fotos segue local; image_projects não armazena imagens sem um bucket privado e suas políticas definidos.

## Validação

- Instalação com o bun.lock existente, sem atualizar dependências.
- Testes Vitest e checagem TypeScript.
- Build Vite/Nitro para cliente e servidor.
- ESLint dos arquivos alterados: sem erros. O lint global existente acusa formatação em arquivos fora desta etapa (incluindo CRLF no Windows); verificação sem prettier/prettier não encontrou erros semânticos.
- Testes adicionais cobrem resposta de perfil após logout, falha de verificação da sessão, isolamento de atividades e armazenamento indisponível/corrompido.

Não foi feito novo deploy de produção. Verificar sincronização/preview do Lovable após o push; o workspace sem créditos pode impedir reconstrução da prévia.

## Continuação pelo GitHub

- Biblioteca de conteúdos extraída em componente isolado por conta, com edição persistida, busca na página, paginação de 20 itens e nova tentativa de carregamento. Escritas verificam se uma linha foi realmente afetada antes de indicar sucesso.
- Cadastro e edição de produtos na tabela products existente, sem migração. Campos opcionais desconhecidos permanecem nulos; valores inválidos ou fora do limite do banco são rejeitados.
- Seletor de produtos integra nome, descrição, preço, custo e estoque às quatro ferramentas de texto/cálculo. Fotos continuam no aparelho.
- Promoções não tratam campo vazio como custo zero.
- Testes adicionados para validação numérica de produtos, paginação e falha de atualização sem linhas afetadas.
