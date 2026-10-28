import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClientService} from '../src/modules/clientes/clientService.js';
import {createHomologationService} from '../src/modules/homologacao/homologationService.js';
import {blankHomologation,chronological,debtReference,discountSummary,fromCents,homologationStats,proposalStatus,queryHomologations,STAGES,toCents} from '../src/modules/homologacao/homologationModel.js';
import {DEMO_STORAGE_KEY} from '../src/services/demoStorage.js';
import {today} from '../src/modules/clientes/clientModel.js';

function fixture(){
  const data=new Map();const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const clients=createClientService(()=>storage);const service=createHomologationService(()=>clients.list(),()=>storage);
  const values=()=>({...blankHomologation(),clienteId:clients.list()[0].id,banco:'Banco fictício de teste',numeroContrato:'TESTE-001',responsavel:'Equipe fictícia',abertura:'2026-01-01',requestId:crypto.randomUUID()});
  return {data,storage,clients,service,values};
}
const contact=()=>({data:today(),banco:'Banco fictício de teste',atendente:'Atendente fictício',canal:'Telefone',protocolo:'DEMO-PROT-001',descricao:'Contato demonstrativo',propostaRecebida:'8000.00',contrapropostaEnviada:'7500.00',responsavel:'Equipe fictícia',proximaAcao:'Aguardar retorno fictício',retorno:''});
const proposal=()=>({data:today(),valor:'8000.00',origem:'Banco',condicoes:'À vista (demonstração)',validade:'2026-12-31',status:'Recebida',observacoes:'Proposta fictícia'});
function accepted(f){let item=f.service.save({...f.values(),valorOriginal:'20000.00',saldoAtualizado:'20000.00',saldoConfirmado:true},'Teste')[0];item=f.service.addProposal(item.id,{...proposal(),status:'Aceita'},'Teste',item.revision)[0];return item;}
const agreement=item=>({propostaId:item.propostas[0].id,valor:'8000.00',formaPagamento:'Transferência fictícia',parcelas:'1',vencimento:'2026-12-31',statusPagamento:'Pendente',dataPagamento:'',evidenciaPagamento:'',dataQuitacao:'',evidenciaQuitacao:'',observacoes:'Acordo demonstrativo',confirmado:true,pagamentoConfirmado:false,quitacaoConfirmada:false});

