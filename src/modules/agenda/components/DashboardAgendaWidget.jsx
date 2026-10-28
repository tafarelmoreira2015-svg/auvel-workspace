import {useContext} from 'react';
import {AlertCircle,ArrowUpRight,Clock} from 'lucide-react';
import {AppContext} from '../../../contexts/AppContext.js';
import Card from '../../../components/ui/Card.jsx';
import Button from '../../../components/ui/Button.jsx';
import {activityStats,dateTimeLabel,isOpen,isOverdue} from '../agendaModel.js';

export default function DashboardAgendaWidget({onOpenAgenda}){
  const {activities=[],agendaLoading,agendaError,agendaNow,reloadAgenda}=useContext(AppContext);
  const stats=activityStats(activities,agendaNow);
  const pending=activities.filter(isOpen).sort((a,b)=>Number(isOverdue(b,agendaNow))-Number(isOverdue(a,agendaNow))||a.inicio.localeCompare(b.inicio)).slice(0,4);
  return <Card className="col-span-1 flex flex-col"><div className="flex justify-between items-center mb-5"><h3 className="text-lg font-semibold text-[#171717]">Atenção Necessária</h3><span className="bg-[#B95C59]/10 text-[#B95C59] text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1"><AlertCircle size={12}/>{agendaLoading||agendaError?'—':stats.atrasadas} atrasadas</span></div>
    <div className="grid grid-cols-3 gap-2 mb-5">{[['pendentes','Pendentes'],['concluidas','Concluídas'],['atrasadas','Atrasadas']].map(([key,label])=><div key={key} className="rounded-lg border border-[#E8E7E3] px-2 py-3 bg-[#F8F7F4]/50"><p className="text-[10px] text-[#737373]">{label}</p><p className="text-lg font-semibold mt-1">{agendaLoading||agendaError?'—':stats[key]}</p></div>)}</div>
    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">{agendaLoading?<p role="status" className="text-sm text-[#737373] py-6 text-center">Carregando Agenda…</p>:agendaError?<div role="alert" className="text-sm text-[#B95C59] py-4"><p>{agendaError}</p><div className="mt-3"><Button variant="secondary" onClick={reloadAgenda}>Tentar novamente</Button></div></div>:!pending.length?<p className="text-sm text-[#737373] py-6 text-center">Nenhuma atividade pendente.</p>:pending.map(activity=><button type="button" key={activity.id} onClick={()=>onOpenAgenda?.(activity.id)} className="w-full text-left flex items-start gap-3 p-3 rounded-lg hover:bg-[#F8F7F4] transition-colors border border-transparent hover:border-[#E8E7E3]"><div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${isOverdue(activity,agendaNow)?'bg-[#B95C59]':activity.prioridade==='Alta'||activity.prioridade==='Urgente'?'bg-[#B78A48]':'bg-[#547C68]'}`}/><div className="min-w-0"><p className="text-sm font-medium text-[#171717] leading-tight mb-1 break-words">{activity.titulo}</p><div className="flex flex-wrap items-center gap-2 text-xs text-[#737373]"><span className="flex items-center gap-1"><Clock size={12}/>{dateTimeLabel(activity.inicio)}</span><span>· {activity.tipo}</span></div><p className="text-[11px] text-[#92928a] mt-1">{activity.responsavel}</p></div></button>)}</div>
    <div className="mt-4 pt-4 border-t border-[#E8E7E3]"><Button variant="ghost" fullWidth className="text-sm" onClick={()=>onOpenAgenda?.()}>Ver todas as tarefas <ArrowUpRight size={16}/></Button></div>
  </Card>;
}
