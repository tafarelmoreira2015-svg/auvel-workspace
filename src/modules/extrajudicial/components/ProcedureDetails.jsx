import RelatedActivities from '../../agenda/components/RelatedActivities.jsx';
import { useContext, useEffect, useState } from 'react';
import { ArrowRight, Check, ExternalLink, Pencil, Plus, RotateCcw } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import Button from '../../../components/ui/Button.jsx';
import { dateLabel } from '../../clientes/clientModel.js';
import { STAGES } from '../procedureModel.js';
import { Deadline } from './ProcedureBoards.jsx';
import ProcedureRecordForm from './ProcedureRecordForm.jsx';
import ProcedureJudicial from './ProcedureJudicial.jsx';

const tabs=['Visão geral','Dados administrativos','Movimentações','Pendências','Histórico','Judicial','Agenda'];
export default function ProcedureDetails({procedure,onClose,onEdit,onOpenClient,onOpenCase,onNotice,onOpenAgenda,onUnsavedChange}) {
  const {clients,moveProcedure,toggleProcedurePending}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [tab,setTab]=useState('Visão geral');const [formKind,setFormKind]=useState(null);const [dirty,setDirty]=useState(false);const [error,setError]=useState('');
  const client=clients.find(item=>item.id===procedure.clienteId);
  useEffect(()=>{onUnsavedChange?.(dirty);return()=>onUnsavedChange?.(false);},[dirty,onUnsavedChange]);
  useEffect(()=>{if(!dirty)return;const warn=event=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
  const canLeave=()=>!dirty||window.confirm('Descartar o registro ainda não salvo?');
  const chooseTab=value=>{if(canLeave()){setFormKind(null);setTab(value);setError('');}};
  const act=fn=>{try{fn();setError('');onNotice('Procedimento atualizado e alteração registrada no histórico.');}catch(err){setError(err.message);}};
  const facts=[['Cliente',client?.nome??'Indisponível'],['Banco',procedure.banco],['Número do contrato',procedure.numeroContrato||'Não informado'],['Serviço',procedure.servico],['Responsável',procedure.responsavel],['Data de abertura',dateLabel(procedure.abertura)],['Prazo interno',<Deadline key="prazo" date={procedure.prazo} completed={procedure.etapa==='Concluído'}/>],['Prioridade',procedure.prioridade],['Próxima ação',procedure.proximaAcao||'Não informada']];
  const prepare=(kind='handoff')=>{if(canLeave()){setTab('Judicial');setFormKind(kind);}};
  return <FloatingWindow title={procedure.id} subtitle="Ficha do procedimento extrajudicial" onClose={onClose} dirty={dirty}>
    <div className="ext-profile-head"><p className="client-eyebrow">CLIENTE VINCULADO</p><h3 className="text-xl font-semibold mt-2 break-words">{client?.nome??'Cliente indisponível'}</h3><p className="text-sm text-[#737373] mt-2">{procedure.banco} · {procedure.servico}</p><div className="flex flex-wrap gap-2 mt-4"><span className="client-badge">{procedure.etapa}</span><span className={`ext-priority ${procedure.prioridade.toLowerCase()}`}>{procedure.prioridade}</span></div></div>
    <div className="client-profile-actions"><Button variant="secondary" icon={Pencil} onClick={()=>{if(canLeave())onEdit();}}>Editar procedimento</Button><Button variant="ghost" icon={ExternalLink} onClick={()=>onOpenClient(procedure.clienteId)}>Abrir ficha do cliente</Button><Button variant="secondary" icon={ArrowRight} onClick={()=>prepare()}>Encaminhar ao Judicial</Button></div>
    <div className="ext-stage-control"><label htmlFor="procedure-stage">Etapa atual</label><select id="procedure-stage" value={procedure.etapa} onChange={event=>act(()=>moveProcedure(procedure.id,event.target.value,user.nome,procedure.revision))}>{STAGES.map(stage=><option key={stage}>{stage}</option>)}</select></div>
    {error&&<div role="alert" className="client-alert mx-6 mb-4">{error}</div>}
    <nav className="client-tabs" aria-label="Seções do procedimento">{tabs.map(item=><button key={item} aria-current={tab===item?'page':undefined} onClick={()=>chooseTab(item)}>{item}</button>)}</nav>
    <div className="client-profile-content">
      {tab==='Visão geral'&&<><dl className="client-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><section className="client-flow"><h4 className="text-sm font-semibold mb-2">Descrição da demanda</h4><p className="text-sm text-[#737373] whitespace-pre-wrap break-words">{procedure.descricao}</p></section></>}
      {tab==='Dados administrativos'&&<><dl className="client-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><h4 className="font-semibold text-sm mt-7 mb-2">Observações</h4><p className="text-sm text-[#737373] whitespace-pre-wrap break-words">{procedure.observacoes||'Nenhuma observação registrada.'}</p></>}
      {tab==='Movimentações'&&<><div className="flex items-center justify-between gap-3 mb-6"><h4 className="text-sm font-semibold">Linha do tempo</h4><Button variant="secondary" icon={Plus} onClick={()=>setFormKind('movement')}>Registrar movimentação</Button></div>{formKind==='movement'&&<ProcedureRecordForm kind="movement" procedure={procedure} onDirtyChange={setDirty} onClose={()=>setFormKind(null)} onSaved={onNotice}/>}<ol className="client-timeline">{[...procedure.movimentacoes].reverse().map(item=><li key={item.id}><span className="client-badge mb-3">{item.tipo}</span><p className="text-sm whitespace-pre-wrap break-words">{item.descricao}</p><p className="text-xs text-[#737373] mt-2">{dateLabel(item.data)} · {item.responsavel}</p>{item.proximaAcao&&<p className="text-xs text-[#737373] mt-3">Próxima ação: {item.proximaAcao}</p>}{item.prazo&&<div className="mt-2"><Deadline date={item.prazo}/></div>}</li>)}</ol>{!procedure.movimentacoes.length&&<p className="ext-empty-note">Nenhuma movimentação registrada.</p>}</>}
      {tab==='Pendências'&&<><div className="flex items-center justify-between gap-3 mb-6"><h4 className="text-sm font-semibold">Controle de pendências</h4><Button variant="secondary" icon={Plus} onClick={()=>setFormKind('pending')}>Adicionar pendência</Button></div>{formKind==='pending'&&<ProcedureRecordForm kind="pending" procedure={procedure} onDirtyChange={setDirty} onClose={()=>setFormKind(null)} onSaved={onNotice}/>}<div className="space-y-3">{procedure.pendencias.map(item=><div className="ext-pending" key={item.id}><div className="min-w-0 flex-1"><p className={`text-sm break-words ${item.concluida?'line-through text-[#92928a]':''}`}>{item.descricao}</p><div className="mt-2"><Deadline date={item.prazo} completed={item.concluida}/></div></div><button className="client-icon" aria-label={`${item.concluida?'Reabrir':'Concluir'} pendência: ${item.descricao}`} onClick={()=>act(()=>toggleProcedurePending(procedure.id,item.id,user.nome,procedure.revision))}>{item.concluida?<RotateCcw size={17}/>:<Check size={18}/>}</button></div>)}</div>{!procedure.pendencias.length&&<p className="ext-empty-note">Nenhuma pendência registrada.</p>}</>}
      {tab==='Histórico'&&<ol className="client-timeline">{[...procedure.historico].reverse().map(item=><li key={item.id}><p className="text-sm font-medium break-words">{item.descricao}</p><p className="text-xs text-[#737373] mt-2">{new Date(item.data).toLocaleString('pt-BR')} · {item.autor}</p></li>)}</ol>}
      {tab==='Judicial'&&<ProcedureJudicial procedure={procedure} formKind={formKind} onStart={prepare} onClose={()=>setFormKind(null)} onDirtyChange={setDirty} onSaved={onNotice} onOpenCase={onOpenCase}/>}
      {tab==='Agenda'&&<RelatedActivities clienteId={procedure.clienteId} vinculoTipo="extrajudicial" vinculoId={procedure.id} onDirtyChange={setDirty} onOpenAgenda={onOpenAgenda}/>}
    </div>
  </FloatingWindow>;
}
