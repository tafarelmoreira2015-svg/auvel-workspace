import { createDemoStorage, DemoError } from '../../services/demoStorage.js';
import { clientService } from '../clientes/clientService.js';
import { procedureService } from '../extrajudicial/procedureService.js';
import { digits } from '../clientes/clientModel.js';
import { blankCase, JUDICIAL_STAGES, validateCase, validateRecord } from './judicialModel.js';
const uuid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const history = (descricao,autor) => ({id:uuid(),data:now(),descricao,autor});
const timestamp = value => typeof value==='string' && Number.isFinite(Date.parse(value));
const recordCollections = {movement:'movimentacoes',deadline:'prazos',event:'audiencias'};
const labels = {cnj:'número CNJ',tribunal:'tribunal',comarca:'comarca',vara:'vara',classe:'classe processual',assunto:'assunto',parteContraria:'parte contrária',advogado:'advogado',oab:'OAB',distribuicao:'distribuição',valorCausa:'valor da causa',etapa:'etapa',observacoes:'observações'};

export function createJudicialService(getClients=()=>clientService.list(),getProcedures=()=>procedureService.list(),getStorage=()=>window.localStorage) {
  const storage = createDemoStorage(getStorage);
  function list() {
    const clients = getClients();
    return storage.collection('judicial',items=>{
      if(new Set(items.map(item=>item?.id)).size!==items.length)return false;
      const numbered=items.filter(item=>item?.cnj).map(item=>digits(item.cnj));
      const origins=items.filter(item=>item?.origem).map(item=>item.origem.procedimentoId);
      return new Set(numbered).size===numbered.length&&new Set(origins).size===origins.length&&items.every(item=>item&&typeof item.id==='string'&&typeof item.revision==='string'
        &&Object.keys(blankCase()).every(key=>typeof item[key]==='string')&&!Object.keys(validateCase(item,clients)).length&&timestamp(item.createdAt)&&timestamp(item.updatedAt)
        &&Array.isArray(item.historico)&&item.historico.every(entry=>entry&&typeof entry.id==='string'&&typeof entry.descricao==='string'&&typeof entry.autor==='string'&&timestamp(entry.data))
        &&Object.entries(recordCollections).every(([kind,key])=>Array.isArray(item[key])&&item[key].every(entry=>entry&&typeof entry.id==='string'&&typeof entry.observacoes==='string'&&!Object.keys(validateRecord(kind,entry)).length&&timestamp(entry.createdAt)))
        &&(item.origem===null||item.origem&&typeof item.origem.procedimentoId==='string'&&item.origem.clienteId===item.clienteId&&timestamp(item.origem.data)&&typeof item.origem.motivo==='string'&&typeof item.origem.responsavel==='string'&&['banco','numeroContrato','servico'].every(key=>typeof item.origem[key]==='string')));
    },()=>[]);
  }
  function create(values,actor,origin=null,id=`JUD-${uuid().slice(0,8).toUpperCase()}`) {
    return {...values,id,revision:uuid(),createdAt:now(),updatedAt:now(),origem:origin,movimentacoes:[],prazos:[],audiencias:[],historico:[history(origin?`Processo em preparação criado a partir de ${origin.procedimentoId}. Motivo: ${origin.motivo}.`:'Processo demonstrativo cadastrado manualmente.',actor)]};
  }
  function assertRevision(current,revision) {
    if(!current)throw new DemoError('Processo não encontrado. Atualize a lista.');
    if(current.revision!==revision)throw new DemoError('O processo foi alterado em outra janela. Feche e reabra a pasta antes de continuar.');
  }
  function save(values,actor,id) {
    const clients=getClients();const errors=validateCase(values,clients);
    if(Object.keys(errors).length)throw new DemoError('Revise os campos destacados.',errors);
    const items=list();const current=id?items.find(item=>item.id===id):null;
    if(id)assertRevision(current,values.revision);
    if(current&&current.clienteId!==values.clienteId)throw new DemoError('O vínculo do cliente não pode ser alterado após o cadastro.');
    if(!id&&clients.find(client=>client.id===values.clienteId)?.status==='Arquivado')throw new DemoError('Reative o cliente antes de cadastrar um novo processo.',{clienteId:'Cliente arquivado.'});
    const clean=Object.fromEntries(Object.keys(blankCase()).map(key=>[key,String(values[key]??'').trim()]));clean.cnj=digits(clean.cnj);
    if(clean.cnj&&items.some(item=>item.id!==id&&item.cnj===clean.cnj))throw new DemoError('Este número CNJ já está cadastrado, inclusive nos arquivados.',{cnj:'Número CNJ duplicado.'});
    const changed=current?Object.keys(clean).filter(key=>current[key]!==clean[key]):[];
    if(current&&!changed.length)return items;
    const description=`Dados processuais atualizados: ${changed.map(key=>key==='etapa'?`etapa (${current.etapa} → ${clean.etapa})`:labels[key]??key).join(', ')}.`;
    const result=current?items.map(item=>item.id===id?{...current,...clean,revision:uuid(),updatedAt:now(),historico:[...current.historico,history(description,actor)]}:item):[create(clean,actor),...items];
    storage.save('judicial',result);return result;
  }
  function move(id,stage,actor,revision) {
    if(!JUDICIAL_STAGES.includes(stage))throw new DemoError('Etapa processual inválida.');
    const current=list().find(item=>item.id===id);assertRevision(current,revision);return save({...current,etapa:stage},actor,id);
  }
  function saveRecord(id,kind,values,actor,revision,recordId) {
    const errors=validateRecord(kind,values);if(Object.keys(errors).length)throw new DemoError('Revise os dados do registro.',errors);
    const items=list();const current=items.find(item=>item.id===id);assertRevision(current,revision);
    const collection=recordCollections[kind];
    if(recordId&&(!current[collection].some(item=>item.id===recordId)||kind==='movement'))throw new DemoError('Registro indisponível para edição.');
    const previous=recordId?current[collection].find(item=>item.id===recordId):null;
    const entry={id:recordId??uuid(),tipo:values.tipo,data:values.data,descricao:values.descricao.trim(),responsavel:values.responsavel.trim(),observacoes:values.observacoes?.trim()??'',proximaAcao:values.proximaAcao?.trim()??'',status:kind==='movement'?'Registrado':values.status,local:values.local?.trim()??'',createdAt:previous?.createdAt??now(),updatedAt:now()};
    const records=previous?current[collection].map(item=>item.id===recordId?entry:item):[...current[collection],entry];
    const description=`${kind==='movement'?'Movimentação':kind==='deadline'?'Prazo manual':'Audiência/compromisso'} ${previous?'atualizado':'registrado'}: ${entry.descricao}${kind!=='movement'?` (${entry.status})`:''}.`;
    const result=items.map(item=>item.id===id?{...current,[collection]:records,revision:uuid(),updatedAt:now(),historico:[...current.historico,history(description,actor)]}:item);
    storage.save('judicial',result);return result;
  }
  function forward(procedureId,{confirmed,motivo,revision},actor) {
    if(confirmed!==true)throw new DemoError('Confirme o encaminhamento antes de criar o registro judicial.');
    if(!motivo?.trim())throw new DemoError('Informe o motivo do encaminhamento.',{motivo:'Motivo obrigatório.'});
    getProcedures();list();
    let caseId;
    const next=storage.update(base=>{
      const source=base.procedures?.find(item=>item.id===procedureId);
      if(!source)throw new DemoError('Procedimento extrajudicial não encontrado.');
      const existing=base.judicial.find(item=>item.origem?.procedimentoId===procedureId);
      if(existing){caseId=existing.id;return base;}
      if(source.judicialId)throw new DemoError('Este procedimento já possui encaminhamento registrado. Atualize os dados antes de continuar.');
      if(source.revision!==revision)throw new DemoError('O procedimento foi alterado em outra janela. Reabra a ficha antes de encaminhar.');
      const client=base.clients.find(item=>item.id===source.clienteId);
      if(!client||client.status==='Arquivado')throw new DemoError('O cliente precisa existir e estar ativo para receber um novo processo.');
      const origin={procedimentoId:source.id,clienteId:client.id,data:now(),responsavel:actor,motivo:motivo.trim(),banco:source.banco,numeroContrato:source.numeroContrato,servico:source.servico};
      const created=create({...blankCase(),clienteId:client.id,assunto:source.descricao},actor,origin,`JUD-${source.id}`);caseId=created.id;
      const procedures=base.procedures.map(item=>item.id===procedureId?{...source,judicialId:created.id,encaminhamentoJudicial:{...origin,processoId:created.id},etapa:'Preparação para judicialização',encerramento:'',preparacaoJudicial:{status:'Encaminhado ao Judicial',data:origin.data,motivo:origin.motivo,responsavel:actor,clienteId:client.id},updatedAt:now(),revision:uuid(),historico:[...source.historico,history(`Encaminhado ao Judicial: ${created.id}. Motivo: ${origin.motivo}.`,actor)]}:item);
      return {...base,judicial:[created,...base.judicial],procedures};
    });
    return {cases:next.judicial,procedures:next.procedures,caseId};
  }
  return {list,save,move,saveRecord,forward};
}
export const judicialService=createJudicialService();