test('desconto de 20.000 para 8.000: 12.000 e 60%, em centavos exatos',()=>{
  const result=discountSummary({...blankHomologation(),saldoAtualizado:'20000.00',saldoConfirmado:true,valorNegociado:'8000.00'});assert.equal(result.amount,'12000.00');assert.equal(result.percentage,60);assert.equal(result.agreed,false);
  assert.equal(discountSummary({...blankHomologation(),valorOriginal:'0.30',valorNegociado:'0.20'}).amount,'0.10');assert.equal(toCents('0.01'),1);assert.equal(fromCents(123456),'1234.56');assert.equal(fromCents(-123),'-1.23');
});
test('referência só utiliza saldo atualizado confirmado, sem preencher valores ausentes',()=>{
  const record={...blankHomologation(),valorOriginal:'30000.00',saldoAtualizado:'20000.00',valorNegociado:'8000.00'};
  assert.equal(debtReference(record).valor,'30000.00');assert.equal(discountSummary(record).amount,'22000.00');
  assert.equal(debtReference({...record,saldoConfirmado:true}).valor,'20000.00');
  assert.equal(discountSummary({...record,valorOriginal:''}).available,false);assert.equal(discountSummary({...record,valorNegociado:''}).available,false);assert.equal(toCents(''),null);assert.equal(debtReference(blankHomologation()),null);
});
test('zero, valores acima da referência, limites e arredondamento são seguros',()=>{
  assert.equal(discountSummary({...blankHomologation(),valorOriginal:'0.00',valorNegociado:'1.00'}).available,false);
  assert.equal(discountSummary({...blankHomologation(),valorOriginal:'100.00',valorNegociado:'0.00'}).percentage,100);
  const above=discountSummary({...blankHomologation(),valorOriginal:'100.00',valorNegociado:'120.00'});assert.equal(above.amount,'-20.00');assert.equal(above.percentage,-20);assert.equal(above.aboveReference,true);
  assert.equal(discountSummary({...blankHomologation(),valorOriginal:'3.00',valorNegociado:'2.00'}).percentage,33.33);
  assert.equal(toCents('99999999999.99'),9999999999999);
  for(const value of ['-1','NaN','Infinity','1e3','1,00','1.001','100000000000.00'])assert.equal(toCents(value),null,value);
});
test('coleção começa vazia e preserva dados anteriores na mesma base',()=>{
  const {service,clients,data,storage}=fixture();const before=clients.list();const base=JSON.parse(storage.getItem(DEMO_STORAGE_KEY));base.procedures=[];base.judicial=[];storage.setItem(DEMO_STORAGE_KEY,JSON.stringify(base));
  assert.deepEqual(service.list(),[]);assert.equal(data.size,1);assert.deepEqual(clients.list(),before);assert.deepEqual(JSON.parse(storage.getItem(DEMO_STORAGE_KEY)).judicial,[]);
});
test('cadastro, edição, persistência, contratos diferentes e idempotência da criação',()=>{
  const {service,clients,storage,values}=fixture();const input=values();let item=service.save(input,'Teste')[0];assert.equal(item.valorOriginal,'');assert.equal(item.acordo,null);
  assert.equal(service.save(input,'Teste').length,1);assert.throws(()=>service.save({...input,requestId:crypto.randomUUID()},'Teste'),/Já existe/);
  let records=service.save({...item,observacoes:'Atualização fictícia'},'Teste',item.id);item=records[0];assert.equal(item.historico.length,2);
  records=service.save({...values(),numeroContrato:'TESTE-002'},'Teste');assert.equal(records.length,2);assert.equal(clients.list().length,20);
  assert.equal(createHomologationService(()=>clients.list(),()=>storage).list().length,2);
  assert.throws(()=>service.save({...item,clienteId:clients.list()[1].id},'Teste',item.id),/não pode ser substituído/);
});
test('datas, campos, finanças e referências inválidas são recusados',()=>{
  const {service,values}=fixture();for(const change of [{clienteId:'ausente'},{banco:''},{responsavel:''},{abertura:'2999-01-01'},{valorOriginal:'-1'},{valorNegociado:'NaN'},{saldoConfirmado:true,saldoAtualizado:''},{validadeProposta:'2026-02-30'}])assert.throws(()=>service.save({...values(),...change},'Teste'),/Revise/);
});
test('todas as etapas geram histórico e nenhuma etapa comprova quitação',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];for(const stage of STAGES.slice(1))item=service.move(item.id,stage,'Teste',item.revision)[0];assert.equal(item.historico.length,STAGES.length);assert.equal(item.acordo,null);assert.equal(item.etapa,'Cancelado');assert.equal(homologationStats([{...item,etapa:'Acordo aceito'}]).aceitos,1);
});
test('contatos são cumulativos, criam propostas e contrapropostas independentes',()=>{
  const {service,values}=fixture();let item=service.save(values(),'Teste')[0];item=service.addContact(item.id,contact(),'Autor inclusão',item.revision)[0];
  assert.equal(item.negociacoes.length,1);assert.equal(item.propostas.length,2);assert.equal(item.negociacoes[0].autor,'Autor inclusão');assert.ok(item.negociacoes[0].createdAt);assert.equal(item.propostas[0].contactId,item.negociacoes[0].id);assert.equal(item.proximaAcao,contact().proximaAcao);
  item=service.addContact(item.id,{...contact(),data:'2026-01-10',propostaRecebida:'',contrapropostaEnviada:''},'Outro autor',item.revision)[0];assert.equal(item.negociacoes.length,2);assert.equal(item.propostas.length,2);assert.equal(chronological(item.negociacoes)[0].data,today());
  assert.throws(()=>service.addContact(item.id,{...contact(),data:'2025-01-01'},'Teste',item.revision),/anterior/);
});
test('propostas recusadas ou expiradas permanecem consultáveis, sem desconto acordado',()=>{
  const {service,values}=fixture();let item=service.save({...values(),valorOriginal:'20000.00'},'Teste')[0];item=service.addProposal(item.id,proposal(),'Teste',item.revision)[0];const id=item.propostas[0].id;
  item=service.changeProposal(item.id,id,'Recusada','Teste',item.revision)[0];assert.equal(item.propostas.length,1);assert.equal(item.propostas[0].status,'Recusada');
  item=service.addProposal(item.id,{...proposal(),data:'2026-01-01',validade:'2026-01-10'},'Teste',item.revision)[0];assert.equal(proposalStatus(item.propostas[1]),'Expirada');
  assert.throws(()=>service.changeProposal(item.id,item.propostas[1].id,'Aceita','Teste',item.revision),/expirou/);
  item=service.changeProposal(item.id,id,'Aceita','Teste',item.revision)[0];assert.equal(item.etapa,'Acordo aceito');assert.equal(item.acordo,null);assert.equal(discountSummary(item).agreed,false);assert.equal(discountSummary(item).amount,'12000.00');
});
test('aceite não comprova pagamento e acordo exige confirmação explícita',()=>{
  const f=fixture();let item=accepted(f);assert.equal(item.acordo,null);assert.equal(discountSummary(item).agreed,false);
  assert.throws(()=>f.service.saveAgreement(item.id,{...agreement(item),confirmado:false},'Teste',item.revision),/confirmações/);
  item=f.service.saveAgreement(item.id,agreement(item),'Teste',item.revision)[0];assert.equal(item.acordo.statusPagamento,'Pendente');assert.equal(item.acordo.pagamentoConfirmado,false);assert.equal(item.acordo.quitacaoConfirmada,false);assert.equal(discountSummary(item).agreed,true);
  assert.throws(()=>f.service.changeProposal(item.id,item.propostas[0].id,'Recusada','Teste',item.revision),/sustenta um acordo/);
});
test('referência do acordo é preservada após edição do saldo atualizado',()=>{
  const f=fixture();let item=accepted(f);item=f.service.saveAgreement(item.id,agreement(item),'Teste',item.revision)[0];item=f.service.save({...item,saldoAtualizado:'40000.00'},'Teste',item.id)[0];const result=discountSummary(item);assert.equal(result.reference.valor,'20000.00');assert.equal(result.amount,'12000.00');assert.equal(result.percentage,60);
});
test('pagamento e quitação exigem evidência, data e confirmação, sem inventar comprovantes',()=>{
  const f=fixture();let item=accepted(f);const input=agreement(item);
  assert.throws(()=>f.service.saveAgreement(item.id,{...input,statusPagamento:'Pago comprovado'},'Teste',item.revision),/confirmações/);
  const paid={...input,statusPagamento:'Pago comprovado',pagamentoConfirmado:true,dataPagamento:today(),evidenciaPagamento:'Referência fictícia de evidência verificada'};
  item=f.service.saveAgreement(item.id,paid,'Teste',item.revision)[0];assert.equal(item.acordo.quitacaoConfirmada,false);assert.equal(item.acordo.dataQuitacao,'');
  assert.throws(()=>f.service.saveAgreement(item.id,{...paid,statusPagamento:'Quitado comprovado'},'Teste',item.revision),/confirmações/);
  item=f.service.saveAgreement(item.id,{...paid,statusPagamento:'Quitado comprovado',quitacaoConfirmada:true,dataQuitacao:today(),evidenciaQuitacao:'Referência fictícia de quitação conferida'},'Teste',item.revision)[0];assert.equal(item.acordo.quitacaoConfirmada,true);assert.equal(item.historicoAcordo.length,1);assert.equal(item.historicoAcordo[0].statusPagamento,'Pago comprovado');assert.equal(item.arquivos,undefined);
  assert.throws(()=>f.service.saveAgreement(item.id,{...item.acordo,parcelas:'2'},'Teste',item.revision),/termos/);
});
test('contratos diferentes do mesmo cliente, filtros, indicadores e integração por ID',()=>{
  const {service,clients,values}=fixture();let item=service.save(values(),'Teste')[0];service.save({...values(),numeroContrato:'TESTE-002',banco:'Outra instituição fictícia'},'Teste');item=service.move(item.id,'Aguardando retorno','Teste',item.revision).find(entry=>entry.id===item.id);
  const client=clients.list()[0];clients.save({...client,nome:'Titular fictício homologação'},'Teste',client.id);
  const all=service.list();const filters={search:'',banco:'',etapa:'',responsavel:''};const sort={key:'banco',direction:1};assert.equal(queryHomologations(all,clients.list(),{...filters,search:'homologacao'},sort).length,2);assert.equal(queryHomologations(all,clients.list(),{...filters,banco:item.banco,etapa:'Aguardando retorno',responsavel:item.responsavel},sort)[0].id,item.id);assert.equal(queryHomologations(all,clients.list(),{...filters,search:'TESTE-002'},sort).length,1);
  const stats=homologationStats(all);assert.equal(stats.total,2);assert.equal(stats.aguardando,1);assert.equal(stats.negociacao,2);
});
test('edição obsoleta, falta de espaço e dados inválidos não sobrescrevem a base',()=>{
  const {service,clients,data,storage,values}=fixture();const item=service.save(values(),'Teste')[0];service.move(item.id,'Contato com banco','Teste',item.revision);assert.throws(()=>service.save({...item,observacoes:'Obsoleto'},'Teste',item.id),/outra janela/);
  const before=storage.getItem(DEMO_STORAGE_KEY);const denied=createHomologationService(()=>clients.list(),()=>({getItem:storage.getItem,setItem(){throw Error();}}));const latest=service.list()[0];assert.throws(()=>denied.move(latest.id,'Aguardando retorno','Teste',latest.revision),/Não foi possível salvar/);assert.equal(storage.getItem(DEMO_STORAGE_KEY),before);
  const base=JSON.parse(before);base.homologations=[{id:'inválido'}];const raw=JSON.stringify(base);data.set(DEMO_STORAGE_KEY,raw);assert.throws(()=>service.list(),/inválido/);assert.equal(storage.getItem(DEMO_STORAGE_KEY),raw);
});
test('arquivar cliente mantém negociações; coleções vazias não recriam registros',()=>{
  const {service,clients,data,storage,values}=fixture();const item=service.save(values(),'Teste')[0];clients.changeStatus(item.clienteId,'Arquivado','Teste');assert.equal(service.list().length,1);assert.throws(()=>service.save({...values(),numeroContrato:'OUTRO'},'Teste'),/Reative/);
  const base=JSON.parse(storage.getItem(DEMO_STORAGE_KEY));base.homologations=[];data.set(DEMO_STORAGE_KEY,JSON.stringify(base));assert.equal(service.list().length,0);
});
