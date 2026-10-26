import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClientService, STORAGE_KEY } from '../src/modules/clientes/clientService.js';
import { createDemoClients } from '../src/data/demoClients.js';
import { cepMask, clientEvolution, documentMask, emptyClient, parseMoney, phoneMask, queryClients, validDocument, validateClient } from '../src/modules/clientes/clientModel.js';

function fixture() {
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key,value) => data.set(key,value) };
  const service = createClientService(() => storage);
  return { data, storage, service };
}
const sample = () => ({ ...emptyClient(), nome:'Titular fictício de teste', documento:'52998224725', telefone:'11900000000', banco:'Banco Fictício Teste', responsavel:'Equipe Teste' });

test('máscaras e dígitos verificadores de CPF/CNPJ', () => {
  assert.equal(documentMask('52998224725'),'529.982.247-25');
  assert.equal(documentMask('11222333000181'),'11.222.333/0001-81');
  assert.equal(phoneMask('11900000000'),'(11) 90000-0000');
  assert.equal(cepMask('01001000'),'01001-000');
  assert.equal(parseMoney('R$ 1.234,56'),'1234.56');
  assert.ok(validDocument('529.982.247-25'));
  assert.ok(validDocument('11.222.333/0001-81'));
  for (const value of ['11111111111','00000000000000','52998224726','11222333000180','123']) assert.equal(validDocument(value),false);
});
test('validação obrigatória e de datas, valores, parcelas e seguros', () => {
  assert.deepEqual(validateClient(sample()),{});
  const errors = validateClient({ ...sample(), nascimento:'2026-02-30', dataContrato:'2999-01-01', telefone:'123',cep:'123', email:'invalido', valorContrato:'-1', parcelas:'2',parcelasAtraso:'3', seguros:[{nome:'',valor:''}] });
  for (const key of ['nascimento','dataContrato','telefone','cep','email','valorContrato','parcelasAtraso','seguros']) assert.ok(errors[key],key);
});
test('dados iniciais são fictícios, válidos e não são duplicados ao recarregar', () => {
  const { service, storage } = fixture();
  assert.equal(service.list().length,20);
  assert.equal(service.list().length,20);
  assert.equal(createClientService(() => storage).list().length,20);
  assert.equal(new Set(createDemoClients().map(c => c.documento)).size,20);
  assert.ok(service.list().every(c => validDocument(c.documento)));
});
test('criar, editar, reabrir armazenamento e impedir duplicação inclusive arquivada', () => {
  const { service, storage } = fixture();
  let clients=service.save(sample(),'Teste');
  let client=clients.find(c=>c.nome===sample().nome);
  assert.equal(clients.length,21);
  assert.equal(client.historico.length,1);
  assert.throws(()=>service.save({...sample(),documento:'529.982.247-25'},'Teste'),/já está cadastrado/);
  clients=service.save({...client,contratante:'Outro titular fictício',seguros:[{id:'s1',nome:'Seguro fictício',valor:'25.50'}]},'Teste',client.id);
  client=clients.find(c=>c.id===client.id);
  assert.equal(client.historico.length,2);
  assert.equal(client.seguros.length,1);
  assert.equal(createClientService(()=>storage).list().find(c=>c.id===client.id).contratante,'Outro titular fictício');
  clients=service.changeStatus(client.id,'Arquivado','Teste');
  assert.equal(clients.find(c=>c.id===client.id).historico.length,3);
  assert.equal(clients.find(c=>c.id===client.id).seguros.length,1);
  assert.throws(()=>service.save(sample(),'Teste'),/já está cadastrado/);
  clients=service.changeStatus(client.id,'Ativo','Teste');
  assert.equal(clients.find(c=>c.id===client.id).status,'Ativo');
  assert.equal(clients.find(c=>c.id===client.id).historico.length,4);
});
test('fluxo administrativo permite somente transições válidas e preserva histórico', () => {
  const {service}=fixture();
  const client=service.save(sample(),'Teste')[0];
  assert.throws(()=>service.advance(client.id,'Processual','Teste'),/indisponível/);
  for (const stage of ['Extrajudicial','Encaminhado ao processual','Processual','Homologação','Finalizado']) service.advance(client.id,stage,'Teste');
  const updated=service.list().find(c=>c.id===client.id);
  assert.equal(updated.etapa,'Finalizado');
  assert.equal(updated.historico.length,6);
  assert.equal(updated.processos,undefined);
  service.changeStatus(client.id,'Arquivado','Teste');
  assert.throws(()=>service.advance(client.id,'Extrajudicial','Teste'),/indisponível/);
});
test('filtros combinados, busca sem acento, ordenação e paginação', () => {
  const clients=createDemoClients();
  const filters={search:'',banco:'',responsavel:'',documento:'',id:'',status:''};
  const sort={key:'nome',direction:1};
  let result=queryClients(clients,filters,sort,2,5);
  assert.equal(result.rows.length,5); assert.equal(result.rows[0].id,'CLI-0006'); assert.equal(result.pages,4);
  assert.equal(queryClients(clients,{...filters,search:'demonstracao 01'},sort,1,10).total,1);
  const target=clients[0];
  result=queryClients(clients,{...filters,banco:target.banco,responsavel:target.responsavel,documento:target.documento,id:target.id,status:target.status},sort,1,10);
  assert.equal(result.total,1);
  assert.equal(queryClients(clients,{...filters,search:'inexistente'},sort,1,10).total,0);
  assert.equal(queryClients(clients,filters,{key:'nome',direction:-1},1,5).rows[0].id,'CLI-0020');
  assert.equal(queryClients(clients,{...filters,status:'Arquivado'},sort,10,10).page,1);
});
test('dados corrompidos e armazenamento bloqueado não são sobrescritos', () => {
  const {service,data,storage}=fixture();
  data.set(STORAGE_KEY,'{invalido');
  assert.throws(()=>service.list(),/inválido/);
  assert.equal(data.get(STORAGE_KEY),'{invalido');
  const denied=createClientService(()=>({getItem(){throw Error();},setItem(){throw Error();}}));
  assert.throws(()=>denied.list(),/bloqueado/);
  data.clear(); service.list();
  const previous=storage.getItem(STORAGE_KEY);
  const full=createClientService(()=>({getItem:storage.getItem,setItem(){throw Error();}}));
  assert.throws(()=>full.save(sample(),'Teste'),/Não foi possível salvar/);
  assert.equal(storage.getItem(STORAGE_KEY),previous);
});
test('edição obsoleta não sobrescreve alteração concorrente e lista vazia não recria sementes', () => {
  const {service,data}=fixture();
  const original=service.save(sample(),'Teste')[0];
  service.advance(original.id,'Extrajudicial','Teste');
  // A versão antiga é explicitamente diferente para evitar coincidência de milissegundos no teste.
  assert.throws(()=>service.save({...original,updatedAt:'2000-01-01T00:00:00Z',nome:'Obsoleto'},'Teste',original.id),/outra janela/);
  data.set(STORAGE_KEY,JSON.stringify({version:1,clients:[]}));
  assert.equal(service.list().length,0);
});
test('evolução do Dashboard reflete novos cadastros sem retirar os arquivados', () => {
  const initial=createDemoClients();
  const now=new Date(2026,9,26);
  let series=clientEvolution(initial,now);
  assert.equal(series.length,6);
  assert.equal(series.at(-1).clientes,20);
  series=clientEvolution([...initial,{...initial[0],id:'novo',createdAt:'2026-10-26T12:00:00Z'}],now);
  assert.equal(series.at(-1).clientes,21);
  assert.equal(series.at(-2).clientes,20);
});
test('esquema incompatível ou cadastros malformados são recusados sem perda de dados', () => {
  const {service,data}=fixture();
  for(const payload of [{version:2,clients:[]},{version:1,clients:[{id:'sem-campos'}]}]) {
    const raw=JSON.stringify(payload); data.set(STORAGE_KEY,raw);
    assert.throws(()=>service.list(),/inválido ou incompatível/);
    assert.equal(data.get(STORAGE_KEY),raw);
  }
});
