import {useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {Briefcase,Plus,Search,X} from 'lucide-react';
import {AppContext} from '../../contexts/AppContext.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import ClientField from '../clientes/components/ClientField.jsx';
import {homologationStats,queryHomologations,STAGES} from './homologationModel.js';
import HomologationTable from './components/HomologationTable.jsx';
import HomologationForm from './components/HomologationForm.jsx';
import HomologationDetails from './components/HomologationDetails.jsx';
import '../../styles/clientes.css';
import '../../styles/homologacao.css';

const emptyFilters={search:'',banco:'',etapa:'',responsavel:''};
export default function HomologationPage({initialId,initialCreate=false,onOpenClient,onOpenAgenda,onUnsavedChange}){
  const {homologations=[],homologationsLoading,homologationsError,reloadHomologations,clients,clientsLoading,clientsError,reloadClients}=useContext(AppContext);
  const [filters,setFilters]=useState(emptyFilters);const [debounced,setDebounced]=useState(emptyFilters);const [sort,setSort]=useState({key:'updatedAt',direction:-1});const [page,setPage]=useState(1);const [pageSize,setPageSize]=useState(10);
  const [dialog,setDialog]=useState(()=>initialCreate?{mode:'create'}:initialId?{mode:'view',id:initialId}:null);const [notice,setNotice]=useState('');const unsaved=useRef(false);
  const reportDirty=useCallback(value=>{unsaved.current=value;onUnsavedChange?.(value);},[onUnsavedChange]);
  useEffect(()=>{const timer=setTimeout(()=>{setDebounced(filters);setPage(1);},300);return()=>clearTimeout(timer);},[filters]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),6000);return()=>clearTimeout(timer);},[notice]);
  const items=useMemo(()=>queryHomologations(homologations,clients,debounced,sort),[homologations,clients,debounced,sort]);const stats=useMemo(()=>homologationStats(homologations),[homologations]);
  const banks=useMemo(()=>[...new Set(homologations.map(item=>item.banco))].filter(Boolean).sort(),[homologations]);const owners=useMemo(()=>[...new Set(homologations.map(item=>item.responsavel))].filter(Boolean).sort(),[homologations]);
  const selected=homologations.find(item=>item.id===dialog?.id);const loading=homologationsLoading||clientsLoading;const failure=homologationsError||clientsError;
  const filter=(key,value)=>setFilters(previous=>({...previous,[key]:value}));const open=next=>{if(!unsaved.current||window.confirm('Descartar o registro ainda não salvo?'))setDialog(next);};
  return <div className="clients-page space-y-6"><header className="flex flex-wrap items-center justify-between gap-4"><div><p className="client-eyebrow mb-2">GESTÃO DE NEGOCIAÇÕES</p><h1 className="text-2xl font-semibold tracking-tight">Homologação</h1><p className="text-sm text-[#737373] mt-2">Negociações bancárias e acompanhamento de acordos.</p></div><Button icon={Plus} disabled={loading||Boolean(failure)} onClick={()=>open({mode:'create'})}>Nova homologação</Button></header>
    <div className="client-demo-banner"><span className="h-1.5 w-1.5 rounded-full bg-[#B78A48] shrink-0"/><p>Modo demonstração · Somente dados fictícios, sem conexão com bancos ou armazenamento de documentos.</p></div>
    {notice&&<div role="status" className="client-success">{notice}<button type="button" className="client-icon" aria-label="Dispensar mensagem" onClick={()=>setNotice('')}><X size={16}/></button></div>}
    <div className="hom-stats">{[['total','Total de homologações'],['negociacao','Em negociação'],['aguardando','Aguardando retorno'],['aceitos','Acordos aceitos'],['concluidos','Concluídas']].map(([key,label])=><Card key={key}><p className="text-xs text-[#737373]">{label}</p><p className="text-2xl font-semibold mt-3">{loading||failure?'—':stats[key]}</p></Card>)}</div>
    <Card noPadding><div className="client-filter-area"><div className="flex items-center justify-between gap-4 mb-5"><h2 className="font-semibold text-sm">Homologações</h2><span className="text-xs text-[#737373]">{items.length} registros</span></div><div className="relative"><Search size={18} className="absolute left-4 top-3.5 text-[#737373]"/><input className="client-search" aria-label="Pesquisar homologações" placeholder="Buscar por cliente, banco ou contrato…" value={filters.search} onChange={event=>filter('search',event.target.value)}/></div><div className="client-filter-grid hom-filter-grid"><ClientField label="Instituição financeira" value={filters.banco} options={[{value:'',label:'Todas as instituições'},...banks]} onChange={event=>filter('banco',event.target.value)}/><ClientField label="Etapa atual" value={filters.etapa} options={[{value:'',label:'Todas as etapas'},...STAGES]} onChange={event=>filter('etapa',event.target.value)}/><ClientField label="Responsável" value={filters.responsavel} options={[{value:'',label:'Todos os responsáveis'},...owners]} onChange={event=>filter('responsavel',event.target.value)}/></div>{Object.values(filters).some(Boolean)&&<button type="button" className="text-xs font-medium text-[#547C68] mt-4 hover:underline" onClick={()=>setFilters(emptyFilters)}>Limpar filtros</button>}</div>
      {loading?<div role="status" className="client-empty"><div className="client-spinner"/>Carregando homologações…</div>:failure?<div role="alert" className="client-empty"><p className="text-sm text-[#B95C59] max-w-lg">{failure}</p><Button variant="secondary" onClick={()=>Promise.all([reloadHomologations(),reloadClients()])}>Tentar novamente</Button></div>:!items.length?<div className="client-empty"><Briefcase size={32} className="text-[#aaa99f]"/><h3 className="font-semibold">Nenhuma homologação encontrada</h3><p className="text-sm text-[#737373]">Ajuste os filtros ou abra uma negociação fictícia para um cliente existente.</p></div>:<HomologationTable items={items} sort={sort} onSort={key=>{setSort(previous=>({key,direction:previous.key===key?-previous.direction:1}));setPage(1);}} onOpen={id=>open({mode:'view',id})} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize}/>}
    </Card>
    {dialog?.mode==='create'||dialog?.mode==='edit'&&selected?<HomologationForm key={selected?.id??'new'} record={selected} onClose={()=>setDialog(null)} onSaved={message=>{setDialog(null);setNotice(message);setPage(1);}} onUnsavedChange={reportDirty}/>:dialog?.mode==='view'&&selected?<HomologationDetails record={selected} onClose={()=>setDialog(null)} onEdit={()=>setDialog({mode:'edit',id:selected.id})} onOpenClient={onOpenClient} onNotice={setNotice} onOpenAgenda={onOpenAgenda} onUnsavedChange={reportDirty}/>:null}
    {dialog?.mode==='view'&&!selected&&!loading&&!failure&&<div role="alert" className="client-alert">A homologação vinculada não foi encontrada. Atualize a lista.</div>}
  </div>;
}
