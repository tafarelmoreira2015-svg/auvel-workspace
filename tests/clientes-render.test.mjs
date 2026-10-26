import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDemoClients } from '../src/data/demoClients.js';
import { clientEvolution } from '../src/modules/clientes/clientModel.js';

test('renderização sem navegador: listagem, estados, indicadores e telas preservadas', { timeout:180000 }, async () => {
  const server = await createServer({ server:{middlewareMode:true,hmr:false,ws:false},appType:'custom' });
  try {
    const {default:Clients} = await server.ssrLoadModule('/src/modules/clientes/ClientsPage.jsx');
    const {default:Dashboard} = await server.ssrLoadModule('/src/pages/Dashboard.jsx');
    const {default:Login} = await server.ssrLoadModule('/src/pages/Login.jsx');
    const {default:Sidebar} = await server.ssrLoadModule('/src/components/layout/Sidebar.jsx');
    const {default:Header} = await server.ssrLoadModule('/src/components/layout/Header.jsx');
    const {AppContext} = await server.ssrLoadModule('/src/contexts/AppContext.js');
    const {AuthContext} = await server.ssrLoadModule('/src/contexts/AuthContext.js');
    const {default:mockData} = await server.ssrLoadModule('/src/data/mockData.js');
    const clients = createDemoClients();
    const context = { clients,clientsLoading:false,clientsError:'',reloadClients(){},data:{...mockData,clientes:clients,evolucaoClientes:clientEvolution(clients)} };
    const render = (component,values=context,props={}) => renderToStaticMarkup(React.createElement(AuthContext.Provider,{value:{user:{nome:'Administrador'},login(){},logout(){}}},React.createElement(AppContext.Provider,{value:values},React.createElement(component,props))));
    let html = render(Clients);
    assert.ok(html.includes(clients[0].nome));
    assert.ok(html.includes('Gestão e acompanhamento administrativo'));
    assert.ok(html.includes('Próxima página'));
    assert.ok(render(Clients,{...context,clientsLoading:true}).includes('Carregando clientes'));
    assert.ok(render(Clients,{...context,clientsError:'Armazenamento bloqueado'}).includes('Tentar novamente'));
    assert.ok(render(Clients,{...context,clients:[]}).includes('Nenhum cliente encontrado'));
    html = render(Dashboard);
    assert.ok(html.includes('17 ativos'));
    assert.ok(html.includes('Clientes Cadastrados'));
    assert.ok(html.includes('Produtividade Operacional'));
    const archived = clients.map((client,index) => index === 0 ? {...client,status:'Arquivado'} : client);
    assert.ok(render(Dashboard,{...context,data:{...context.data,clientes:archived}}).includes('16 ativos'));
    assert.ok(render(Login).includes('Entrar no Workspace'));
    assert.ok(render(Sidebar,context,{currentView:'clientes'}).includes('Clientes'));
    assert.ok(render(Header).includes('Busca global'));
  } finally { await server.close(); }
});
