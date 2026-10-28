import {useContext,useState} from 'react';
import {Check,ExternalLink,Pencil,X} from 'lucide-react';
import {AppContext} from '../../../contexts/AppContext.js';
import {AuthContext} from '../../../contexts/AuthContext.js';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import Button from '../../../components/ui/Button.jsx';
import {dateTimeLabel,isOverdue,LINK_TYPES,STATUSES} from '../agendaModel.js';

export function ActivityFacts({activity,client,reference}){
  const fields=[['Título',activity.titulo],['Tipo',activity.tipo],['Responsável',activity.responsavel],['Data e horário',dateTimeLabel(activity.inicio)],['Término',activity.fim?dateTimeLabel(activity.fim):'Atividade pontual'],['Prioridade',activity.prioridade],['Situação',activity.situacao],['Acompanhamento',isOverdue(activity,reference)?'Atrasada':activity.situacao==='Concluída'?'Concluída':activity.situacao==='Cancelada'?'Cancelada':'Dentro do horário informado'],['Cliente',client?.nome||'Atividade interna'],['Registro relacionado',activity.vinculoTipo?`${LINK_TYPES[activity.vinculoTipo]} · ${activity.vinculoId}`:'Não vinculado']];
  return <dl className="client-facts">{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
export function ActivityHistory({activity}){
  return <ol className="client-timeline">{[...activity.historico].reverse().map(entry=><li key={entry.id}><p className="text-sm font-medium break-words">{entry.descricao}</p><p className="text-xs text-[#737373] mt-2">{new Date(entry.data).toLocaleString('pt-BR')} · {entry.autor}</p>{entry.alteracoes.some(change=>['inicio','fim'].includes(change.campo))&&<p className="text-xs text-[#737373] mt-3">{entry.alteracoes.filter(change=>['inicio','fim'].includes(change.campo)).map(change=>`${change.campo==='inicio'?'Início':'Término'}: ${change.antes?dateTimeLabel(change.antes):'não informado'} → ${change.depois?dateTimeLabel(change.depois):'não informado'}`).join(' · ')}</p>}</li>)}</ol>;
}
export default function ActivityDetails({activity,onClose,onEdit,onOpenClient,onOpenRelated,onNotice}){
  const {clients=[],agendaNow,changeActivityStatus}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [tab,setTab]=useState('Detalhes');const [error,setError]=useState('');const [pending,setPending]=useState('');
  const client=clients.find(item=>item.id===activity.clienteId);
  const confirm=()=>{try{changeActivityStatus(activity.id,pending,user.nome,activity.revision);setPending('');setError('');onNotice('Situação atualizada e registrada no histórico.');}catch(err){setError(err.message);}};
  return <FloatingWindow title="Compromisso da Agenda" subtitle={activity.id} onClose={onClose}>
    <div className="agenda-profile-head"><p className="client-eyebrow">{activity.tipo.toUpperCase()}</p><h3 className="text-xl font-semibold mt-2 break-words">{activity.titulo}</h3><div className="flex gap-2 mt-4"><span className="client-badge">{activity.situacao}</span>{isOverdue(activity,agendaNow)&&<span className="agenda-badge late">Atrasada</span>}</div></div>
    <div className="client-profile-actions"><Button icon={Pencil} variant="secondary" onClick={onEdit}>Editar / Reagendar</Button>{!['Concluída','Cancelada'].includes(activity.situacao)&&<><Button variant="secondary" icon={Check} onClick={()=>setPending('Concluída')}>Concluir</Button><Button variant="ghost" icon={X} onClick={()=>setPending('Cancelada')}>Cancelar compromisso</Button></>}</div>
    <div className="agenda-status-control"><label htmlFor="activity-status">Situação</label><select id="activity-status" value={activity.situacao} onChange={event=>setPending(event.target.value)}>{STATUSES.map(value=><option key={value}>{value}</option>)}</select></div>
    {error&&<div role="alert" className="client-alert mx-6 mb-4">{error}</div>}{pending&&<div className="client-confirm"><p className="text-sm font-medium">Alterar a situação para {pending}?</p><p className="text-xs text-[#737373] mt-2">O compromisso e seu histórico serão preservados.</p><div className="flex gap-2 mt-3"><Button onClick={confirm}>Confirmar</Button><Button variant="secondary" onClick={()=>setPending('')}>Voltar</Button></div></div>}
    <nav className="client-tabs" aria-label="Detalhes da atividade">{['Detalhes','Histórico'].map(value=><button type="button" key={value} aria-current={tab===value?'page':undefined} onClick={()=>setTab(value)}>{value}</button>)}</nav>
    <div className="client-profile-content">{tab==='Histórico'?<ActivityHistory activity={activity}/>:<><ActivityFacts activity={activity} client={client} reference={agendaNow}/><section className="client-flow"><h4 className="text-sm font-semibold mb-3">Descrição</h4><p className="text-sm text-[#737373] whitespace-pre-wrap break-words">{activity.descricao||'Nenhuma descrição informada.'}</p></section><div className="flex flex-wrap gap-2 mt-5">{activity.clienteId&&<Button variant="secondary" icon={ExternalLink} onClick={()=>onOpenClient(activity.clienteId)}>Abrir cliente</Button>}{activity.vinculoTipo&&<Button variant="secondary" icon={ExternalLink} onClick={()=>onOpenRelated(activity)}>Abrir {LINK_TYPES[activity.vinculoTipo]}</Button>}</div></>}</div>
  </FloatingWindow>;
}
