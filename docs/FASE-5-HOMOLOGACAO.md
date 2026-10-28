# Fase 5 — Gestão de Homologação

Base aprovada: `main` no commit `f4d90a74ad3c65bd9a936a291831e5c35e315530`, contendo a Fase 4 publicada. A implementação da Fase 5 está em `feat/gestao-homologacao`, sem commit, push ou merge antes da revisão.

## Executar e revisar

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
npm run lint
npm run build
node --test tests/clientes.test.mjs tests/clientes-render.test.mjs tests/extrajudicial.test.mjs tests/extrajudicial-render.test.mjs tests/judicial.test.mjs tests/judicial-render.test.mjs tests/homologacao.test.mjs tests/homologacao-render.test.mjs
```

Abra `http://127.0.0.1:5173/`, entre pelo login demonstrativo e selecione **Homologação**. O atalho já existente no Dashboard abre **Nova homologação**. Não há botão global adicional.

## Organização

- `src/modules/homologacao/homologationModel.js`: etapas, validações, cálculos monetários, referências de saldo, pesquisa e indicadores.
- `src/modules/homologacao/homologationService.js`: persistência, edições, contatos, propostas, acordos e históricos.
- `src/modules/homologacao/HomologationPage.jsx`: tabela única, filtros, pesquisa com debounce e paginação, carregada sob demanda.
- `src/modules/homologacao/components/`: tabela, pasta, formulários e seções financeiras e históricas.
- `src/contexts/useHomologations.js`: estado compartilhado e sincronização entre abas.
- `src/modules/clientes/components/ClientHomologations.jsx`: negociações relacionadas na ficha do cliente.
- `src/styles/homologacao.css`: estilos complementares restritos ao módulo.
- `tests/homologacao.test.mjs` e `tests/homologacao-render.test.mjs`: regras, persistência simulada e renderização sem navegador.

Os campos, botões, cards, janelas e estado de formulário reutilizam componentes existentes, sem alterar os arquivos dos módulos Judicial e Extrajudicial. As alterações no cadastro de Clientes limitam-se à navegação e à aba de homologações relacionadas. No Dashboard, apenas o card e o atalho de Homologação foram conectados aos dados reais do módulo demonstrativo.

## Listagem e pasta

A tabela contém apenas Cliente, Instituição financeira, Etapa atual, Responsável e Pasta. O ícone `FolderOpen` abre a pasta com Visão geral, Dados financeiros, Negociações, Propostas, Histórico e Documentação. Pesquisa considera cliente, banco e contrato, com atraso de 300 ms após digitação. Filtros combinam instituição, etapa e responsável. Cabeçalhos permitem ordenação; paginação oferece 5, 10 ou 20 registros.

O módulo começa vazio. Não há valores monetários ou comprovantes iniciais inventados. Cliente e dados administrativos disponíveis podem ser selecionados da base fictícia já existente; campos financeiros não informados permanecem vazios, sendo exibidos como “Não informado”. Um cliente pode ter negociações de contratos diferentes. Uma negociação ativa com o mesmo cliente, banco e contrato não pode ser duplicada; um identificador da operação também impede repetição da criação pelo mesmo formulário.

O cliente vinculado não pode ser trocado após a abertura. Clientes arquivados conservam negociações e histórico, mas devem ser reativados para receber novas negociações. Os dados pessoais são consultados pelo ID central, sem cópia para o módulo.

## Descontos e referência

Os cálculos usam centavos inteiros. O percentual é arredondado para duas casas, sem multiplicação monetária em ponto flutuante.

1. Saldo atualizado só é referência quando informado e explicitamente confirmado.
2. Caso contrário, utiliza-se o valor original informado, com identificação clara da referência.
3. Sem referência ou valor negociado, o cálculo não é apresentado. Saldo zero não permite percentual.
4. Um valor negociado acima da referência produz variação negativa, identificada como ausência de desconto positivo.
5. A estimativa não é garantia de desconto. Aceitar uma proposta atualiza o valor negociado, mas o desconto continua estimado até registrar e confirmar o acordo.
6. O acordo guarda sua referência financeira no momento do registro. Editar o saldo do cadastro posteriormente não reescreve o desconto acordado.

Exemplo testado: referência de R$ 20.000,00 e negociação de R$ 8.000,00 resultam em R$ 12.000,00 de desconto e 60,00%.

## Contatos e propostas

