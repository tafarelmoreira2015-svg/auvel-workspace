import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClientService } from '../src/modules/clientes/clientService.js';
import { createProcedureService } from '../src/modules/extrajudicial/procedureService.js';
import { blankProcedure, daysOpen, deadlineInfo, procedureStats, queryProcedures, STAGES, validDate } from '../src/modules/extrajudicial/procedureModel.js';
import { DEMO_STORAGE_KEY } from '../src/services/demoStorage.js';
import { today } from '../src/modules/clientes/clientModel.js';

function fixture() {
  const data=new Map();const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const clients=createClientService(()=>storage);const service=createProcedureService(()=>clients.list(),()=>storage);
  const values=()=>{const client=clients.list()[0];return {...blankProcedure(),clienteId:client.id,banco:client.banco,numeroContrato:client.numeroContrato,servico:client.servico,descricao:'Demanda fictícia de teste',responsavel:'Equipe Fictícia',abertura:'2026-01-20'};};
  return {data,storage,clients,service,values};
}
test('prazos usam dias de calendário, incluindo virada de mês/ano e ano bissexto',()=>{
  assert.equal(deadlineInfo('2027-01-01','2026-12-31').days,1);
  assert.equal(deadlineInfo('2026-10-01','2026-10-02').tone,'late');
  assert.equal(deadlineInfo('2026-10-05','2026-10-02').tone,'near');
  assert.equal(deadlineInfo('2026-10-06','2026-10-02').tone,'future');
  assert.equal(deadlineInfo('2024-03-01','2024-02-28').days,2);
  assert.equal(deadlineInfo('').tone,'none');assert.equal(deadlineInfo('2026-01-01',undefined,true).tone,'done');
  assert.equal(validDate('2026-02-30'),false);assert.equal(validDate('2024-02-29'),true);
  assert.equal(daysOpen({abertura:'2026-01-01',encerramento:'2026-01-04'},'2026-10-01'),3);
});
test('uma única base, sem duplicar clientes ou sementes após recarga',()=>{
  const {data,storage,service,clients}=fixture();
  assert.equal(service.list().length,12);assert.equal(service.list().length,12);
  assert.equal(clients.list().length,20);assert.equal(data.size,1);
  const base=JSON.parse(data.get(DEMO_STORAGE_KEY));assert.equal(base.clients.length,20);assert.equal(base.procedures.length,12);
  assert.equal(createProcedureService(()=>clients.list(),()=>storage).list().length,12);
});
test('base da Fase 2 é ampliada sem substituir clientes; edições preservam ambas coleções',()=>{
  const {service,clients,storage}=fixture();
  const initial=clients.list();const before=storage.getItem(DEMO_STORAGE_KEY);assert.equal(JSON.parse(before).procedures,undefined);
  service.list();assert.deepEqual(clients.list(),initial);
  const current=initial[0];clients.save({...current,nome:'Titular fictício renomeado'},'Teste',current.id);
  assert.equal(service.list().length,12);
  const procedure=service.list()[0];service.save({...procedure,banco:'Banco alterado fictício'},'Teste',procedure.id);
  assert.equal(clients.list()[0].nome,'Titular fictício renomeado');
});
test('cadastro, edição, consulta por vínculo e persistência de procedimentos',()=>{
  const {service,clients,storage,values}=fixture();
  let all=service.save(values(),'Operador');let created=all[0];
  assert.equal(all.length,13);assert.equal(clients.list().length,20);assert.equal(created.nome,undefined);assert.equal(created.documento,undefined);
  all=service.save({...created,descricao:'Demanda fictícia revisada',etapa:'Conferência documental'},'Operador',created.id);
  created=all.find(item=>item.id===created.id);assert.equal(created.historico.length,2);assert.match(created.historico.at(-1).descricao,/Recebido → Conferência documental/);
  assert.equal(createProcedureService(()=>clients.list(),()=>storage).list().find(item=>item.id===created.id).descricao,'Demanda fictícia revisada');
  assert.throws(()=>service.save({...created,clienteId:clients.list()[1].id},'Operador',created.id),/vínculo/);
});
test('vínculos inválidos, campos vazios, datas e clientes arquivados são validados',()=>{
  const {service,values,clients}=fixture();const input=values();
  for(const change of [{clienteId:'inexistente'},{descricao:''},{abertura:'2999-01-01'},{prazo:'2025-01-01'},{prioridade:'inválida'}]) assert.throws(()=>service.save({...input,...change},'Teste'),/Revise/);
  clients.changeStatus(input.clienteId,'Arquivado','Teste');
  assert.throws(()=>service.save(input,'Teste'),/Reative/);
  assert.equal(service.list().filter(item=>item.clienteId===input.clienteId).length,0);
});
test('mudanças de etapa por seletor, reabertura e encerramento registram histórico',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];
  for(const stage of STAGES.slice(1)) {item=service.move(item.id,stage,'Teste',item.revision).find(entry=>entry.id===item.id);assert.equal(item.etapa,stage);}
  assert.equal(item.historico.length,8);assert.equal(item.encerramento,today());
  item=service.move(item.id,'Recebido','Teste',item.revision).find(entry=>entry.id===item.id);assert.equal(item.encerramento,'');
  assert.throws(()=>service.move(item.id,'Judicial','Teste'),/Etapa inválida/);
});
test('movimentações acumulam linha do tempo e atualizam próxima ação/prazo sem apagar registros',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];
  const movement={tipo:'Contato com banco',data:today(),descricao:'Contato fictício',responsavel:'Equipe Alfa',proximaAcao:'Aguardar retorno fictício',prazo:today()};
  item=service.addMovement(item.id,movement,'Teste',item.revision).find(entry=>entry.id===item.id);
  item=service.addMovement(item.id,{...movement,descricao:'Segundo contato fictício',proximaAcao:'',prazo:''},'Teste',item.revision).find(entry=>entry.id===item.id);
  assert.equal(item.movimentacoes.length,2);assert.equal(item.historico.length,3);assert.equal(item.proximaAcao,movement.proximaAcao);assert.equal(item.prazo,movement.prazo);
  for(const change of [{tipo:'Inválido'},{data:'2020-01-01'},{data:'2999-01-01'},{descricao:''},{responsavel:''},{prazo:'2025-01-01'}])assert.throws(()=>service.addMovement(item.id,{...movement,...change},'Teste'),/Revise|anterior/);
});
test('pendências podem ser concluídas e reabertas, mantendo registros e contadores',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];
  item=service.addPending(item.id,{descricao:'Documento fictício pendente',prazo:today()},'Teste',item.revision).find(entry=>entry.id===item.id);
  assert.equal(procedureStats([item]).pendentes,1);const pending=item.pendencias[0];
  item=service.togglePending(item.id,pending.id,'Teste',item.revision).find(entry=>entry.id===item.id);assert.equal(item.pendencias[0].concluida,true);assert.equal(procedureStats([item]).pendentes,0);
  item=service.togglePending(item.id,pending.id,'Teste',item.revision).find(entry=>entry.id===item.id);assert.equal(item.pendencias[0].concluida,false);assert.equal(item.historico.length,4);
});
test('preparação judicial preserva cliente, contrato e movimentações, sem processo judicial',()=>{
  const {service,clients,values}=fixture();let item=service.save(values(),'Teste')[0];const before=clients.list();
  item=service.addMovement(item.id,{tipo:'Encaminhamento',data:today(),descricao:'Conferência fictícia final',responsavel:'Equipe',proximaAcao:'',prazo:''},'Teste',item.revision).find(entry=>entry.id===item.id);
  const contract=item.numeroContrato;
  assert.throws(()=>service.prepareJudicial(item.id,'','Teste',item.revision),/motivo/);
  item=service.prepareJudicial(item.id,'Conferência administrativa demonstrativa concluída','Operador',item.revision).find(entry=>entry.id===item.id);
  assert.equal(item.etapa,'Preparação para judicialização');assert.equal(item.preparacaoJudicial.status,'Pronto para judicialização');assert.equal(item.preparacaoJudicial.clienteId,item.clienteId);assert.equal(item.preparacaoJudicial.responsavel,'Operador');assert.equal(item.numeroContrato,contract);assert.equal(item.movimentacoes.length,1);assert.equal(item.historico.length,3);assert.equal(item.processoJudicial,undefined);assert.deepEqual(clients.list(),before);
  item=service.move(item.id,'Tratativas extrajudiciais','Teste',item.revision).find(entry=>entry.id===item.id);assert.equal(item.preparacaoJudicial.status,'Preparação suspensa');assert.ok(item.preparacaoJudicial.motivo);
});
test('pesquisa, filtros combinados, ordenação e indicadores refletem os dados',()=>{
  const {service,clients}=fixture();const all=service.list();const first=all[0];const filters={search:'',etapa:'',responsavel:'',prioridade:'',prazo:''};const sort={key:'id',direction:1};
  assert.equal(queryProcedures(all,clients.list(),{...filters,search:clients.list()[0].nome},sort).length,1);
  assert.equal(queryProcedures(all,clients.list(),{...filters,search:first.id,etapa:first.etapa,responsavel:first.responsavel,prioridade:first.prioridade},sort)[0].id,first.id);
  assert.ok(queryProcedures(all,clients.list(),{...filters,search:'exemplo'},sort).length>0);
  assert.equal(queryProcedures(all,clients.list(),{...filters,search:'nada-encontrado'},sort).length,0);
  assert.equal(queryProcedures(all,clients.list(),filters,{key:'id',direction:-1})[0].id,all.at(-1).id);
  const stats=procedureStats(all);assert.equal(stats.total,12);assert.equal(stats.andamento,11);assert.equal(stats.concluidos,1);assert.equal(stats.aguardando,1);
});
test('cliente arquivado mantém vínculos e mudança de nome é resolvida por ID',()=>{
  const {service,clients}=fixture();const item=service.list()[0];const client=clients.list().find(entry=>entry.id===item.clienteId);
  clients.save({...client,nome:'Novo nome fictício'},'Teste',client.id);clients.changeStatus(client.id,'Arquivado','Teste');
  assert.equal(service.list().filter(entry=>entry.clienteId===client.id).length,1);
  assert.equal(queryProcedures(service.list(),clients.list(),{search:'novo nome ficticio'},{key:'id',direction:1})[0].id,item.id);
});
test('edição obsoleta, dados inválidos e falha de gravação não sobrescrevem registros',()=>{
  const {service,clients,data,storage,values}=fixture();const item=service.save(values(),'Teste')[0];
  service.move(item.id,'Conferência documental','Teste',item.revision);
  assert.throws(()=>service.save({...item,descricao:'Edição obsoleta'},'Teste',item.id),/outra janela/);
  const before=storage.getItem(DEMO_STORAGE_KEY);
  const denied=createProcedureService(()=>clients.list(),()=>({getItem:storage.getItem,setItem(){throw Error();}}));
  assert.throws(()=>denied.move(item.id,'Recebido','Teste'),/Não foi possível salvar/);assert.equal(storage.getItem(DEMO_STORAGE_KEY),before);
  const base=JSON.parse(before);base.procedures=[{id:'inválido'}];const invalid=JSON.stringify(base);data.set(DEMO_STORAGE_KEY,invalid);
  assert.throws(()=>service.list(),/inválido/);assert.equal(storage.getItem(DEMO_STORAGE_KEY),invalid);assert.equal(clients.list().length,20);
});
test('coleção vazia válida permanece vazia e não recria procedimentos',()=>{
  const {service,data,storage}=fixture();service.list();const base=JSON.parse(storage.getItem(DEMO_STORAGE_KEY));base.procedures=[];data.set(DEMO_STORAGE_KEY,JSON.stringify(base));assert.equal(service.list().length,0);
});
