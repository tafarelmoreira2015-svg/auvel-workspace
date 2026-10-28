import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createClientService} from '../src/modules/clientes/clientService.js';
import {createProcedureService} from '../src/modules/extrajudicial/procedureService.js';
import {createJudicialService} from '../src/modules/judicial/judicialService.js';
import {createHomologationService} from '../src/modules/homologacao/homologationService.js';
import {blankCase} from '../src/modules/judicial/judicialModel.js';
import {blankHomologation} from '../src/modules/homologacao/homologationModel.js';
import {createAgendaService} from '../src/modules/agenda/agendaService.js';
import {blankActivity,queryActivities} from '../src/modules/agenda/agendaModel.js';

test('renderização Agenda: mês/semana/dia, tabela, formulário, pastas, histórico e Dashboard', {timeout:180000},async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
  try{
    const {default:Page}=await server.ssrLoadModule('/src/modules/agenda/AgendaPage.jsx');const {default:Calendar}=await server.ssrLoadModule('/src/modules/agenda/components/AgendaCalendar.jsx');const {default:Table}=await server.ssrLoadModule('/src/modules/agenda/components/AgendaTable.jsx');const {default:Editor}=await server.ssrLoadModule('/src/modules/agenda/components/ActivityEditor.jsx');
    const {ActivityFacts,ActivityHistory}=await server.ssrLoadModule('/src/modules/agenda/components/ActivityDetails.jsx');const {default:Related}=await server.ssrLoadModule('/src/modules/agenda/components/RelatedActivities.jsx');const {default:Dashboard}=await server.ssrLoadModule('/src/pages/Dashboard.jsx');const {default:mock}=await server.ssrLoadModule('/src/data/mockData.js');const {AppContext}=await server.ssrLoadModule('/src/contexts/AppContext.js');const {AuthContext}=await server.ssrLoadModule('/src/contexts/AuthContext.js');
    const data=new Map();const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};const clientsService=createClientService(()=>storage);const procService=createProcedureService(()=>clientsService.list(),()=>storage);const judicialService=createJudicialService(()=>clientsService.list(),()=>procService.list(),()=>storage);const homService=createHomologationService(()=>clientsService.list(),()=>storage);const service=createAgendaService(()=>clientsService.list(),()=>storage);
    const clients=clientsService.list(),procedures=procService.list();const client=clients[0];const judicial=judicialService.save({...blankCase(),clienteId:client.id,assunto:'Demanda fictícia'},'Autor')[0];const hom=homService.save({...blankHomologation(),clienteId:client.id,banco:'Banco fictício',responsavel:'Equipe'},'Autor')[0];
    const sources=[['extrajudicial',procedures[0]],['judicial',judicial],['homologacao',hom]];
    for(const [type,source] of sources)service.save({...blankActivity(),titulo:`Atividade fictícia de ${type}`,responsavel:'Equipe Alfa',inicio:'2026-10-28T09:00',clienteId:source.clienteId,vinculoTipo:type,vinculoId:source.id},'Autor');
    for(let index=0;index<4;index++)service.save({...blankActivity(),titulo:`Compromisso fictício ${index}`,responsavel:'Equipe Beta',inicio:`2026-10-28T${String(11+index).padStart(2,'0')}:30`},'Autor');
    const activities=service.list();const reference='2026-10-28T10:00';const context={activities,agendaLoading:false,agendaError:'',agendaNow:reference,clients,procedures,cases:[judicial],homologations:[hom],data:{...mock,clientes:clients,judicial:[judicial],homologacao:[hom]}};
    const render=(Component,props={},values=context)=>renderToStaticMarkup(React.createElement(AuthContext.Provider,{value:{user:{nome:'Autor fictício'}}},React.createElement(AppContext.Provider,{value:values},React.createElement(Component,props))));
    const before=storage.getItem('auvel.clientes.demo.v1');let html=render(Page);assert.ok(html.includes('Novo compromisso'));assert.ok(html.includes('Calendário mensal'));for(const label of ['Mês','Semana','Dia','Tabela','Pendentes','Concluídas','Atrasadas'])assert.ok(html.includes(label),label);assert.ok(!html.includes('Kanban'));
    assert.ok(render(Page,{}, {...context,agendaLoading:true}).includes('Carregando Agenda'));assert.ok(render(Page,{}, {...context,agendaError:'Falha fictícia'}).includes('Tentar novamente'));assert.ok(render(Page,{}, {...context,activities:[]}).includes('Nenhuma atividade encontrada'));
    html=render(Calendar,{items:activities,day:'2026-10-28',view:'month',reference});assert.equal((html.match(/class="agenda-day /g)||[]).length,42);assert.ok(html.includes('Ver mais 4'));assert.ok(html.includes('2026-10-28'));
    html=render(Calendar,{items:activities,day:'2026-10-28',view:'week',reference});assert.ok(html.includes('Calendário semanal'));assert.equal((html.match(/class="agenda-hour-row"/g)||[]).length,24);assert.equal((html.match(/class="agenda-hour-cell"/g)||[]).length,168);assert.ok(html.includes(activities[0].titulo));
    html=render(Calendar,{items:activities,day:'2026-10-28',view:'day',reference});assert.ok(html.includes('Calendário diário'));assert.equal((html.match(/class="agenda-hour-cell"/g)||[]).length,24);
    const sort={key:'inicio',direction:1};const rows=queryActivities(activities,service.references(),{},sort,reference);html=render(Table,{items:rows,sort,page:2,pageSize:5,reference});assert.ok(html.includes('6–7 de 7 atividades'));assert.equal((html.match(/<tr>/g)||[]).length,3);
    html=render(Editor,{inline:true,lockedLink:true,defaults:{clienteId:client.id,vinculoTipo:'extrajudicial',vinculoId:procedures[0].id}});assert.ok(html.includes('Data e horário'));assert.ok(html.includes('Salvar compromisso'));assert.ok(html.includes('disabled=""'));
    for(const [type,source] of sources){html=render(Related,{clienteId:source.clienteId,vinculoTipo:type,vinculoId:source.id});assert.ok(html.includes(`Atividade fictícia de ${type}`));assert.ok(html.includes('Nova tarefa'));assert.ok(!html.includes(`Atividade fictícia de ${sources.find(entry=>entry[0]!==type)[0]}`));}
    html=render(Related,{clienteId:client.id});for(const [type] of sources)assert.ok(html.includes(`Atividade fictícia de ${type}`));
    const original=activities.find(item=>item.vinculoTipo==='judicial');const updated=service.reschedule(original.id,'2026-10-29T14:00','','Autor',original.revision).find(item=>item.id===original.id);html=render(ActivityFacts,{activity:updated,client,reference});assert.ok(html.includes('Judicial'));assert.ok(html.includes('29/10/2026'));html=render(ActivityHistory,{activity:updated});assert.ok(html.includes('reagendada'));assert.ok(html.includes('28/10/2026'));
    html=render(Dashboard);assert.ok(html.includes('3 atrasadas'));assert.ok(html.includes('Atividade fictícia de extrajudicial'));assert.ok(html.includes('Ver todas as tarefas'));assert.ok(html.includes('Produtividade Operacional'));
    assert.notEqual(storage.getItem('auvel.clientes.demo.v1'),before);const saved=storage.getItem('auvel.clientes.demo.v1');render(Page);assert.equal(storage.getItem('auvel.clientes.demo.v1'),saved);
    const completed=service.changeStatus(original.id,'Concluída','Autor',updated.revision);assert.ok(render(Dashboard,{}, {...context,activities:completed}).includes('2 atrasadas'));
  }finally{await server.close();}
});
