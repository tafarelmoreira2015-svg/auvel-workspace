# Fase 6 — Agenda e tarefas

Branch de trabalho: `feat/agenda-tarefas`, criada da `main` sincronizada no commit `296b42e07533ac3b702b82b8be4daf2b6f68468a`, que contém a Fase 5 integrada. Nenhum commit, push ou merge da Fase 6 é executado antes da aprovação.

## Executar e revisar

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
npm run lint
npm run build
node --test tests/*.test.mjs
```

Abra `http://127.0.0.1:5173/`, utilize o login demonstrativo e selecione **Agenda**. A base da Agenda começa vazia; não são criadas tarefas fictícias automaticamente nem usados os antigos textos fixos de tarefas do Dashboard.

## Organização

- `src/modules/agenda/agendaModel.js`: tipos, situações, prioridades, validações, datas locais, períodos do calendário, atrasos, filtros e indicadores.
- `src/modules/agenda/agendaService.js`: leitura e gravação, histórico, reagendamento, situação e referências aos módulos existentes.
- `src/contexts/useAgenda.js`: estado compartilhado, sincronização entre abas e atualização do relógio local a cada 30 segundos.
- `src/modules/agenda/AgendaPage.jsx`: pesquisa, filtros, indicadores, navegação de períodos, calendário e tabela; carregada sob demanda.
- `src/modules/agenda/components/`: editor, ficha, histórico, calendário, tabela, atividades vinculadas e widget do Dashboard.
- `src/styles/agenda.css`: estilos restritos à Agenda e às integrações em pastas.
- `tests/agenda.test.mjs` e `tests/agenda-render.test.mjs`: regras, persistência simulada, calendários e renderização React sem navegador.

Os campos, janelas, cards, botões e estado de formulário reutilizam componentes existentes. A única extensão do serviço de armazenamento é uma leitura de snapshot; as gravações dos módulos anteriores preservam a nova coleção sem mudanças nas respectivas regras de negócio.

## Calendários e tabela

Há visualizações **Mês**, **Semana**, **Dia** e **Tabela**, sem Kanban. O calendário mensal exibe seis semanas, de segunda a domingo, com dias adjacentes para completar a grade. Até três atividades aparecem em cada célula; **Ver mais** abre o dia. Semana e dia mostram os 24 horários, inicialmente posicionados às 08:00, com rolagem para qualquer hora. Atividades no mesmo horário ficam empilhadas, sem se ocultar.

Os horários são civis locais do navegador e não há sincronização com calendários externos ou conversão de fuso entre dispositivos. Início é obrigatório; término é opcional e deve ser posterior. Uma atividade sem término é pontual. Com término, permanece em andamento até esse horário; se atravessar vários dias, aparece em cada dia abrangido, com término exclusivo à meia-noite. Não há bloqueio automático de conflitos de horário ou recorrência nesta fase.

A tabela apresenta todas as atividades que atendem aos filtros, independentemente do período visível no calendário. Há ordenação e paginação de 5, 10 ou 20 registros. Pesquisa é aplicada após 300 ms sem digitação e considera título, descrição, cliente, responsável, tipo e identificador vinculado. Filtros combinam responsável, situação, tipo, prioridade, módulo, intervalo de datas e somente atrasadas. Intervalo de datas invertido é informado na interface. O filtro de datas também considera compromissos iniciados antes do intervalo que ainda o atravessam.

## Situações, atrasos e histórico

Situações: Pendente, Em andamento, Concluída e Cancelada. Atividades abertas com horário limite ultrapassado são atrasadas; o limite é o término quando informado, ou o início em atividades pontuais. Pendentes incluem atividades abertas atrasadas. Concluídas e canceladas não contam como atrasadas.

Editar data ou horário registra um reagendamento com valores anteriores e novos no histórico. Concluir, cancelar ou reabrir mantém a atividade e acrescenta histórico. O fechamento registra data de conclusão ou cancelamento; ao reabrir, o registro histórico do fechamento continua disponível. Não há exclusão de atividades na interface.

## Integrações com o CRM

Cada ficha de **Cliente**, **Extrajudicial**, **Judicial** e **Homologação** tem uma aba **Agenda**. Ali, **Nova tarefa** abre um formulário dentro da própria pasta. Os vínculos são preenchidos pelo contexto e ficam bloqueados nesse formulário. Salvar cria uma única atividade que aparece imediatamente na Agenda central, na pasta de origem e no cliente relacionado. Edição e conclusão operam sobre o mesmo ID, sem cópias.

Uma atividade interna pode não ter cliente. Para vincular procedimento, processo ou homologação, o cliente deve corresponder ao registro relacionado; vínculos inexistentes ou inconsistentes são recusados. Na Agenda central, os vínculos podem ser editados explicitamente e ficam registrados no histórico. As pastas resolvem os dados pelos IDs atuais e não copiam dados pessoais.

**Ver na Agenda** abre a atividade central. Na ficha da atividade, **Abrir cliente** e **Abrir Extrajudicial/Judicial/Homologação** abrem a ficha relacionada. Formulários com alterações não salvas pedem confirmação antes de descartar ao fechar ou navegar.

Prazos, audiências, retornos e registros financeiros das fases anteriores não são migrados ou transformados automaticamente em atividades. A criação pela aba Agenda é explícita; não modifica processos, condições financeiras, etapas, pagamentos ou contagens legais dos módulos anteriores. O sistema não calcula prazos legais nem agenda pagamentos automaticamente.

## Dashboard

O widget **Atenção Necessária** lê a Agenda, com contadores de pendentes, concluídas e atrasadas e até quatro atividades abertas, priorizando atrasadas. Os horários exibidos são os reais dos registros. Os itens abrem a ficha da atividade, e **Ver todas as tarefas** abre a Agenda. Os gráficos, indicadores dos módulos e atalhos aprovados foram preservados.

## Persistência e limitações

A coleção `agenda` utiliza a mesma chave `auvel.clientes.demo.v1`, versão 1. Inicializar Agenda não inicializa nem substitui as coleções de procedimentos, processos ou homologações. A referência de uma atividade é armazenada somente em `clienteId`, `vinculoTipo` e `vinculoId`.

Cada gravação relê a base. Uma revisão recusa edições obsoletas e uma chave de operação evita duplicação pelo mesmo formulário. Falta de permissão, espaço ou formato gera erro e não apresenta alterações como salvas. Dados inválidos não são redefinidos automaticamente. Eventos de armazenamento sincronizam alterações entre abas da mesma origem.

Como nas fases anteriores, o modo local não oferece backup, criptografia, autenticação real, notificações em segundo plano ou transações entre várias abas gravando exatamente ao mesmo tempo. Limpar os dados do navegador remove a base. Use somente dados fictícios, sem documentos reais, senhas ou conteúdo confidencial. Não foram adicionadas dependências, APIs pagas, Supabase ou funcionalidades do Gerador de PDF.

## Roteiro pendente de revisão visual e interativa

Os testes automatizados usam serviços com armazenamento simulado e renderização React sem navegador. O navegador de automação estava indisponível; os itens abaixo não representam testes de cliques efetivamente realizados:

1. Criar tarefa interna, reunião e compromisso com duração; consultar em mês, semana, dia e tabela.
2. Navegar entre meses, semanas e dias, usar Hoje e selecionar um horário da grade.
3. Editar título, responsável e prioridade; reagendar e conferir os horários anteriores no histórico.
4. Concluir, cancelar e reabrir; verificar contadores e classificação de atraso.
5. Buscar e filtrar por data e responsável; ordenar e paginar a tabela.
6. Nas quatro pastas, abrir Agenda, criar tarefa vinculada e conferir que aparece na central e no cliente sem duplicação.
7. Navegar da atividade para cliente e registro de origem e voltar usando Ver na Agenda.
8. Atualizar a página, entrar novamente e conferir persistência, vínculos e histórico.
9. Conferir o widget do Dashboard e seus atalhos; verificar que os gráficos e módulos anteriores continuam operando.
10. Conferir foco de teclado, responsividade, minimização da janela e confirmação de alterações não salvas.
