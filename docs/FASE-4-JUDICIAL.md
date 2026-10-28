# Fase 4 — Gestão Judicial

Implementação na branch `feat/gestao-judicial`, criada da `main` aprovada no commit `3ff5a104968d07048e680160b25cbf98e4311a1e`. Nenhum commit, push ou merge da Fase 4 é realizado antes da revisão.

## Executar

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
npm run lint
npm run build
node --test tests/clientes.test.mjs tests/clientes-render.test.mjs tests/extrajudicial.test.mjs tests/extrajudicial-render.test.mjs tests/judicial.test.mjs tests/judicial-render.test.mjs
```

Abra `http://127.0.0.1:5173/`, utilize o login demonstrativo e selecione **Judicial**. O módulo usa exclusivamente uma tabela com Cliente, Número do processo, Tribunal, Etapa atual e Pasta. O botão de pasta é acessível por teclado, com tooltip e rótulo que identifica o processo.

## Estrutura

- `src/modules/judicial/judicialModel.js`: etapas, validação CNJ, filtros, ordenação, indicadores e modelos.
- `src/modules/judicial/judicialService.js`: cadastro, edição, etapas, registros manuais e encaminhamento idempotente.
- `src/modules/judicial/JudicialPage.jsx`: listagem, estados, filtros, pesquisa com debounce e paginação; carregada sob demanda.
- `src/modules/judicial/useJudicialForm.js`: estado de formulário, erros e proteção das alterações não salvas.
- `src/modules/judicial/components/`: tabela, formulário do processo, pasta, seções, formulário de registros e confirmação do encaminhamento.
- `src/contexts/useJudicialCases.js`: estado compartilhado e sincronização com o armazenamento demonstrativo.
- `src/modules/clientes/components/ClientCases.jsx`: processos vinculados na aba Judicial da ficha do cliente.
- `src/modules/extrajudicial/components/ProcedureJudicial.jsx`: consulta do vínculo e encaminhamento na ficha extrajudicial.
- `src/styles/judicial.css`: estilos complementares restritos ao módulo.
- `tests/judicial.test.mjs` e `tests/judicial-render.test.mjs`: serviços e renderização sem navegador.

## Cadastro e CNJ

Cliente e assunto são obrigatórios. Campos ainda desconhecidos podem ficar em branco durante a preparação, incluindo CNJ, tribunal, distribuição, advogado e valor da causa. Um cliente arquivado pode manter processos existentes, mas deve ser reativado para receber novos cadastros. O vínculo pessoal não pode ser trocado após cadastrar o processo.

