import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createClientService} from '../src/modules/clientes/clientService.js';
import {createHomologationService} from '../src/modules/homologacao/homologationService.js';
import {blankHomologation,queryHomologations} from '../src/modules/homologacao/homologationModel.js';
import {today} from '../src/modules/clientes/clientModel.js';

test('renderização Homologação: cinco colunas, Pasta, cálculos, propostas, acordos, vínculos e Dashboard', {timeout:180000},async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
  try{
    const {default:Page}=await server.ssrLoadModule('/src/modules/homologacao/HomologationPage.jsx');
    const {default:Table}=await server.ssrLoadModule('/src/modules/homologacao/components/HomologationTable.jsx');
    const {FinancialSummary,NegotiationTimeline,ProposalList,AgreementSummary}=await server.ssrLoadModule('/src/modules/homologacao/components/HomologationSections.jsx');
    const {default:NegotiationForm}=await server.ssrLoadModule('/src/modules/homologacao/components/NegotiationForm.jsx');
    const {default:AgreementForm}=await server.ssrLoadModule('/src/modules/homologacao/components/AgreementForm.jsx');
    const {default:Linked}=await server.ssrLoadModule('/src/modules/clientes/components/ClientHomologations.jsx');
    const {default:Dashboard}=await server.ssrLoadModule('/src/pages/Dashboard.jsx');
    const {default:mock}=await server.ssrLoadModule('/src/data/mockData.js');
    const {AppContext}=await server.ssrLoadModule('/src/contexts/AppContext.js');const {AuthContext}=await server.ssrLoadModule('/src/contexts/AuthContext.js');
    const data=new Map();const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
    const clientService=createClientService(()=>storage);const service=createHomologationService(()=>clientService.list(),()=>storage);const clients=clientService.list();
    for(let i=0;i<12;i++)service.save({...blankHomologation(),clienteId:clients[i%2].id,banco:'Banco fictício',numeroContrato:`DEMO-${i}`,responsavel:'Equipe Alfa',valorOriginal:'20000.00',saldoAtualizado:'20000.00',saldoConfirmado:true,valorNegociado:'8000.00'},'Autor fictício');
    const homologations=service.list();const selected=homologations[0];
    const context={clients,homologations,clientsLoading:false,clientsError:'',homologationsLoading:false,homologationsError:'',data:{...mock,clientes:clients,homologacao:homologations}};
    const render=(Component,props={},values=context)=>renderToStaticMarkup(React.createElement(AuthContext.Provider,{value:{user:{nome:'Autor fictício'}}},React.createElement(AppContext.Provider,{value:values},React.createElement(Component,props))));
    let html=render(Page);assert.ok(html.includes('Negociações bancárias e acompanhamento de acordos.'));assert.ok(html.includes('Nova homologação'));assert.equal((html.match(/<th scope="col"/g)||[]).length,5);assert.equal((html.match(/title="Abrir pasta da homologação"/g)||[]).length,10);
    for(const label of ['Cliente','Instituição financeira','Etapa atual','Responsável','Pasta'])assert.ok(html.includes(label),label);assert.ok(!html.includes('Kanban'));for(const label of ['Identificador','Serviço','Prioridade','Prazo','Última atualização'])assert.ok(!html.includes(`<th scope="col">${label}`));
    assert.ok(render(Page,{}, {...context,homologations:[]}).includes('Nenhuma homologação encontrada'));assert.ok(render(Page,{}, {...context,homologationsLoading:true}).includes('Carregando homologações'));assert.ok(render(Page,{}, {...context,homologationsError:'Falha fictícia'}).includes('Tentar novamente'));
    const sort={key:'numeroContrato',direction:1};const items=queryHomologations(homologations,clients,{search:''},sort);html=render(Table,{items,sort,page:3,pageSize:5});assert.ok(html.includes('11–12 de 12 homologações'));assert.equal((html.match(/<tr>/g)||[]).length,3);
    html=render(FinancialSummary,{record:selected});assert.ok(html.includes('Estimativa'));assert.ok(html.includes('12.000,00'));assert.ok(html.includes('60,00%'));assert.ok(html.includes('Saldo atualizado confirmado'));
    assert.ok(render(FinancialSummary,{record:{...selected,valorOriginal:'',saldoAtualizado:'',saldoConfirmado:false,valorNegociado:''}}).includes('Informe uma referência válida'));
    const contacts=[{id:'a',data:'2026-01-10',createdAt:'2026-01-10T12:00:00Z',autor:'Autor A',banco:'Banco fictício',canal:'Telefone',descricao:'Anterior',responsavel:'Equipe',propostaRecebida:'',contrapropostaEnviada:''},{id:'b',data:'2026-01-20',createdAt:'2026-01-20T12:00:00Z',autor:'Autor B',banco:'Banco fictício',canal:'E-mail',descricao:'Posterior',responsavel:'Equipe',propostaRecebida:'',contrapropostaEnviada:''}];html=render(NegotiationTimeline,{records:contacts});assert.ok(html.indexOf('Posterior')<html.indexOf('Anterior'));assert.ok(html.includes('Autor B'));
    let updated=service.addProposal(selected.id,{data:today(),valor:'8000.00',origem:'Banco',condicoes:'À vista fictício',validade:'2026-12-31',status:'Aceita',observacoes:''},'Autor fictício',selected.revision).find(item=>item.id===selected.id);
    html=render(ProposalList,{record:updated});assert.ok(html.includes('8.000,00'));assert.ok(html.includes('Aceita'));
    assert.ok(render(AgreementSummary,{agreement:null}).includes('não confirma pagamento ou quitação'));
    assert.ok(render(NegotiationForm,{record:selected,kind:'contact'}).includes('Número do protocolo'));assert.ok(render(NegotiationForm,{record:selected,kind:'proposal'}).includes('Registrar proposta'));
    html=render(AgreementForm,{record:updated});assert.ok(html.includes('Confirmo que o valor'));assert.ok(html.includes('disabled=""'));
    const input={propostaId:updated.propostas[0].id,valor:'8000.00',formaPagamento:'Transferência fictícia',parcelas:'1',vencimento:'2026-12-31',statusPagamento:'Pendente',dataPagamento:'',evidenciaPagamento:'',dataQuitacao:'',evidenciaQuitacao:'',observacoes:'',confirmado:true,pagamentoConfirmado:false,quitacaoConfirmada:false};updated=service.saveAgreement(updated.id,input,'Autor fictício',updated.revision).find(item=>item.id===updated.id);
    html=render(FinancialSummary,{record:updated});assert.ok(html.includes('Desconto acordado'));assert.ok(html.includes('registrada no acordo'));
    html=render(AgreementSummary,{agreement:updated.acordo});assert.ok(html.includes('Não comprovado'));assert.ok(html.includes('Não comprovada'));
    html=render(Linked,{clientId:clients[0].id});assert.ok(html.includes('DEMO-0'));assert.ok(!html.includes('Contrato: DEMO-1 ·'));
    assert.ok(render(Dashboard).includes('12 em negociação'));
    const finished=service.move(updated.id,'Concluído','Autor fictício',updated.revision);assert.ok(render(Dashboard,{}, {...context,data:{...context.data,homologacao:finished}}).includes('1 acordos aceitos · 1 concluídas'));
  }finally{await server.close();}
});
