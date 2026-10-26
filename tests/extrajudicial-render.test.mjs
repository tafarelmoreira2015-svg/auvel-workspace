import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createClientService } from '../src/modules/clientes/clientService.js';
import { createProcedureService } from '../src/modules/extrajudicial/procedureService.js';
import { queryProcedures } from '../src/modules/extrajudicial/procedureModel.js';

test('renderização extrajudicial: Kanban, tabela paginada, vínculos, estados e Dashboard', {timeout:180000}, async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
  try {
    const {default:Page}=await server.ssrLoadModule('/src/modules/extrajudicial/ExtrajudicialPage.jsx');
    const {ProcedureTable}=await server.ssrLoadModule('/src/modules/extrajudicial/components/ProcedureBoards.jsx');
    const {default:Linked}=await server.ssrLoadModule('/src/modules/clientes/components/ClientProcedures.jsx');
    const {default:RecordForm}=await server.ssrLoadModule('/src/modules/extrajudicial/components/ProcedureRecordForm.jsx');
    const {default:Dashboard}=await server.ssrLoadModule('/src/pages/Dashboard.jsx');
    const {default:Header}=await server.ssrLoadModule('/src/components/layout/Header.jsx');
    const {default:mock}=await server.ssrLoadModule('/src/data/mockData.js');
    const {AppContext}=await server.ssrLoadModule('/src/contexts/AppContext.js');
    const {AuthContext}=await server.ssrLoadModule('/src/contexts/AuthContext.js');
    const data=new Map();const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
    const clientService=createClientService(()=>storage);const service=createProcedureService(()=>clientService.list(),()=>storage);
    const procedures=service.list(),clients=clientService.list();
    const context={clients,procedures,proceduresLoading:false,proceduresError:'',clientsLoading:false,clientsError:'',data:{...mock,clientes:clients,extrajudicial:procedures}};
    const render=(component,props={},values=context)=>renderToStaticMarkup(React.createElement(AuthContext.Provider,{value:{user:{nome:'Operador fictício'}}},React.createElement(AppContext.Provider,{value:values},React.createElement(component,props))));
    let html=render(Page);assert.ok(html.includes('Gestão e acompanhamento dos procedimentos administrativos.'));assert.ok(html.includes('Novo procedimento'));assert.ok(html.includes('Esteira de procedimentos'));assert.ok(html.includes(clients[0].nome));assert.ok(html.includes('Preparação para judicialização'));
    assert.ok(render(Page,{}, {...context,proceduresLoading:true}).includes('Carregando procedimentos'));
    assert.ok(render(Page,{}, {...context,proceduresError:'Falha demonstrativa'}).includes('Tentar novamente'));
    assert.ok(render(Page,{}, {...context,procedures:[]}).includes('Nenhum procedimento encontrado'));
    const sort={key:'id',direction:1};const items=queryProcedures(procedures,clients,{search:''},sort);
    html=render(ProcedureTable,{items,sort,page:1,pageSize:5});assert.equal((html.match(/<tr>/g)||[]).length,6);assert.ok(html.includes('1–5 de 12 procedimentos'));assert.ok(html.includes('Última movimentação'));
    html=render(Linked,{clientId:clients[0].id});assert.ok(html.includes(procedures[0].id));assert.ok(!html.includes(procedures[1].id));
    assert.ok(render(Linked,{clientId:'inexistente'}).includes('Nenhum procedimento extrajudicial vinculado'));
    assert.ok(render(RecordForm,{kind:'movement',procedure:procedures[0]}).includes('Tipo de movimentação'));
    assert.ok(render(RecordForm,{kind:'pending',procedure:procedures[0]}).includes('Descrição da pendência'));
    assert.ok(render(RecordForm,{kind:'prepare',procedure:procedures[0]}).includes('Confirmar preparação'));
    assert.ok(render(Dashboard).includes('11 em andamento'));
    const updated=service.move(procedures[0].id,'Concluído','Teste');
    assert.ok(render(Dashboard,{}, {...context,data:{...context.data,extrajudicial:updated}}).includes('10 em andamento'));
    html=render(Header);assert.ok(html.includes('Busca global'));assert.ok(!html.includes('Novo'));
  } finally {await server.close();}
});