O CNJ, quando informado, é validado pelo formato de vinte dígitos e pelo dígito verificador Módulo 97 Base 10. A máscara é `NNNNNNN-DD.AAAA.J.TR.OOOO`. A referência técnica é a [Resolução CNJ 65/2008, Anexo VIII](https://atos.cnj.jus.br/files/resolucao_65_16122008_04032013165912.pdf), com a [explicação oficial da numeração](https://www.cnj.jus.br/programas-e-acoes/numeracao-unica/perguntas-frequentes/). A validação é local: não confirma existência, autenticidade, competência, órgão de origem ou dados oficiais do processo. Não há consulta a tribunal ou cadastro OAB.

CNJs duplicados são recusados, inclusive em processos arquivados. Não são gerados processos judiciais iniciais fictícios: a coleção começa vazia e só recebe registros por cadastro manual ou encaminhamento confirmado.

## Pasta e acompanhamento

A pasta contém Visão geral, Dados processuais, Movimentações, Prazos, Audiências, Histórico interno, Cliente vinculado e Histórico extrajudicial. Etapas podem ser alteradas na pasta; toda mudança entra no histórico. O arquivamento mantém vínculos, movimentações, prazos, audiências e histórico; voltar a uma etapa ativa não apaga registros.

Movimentações são manuais, cumulativas e exibidas em ordem cronológica decrescente por data informada. Não geram prazos automaticamente. Prazos internos e processuais são informados manualmente e podem ser editados, concluídos, cancelados ou reabertos. A classificação de vencimento usa a data informada, sem calcular prazos legais, dias úteis, feriados ou suspensões.

Audiências e compromissos relacionados permitem data, horário, responsável, local, observações e situação. Reagendar ou cancelar mantém o registro e acrescenta histórico. Nenhuma tarefa ou evento é enviado à Agenda nesta fase; os dados ficam estruturados para integração futura.

## Encaminhamento Extrajudicial → Judicial

Na ficha extrajudicial, abra **Judicial** ou clique em **Encaminhar ao Judicial**. Informe o motivo e marque a confirmação explícita. Somente **Confirmar e criar processo** cria o registro judicial em **Aguardando distribuição**, sem CNJ e com o mesmo `clienteId`.

O processo registra origem, data, responsável, motivo, banco, número contratual e serviço. O procedimento original mantém suas movimentações, pendências e histórico e recebe o vínculo judicial e uma entrada de encaminhamento. A pasta judicial consulta o histórico original por ID e oferece um atalho para a pasta extrajudicial. A ficha do cliente lista os processos vinculados; a pasta judicial permite voltar ao cadastro central.

A repetição da operação para o mesmo procedimento devolve o mesmo processo, sem criar outro ou repetir o histórico. O identificador judicial derivado do procedimento reforça essa proteção. Se a gravação falhar, nenhum vínculo parcial é apresentado como salvo.

**Somente registrar preparação** continua disponível para organizar o procedimento sem criar um processo. Após o encaminhamento efetivo, a preparação não pode substituir o vínculo já registrado; a pasta oferece **Abrir pasta do processo**.

## Armazenamento demonstrativo

A mesma chave `auvel.clientes.demo.v1`, versão 1, mantém `clients`, `procedures` e a nova coleção `judicial`. As coleções existentes são preservadas ao acrescentar a nova. A gravação do processo e do vínculo de encaminhamento ocorre em uma única escrita do objeto compartilhado; uma falha não deixa metade da operação gravada.

Revisões recusam edições obsoletas. A base é relida antes de cada gravação e há sincronização entre abas por evento de armazenamento. O modo local não oferece transações entre múltiplas abas escrevendo simultaneamente, backup, criptografia ou controle de acesso real. Dados inválidos ou incompatíveis são informados sem redefinição automática. Use somente dados fictícios; não informe documentos, dados judiciais reais ou informações confidenciais.

## Revisão visual e funcional pendente

Os testes automatizados usam armazenamento simulado e renderização React sem navegador. Eles não equivalem a cliques reais, navegação de teclado, comportamento da janela ou conferência visual. O navegador automatizado estava indisponível nesta sessão.

1. Entrar, abrir Judicial e conferir os indicadores inicialmente zerados, cabeçalho e tabela.
2. Cadastrar um processo fictício sem CNJ, com cliente existente e assunto, e abrir a Pasta.
3. Editar os dados processuais, conferir mensagens para CNJ inválido/duplicado, datas e valores e alterar as etapas na pasta.
4. Registrar movimentações com datas diferentes e conferir a ordem e o histórico.
5. Cadastrar, editar, concluir, cancelar e reabrir prazos informados manualmente.
6. Cadastrar, reagendar e cancelar audiências e compromissos.
7. No Extrajudicial, confirmar um encaminhamento com motivo; conferir origem e histórico nas duas pastas. Repetir o acesso e verificar que não há duplicação.
8. Navegar Cliente → Processo, Processo → Cliente e Processo → Extrajudicial.
9. Pesquisar, filtrar, ordenar e paginar; arquivar e reabrir um processo e conferir indicadores.
10. Recarregar a página, entrar novamente e conferir persistência e ausência de duplicação.
11. Conferir Login, Header, Sidebar, gráficos, Clientes, Extrajudicial e a abertura da janela em tela estreita.

Não foram instaladas dependências nem adicionadas APIs, Datajud, PJe, Supabase, consultas oficiais, Homologação, Gerador de PDF ou integração com Agenda.
