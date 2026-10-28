import {useContext,useState} from 'react';
import {Save} from 'lucide-react';
import {AppContext} from '../../../contexts/AppContext.js';
import {AuthContext} from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import ClientField from '../../clientes/components/ClientField.jsx';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import useFormState from '../../judicial/useJudicialForm.js';
import {ACTIVITY_TYPES,blankActivity,LINK_TYPES,PRIORITIES,STATUSES} from '../agendaModel.js';
import '../../../styles/agenda.css';

export default function ActivityEditor({activity,defaults={},inline=false,lockedLink=false,onClose,onSaved,onDirtyChange}){
  const context=useContext(AppContext);const {user}=useContext(AuthContext);
  const {clients=[],procedures=[],cases=[],homologations=[],saveActivity}=context;
  const [initial]=useState(()=>activity?structuredClone(activity):{...blankActivity(),responsavel:user.nome,...defaults,requestId:crypto.randomUUID()});
  const {values,errors,change,setValues,form,dirty,message,saving,submit,cancel}=useFormState(initial,onDirtyChange);
  const references={extrajudicial:procedures,judicial:cases,homologacao:homologations};
  const available=(references[values.vinculoTipo]??[]).filter(item=>!values.clienteId||item.clienteId===values.clienteId);
  const sourceLoading=values.vinculoTipo==='extrajudicial'?context.proceduresLoading:values.vinculoTipo==='judicial'?context.casesLoading:values.vinculoTipo==='homologacao'?context.homologationsLoading:false;
  const sourceError=values.vinculoTipo==='extrajudicial'?context.proceduresError:values.vinculoTipo==='judicial'?context.casesError:values.vinculoTipo==='homologacao'?context.homologationsError:'';
  const blocked=context.agendaLoading||context.clientsLoading||sourceLoading||Boolean(context.agendaError||context.clientsError||sourceError);
  const selectClient=id=>setValues(previous=>({...previous,clienteId:id,vinculoId:'',vinculoTipo:''}));
  const selectSource=id=>{const source=(references[values.vinculoTipo]??[]).find(item=>item.id===id);setValues(previous=>({...previous,vinculoId:id,clienteId:source?.clienteId??previous.clienteId}));};
  const field=(key,label,type='text',options)=><ClientField key={key} label={label} type={type} options={options} value={values[key]} error={errors[key]} required={['titulo','responsavel','inicio'].includes(key)} maxLength={key==='descricao'?5000:500} multiline={key==='descricao'||undefined} min={key==='fim'?values.inicio:undefined} onChange={event=>change(key,event.target.value)}/>;
  const content=<form className={inline?'agenda-inline-form':''} ref={form} noValidate onSubmit={event=>submit(event,()=>{saveActivity(values,user.nome,activity?.id);onSaved(activity?'Atividade atualizada.':'Atividade criada na Agenda.');})}>
    {!inline&&<div className="client-demo-notice">Agenda demonstrativa. Utilize somente informações fictícias. Os vínculos consultam o cadastro central, sem copiar dados pessoais.</div>}
    {(message||context.agendaError||context.clientsError||sourceError)&&<div className="client-alert m-5" role="alert">{message||context.agendaError||context.clientsError||sourceError}</div>}
    <fieldset className="client-form-section"><legend><span>01</span> {activity?'Editar atividade / reagendar':'Novo compromisso'}</legend><p>Informe o horário local. Término é opcional para tarefas pontuais.</p><div className="client-form-grid"><div className="client-wide">{field('titulo','Título')}</div>{field('tipo','Tipo de atividade','text',ACTIVITY_TYPES)}{field('responsavel','Responsável')}{field('inicio','Data e horário','datetime-local')}{field('fim','Término (opcional)','datetime-local')}{field('prioridade','Prioridade','text',PRIORITIES)}{field('situacao','Situação','text',STATUSES)}<div className="client-wide">{field('descricao','Descrição')}</div></div></fieldset>
    <fieldset className="client-form-section"><legend><span>02</span> Vínculos do CRM</legend><p>{lockedLink?'Atividade vinculada à pasta atual.':'Cliente e registro relacionado são opcionais para atividades internas.'}</p><div className="client-form-grid"><ClientField className="client-wide" label="Cliente vinculado" disabled={lockedLink||context.clientsLoading} value={values.clienteId} error={errors.clienteId} options={[{value:'',label:'Atividade interna · Sem cliente'},...clients.map(item=>({value:item.id,label:`${item.nome} · ${item.id}`}))]} onChange={event=>selectClient(event.target.value)}/><ClientField label="Módulo relacionado" disabled={lockedLink} value={values.vinculoTipo} options={[{value:'',label:'Sem procedimento vinculado'},...Object.entries(LINK_TYPES).map(([value,label])=>({value,label}))]} onChange={event=>setValues(previous=>({...previous,vinculoTipo:event.target.value,vinculoId:''}))}/><ClientField label="Procedimento / processo / homologação" disabled={lockedLink||!values.vinculoTipo||sourceLoading} error={errors.vinculoId} value={values.vinculoId} options={[{value:'',label:sourceLoading?'Carregando registros…':'Selecione o registro'},...available.map(item=>({value:item.id,label:`${item.id} · ${item.banco||item.tribunal||'Em preparação'}`}))]} onChange={event=>selectSource(event.target.value)}/></div></fieldset>
    <footer className="client-form-footer"><span className="text-xs text-[#737373]">* Campos obrigatórios · Salvo neste navegador</span><div className="flex gap-2"><Button variant="secondary" onClick={()=>cancel(onClose)}>Cancelar</Button><Button type="submit" icon={Save} disabled={saving||blocked}>{saving?'Salvando…':'Salvar compromisso'}</Button></div></footer>
  </form>;
  return inline?content:<FloatingWindow title={activity?'Editar compromisso':'Novo compromisso'} subtitle="Agenda · Tarefas e compromissos" onClose={onClose} dirty={dirty}>{content}</FloatingWindow>;
}
