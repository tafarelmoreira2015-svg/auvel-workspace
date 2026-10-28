import {useEffect,useMemo,useRef} from 'react';
import {calendarDays,dateKey,hourForDay,isOverdue,occursOnDay} from '../agendaModel.js';
const weekdays=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
function EventButton({activity,day,onOpen,reference}){
  return <button type="button" title={`${activity.titulo} · ${activity.inicio.slice(11)}${activity.fim?`–${activity.fim.slice(11)}`:''}`} aria-label={`Abrir ${activity.titulo}, ${activity.inicio.slice(11)}`} className={`agenda-event ${isOverdue(activity,reference)?'late':''} ${activity.situacao==='Cancelada'?'cancelled':''} ${activity.situacao==='Concluída'?'done':''}`} onClick={()=>onOpen(activity.id)}><span>{activity.inicio.slice(0,10)<day?'Em andamento':activity.inicio.slice(11)}{activity.fim&&activity.fim.slice(0,10)===day?`–${activity.fim.slice(11)}`:''}</span><strong>{activity.titulo}</strong></button>;
}
export default function AgendaCalendar({items,day,view,onOpen,onCreate,onSelectDay,reference}){
  const days=useMemo(()=>calendarDays(day,view),[day,view]);
  const timeline=useRef(null);
  useEffect(()=>{if(view!=='month'&&timeline.current)timeline.current.scrollTop=8*72;},[view,day]);
  const byDay=useMemo(()=>new Map(days.map(value=>[value,items.filter(item=>occursOnDay(item,value))])),[days,items]);
  const today=dateKey(new Date());
  if(view==='month')return <div className="agenda-calendar-scroll custom-scrollbar" role="region" aria-label="Calendário mensal" tabIndex={0}><div className="agenda-month"><div className="agenda-weekday-row">{weekdays.map(value=><span key={value}>{value}</span>)}</div><div className="agenda-month-grid">{days.map(value=>{
    const events=byDay.get(value);return <section className={`agenda-day ${value.slice(0,7)!==day.slice(0,7)?'outside':''} ${value===today?'today':''}`} key={value} aria-label={value}><div className="agenda-day-header"><button type="button" aria-label={`Ver dia ${value}`} onClick={()=>onSelectDay(value)}>{Number(value.slice(8))}</button><button type="button" className="agenda-add" aria-label={`Novo compromisso em ${value}`} onClick={()=>onCreate(`${value}T09:00`)}>+</button></div><div className="space-y-1">{events.slice(0,3).map(activity=><EventButton key={activity.id} activity={activity} day={value} onOpen={onOpen} reference={reference}/>)}</div>{events.length>3&&<button type="button" className="agenda-more" onClick={()=>onSelectDay(value)}>Ver mais {events.length-3}</button>}</section>;
  })}</div></div></div>;
  return <div className="agenda-calendar-scroll custom-scrollbar" role="region" aria-label={view==='week'?'Calendário semanal':'Calendário diário'} tabIndex={0}><div ref={timeline} className={`agenda-time-calendar ${view==='day'?'single-day':''}`}><div className="agenda-time-heading" style={{gridTemplateColumns:`64px repeat(${days.length},minmax(0,1fr))`}}><span>Horário</span>{days.map(value=><button type="button" key={value} className={value===today?'today':''} onClick={()=>onSelectDay(value)}>{new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'})}</button>)}</div>{Array.from({length:24},(_,hour)=><div className="agenda-hour-row" key={hour} style={{gridTemplateColumns:`64px repeat(${days.length},minmax(0,1fr))`}}><span className="agenda-hour-label">{String(hour).padStart(2,'0')}:00</span>{days.map(value=>{
    const events=byDay.get(value).filter(item=>hourForDay(item,value)===hour);
    return <div className="agenda-hour-cell" key={value}><button type="button" className="agenda-slot" aria-label={`Novo compromisso em ${value} às ${hour}:00`} onClick={()=>onCreate(`${value}T${String(hour).padStart(2,'0')}:00`)}>+</button>{events.map(activity=><EventButton key={activity.id} activity={activity} day={value} onOpen={onOpen} reference={reference}/>)}</div>;
  })}</div>)}</div></div>;
}
