import {createDemoStorage,DemoError} from '../../services/demoStorage.js';
import {clientService} from '../clientes/clientService.js';
import {blankActivity,validateActivity} from './agendaModel.js';
const uuid=()=>crypto.randomUUID();const now=()=>new Date().toISOString();
const event=(descricao,autor,alteracoes=[])=>({id:uuid(),data:now(),descricao,autor,alteracoes});
const timestamp=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
export function createAgendaService(getClients=()=>clientService.list(),getStorage=()=>window.localStorage){
  const storage=createDemoStorage(getStorage);
  function references(){
    const clients=getClients();const base=storage.snapshot();
    return {clients,extrajudicial:Array.isArray(base.procedures)?base.procedures:[],judicial:Array.isArray(base.judicial)?base.judicial:[],homologacao:Array.isArray(base.homologations)?base.homologations:[]};
  }
  function list(){
    const refs=references();
    return storage.collection('agenda',items=>new Set(items.map(item=>item?.id)).size===items.length&&new Set(items.map(item=>item?.requestId)).size===items.length&&items.every(item=>item&&typeof item.id==='string'&&typeof item.revision==='string'&&typeof item.requestId==='string'&&item.requestId&&timestamp(item.createdAt)&&timestamp(item.updatedAt)&&Object.keys(blankActivity()).every(key=>typeof item[key]==='string')&&!Object.keys(validateActivity(item,refs)).length&&Array.isArray(item.historico)&&item.historico.every(entry=>entry&&typeof entry.id==='string'&&timestamp(entry.data)&&typeof entry.descricao==='string'&&typeof entry.autor==='string'&&Array.isArray(entry.alteracoes)&&entry.alteracoes.every(change=>change&&Object.keys(blankActivity()).includes(change.campo)&&typeof change.antes==='string'&&typeof change.depois==='string'))&&typeof item.concluidaEm==='string'&&(!item.concluidaEm||timestamp(item.concluidaEm))&&typeof item.canceladaEm==='string'&&(!item.canceladaEm||timestamp(item.canceladaEm))),()=>[]);
  }
  function save(values,actor,id){
    const errors=validateActivity(values,references());if(Object.keys(errors).length)throw new DemoError('Revise os campos destacados.',errors);
    const items=list();const current=id?items.find(item=>item.id===id):null;
    if(id&&!current)throw new DemoError('Atividade não encontrada. Atualize a Agenda.');
    if(current&&current.revision!==values.revision)throw new DemoError('Esta atividade foi alterada em outra janela. Reabra a ficha antes de editar.');
    if(!id&&values.requestId&&items.some(item=>item.requestId===values.requestId))return items;
    const clean=Object.fromEntries(Object.keys(blankActivity()).map(key=>[key,String(values[key]??'').trim()]));
    const changes=current?Object.keys(clean).filter(key=>clean[key]!==current[key]).map(key=>({campo:key,antes:current[key],depois:clean[key]})):[];
    if(current&&!changes.length)return items;
    const schedule=changes.some(entry=>['inicio','fim'].includes(entry.campo));
    const status=current&&current.situacao!==clean.situacao?` Situação: ${current.situacao} → ${clean.situacao}.`:'';
    const description=current?`${schedule?'Atividade reagendada':'Atividade atualizada'}.${status}`:'Atividade criada na Agenda demonstrativa.';
    const activity={...current,...clean,id:current?.id??`ATV-${uuid().slice(0,8).toUpperCase()}`,requestId:current?.requestId||values.requestId||uuid(),revision:uuid(),createdAt:current?.createdAt??now(),updatedAt:now(),concluidaEm:clean.situacao==='Concluída'?current?.concluidaEm||now():'',canceladaEm:clean.situacao==='Cancelada'?current?.canceladaEm||now():'',historico:[...(current?.historico??[]),event(description,actor,changes)]};
    const result=current?items.map(item=>item.id===id?activity:item):[activity,...items];storage.save('agenda',result);return result;
  }
  function changeStatus(id,situacao,actor,revision){const current=list().find(item=>item.id===id);if(!current)throw new DemoError('Atividade não encontrada.');return save({...current,situacao,revision},actor,id);}
  function reschedule(id,inicio,fim,actor,revision){const current=list().find(item=>item.id===id);if(!current)throw new DemoError('Atividade não encontrada.');return save({...current,inicio,fim,revision},actor,id);}
  return {list,save,changeStatus,reschedule,references};
}
export const agendaService=createAgendaService();
