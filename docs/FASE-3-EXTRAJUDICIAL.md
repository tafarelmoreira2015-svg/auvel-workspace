# Fase 3 — Gestão extrajudicial

Base aprovada: commit local `b970a2c0eb5444f409d9ca44c756da3b083c6038` da `feat/gestao-clientes`, incluindo a retirada do botão global “Novo”. Implementação da Fase 3 na branch `feat/gestao-extrajudicial`, sem commit, push ou merge automático.

## Executar

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
npm run lint
npm run build
node --test tests/clientes.test.mjs tests/clientes-render.test.mjs tests/extrajudicial.test.mjs tests/extrajudicial-render.test.mjs
```

Abra `http://127.0.0.1:5173/`, entre pelo login demonstrativo e selecione **Extrajudicial**. O atalho **Novo Extrajudicial** do Dashboard abre o formulário contextual. Nenhum botão global adicional foi criado.

## Organização

- `src/services/demoStorage.js`: armazenamento compartilhado e erros de leitura/escrita.
- `src/modules/extrajudicial/procedureModel.js`: etapas, prioridades, filtros, validação, prazos e indicadores.
- `src/modules/extrajudicial/procedureService.js`: persistência, movimentações, pendências, histórico e preparação judicial.
- `src/data/demoProcedures.js`: procedimentos fictícios iniciais vinculados aos clientes já cadastrados.
- `src/contexts/useProcedures.js`: estado compartilhado no `AppProvider` e sincronização entre abas.
- `src/modules/extrajudicial/ExtrajudicialPage.jsx`: tela principal carregada sob demanda.
- `src/modules/extrajudicial/components/`: formulário, ficha, registros e tabela.
- `src/modules/clientes/components/ClientProcedures.jsx`: procedimentos relacionados na ficha do cliente.
- `src/styles/extrajudicial.css`: estilos complementares restritos ao módulo.

## Persistência e vínculos

A chave existente `auvel.clientes.demo.v1` foi preservada. O mesmo objeto de versão 1 contém as coleções `clients` e `procedures`. O serviço compartilhado acrescenta somente a coleção ausente e preserva os demais campos ao gravar. Não há segunda base ou duplicação do cadastro pessoal. O nome do cliente é resolvido na consulta pelo `clienteId` e acompanha alterações feitas em Clientes. Banco, número do contrato e serviço são informações administrativas específicas do procedimento, preenchidas inicialmente a partir do cliente e editáveis.

Os clientes existentes não são substituídos. Até doze procedimentos fictícios iniciais são gerados uma única vez, vinculados aos clientes ativos existentes. Uma coleção vazia válida continua vazia; dados inválidos não são redefinidos automaticamente. Um cliente arquivado mantém todos os vínculos, mas precisa ser reativado para abrir um novo procedimento. O vínculo do cliente não pode ser trocado após abrir o procedimento.

Os serviços leem a base atual antes de salvar. Uma revisão identifica edições obsoletas e recusa a gravação. Falhas de permissão, espaço ou formato são exibidas sem apresentar alterações como salvas. Como na Fase 2, não há transações entre várias abas escrevendo exatamente ao mesmo tempo, backup, criptografia ou controle de acesso real. Use somente dados fictícios, sem documentos reais ou informações confidenciais.

## Operação

A listagem de procedimentos utiliza uma única tabela, seguindo os componentes e estilos da Gestão de Clientes, com pesquisa, filtros, ordenação e paginação. As colunas são identificador, nome do cliente, instituição financeira, serviço, etapa atual, responsável, prioridade, prazo interno, última atualização e ações. A pesquisa é aplicada após 300 ms sem digitação. As prioridades e etapas respeitam sua ordem operacional na ordenação. A etapa pode ser alterada pelo seletor da ficha individual, com registro no histórico. O quadro e o seletor de visualizações foram removidos; os registros e regras administrativas foram preservados.

Os prazos são datas de calendário, sem cálculos por diferença de horas. São classificados como vencidos, próximos (de zero até três dias), futuros ou sem prazo; os concluídos são identificados separadamente. A classificação é atualizada na tela ao mudar o dia. Datas aparecem de forma explícita, sem substituir prazos reais por textos fixos. Próxima ação, prazo, responsável e ID ficam disponíveis para integração futura com Agenda, que não foi implementada.

Movimentações e pendências são cumulativas e nunca apagadas automaticamente. Concluir e reabrir uma pendência mantém seu registro. Mudanças de etapa, edição, registros e preparação judicial acrescentam entradas ao histórico. Concluir um procedimento registra sua data de encerramento; reabrir volta a contar o tempo em andamento a partir da abertura original.

O estado do cliente da Fase 2 é preservado. Alterar sua etapa administrativa não cria procedimentos automaticamente. Na aba **Extrajudicial** da ficha do cliente, os procedimentos relacionados abrem a respectiva ficha. Na ficha do procedimento, **Abrir ficha do cliente** realiza a navegação inversa pelo mesmo ID.

## Preparação judicial

**Encaminhar ao Judicial** exige um motivo e registra etapa, estado “Pronto para judicialização”, data, responsável e ID do cliente, mantendo contrato, movimentações, pendências e histórico. Nenhum processo judicial é criado e nenhum cliente é duplicado. Se o procedimento sair da etapa de preparação, o estado passa a “Preparação suspensa”, sem apagar motivo ou histórico. A transferência efetiva será desenvolvida na Fase 4.

## Revisão no navegador

Os testes automatizados verificam os serviços com armazenamento simulado e a renderização React sem navegador. Não representam testes de clique, posicionamento da janela ou aparência final. O navegador automatizado não estava disponível nesta sessão.

Roteiro pendente de revisão visual e interativa:

1. Abrir Extrajudicial e conferir indicadores, colunas, cores e linhas da tabela.
2. Criar procedimento selecionando cliente existente e conferir preenchimento contratual; corrigir informações e salvar.
3. Editar, pesquisar, combinar filtros, ordenar e paginar a lista de procedimentos.
4. Alterar a etapa pelo seletor da ficha individual e conferir as entradas no histórico.
5. Registrar duas movimentações; conferir linha do tempo, próxima ação e prazo.
6. Adicionar, concluir e reabrir uma pendência; conferir indicadores e histórico.
7. Preparar encaminhamento ao Judicial com motivo; confirmar que não surgiu processo judicial.
8. Abrir cliente a partir do procedimento e procedimento a partir da ficha do cliente.
9. Recarregar a página e entrar novamente; conferir persistência sem duplicação e Dashboard atualizado.
10. Conferir Login, Header, notificações, Sidebar, gráficos e cadastro de Clientes; validar janela em tela estreita e navegação por teclado.

Nenhuma biblioteca, API, serviço pago, Supabase, módulo Judicial, Homologação, Gerador de PDF ou integração com Agenda foi adicionado.
