import RelatedActivities from '../../agenda/components/RelatedActivities.jsx';
import { useContext, useEffect, useState } from 'react';
import { ExternalLink, Pencil, Plus } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import { cnjMask, JUDICIAL_STAGES } from '../judicialModel.js';
import { today } from '../../clientes/clientModel.js';
import CaseRecordForm from './CaseRecordForm.jsx';
import { CaseFacts, CaseOrigin, CaseSchedule, CaseTimeline } from './CaseSections.jsx';

const tabs=['Visão geral','Dados processuais','Movimentações','Prazos','Audiências','Histórico interno','Cliente vinculado','Histórico extrajudicial','Agenda'];
export default function CaseDetails({judicialCase,onClose,onEdit,onOpenClient,onOpenProcedure,onNotice,onOpenAgenda,onUnsavedChange}) {
  const {clients,procedures=[],proceduresLoading,proceduresError,reloadProcedures,moveCase}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [tab,setTab]=useState('Visão geral');const [recordForm,setRecordForm]=useState(null);const [dirty,setDirty]=useState(false);const [error,setError]=useState('');
  const [referenceDate,setReferenceDate]=useState(today);
  useEffect(()=>{const timer=setInterval(()=>setReferenceDate(today()),60000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{onUnsavedChange?.(dirty);return()=>onUnsavedChange?.(false);},[dirty,onUnsavedChange]);
  const client=clients.find(item=>item.id===judicialCase.clienteId);const source=procedures.find(item=>item.id===judicialCase.origem?.procedimentoId);
  const canLeave=()=>!dirty||window.confirm('Descartar o registro judicial ainda não salvo?');
  const changeTab=value=>{if(canLeave()){setRecordForm(null);setTab(value);setError('');}};
  const startRecord=(kind,record)=>{if(canLeave())setRecordForm({kind,record});};
  const stage=event=>{try{moveCase(judicialCase.id,event.target.value,user.nome,judicialCase.revision);setError('');onNotice('Etapa processual atualizada e registrada no histórico.');}catch(err){setError(err.message);}};
  const kind=tab==='Movimentações'?'movement':tab==='Prazos'?'deadline':tab==='Audiências'?'event':null;
  return <FloatingWindow title="Pasta do processo" subtitle={`${judicialCase.id} · Judicial demonstrativo`} onClose={onClose} dirty={dirty}>
    <div className="jud-profile-head"><p className="client-eyebrow">CLIENTE VINCULADO</p><h3 className="text-xl font-semibold mt-2 break-words">{client?.nome??'Cliente indisponível'}</h3><p className="text-sm text-[#737373] mt-2">{judicialCase.cnj?cnjMask(judicialCase.cnj):'Processo em preparação · Sem número CNJ'}</p><p className="text-xs text-[#92928a] mt-2">{judicialCase.tribunal||'Tribunal a definir'}</p></div>
    <div className="client-profile-actions"><Button variant="secondary" icon={Pencil} onClick={()=>{if(canLeave())onEdit();}}>Editar processo</Button><Button variant="ghost" icon={ExternalLink} onClick={()=>onOpenClient(judicialCase.clienteId)}>Abrir ficha do cliente</Button></div>
    <div className="jud-stage-control"><label htmlFor="judicial-stage">Etapa atual</label><select id="judicial-stage" value={judicialCase.etapa} onChange={stage}>{JUDICIAL_STAGES.map(value=><option key={value}>{value}</option>)}</select></div>
    {error&&<div role="alert" className="client-alert mx-6 mb-4">{error}</div>}
    <nav className="client-tabs" aria-label="Seções da pasta judicial">{tabs.map(item=><button type="button" key={item} aria-current={tab===item?'page':undefined} onClick={()=>changeTab(item)}>{item}</button>)}</nav>
    <div className="client-profile-content">
      {(tab==='Visão geral'||tab==='Dados processuais')&&<><CaseFacts judicialCase={judicialCase} client={client}/><section className="client-flow"><h4 className="text-sm font-semibold mb-3">Observações internas</h4><p className="text-sm text-[#737373] whitespace-pre-wrap break-words">{judicialCase.observacoes||'Nenhuma observação registrada.'}</p></section></>}
      {kind&&<><div className="flex flex-wrap items-center justify-between gap-3 mb-6"><h4 className="text-sm font-semibold">{tab}</h4><Button variant="secondary" icon={Plus} onClick={()=>startRecord(kind)}>{kind==='movement'?'Registrar movimentação':kind==='deadline'?'Novo prazo':'Nova audiência / compromisso'}</Button></div>{recordForm&&<CaseRecordForm key={`${recordForm.kind}-${recordForm.record?.id??'new'}`} kind={recordForm.kind} record={recordForm.record} judicialCase={judicialCase} onDirtyChange={setDirty} onClose={()=>setRecordForm(null)} onSaved={onNotice}/>}{kind==='movement'?<CaseTimeline records={judicialCase.movimentacoes}/>:<><p className="text-xs text-[#737373] mb-5">{kind==='deadline'?'Datas informadas manualmente. Nenhuma contagem automática de prazo legal é realizada.':'Registros internos. Para criar tarefas vinculadas, utilize a aba Agenda desta pasta.'}</p><CaseSchedule records={kind==='deadline'?judicialCase.prazos:judicialCase.audiencias} kind={kind} referenceDate={referenceDate} onEdit={record=>startRecord(kind,record)}/></>}</>}
      {tab==='Histórico interno'&&<CaseTimeline records={judicialCase.historico} history/>}
      {tab==='Cliente vinculado'&&<section className="client-flow mt-0"><p className="client-eyebrow">CADASTRO CENTRAL</p><h4 className="text-xl font-semibold mt-3 break-words">{client?.nome??'Cliente indisponível'}</h4><p className="text-sm text-[#737373] mt-3">{judicialCase.clienteId} · {client?.status}</p><div className="mt-5"><Button variant="secondary" icon={ExternalLink} onClick={()=>onOpenClient(judicialCase.clienteId)}>Abrir ficha completa do cliente</Button></div></section>}
      {tab==='Histórico extrajudicial'&&<CaseOrigin judicialCase={judicialCase} procedure={source} loading={proceduresLoading} error={proceduresError} onRetry={reloadProcedures} onOpenProcedure={onOpenProcedure}/>}
      {tab==='Agenda'&&<RelatedActivities clienteId={judicialCase.clienteId} vinculoTipo="judicial" vinculoId={judicialCase.id} onDirtyChange={setDirty} onOpenAgenda={onOpenAgenda}/>}
    </div>
  </FloatingWindow>;
}
