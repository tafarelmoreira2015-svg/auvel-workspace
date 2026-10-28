import {normalizeText} from '../clientes/clientModel.js';
import {validDate} from '../extrajudicial/procedureModel.js';

export const ACTIVITY_TYPES=['Tarefa','Reunião','Compromisso','Audiência','Retorno','Diligência'];
export const PRIORITIES=['Baixa','Normal','Alta','Urgente'];
export const STATUSES=['Pendente','Em andamento','Concluída','Cancelada'];
export const LINK_TYPES={extrajudicial:'Extrajudicial',judicial:'Judicial',homologacao:'Homologação'};
export const dateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export function localDateTime(date=new Date()){return `${dateKey(date)}T${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;}
export function validDateTime(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value)||!validDate(value.slice(0,10)))return false;
  return localDateTime(new Date(value))===value;
}
export const blankActivity=()=>({titulo:'',descricao:'',tipo:'Tarefa',responsavel:'',inicio:'',fim:'',prioridade:'Normal',situacao:'Pendente',clienteId:'',vinculoTipo:'',vinculoId:''});
export const isOpen=activity=>['Pendente','Em andamento'].includes(activity.situacao);
export const isOverdue=(activity,reference=localDateTime())=>isOpen(activity)&&(activity.fim||activity.inicio)<reference;
export function activityStats(activities,reference=localDateTime()){
  return {pendentes:activities.filter(isOpen).length,concluidas:activities.filter(item=>item.situacao==='Concluída').length,atrasadas:activities.filter(item=>isOverdue(item,reference)).length};
}
export function validateActivity(value,references){
  const errors={};
  if(!value.titulo?.trim())errors.titulo='Informe o título da atividade.';
  if(!value.responsavel?.trim())errors.responsavel='Informe o responsável.';
  if(!ACTIVITY_TYPES.includes(value.tipo))errors.tipo='Selecione um tipo válido.';
  if(!PRIORITIES.includes(value.prioridade))errors.prioridade='Selecione uma prioridade válida.';
  if(!STATUSES.includes(value.situacao))errors.situacao='Selecione uma situação válida.';
  if(!validDateTime(value.inicio))errors.inicio='Informe data e horário válidos.';
  if(value.fim&&(!validDateTime(value.fim)||value.fim<=value.inicio))errors.fim='O término deve ser posterior ao início.';
  if(value.clienteId&&!references.clients.some(item=>item.id===value.clienteId))errors.clienteId='O cliente selecionado não está disponível.';
  if(value.vinculoTipo||value.vinculoId){
    const related=references[value.vinculoTipo]?.find(item=>item?.id===value.vinculoId);
    if(!LINK_TYPES[value.vinculoTipo]||!related)errors.vinculoId='Selecione um registro existente do módulo informado.';
    else if(related.clienteId!==value.clienteId)errors.clienteId='O cliente deve corresponder ao cadastro vinculado.';
  }
  return errors;
}
export function addDays(day,amount){const date=new Date(`${day}T12:00:00`);date.setDate(date.getDate()+amount);return dateKey(date);}
export function startOfWeek(day){const date=new Date(`${day}T12:00:00`);return addDays(day,-((date.getDay()+6)%7));}
export function shiftPeriod(day,view,amount){
  if(view==='month'){const date=new Date(`${day}T12:00:00`);date.setDate(1);date.setMonth(date.getMonth()+amount);return dateKey(date);}
  return addDays(day,amount*(view==='week'?7:1));
}
export function calendarDays(day,view){
  const first=view==='month'?startOfWeek(day.slice(0,7)+'-01'):view==='week'?startOfWeek(day):day;
  return Array.from({length:view==='month'?42:view==='week'?7:1},(_,index)=>addDays(first,index));
}
export function occursOnDay(activity,day){
  const start=day+'T00:00',end=addDays(day,1)+'T00:00';
  return activity.fim?activity.inicio<end&&activity.fim>start:activity.inicio>=start&&activity.inicio<end;
}
export function hourForDay(activity,day){return activity.inicio.slice(0,10)<day?0:Number(activity.inicio.slice(11,13));}
export const dateTimeLabel=value=>value?new Date(value).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'Não informado';
export function queryActivities(activities,references,filters,sort,reference=localDateTime()){
  const clients=new Map(references.clients.map(item=>[item.id,item.nome]));const search=normalizeText(filters.search).trim();
  return activities.map(item=>({...item,clienteNome:clients.get(item.clienteId)||''})).filter(item=>(!search||[item.titulo,item.descricao,item.clienteNome,item.responsavel,item.vinculoId,item.tipo].some(value=>normalizeText(value).includes(search)))&&(!filters.responsavel||item.responsavel===filters.responsavel)&&(!filters.situacao||item.situacao===filters.situacao)&&(!filters.tipo||item.tipo===filters.tipo)&&(!filters.prioridade||item.prioridade===filters.prioridade)&&(!filters.modulo||item.vinculoTipo===filters.modulo)&&(!filters.de||occursOnOrAfter(item,filters.de))&&(!filters.ate||item.inicio.slice(0,10)<=filters.ate)&&(!filters.atrasadas||isOverdue(item,reference))).sort((a,b)=>String(a[sort.key]??'').localeCompare(String(b[sort.key]??''),'pt-BR',{numeric:true})*sort.direction);
}
function occursOnOrAfter(item,day){return item.fim?item.fim>day+'T00:00':item.inicio>=day+'T00:00';}
export function relatedActivities(activities,{clienteId,vinculoTipo='',vinculoId=''}){
  return activities.filter(item=>vinculoTipo?item.vinculoTipo===vinculoTipo&&item.vinculoId===vinculoId:item.clienteId===clienteId).sort((a,b)=>a.inicio.localeCompare(b.inicio));
}
