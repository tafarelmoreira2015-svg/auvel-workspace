import RelatedActivities from '../../agenda/components/RelatedActivities.jsx';
import {useContext,useEffect,useState} from 'react';
import {ExternalLink,Pencil,Plus} from 'lucide-react';
import {AppContext} from '../../../contexts/AppContext.js';
import {AuthContext} from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import {dateLabel,today} from '../../clientes/clientModel.js';
import {chronological,STAGES} from '../homologationModel.js';
import NegotiationForm from './NegotiationForm.jsx';
import AgreementForm from './AgreementForm.jsx';
import {AgreementSummary,FinancialSummary,NegotiationTimeline,ProposalList} from './HomologationSections.jsx';

const tabs=['Visão geral','Dados financeiros','Negociações','Propostas','Histórico','Documentação','Agenda'];
export default function HomologationDetails({record,onClose,onEdit,onOpenClient,onNotice,onOpenAgenda,onUnsavedChange}){
  const {clients,moveHomologation,changeHomologationProposal}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [tab,setTab]=useState('Visão geral');const [formKind,setFormKind]=useState(null);const [dirty,setDirty]=useState(false);const [error,setError]=useState('');const [referenceDate,setReferenceDate]=useState(today);
  useEffect(()=>{onUnsavedChange?.(dirty);return()=>onUnsavedChange?.(false);},[dirty,onUnsavedChange]);
  useEffect(()=>{const timer=setInterval(()=>setReferenceDate(today()),60000);return()=>clearInterval(timer);},[]);
  const client=clients.find(item=>item.id===record.clienteId);const lastContact=chronological(record.negociacoes)[0];
  const canLeave=()=>!dirty||window.confirm('Descartar o registro de homologação ainda não salvo?');
  const changeTab=value=>{if(canLeave()){setTab(value);setFormKind(null);setError('');}};
  const startForm=kind=>{if(canLeave())setFormKind(kind);};
  const act=action=>{try{action();setError('');onNotice('Alteração registrada no histórico.');}catch(err){setError(err.message);}};
  const facts=[['Cliente',client?.nome??'Cliente indisponível'],['Instituição financeira',record.banco],['Contrato',record.numeroContrato||'Não informado'],['Responsável',record.responsavel],['Etapa atual',record.etapa],['Data de abertura',dateLabel(record.abertura)],['Último contato',lastContact?dateLabel(lastContact.data):'Ainda não registrado'],['Próxima ação',record.proximaAcao||'Não informada']];
  return <FloatingWindow title="Pasta da homologação" subtitle={`${record.id} · Negociações demonstrativas`} onClose={onClose} dirty={dirty}>
    <div className="hom-profile-head"><p className="client-eyebrow">CLIENTE VINCULADO</p><h3 className="text-xl font-semibold mt-2 break-words">{client?.nome??'Cliente indisponível'}</h3><p className="text-sm text-[#737373] mt-2">{record.banco}</p><span className="client-badge mt-4">{record.etapa}</span></div>
    <div className="client-profile-actions"><Button variant="secondary" icon={Pencil} onClick={()=>{if(canLeave())onEdit();}}>Editar homologação</Button><Button variant="ghost" icon={ExternalLink} onClick={()=>onOpenClient(record.clienteId)}>Abrir ficha do cliente</Button></div>
    <div className="hom-stage-control"><label htmlFor="homologation-stage">Etapa atual</label><select id="homologation-stage" value={record.etapa} onChange={event=>act(()=>moveHomologation(record.id,event.target.value,user.nome,record.revision))}>{STAGES.map(stage=><option key={stage}>{stage}</option>)}</select></div>{error&&<div role="alert" className="client-alert mx-6 mb-4">{error}</div>}
    <nav className="client-tabs" aria-label="Seções da homologação">{tabs.map(item=><button type="button" key={item} aria-current={tab===item?'page':undefined} onClick={()=>changeTab(item)}>{item}</button>)}</nav>
    <div className="client-profile-content">
      {tab==='Visão geral'&&<><dl className="client-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="client-flow"><h4 className="text-sm font-semibold mb-3">Observações internas</h4><p className="text-sm text-[#737373] whitespace-pre-wrap break-words">{record.observacoes||'Nenhuma observação registrada.'}</p></div><p className="text-xs text-[#737373] mt-5">A etapa administrativa não comprova pagamento nem quitação da dívida.</p></>}
      {tab==='Dados financeiros'&&<><FinancialSummary record={record}/><AgreementSummary agreement={record.acordo}/><div className="mt-5"><Button variant="secondary" onClick={()=>startForm('agreement')}>{record.acordo?'Atualizar acordo / pagamento':'Registrar acordo'}</Button></div>{formKind==='agreement'&&<AgreementForm record={record} onDirtyChange={setDirty} onClose={()=>setFormKind(null)} onSaved={onNotice}/>}</>}
      {tab==='Negociações'&&<><div className="flex flex-wrap items-center justify-between gap-3 mb-6"><h4 className="text-sm font-semibold">Contatos com a instituição</h4><Button variant="secondary" icon={Plus} onClick={()=>startForm('contact')}>Registrar contato</Button></div>{formKind==='contact'&&<NegotiationForm kind="contact" record={record} onClose={()=>setFormKind(null)} onSaved={onNotice} onDirtyChange={setDirty}/>}<NegotiationTimeline records={record.negociacoes}/></>}
      {tab==='Propostas'&&<><div className="flex flex-wrap items-center justify-between gap-3 mb-6"><h4 className="text-sm font-semibold">Histórico de propostas</h4><Button variant="secondary" icon={Plus} onClick={()=>startForm('proposal')}>Nova proposta</Button></div>{formKind==='proposal'&&<NegotiationForm kind="proposal" record={record} onClose={()=>setFormKind(null)} onSaved={onNotice} onDirtyChange={setDirty}/>}<ProposalList record={record} referenceDate={referenceDate} onChangeStatus={(id,status)=>act(()=>changeHomologationProposal(record.id,id,status,user.nome,record.revision))}/><p className="text-xs text-[#737373] mt-5">Aceitar uma proposta registra a negociação, sem confirmar pagamento ou quitação.</p></>}
      {tab==='Histórico'&&<><ol className="client-timeline">{chronological(record.historico).map(entry=><li key={entry.id}><p className="text-sm font-medium break-words">{entry.descricao}</p><p className="text-xs text-[#737373] mt-2">{new Date(entry.data).toLocaleString('pt-BR')} · {entry.autor}</p></li>)}</ol>{record.historicoAcordo.length>0&&<details className="hom-agreement-history"><summary>Versões anteriores do acordo ({record.historicoAcordo.length})</summary>{[...record.historicoAcordo].reverse().map((agreement,index)=><div key={`${agreement.updatedAt}-${index}`}><p className="text-xs text-[#737373] mt-5">Versão registrada em {new Date(agreement.updatedAt).toLocaleString('pt-BR')} · {agreement.autor}</p><AgreementSummary agreement={agreement}/></div>)}</details>}</>}
      {tab==='Documentação'&&<div className="client-future"><span className="client-badge">Integração futura</span><h4 className="text-xl font-semibold mt-5">Documentação</h4><p className="text-sm text-[#737373] mt-3 max-w-md mx-auto">Espaço reservado para a futura integração de documentos. Nenhum arquivo é enviado ou armazenado nesta fase.</p></div>}
      {tab==='Agenda'&&<RelatedActivities clienteId={record.clienteId} vinculoTipo="homologacao" vinculoId={record.id} onDirtyChange={setDirty} onOpenAgenda={onOpenAgenda}/>}
    </div>
  </FloatingWindow>;
}
