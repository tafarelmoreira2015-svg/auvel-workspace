# Fase 2 — Gestão administrativa de clientes

Implementação na branch `feat/gestao-clientes`, sem novas dependências e sem serviço externo.

## Executar e revisar

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
npm run lint
npm run build
node --test tests/clientes.test.mjs
node --test tests/clientes-render.test.mjs
```

Abra `http://127.0.0.1:5173/`, entre pelo login demonstrativo e selecione **Clientes** na sidebar. O atalho **Novo Cliente** do Dashboard abre o formulário.

## Organização

- `src/modules/clientes/clientModel.js`: campos, máscaras, validação, filtros, ordenação e paginação.
- `src/modules/clientes/clientService.js`: leitura e escrita locais, duplicidade, histórico, arquivamento e transições administrativas.
- `src/data/demoClients.js`: vinte cadastros fictícios iniciais, com identificadores gerados para demonstração.
- `src/modules/clientes/ClientsPage.jsx`: listagem e estados de carregamento, vazio e erro.
- `src/modules/clientes/components/`: campos, janela flutuante, formulário e ficha individual.
- `src/contexts/AppProvider.jsx`: sincronização dos cadastros com a interface e indicadores do Dashboard.
- `src/styles/clientes.css`: estilos restritos ao módulo e à janela.

## Persistência demonstrativa

O serviço utiliza a chave `auvel.clientes.demo.v1` no armazenamento local do navegador. A versão do formato é verificada. Os vinte cadastros iniciais são criados apenas quando a chave não existe; uma lista vazia válida permanece vazia. Dados incompatíveis ou corrompidos geram erro e não são substituídos automaticamente.

Cada alteração é gravada antes de atualizar a interface. Falta de espaço ou permissão é informada sem apresentar a alteração como salva. A edição de uma versão antiga do cadastro é recusada. O evento de armazenamento sincroniza alterações entre abas da mesma origem; não há garantia transacional para gravações simultâneas em múltiplas abas.

Use **somente dados fictícios**. O modo demonstrativo não oferece criptografia, controle de acesso real, backup, compartilhamento entre computadores ou garantia de conservação após limpar os dados do navegador. Nunca insira documentos reais, senhas ou informações confidenciais. O e-mail do login demonstrativo não é uma identidade autenticada; o autor do histórico é somente demonstrativo.

## Fluxo administrativo

Administrativo → Extrajudicial → Encaminhado ao processual → Processual → Finalizado ou Homologação → Finalizado.

Os encaminhamentos atualizam apenas a etapa da ficha e registram data, autor e descrição no histórico. Não geram processos, documentos ou registros de homologação. As abas Extrajudicial, Judicial e Homologação ficam preparadas para integrações futuras. O arquivamento mantém a ficha, dados contratuais, seguros, etapa e histórico; a reativação não apaga registros anteriores.

Há um contrato administrativo por cadastro nesta fase, com múltiplos seguros opcionais. Os valores são informados, sem cálculos financeiros automáticos. A duplicidade de CPF/CNPJ também considera cadastros arquivados.

## Roteiro de revisão visual e funcional

Os itens abaixo são um roteiro para revisão no navegador, não uma declaração de testes interativos realizados:

1. Confirmar Login, Sidebar, Header e os dois gráficos do Dashboard.
2. Conferir os vinte clientes iniciais, os indicadores e a navegação entre páginas.
3. Buscar titular e contratante; combinar banco, responsável, CPF/CNPJ, ID e situação; ordenar pelas colunas e limpar filtros.
4. Cadastrar um titular fictício com documento válido não utilizado, preencher endereço manualmente, dados contratuais e múltiplos seguros.
5. Testar mensagens de campos obrigatórios, CPF/CNPJ inválido, duplicidade, telefone, CEP, datas futuras, valores e parcelas em atraso superiores ao total.
6. Consultar todas as abas; editar os dados e a situação; conferir o histórico.
7. Arquivar, confirmar preservação dos dados e histórico, e reativar.
8. Percorrer os encaminhamentos, conferir a confirmação e o histórico, e verificar que nenhuma aba futura inventa registros.
9. Mover a janela pela barra superior, minimizar, restaurar, fechar e cancelar alterações. Conferir navegação por teclado e formulário em tela estreita.
10. Atualizar a página, entrar novamente e conferir a persistência e os indicadores do Dashboard, sem duplicação das sementes.

Nesta sessão, não havia navegador disponível para automação. Os testes de lógica e de renderização não substituem essa revisão visual e interativa.
