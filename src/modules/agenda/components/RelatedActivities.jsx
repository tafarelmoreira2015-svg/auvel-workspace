import {useContext,useEffect,useMemo,useState} from 'react';
import {Check,ExternalLink,Pencil,Plus} from 'lucide-react';
import {AppContext} from '../../../contexts/AppContext.js';
import {AuthContext} from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import {dateTimeLabel,isOverdue,relatedActivities} from '../agendaModel.js';
import ActivityEditor from './ActivityEditor.jsx';
import {ActivityHistory} from './ActivityDetails.jsx';

export default function RelatedActivities({clienteId,vinculoTipo='',vinculoId='',onDirtyChange,onOpenAgenda}){
  const {activities=[],agendaLoading,agendaError,reloadAgenda,agendaNow,changeActivityStatus}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [editor,setEditor]=useState(null);const [dirty,setDirty]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');
  useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false);},[dirty,onDirtyChange]);
  const related=useMemo(()=>relatedActivities(activities,{clienteId,vinculoTipo,vinculoId}),[activities,clienteId,vinculoTipo,vinculoId]);
  const open=next=>{if(!dirty||window.confirm('Descartar a atividade ainda não salva?'))setEditor(next);};
  const complete=activity=>{if(!window.confirm(`Concluir a atividade “${activity.titulo}”?`))return;try{changeActivityStatus(activity.id,'Concluída',user.nome,activity.revision);setMessage('Atividade concluída na Agenda.');setError('');}catch(err){setError(err.message);}};
  if(agendaLoading)return <p role="status" className="text-sm text-[#737373]">Carregando atividades da Agenda…</p>;
  if(agendaError)return <div className="client-alert" role="alert"><p>{agendaError}</p><div className="mt-3"><Button variant="secondary" onClick={reloadAgenda}>Tentar novamente</Button></div></div>;
  return <section><div className="flex flex-wrap justify-between items-center gap-3 mb-5"><div><h4 className="text-sm font-semibold">Atividades vinculadas</h4><p className="text-xs text-[#737373] mt-2">Os mesmos registros são exibidos automaticamente na Agenda central.</p></div><Button variant="secondary" icon={Plus} onClick={()=>open({mode:'new'})}>Nova tarefa</Button></div>
    {message&&<p role="status" className="text-sm text-[#547C68] mb-4">{message}</p>}{error&&<div className="client-alert mb-4" role="alert">{error}</div>}
    {editor&&<ActivityEditor key={editor.activity?.id??'new'} inline lockedLink activity={editor.activity} defaults={{clienteId,vinculoTipo,vinculoId,tipo:'Tarefa'}} onDirtyChange={setDirty} onClose={()=>setEditor(null)} onSaved={text=>{setMessage(text);setEditor(null);}}/>}
    {!related.length?<p className="agenda-empty">Nenhuma atividade vinculada.</p>:<div className="space-y-4">{related.map(activity=><article className="agenda-related" key={activity.id}><div className="flex gap-3 items-start justify-between"><div className="min-w-0"><p className="font-medium text-sm break-words">{activity.titulo}</p><p className="text-xs text-[#737373] mt-2">{dateTimeLabel(activity.inicio)} · {activity.responsavel}</p><div className="flex flex-wrap gap-2 mt-3"><span className="client-badge">{activity.situacao}</span>{isOverdue(activity,agendaNow)&&<span className="agenda-badge late">Atrasada</span>}</div></div><div className="flex shrink-0"><button type="button" className="client-icon" aria-label={`Editar atividade ${activity.titulo}`} onClick={()=>open({mode:'edit',activity})}><Pencil size={16}/></button>{!['Concluída','Cancelada'].includes(activity.situacao)&&<button type="button" className="client-icon" aria-label={`Concluir ${activity.titulo}`} onClick={()=>complete(activity)}><Check size={18}/></button>}</div></div>{activity.descricao&&<p className="text-sm text-[#737373] mt-4 whitespace-pre-wrap break-words">{activity.descricao}</p>}<details className="agenda-history"><summary>Histórico da atividade</summary><div className="mt-5"><ActivityHistory activity={activity}/></div></details>{onOpenAgenda&&<div className="mt-4"><Button variant="ghost" icon={ExternalLink} onClick={()=>onOpenAgenda(activity.id)}>Ver na Agenda</Button></div>}</article>)}</div>}
  </section>;
}