Cada contato preserva data, banco, atendente opcional, canal, protocolo, descrição, valores informados, responsável, próxima ação, retorno previsto, autor da inclusão e data de registro. Novos contatos são acrescentados, sem substituir os anteriores. Valores de proposta recebida e contraproposta enviados no contato geram entradas próprias no histórico de propostas, vinculadas ao contato.

Propostas armazenam data, valor, origem, condições, validade, situação, observações e autor. Alterações de situação geram histórico; para mudar valor ou condições, registre outra proposta. Propostas vencidas ainda em análise, enviadas ou recebidas são exibidas como expiradas, sem apagar registros. Aceitar proposta vencida é bloqueado; propostas já aceitas conservam sua situação histórica. A proposta que sustenta o acordo atual não pode ser recusada para invalidar silenciosamente esse vínculo.

## Acordos, pagamento e quitação

O registro do acordo exige proposta aceita, valor correspondente, forma de pagamento, parcelas, vencimento e confirmação explícita dos termos. Aceite não confirma pagamento nem quitação.

- **Pago comprovado:** exige data válida até a data atual, confirmação da equipe e referência textual da evidência apropriada conferida.
- **Quitado comprovado:** exige também comprovação de pagamento, data de quitação igual ou posterior ao pagamento, referência da evidência de quitação e confirmação própria.

Não há geração ou armazenamento de arquivos. As referências devem ser apenas fictícias no modo demonstrativo; o sistema não verifica autenticidade de documentos. Versões anteriores do acordo são preservadas em Histórico, incluindo situações e evidências anteriores. Termos financeiros de acordo com pagamento comprovado ficam protegidos contra alteração. Atualizar situação administrativa, inclusive para Concluído, não declara a dívida paga ou quitada: essas comprovações são independentes.

O card do Dashboard reflete total, negociações em andamento, acordos aceitos e concluídas. O indicador de aceitos considera a etapa explícita “Acordo aceito”, propostas aceitas ou acordo confirmado; isso não é um indicador de pagamento. Negociações concluídas, canceladas e suspensas não entram no total em andamento.

## Persistência e limitações

A coleção `homologations` utiliza a mesma chave `auvel.clientes.demo.v1`, versão 1. Clientes, procedimentos e processos existentes são preservados. A coleção é acrescentada vazia quando ausente. Uma lista vazia válida não gera sementes. Leitura incompatível, falta de permissão e erro de gravação são informados sem redefinição automática dos dados.

Revisões evitam sobrescrever edições antigas; os registros são relidos antes de gravar. Sincronização entre abas usa o evento de armazenamento. Como nas fases anteriores, armazenamento local não oferece transações entre múltiplas abas escrevendo simultaneamente, backup, criptografia ou autenticação real. Limpar os dados do navegador remove a base local. Utilize somente informações fictícias, sem dados bancários reais ou conteúdo confidencial.

## Roteiro de revisão visual e funcional

Os testes automatizados exercitam serviços com armazenamento simulado e renderização React. Não equivalem a testes interativos no navegador, que estava indisponível para automação nesta sessão.

1. Abrir Homologação e conferir tabela de cinco colunas, indicadores e estados vazios.
2. Cadastrar uma negociação sem valores financeiros; conferir ausência de preenchimento inventado.
3. Editar, pesquisar, filtrar, ordenar e paginar; abrir Pasta por mouse e teclado.
4. Informar referência de R$ 20.000,00 e valor negociado de R$ 8.000,00; confirmar o saldo atualizado e conferir R$ 12.000,00 / 60,00% como estimativa.
5. Registrar contatos com protocolo, proposta e contraproposta; conferir histórico e autor da inclusão.
6. Registrar proposta, recusar, expirar e aceitar; verificar preservação dos registros e ausência de comprovação automática de pagamento.
7. Registrar acordo e confirmar os termos; conferir distinção entre estimativa e valor acordado.
8. Tentar confirmar pagamento e quitação sem evidências; depois registrar referências fictícias, datas e confirmações e conferir o histórico.
9. Conferir as versões anteriores do acordo e a referência financeira preservada após editar o saldo do cadastro.
10. Navegar Cliente → Homologação e Homologação → Cliente; abrir mais de um contrato para o mesmo cliente.
11. Recarregar, entrar novamente e conferir persistência e Dashboard.
12. Conferir Login, Header, Sidebar, Clientes, Extrajudicial e Judicial, além do formulário em tela estreita.

Não foram adicionadas dependências, APIs, serviços pagos, Supabase, upload de arquivos, Gerador de PDF ou integração com Agenda.
