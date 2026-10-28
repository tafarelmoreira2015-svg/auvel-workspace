import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClientService} from '../src/modules/clientes/clientService.js';
import {createProcedureService} from '../src/modules/extrajudicial/procedureService.js';
import {createJudicialService} from '../src/modules/judicial/judicialService.js';
import {blankCase,caseStats,chronological,cnjMask,JUDICIAL_STAGES,queryCases,validCNJ} from '../src/modules/judicial/judicialModel.js';
import {DEMO_STORAGE_KEY} from '../src/services/demoStorage.js';
import {today} from '../src/modules/clientes/clientModel.js';

function fixture(){
  const data=new Map();const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const clients=createClientService(()=>storage);const procedures=createProcedureService(()=>clients.list(),()=>storage);
  const service=createJudicialService(()=>clients.list(),()=>procedures.list(),()=>storage);
  const values=()=>({...blankCase(),clienteId:clients.list()[0].id,assunto:'Demanda processual fictícia'});
  return {data,storage,clients,procedures,service,values};
}
function demoCNJ(sequence=1){
  const seq=String(sequence).padStart(7,'0');const rest='20268260001';
  const check=String(98n-BigInt(seq+rest+'00')%97n).padStart(2,'0');return seq+check+rest;
}
test('CNJ: máscara, comprimento, segmento e dígitos módulo 97, sem obrigatoriedade',()=>{
  const cnj=demoCNJ();assert.equal(cnj.length,20);assert.ok(validCNJ(cnj));assert.ok(validCNJ(cnjMask(cnj)));assert.equal(cnjMask(cnj).length,25);assert.ok(validCNJ(''));
  assert.equal(validCNJ('123'),false);assert.equal(validCNJ('00000000000000000000'),false);assert.equal(validCNJ(cnj+'0'),false);assert.equal(validCNJ('x'+cnj),false);
  for(let index=0;index<20;index++){const changed=cnj.slice(0,index)+String((Number(cnj[index])+1)%10)+cnj.slice(index+1);assert.equal(validCNJ(changed),false,`posição ${index}`);}
});
test('coleção judicial inicia vazia e não altera clientes ou procedimentos existentes',()=>{
  const {service,clients,procedures,data}=fixture();const initial=clients.list();const source=procedures.list();assert.deepEqual(service.list(),[]);assert.deepEqual(service.list(),[]);assert.equal(data.size,1);assert.deepEqual(clients.list(),initial);assert.deepEqual(procedures.list(),source);
});
test('cadastro sem CNJ, edição, persistência e bloqueio de CNJ duplicado',()=>{
  const {service,clients,procedures,storage,values}=fixture();let item=service.save(values(),'Operador')[0];assert.equal(item.cnj,'');assert.equal(item.etapa,'Aguardando distribuição');assert.equal(item.origem,null);
  let items=service.save({...item,cnj:cnjMask(demoCNJ()),tribunal:'Tribunal fictício',valorCausa:'12000.50',etapa:'Distribuído'},'Operador',item.id);item=items[0];assert.equal(item.historico.length,2);assert.match(item.historico.at(-1).descricao,/Aguardando distribuição → Distribuído/);
  assert.throws(()=>service.save({...values(),cnj:demoCNJ()},'Teste'),/já está cadastrado/);
  assert.equal(createJudicialService(()=>clients.list(),()=>procedures.list(),()=>storage).list()[0].valorCausa,'12000.50');
  assert.throws(()=>service.save({...item,clienteId:clients.list()[1].id},'Teste',item.id),/vínculo/);
});
test('campos inválidos, cliente ausente e edições obsoletas são recusados',()=>{
  const {service,values}=fixture();for(const change of [{clienteId:'ausente'},{assunto:''},{cnj:'123'},{etapa:'Inválida'},{distribuicao:'2999-01-01'},{valorCausa:'-1'}])assert.throws(()=>service.save({...values(),...change},'Teste'),/Revise/);
  const item=service.save(values(),'Teste')[0];service.move(item.id,'Em andamento','Teste',item.revision);
  assert.throws(()=>service.save({...item,assunto:'Texto obsoleto'},'Teste',item.id),/outra janela/);
});
test('todas as etapas registram histórico; arquivamento preserva vínculos e registros',()=>{
  const {service,values,clients}=fixture();let item=service.save(values(),'Teste')[0];for(const stage of JUDICIAL_STAGES.slice(1))item=service.move(item.id,stage,'Teste',item.revision).find(entry=>entry.id===item.id);
  assert.equal(item.historico.length,9);assert.equal(item.etapa,'Arquivado');assert.equal(item.clienteId,clients.list()[0].id);assert.equal(caseStats([item]).ativos,0);
  item=service.move(item.id,'Em andamento','Teste',item.revision)[0];assert.equal(caseStats([item]).ativos,1);assert.equal(item.historico.length,10);
});
test('movimentações manuais, ordem cronológica por data e ausência de geração de prazos',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];const movement={tipo:'Atualização interna',data:'2026-01-10',descricao:'Registro fictício',responsavel:'Equipe',observacoes:'Informação fictícia',proximaAcao:'Conferir cadastro'};
  item=service.saveRecord(item.id,'movement',movement,'Teste',item.revision)[0];item=service.saveRecord(item.id,'movement',{...movement,data:'2026-01-05'},'Teste',item.revision)[0];assert.equal(item.movimentacoes.length,2);assert.equal(chronological(item.movimentacoes)[0].data,'2026-01-10');assert.equal(item.prazos.length,0);
  assert.throws(()=>service.saveRecord(item.id,'movement',{...movement,data:'2999-01-01'},'Teste',item.revision),/Revise/);
  assert.throws(()=>service.saveRecord(item.id,'movement',movement,'Teste',item.revision,item.movimentacoes[0].id),/indisponível/);
});
test('prazos manuais são editáveis, concluídos e reabertos sem exclusão',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];const deadline={tipo:'Processual informado manualmente',data:'2026-01-15',descricao:'Prazo fictício manual',responsavel:'Equipe',observacoes:'Data informada pela equipe',status:'Aberto'};
  item=service.saveRecord(item.id,'deadline',deadline,'Teste',item.revision)[0];const id=item.prazos[0].id;assert.equal(caseStats([item],'2026-01-16').atrasados,1);
  item=service.saveRecord(item.id,'deadline',{...deadline,status:'Concluído'},'Teste',item.revision,id)[0];assert.equal(item.prazos.length,1);assert.equal(caseStats([item],'2026-01-16').atrasados,0);
  item=service.saveRecord(item.id,'deadline',{...deadline,status:'Aberto',data:today()},'Teste',item.revision,id)[0];assert.equal(item.prazos.length,1);assert.equal(item.historico.length,4);
  assert.throws(()=>service.saveRecord(item.id,'deadline',{...deadline,data:'2026-02-30'},'Teste',item.revision),/Revise/);
});
test('audiências e compromissos podem ser cadastrados, reagendados e cancelados',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];const event={tipo:'Audiência',data:'2026-12-01T10:30',descricao:'Audiência fictícia',responsavel:'Equipe',local:'Sala demonstrativa',observacoes:'Sem dados reais',status:'Agendado'};
  item=service.saveRecord(item.id,'event',event,'Teste',item.revision)[0];const id=item.audiencias[0].id;
  item=service.saveRecord(item.id,'event',{...event,data:'2026-12-02T14:00',status:'Cancelado'},'Teste',item.revision,id)[0];assert.equal(item.audiencias.length,1);assert.equal(item.audiencias[0].status,'Cancelado');
  item=service.saveRecord(item.id,'event',{...event,tipo:'Compromisso relacionado'},'Teste',item.revision)[0];assert.equal(item.audiencias.length,2);assert.equal(item.agenda,undefined);
  assert.throws(()=>service.saveRecord(item.id,'event',{...event,data:'2026-02-30T10:00'},'Teste',item.revision),/Revise/);
});
test('encaminhamento exige confirmação, preserva origem e cria somente um processo',()=>{
  const {service,clients,procedures}=fixture();const source=procedures.list()[0];const originalClients=clients.list();
  assert.throws(()=>service.forward(source.id,{motivo:'Teste',revision:source.revision},'Operador'),/Confirme/);
  assert.throws(()=>service.forward(source.id,{confirmed:true,motivo:'',revision:source.revision},'Operador'),/motivo/);
  const result=service.forward(source.id,{confirmed:true,motivo:'Demanda administrativa fictícia concluída',revision:source.revision},'Operador');
  const item=result.cases[0],updated=result.procedures.find(entry=>entry.id===source.id);
  assert.equal(item.clienteId,source.clienteId);assert.equal(item.etapa,'Aguardando distribuição');assert.equal(item.cnj,'');assert.equal(item.origem.procedimentoId,source.id);assert.equal(item.origem.numeroContrato,source.numeroContrato);assert.equal(item.origem.responsavel,'Operador');assert.equal(updated.judicialId,item.id);assert.equal(updated.historico.length,source.historico.length+1);assert.deepEqual(updated.movimentacoes,source.movimentacoes);assert.deepEqual(updated.pendencias,source.pendencias);assert.deepEqual(clients.list(),originalClients);
  const again=service.forward(source.id,{confirmed:true,motivo:'Clique repetido',revision:source.revision},'Operador');assert.equal(again.caseId,result.caseId);assert.equal(again.cases.length,1);assert.equal(again.procedures.find(entry=>entry.id===source.id).historico.length,updated.historico.length);
  assert.throws(()=>procedures.prepareJudicial(source.id,'Nova preparação','Teste',updated.revision),/já foi encaminhado/);
});
test('falha na gravação do encaminhamento não deixa processo ou vínculo parcial',()=>{
  const {service,clients,procedures,storage}=fixture();const source=procedures.list()[0];service.list();const before=storage.getItem(DEMO_STORAGE_KEY);
  const denied=createJudicialService(()=>clients.list(),()=>procedures.list(),()=>({getItem:storage.getItem,setItem(){throw Error();}}));
  assert.throws(()=>denied.forward(source.id,{confirmed:true,motivo:'Teste de falha',revision:source.revision},'Teste'),/Não foi possível salvar/);
  assert.equal(storage.getItem(DEMO_STORAGE_KEY),before);assert.equal(service.list().length,0);assert.equal(procedures.list()[0].judicialId,undefined);
});
test('encaminhamento rejeita origem inexistente e revisão obsoleta',()=>{
  const {service,procedures}=fixture();const source=procedures.list()[0];procedures.move(source.id,'Conferência documental','Teste',source.revision);
  assert.throws(()=>service.forward(source.id,{confirmed:true,motivo:'Teste',revision:source.revision},'Teste'),/outra janela/);
  assert.throws(()=>service.forward('ausente',{confirmed:true,motivo:'Teste',revision:'ausente'},'Teste'),/não encontrado/);
});
test('pesquisa, filtros, indicadores e vínculo acompanham o cadastro central',()=>{
  const {service,clients,values}=fixture();const first=service.save({...values(),tribunal:'Tribunal fictício A',advogado:'Equipe Alfa',cnj:demoCNJ()},'Teste')[0];service.save({...values(),tribunal:'Tribunal fictício B',advogado:'Equipe Beta'},'Teste');
  const all=service.list();const sort={key:'id',direction:1};const filters={search:'',tribunal:'',etapa:'',advogado:''};
  assert.equal(queryCases(all,clients.list(),{...filters,search:cnjMask(first.cnj)},sort).length,1);assert.equal(queryCases(all,clients.list(),{...filters,tribunal:first.tribunal,advogado:'Equipe Alfa'},sort)[0].id,first.id);
  const client=clients.list()[0];clients.save({...client,nome:'Titular judicial fictício renomeado'},'Teste',client.id);assert.equal(queryCases(all,clients.list(),{...filters,search:'judicial ficticio renomeado'},sort).length,2);assert.equal(caseStats(all).total,2);assert.equal(caseStats(all).preparacao,2);
});
test('dados corrompidos e formatos incompatíveis não são substituídos',()=>{
  const {service,data,storage,values}=fixture();service.save(values(),'Teste');const base=JSON.parse(storage.getItem(DEMO_STORAGE_KEY));base.judicial=[{id:'inválido'}];const raw=JSON.stringify(base);data.set(DEMO_STORAGE_KEY,raw);assert.throws(()=>service.list(),/inválido/);assert.equal(storage.getItem(DEMO_STORAGE_KEY),raw);
});
test('arquivar cliente não remove processos; novos cadastros exigem reativação',()=>{
  const {service,clients,values}=fixture();const item=service.save(values(),'Teste')[0];clients.changeStatus(item.clienteId,'Arquivado','Teste');
  assert.equal(service.list()[0].id,item.id);assert.throws(()=>service.save(values(),'Teste'),/Reative/);
  const archived=service.move(item.id,'Arquivado','Teste',item.revision)[0];assert.equal(archived.historico.length,2);
  clients.changeStatus(item.clienteId,'Ativo','Teste');service.save({...archived,cnj:demoCNJ()},'Teste',archived.id);
  assert.throws(()=>service.save({...values(),cnj:demoCNJ()},'Teste'),/já está cadastrado/);
});
test('editar coleções relacionadas preserva a pasta judicial e o encaminhamento',()=>{
  const {service,clients,procedures}=fixture();const source=procedures.list()[0];const result=service.forward(source.id,{confirmed:true,motivo:'Vínculo fictício de regressão',revision:source.revision},'Teste');
  const item=result.cases[0];const client=clients.list()[0];clients.save({...client,nome:'Titular fictício atualizado'},'Teste',client.id);
  const procedure=procedures.list().find(entry=>entry.id===source.id);procedures.move(procedure.id,'Concluído','Teste',procedure.revision);
  assert.deepEqual(service.list()[0],item);assert.equal(procedures.list().find(entry=>entry.id===source.id).preparacaoJudicial.status,'Encaminhado ao Judicial');
  const repeated=service.forward(source.id,{confirmed:true,motivo:'Repetição posterior',revision:source.revision},'Teste');assert.equal(repeated.cases.length,1);assert.equal(repeated.caseId,item.id);
});
