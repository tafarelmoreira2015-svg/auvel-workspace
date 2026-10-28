import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Scale, Search, X } from 'lucide-react';
import { AppContext } from '../../contexts/AppContext.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import ClientField from '../clientes/components/ClientField.jsx';
import { today } from '../clientes/clientModel.js';
import { caseStats, JUDICIAL_STAGES, queryCases } from './judicialModel.js';
import CaseTable from './components/CaseTable.jsx';
import CaseForm from './components/CaseForm.jsx';
import CaseDetails from './components/CaseDetails.jsx';
import '../../styles/clientes.css';
import '../../styles/judicial.css';

const emptyFilters={search:'',tribunal:'',etapa:'',advogado:''};
export default function JudicialPage({initialCaseId,initialCreate=false,onOpenClient,onOpenProcedure,onOpenAgenda,onUnsavedChange}) {
  const {cases=[],casesLoading,casesError,reloadCases,clients,clientsLoading,clientsError,reloadClients}=useContext(AppContext);
  const [filters,setFilters]=useState(emptyFilters);const [debounced,setDebounced]=useState(emptyFilters);const [sort,setSort]=useState({key:'updatedAt',direction:-1});
  const [page,setPage]=useState(1);const [pageSize,setPageSize]=useState(10);const [notice,setNotice]=useState('');
  const [dialog,setDialog]=useState(()=>initialCreate?{mode:'create'}:initialCaseId?{mode:'view',id:initialCaseId}:null);
  const [referenceDate,setReferenceDate]=useState(today);const unsaved=useRef(false);
  const reportDirty=useCallback(value=>{unsaved.current=value;onUnsavedChange?.(value);},[onUnsavedChange]);
  useEffect(()=>{const timer=setTimeout(()=>{setDebounced(filters);setPage(1);},300);return()=>clearTimeout(timer);},[filters]);
  useEffect(()=>{const timer=setInterval(()=>setReferenceDate(today()),60000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),6000);return()=>clearTimeout(timer);},[notice]);
  const items=useMemo(()=>queryCases(cases,clients,debounced,sort),[cases,clients,debounced,sort]);
  const stats=useMemo(()=>caseStats(cases,referenceDate),[cases,referenceDate]);
  const tribunals=useMemo(()=>[...new Set(cases.map(item=>item.tribunal))].filter(Boolean).sort(),[cases]);
  const lawyers=useMemo(()=>[...new Set(cases.map(item=>item.advogado))].filter(Boolean).sort(),[cases]);
  const selected=cases.find(item=>item.id===dialog?.id);const loading=casesLoading||clientsLoading;const failure=casesError||clientsError;
  const open=next=>{if(!unsaved.current||window.confirm('Descartar o registro judicial ainda não salvo?'))setDialog(next);};
  const filter=(key,value)=>setFilters(previous=>({...previous,[key]:value}));
  return <div className="clients-page space-y-6"><header className="flex flex-wrap items-center justify-between gap-4"><div><p className="client-eyebrow mb-2">GESTÃO PROCESSUAL</p><h1 className="text-2xl font-semibold tracking-tight">Judicial</h1><p className="text-sm text-[#737373] mt-2">Gestão e acompanhamento dos processos judiciais</p></div><Button icon={Plus} disabled={loading||Boolean(failure)} onClick={()=>open({mode:'create'})}>Novo processo</Button></header>
    <div className="client-demo-banner"><span className="h-1.5 w-1.5 rounded-full bg-[#B78A48] shrink-0"/><p>Modo demonstração · Apenas dados fictícios. Registros manuais, sem conexão com tribunais.</p></div>
    {notice&&<div role="status" className="client-success">{notice}<button type="button" className="client-icon" aria-label="Dispensar mensagem" onClick={()=>setNotice('')}><X size={16}/></button></div>}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">{[['total','Processos cadastrados'],['ativos','Ativos'],['preparacao','Aguardando distribuição'],['atrasados','Com prazos vencidos']].map(([key,label])=><Card key={key}><p className="text-sm text-[#737373]">{label}</p><p className="text-3xl font-semibold mt-4">{loading||failure?'—':stats[key]}</p></Card>)}</div>
    <Card noPadding><div className="client-filter-area"><div className="flex items-center justify-between gap-4 mb-5"><h2 className="font-semibold text-sm">Processos</h2><span className="text-xs text-[#737373]">{items.length} registros</span></div><div className="relative"><Search size={18} className="absolute left-4 top-3.5 text-[#737373]"/><input className="client-search" aria-label="Pesquisar processos judiciais" placeholder="Buscar por cliente, CNJ, tribunal ou identificador…" value={filters.search} onChange={event=>filter('search',event.target.value)}/></div><div className="client-filter-grid jud-filter-grid"><ClientField label="Tribunal" value={filters.tribunal} options={[{value:'',label:'Todos os tribunais'},...tribunals]} onChange={event=>filter('tribunal',event.target.value)}/><ClientField label="Etapa atual" value={filters.etapa} options={[{value:'',label:'Todas as etapas'},...JUDICIAL_STAGES]} onChange={event=>filter('etapa',event.target.value)}/><ClientField label="Advogado responsável" value={filters.advogado} options={[{value:'',label:'Todos os responsáveis'},...lawyers]} onChange={event=>filter('advogado',event.target.value)}/></div>{Object.values(filters).some(Boolean)&&<button type="button" className="text-xs font-medium text-[#547C68] mt-4 hover:underline" onClick={()=>setFilters(emptyFilters)}>Limpar filtros</button>}</div>
      {loading?<div className="client-empty" role="status"><div className="client-spinner"/>Carregando processos…</div>:failure?<div className="client-empty" role="alert"><p className="text-sm text-[#B95C59] max-w-lg">{failure}</p><Button variant="secondary" onClick={()=>Promise.all([reloadCases(),reloadClients()])}>Tentar novamente</Button></div>:!items.length?<div className="client-empty"><Scale size={32} className="text-[#aaa99f]"/><h3 className="font-semibold">Nenhum processo encontrado</h3><p className="text-sm text-[#737373]">Ajuste os filtros, cadastre um processo fictício ou encaminhe um procedimento do Extrajudicial.</p></div>:<CaseTable items={items} sort={sort} onSort={key=>{setSort(previous=>({key,direction:previous.key===key?-previous.direction:1}));setPage(1);}} onOpen={id=>open({mode:'view',id})} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize}/>}
    </Card>
    {dialog?.mode==='create'||dialog?.mode==='edit'&&selected?<CaseForm key={selected?.id??'new'} judicialCase={selected} onClose={()=>setDialog(null)} onSaved={message=>{setDialog(null);setNotice(message);setPage(1);}} onUnsavedChange={reportDirty}/>:dialog?.mode==='view'&&selected?<CaseDetails judicialCase={selected} onClose={()=>setDialog(null)} onEdit={()=>setDialog({mode:'edit',id:selected.id})} onOpenClient={onOpenClient} onOpenProcedure={onOpenProcedure} onNotice={setNotice} onOpenAgenda={onOpenAgenda} onUnsavedChange={reportDirty}/>:null}
    {dialog?.mode==='view'&&!selected&&!loading&&!failure&&<div role="alert" className="client-alert">O processo vinculado não foi encontrado. Atualize a lista.</div>}
  </div>;
}
