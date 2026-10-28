import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Plus, Search, X } from 'lucide-react';
import { AppContext } from '../../contexts/AppContext.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import ClientField from '../clientes/components/ClientField.jsx';
import ProcedureForm from './components/ProcedureForm.jsx';
import ProcedureDetails from './components/ProcedureDetails.jsx';
import { ProcedureTable } from './components/ProcedureBoards.jsx';
import { PRIORITIES, procedureStats, queryProcedures, STAGES } from './procedureModel.js';
import { today } from '../clientes/clientModel.js';
import '../../styles/clientes.css';
import '../../styles/extrajudicial.css';

const emptyFilters={search:'',etapa:'',responsavel:'',prioridade:'',prazo:''};
export default function ExtrajudicialPage({initialProcedureId,initialCreate=false,onOpenClient,onOpenCase,onOpenAgenda,onUnsavedChange}) {
  const {procedures=[],proceduresLoading,proceduresError,reloadProcedures,reloadClients,clients,clientsLoading,clientsError}=useContext(AppContext);
  const [filters,setFilters]=useState(emptyFilters);const [debounced,setDebounced]=useState(emptyFilters);
  const [sort,setSort]=useState({key:'updatedAt',direction:-1});const [page,setPage]=useState(1);const [pageSize,setPageSize]=useState(10);
  const [dialog,setDialog]=useState(()=>initialCreate?{mode:'create'}:initialProcedureId?{mode:'view',id:initialProcedureId}:null);
  const [notice,setNotice]=useState('');
  const unsaved=useRef(false);
  const reportDirty=useCallback(value=>{unsaved.current=value;onUnsavedChange?.(value);},[onUnsavedChange]);
  const openDialog=next=>{if(!unsaved.current||window.confirm('Descartar o registro ainda não salvo?'))setDialog(next);};
  const [referenceDate,setReferenceDate]=useState(today);
  useEffect(()=>{const timer=setInterval(()=>setReferenceDate(today()),60000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{const timer=setTimeout(()=>{setDebounced(filters);setPage(1);},300);return()=>clearTimeout(timer);},[filters]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),6000);return()=>clearTimeout(timer);},[notice]);
  const items=useMemo(()=>queryProcedures(procedures,clients,debounced,sort,referenceDate),[procedures,clients,debounced,sort,referenceDate]);
  const stats=useMemo(()=>procedureStats(procedures),[procedures]);
  const owners=useMemo(()=>[...new Set(procedures.map(item=>item.responsavel))].sort(),[procedures]);
  const selected=procedures.find(item=>item.id===dialog?.id);
  const loading=proceduresLoading||clientsLoading;const failure=proceduresError||clientsError;
  const changeFilter=(key,value)=>setFilters(previous=>({...previous,[key]:value}));
  return <div className="clients-page ext-page space-y-6"><header className="flex flex-wrap items-center justify-between gap-4"><div><p className="client-eyebrow mb-2">GESTÃO ADMINISTRATIVA</p><h1 className="text-2xl font-semibold tracking-tight">Extrajudicial</h1><p className="text-sm text-[#737373] mt-2">Gestão e acompanhamento dos procedimentos administrativos.</p></div><Button icon={Plus} disabled={loading||Boolean(failure)} onClick={()=>openDialog({mode:'create'})}>Novo procedimento</Button></header>
    <div className="client-demo-banner"><span className="w-1.5 h-1.5 rounded-full bg-[#B78A48] shrink-0"/><p>Modo demonstração · Procedimentos fictícios vinculados aos clientes deste navegador.</p></div>
    {notice&&<div role="status" className="client-success">{notice}<button className="client-icon" aria-label="Dispensar mensagem" onClick={()=>setNotice('')}><X size={16}/></button></div>}
    <div className="ext-stats">{[['total','Total de procedimentos'],['andamento','Em andamento'],['pendentes','Com pendências'],['aguardando','Aguardando retorno'],['concluidos','Concluídos']].map(([key,label])=><Card key={key}><p className="text-xs text-[#737373]">{label}</p><p className="text-2xl font-semibold mt-3">{loading||failure?'—':stats[key]}</p></Card>)}</div>
    <Card noPadding><div className="client-filter-area"><div className="flex items-center justify-between gap-4 mb-5"><h2 className="font-semibold text-sm">Procedimentos</h2><span className="text-xs text-[#737373]">{items.length} procedimentos</span></div><div className="relative"><Search size={18} className="absolute left-4 top-3.5 text-[#737373]"/><input className="client-search" aria-label="Pesquisar procedimentos" placeholder="Buscar por cliente, banco ou identificador…" value={filters.search} onChange={event=>changeFilter('search',event.target.value)}/></div><div className="client-filter-grid ext-filter-grid"><ClientField label="Etapa" value={filters.etapa} options={[{value:'',label:'Todas as etapas'},...STAGES]} onChange={event=>changeFilter('etapa',event.target.value)}/><ClientField label="Responsável" value={filters.responsavel} options={[{value:'',label:'Todos os responsáveis'},...owners]} onChange={event=>changeFilter('responsavel',event.target.value)}/><ClientField label="Prioridade" value={filters.prioridade} options={[{value:'',label:'Todas as prioridades'},...PRIORITIES]} onChange={event=>changeFilter('prioridade',event.target.value)}/><ClientField label="Prazo interno" value={filters.prazo} options={[{value:'',label:'Todos os prazos'},{value:'late',label:'Vencidos'},{value:'near',label:'Próximos (até 3 dias)'},{value:'future',label:'Futuros'},{value:'none',label:'Sem prazo'},{value:'done',label:'Concluídos'}]} onChange={event=>changeFilter('prazo',event.target.value)}/></div>{Object.values(filters).some(Boolean)&&<button className="text-xs font-medium text-[#547C68] mt-4 hover:underline" onClick={()=>setFilters(emptyFilters)}>Limpar filtros</button>}</div>
      {loading?<div className="client-empty" role="status"><div className="client-spinner"/>Carregando procedimentos…</div>:failure?<div className="client-empty" role="alert"><p className="text-sm text-[#B95C59] max-w-lg">{failure}</p><Button variant="secondary" onClick={()=>Promise.all([reloadProcedures(),reloadClients()])}>Tentar novamente</Button></div>:!items.length?<div className="client-empty"><FileText size={32} className="text-[#aaa99f]"/><h3 className="font-semibold">Nenhum procedimento encontrado</h3><p className="text-sm text-[#737373]">Ajuste os filtros ou abra um procedimento para um cliente existente.</p></div>:<ProcedureTable items={items} sort={sort} onSort={key=>{setSort(previous=>({key,direction:previous.key===key?-previous.direction:1}));setPage(1);}} onOpen={id=>openDialog({mode:'view',id})} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize}/>}
    </Card>
    {dialog?.mode==='create'||dialog?.mode==='edit'&&selected?<ProcedureForm key={selected?.id??'new'} procedure={selected} onClose={()=>setDialog(null)} onSaved={message=>{setDialog(null);setNotice(message);setPage(1);}} onUnsavedChange={reportDirty}/>:dialog?.mode==='view'&&selected?<ProcedureDetails procedure={selected} onClose={()=>setDialog(null)} onEdit={()=>setDialog({mode:'edit',id:selected.id})} onOpenClient={onOpenClient} onOpenCase={onOpenCase} onNotice={setNotice} onOpenAgenda={onOpenAgenda} onUnsavedChange={reportDirty}/>:null}
    {dialog?.mode==='view'&&!selected&&!loading&&!failure&&<div role="alert" className="client-alert">O procedimento vinculado não foi encontrado. Atualize a lista.</div>}
  </div>;
}
