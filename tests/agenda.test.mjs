import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClientService} from '../src/modules/clientes/clientService.js';
import {createProcedureService} from '../src/modules/extrajudicial/procedureService.js';
import {createJudicialService} from '../src/modules/judicial/judicialService.js';
import {createHomologationService} from '../src/modules/homologacao/homologationService.js';
import {blankCase} from '../src/modules/judicial/judicialModel.js';
import {blankHomologation} from '../src/modules/homologacao/homologationModel.js';
import {createAgendaService} from '../src/modules/agenda/agendaService.js';
import {activityStats,addDays,blankActivity,calendarDays,hourForDay,isOverdue,localDateTime,occursOnDay,queryActivities,relatedActivities,shiftPeriod,startOfWeek,validDateTime} from '../src/modules/agenda/agendaModel.js';
import {DEMO_STORAGE_KEY} from '../src/services/demoStorage.js';

function fixture(){
  const data=new Map();const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const clients=createClientService(()=>storage);const procedures=createProcedureService(()=>clients.list(),()=>storage);const judicial=createJudicialService(()=>clients.list(),()=>procedures.list(),()=>storage);const homologations=createHomologationService(()=>clients.list(),()=>storage);const service=createAgendaService(()=>clients.list(),()=>storage);
  const values=()=>({...blankActivity(),titulo:'Atividade fictícia',responsavel:'Equipe Alfa',inicio:'2026-10-28T10:00',requestId:crypto.randomUUID()});
  return {data,storage,clients,procedures,judicial,homologations,service,values};
}
test('Agenda inicia vazia na mesma base e não inicializa coleções de outros módulos',()=>{
  const {service,clients,data,storage}=fixture();const before=clients.list();assert.deepEqual(service.list(),[]);assert.equal(data.size,1);assert.deepEqual(clients.list(),before);
  const base=JSON.parse(storage.getItem(DEMO_STORAGE_KEY));assert.equal(base.procedures,undefined);assert.equal(base.judicial,undefined);assert.equal(base.homologations,undefined);
});
test('criar, editar, persistir e impedir repetição do mesmo formulário',()=>{
  const {service,clients,storage,values}=fixture();const input=values();let item=service.save(input,'Autor fictício')[0];assert.equal(service.save(input,'Autor fictício').length,1);assert.equal(item.historico.length,1);
  item=service.save({...item,titulo:'Título fictício editado',descricao:'Descrição demonstrativa'},'Editor',item.id)[0];assert.equal(item.historico.length,2);assert.equal(item.historico.at(-1).autor,'Editor');assert.equal(item.historico.at(-1).alteracoes.find(entry=>entry.campo==='titulo').antes,input.titulo);
  assert.equal(createAgendaService(()=>clients.list(),()=>storage).list()[0].titulo,item.titulo);
  assert.equal(service.save(item,'Editor',item.id)[0].historico.length,2);
});
test('reagendar preserva ID e histórico anterior com datas antes/depois',()=>{
  const {service,values}=fixture();const original=service.save(values(),'Autor')[0];const updated=service.reschedule(original.id,'2026-10-29T14:30','2026-10-29T15:30','Equipe',original.revision)[0];
  assert.equal(updated.id,original.id);assert.equal(updated.historico.length,2);assert.match(updated.historico.at(-1).descricao,/reagendada/);assert.equal(updated.historico.at(-1).alteracoes.find(entry=>entry.campo==='inicio').antes,'2026-10-28T10:00');assert.equal(updated.inicio,'2026-10-29T14:30');
  assert.throws(()=>service.reschedule(updated.id,'2026-10-29T16:00','2026-10-29T15:00','Equipe',updated.revision),/Revise/);
});
test('concluir, cancelar e reabrir mantêm registros e atualizam indicadores',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Autor')[0];assert.equal(activityStats([item],'2026-10-28T11:00').atrasadas,1);
  item=service.changeStatus(item.id,'Concluída','Autor',item.revision)[0];assert.ok(item.concluidaEm);assert.equal(activityStats([item],'2026-10-28T11:00').concluidas,1);assert.equal(isOverdue(item,'2026-10-28T11:00'),false);
  item=service.changeStatus(item.id,'Pendente','Autor',item.revision)[0];assert.equal(item.concluidaEm,'');item=service.changeStatus(item.id,'Cancelada','Autor',item.revision)[0];assert.ok(item.canceladaEm);assert.deepEqual(activityStats([item],'2026-10-28T11:00'),{pendentes:0,concluidas:0,atrasadas:0});assert.equal(item.historico.length,4);
});
test('datas/horários são locais, fim é opcional e tarefas em curso não são atrasadas',()=>{
  assert.ok(validDateTime('2024-02-29T23:59'));assert.equal(validDateTime('2026-02-30T10:00'),false);assert.equal(validDateTime('2026-10-28T24:00'),false);assert.equal(validDateTime('2026-10-28T10:60'),false);
  assert.equal(localDateTime(new Date(2026,9,28,9,5)),'2026-10-28T09:05');
  const item={...blankActivity(),inicio:'2026-10-28T09:00',fim:'2026-10-28T11:00'};assert.equal(isOverdue(item,'2026-10-28T10:00'),false);assert.equal(isOverdue(item,'2026-10-28T11:01'),true);
});
test('campos e vínculos inválidos não são gravados',()=>{
  const {service,values}=fixture();for(const change of [{titulo:''},{responsavel:''},{inicio:'2026-02-30T09:00'},{fim:'2026-10-28T09:00'},{prioridade:'Inválida'},{situacao:'Inválida'},{clienteId:'ausente'},{vinculoTipo:'extrajudicial',vinculoId:'ausente'}])assert.throws(()=>service.save({...values(),...change},'Autor'),/Revise/);
});
test('tarefas de Clientes e dos três módulos usam somente IDs, sem duplicar registros de origem',()=>{
  const f=fixture();const client=f.clients.list()[0];const procedure=f.procedures.list()[0];const judicial=f.judicial.save({...blankCase(),clienteId:client.id,assunto:'Demanda judicial fictícia'},'Autor')[0];const hom=f.homologations.save({...blankHomologation(),clienteId:client.id,banco:'Banco fictício',responsavel:'Equipe'},'Autor')[0];
  const baseBefore=JSON.parse(f.storage.getItem(DEMO_STORAGE_KEY));
  const sources=[['extrajudicial',procedure],['judicial',judicial],['homologacao',hom]];
  f.service.save({...f.values(),clienteId:client.id,titulo:'Tarefa central do cliente'},'Autor');
  for(const [type,source] of sources)f.service.save({...f.values(),clienteId:source.clienteId,vinculoTipo:type,vinculoId:source.id,titulo:`Tarefa de ${type}`},'Autor');
  const all=f.service.list();assert.equal(all.length,4);assert.equal(relatedActivities(all,{clienteId:client.id}).length,4);
  for(const [type,source] of sources){const related=relatedActivities(all,{clienteId:client.id,vinculoTipo:type,vinculoId:source.id});assert.equal(related.length,1);assert.equal(related[0].clienteNome,undefined);assert.equal(related[0].documento,undefined);assert.equal(related[0].procedimento,undefined);}
  const after=JSON.parse(f.storage.getItem(DEMO_STORAGE_KEY));for(const collection of ['clients','procedures','judicial','homologations'])assert.deepEqual(after[collection],baseBefore[collection]);
});
test('tarefa não pode apontar para cliente diferente do procedimento',()=>{
  const f=fixture();const source=f.procedures.list()[0];assert.throws(()=>f.service.save({...f.values(),clienteId:f.clients.list()[1].id,vinculoTipo:'extrajudicial',vinculoId:source.id},'Autor'),/Revise/);
});
test('calendários incluem meses de 28/29/30/31 dias e semanas atravessando ano',()=>{
  const days=calendarDays('2024-02-15','month');assert.equal(days.length,42);assert.ok(days.includes('2024-02-29'));assert.equal(new Date(days[0]+'T12:00:00').getDay(),1);
  assert.equal(calendarDays('2026-10-28','week').length,7);assert.deepEqual(calendarDays('2026-10-28','day'),['2026-10-28']);assert.equal(startOfWeek('2027-01-01'),'2026-12-28');assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(shiftPeriod('2026-01-31','month',1),'2026-02-01');assert.equal(shiftPeriod('2026-12-28','week',1),'2027-01-04');
});
test('compromissos que atravessam dias respeitam término exclusivo à meia-noite',()=>{
  const item={inicio:'2026-10-28T23:30',fim:'2026-10-30T00:00'};assert.ok(occursOnDay(item,'2026-10-28'));assert.ok(occursOnDay(item,'2026-10-29'));assert.equal(occursOnDay(item,'2026-10-30'),false);assert.equal(hourForDay(item,'2026-10-29'),0);
  assert.equal(occursOnDay({inicio:'2026-10-28T00:00',fim:''},'2026-10-28'),true);
});
test('pesquisa, filtros por responsável e data, ordenação e atrasos',()=>{
  const {service,values}=fixture();service.save({...values(),titulo:'Reunião fictícia',tipo:'Reunião',responsavel:'Equipe Alfa'},'Autor');service.save({...values(),titulo:'Tarefa futura',inicio:'2026-11-01T10:00',responsavel:'Equipe Beta'},'Autor');
  const all=service.list(),refs=service.references(),sort={key:'inicio',direction:1};
  assert.equal(queryActivities(all,refs,{search:'reuniao',responsavel:'Equipe Alfa'},sort).length,1);assert.equal(queryActivities(all,refs,{de:'2026-11-01',ate:'2026-11-01'},sort)[0].titulo,'Tarefa futura');assert.equal(queryActivities(all,refs,{atrasadas:true},sort,'2026-10-28T11:00').length,1);assert.equal(queryActivities(all,refs,{}, {key:'inicio',direction:-1})[0].titulo,'Tarefa futura');
});
test('revisões obsoletas e gravações recusadas não sobrescrevem a Agenda',()=>{
  const {service,clients,storage,values}=fixture();const original=service.save(values(),'Autor')[0];service.changeStatus(original.id,'Concluída','Autor',original.revision);assert.throws(()=>service.save({...original,titulo:'Obsoleto'},'Autor',original.id),/outra janela/);
  const current=service.list()[0],before=storage.getItem(DEMO_STORAGE_KEY);const denied=createAgendaService(()=>clients.list(),()=>({getItem:storage.getItem,setItem(){throw Error();}}));assert.throws(()=>denied.changeStatus(current.id,'Cancelada','Autor',current.revision),/Não foi possível salvar/);assert.equal(storage.getItem(DEMO_STORAGE_KEY),before);
});
test('edições dos módulos anteriores preservam as atividades e seus vínculos',()=>{
  const f=fixture();const client=f.clients.list()[0];const proc=f.procedures.list()[0];const task=f.service.save({...f.values(),clienteId:client.id,vinculoTipo:'extrajudicial',vinculoId:proc.id},'Autor')[0];f.clients.save({...client,nome:'Titular fictício atualizado'},'Autor',client.id);f.procedures.move(proc.id,'Conferência documental','Autor',proc.revision);
  assert.deepEqual(f.service.list()[0],task);assert.equal(queryActivities(f.service.list(),f.service.references(),{search:'titular ficticio atualizado'},{key:'inicio',direction:1}).length,1);
});
test('dados inválidos não são redefinidos e coleção vazia não cria atividades demonstrativas',()=>{
  const {service,data,storage,values}=fixture();service.save(values(),'Autor');let base=JSON.parse(storage.getItem(DEMO_STORAGE_KEY));base.agenda[0].historico[0].alteracoes=[null];const raw=JSON.stringify(base);data.set(DEMO_STORAGE_KEY,raw);assert.throws(()=>service.list(),/inválido/);assert.equal(storage.getItem(DEMO_STORAGE_KEY),raw);
  base.agenda=[];data.set(DEMO_STORAGE_KEY,JSON.stringify(base));assert.equal(service.list().length,0);
});
