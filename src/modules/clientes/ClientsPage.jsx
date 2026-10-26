import { useContext, useEffect, useMemo, useState } from 'react';
import { Archive, ArrowDownUp, ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Users, UserCheck, X } from 'lucide-react';
import { AppContext } from '../../contexts/AppContext.js';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ClientField from './components/ClientField.jsx';
import ClientForm from './components/ClientForm.jsx';
import ClientDetails from './components/ClientDetails.jsx';
import { dateLabel, documentMask, phoneMask, queryClients, STATUSES } from './clientModel.js';
import '../../styles/clientes.css';

const initialFilters = { search:'',banco:'',responsavel:'',documento:'',id:'',status:'' };
const columns = [['nome','Nome titular'],['contratante','Nome contratante'],['documento','CPF/CNPJ'],['telefone','Telefone'],['banco','Banco'],['servico','Serviço contratado'],['responsavel','Responsável'],['status','Situação'],['createdAt','Data de cadastro']];
export default function ClientsPage({ initialCreate = false, onUnsavedChange }) {
  const { clients, clientsLoading, clientsError, reloadClients } = useContext(AppContext);
  const [filters, setFilters] = useState(initialFilters);
  const [debounced, setDebounced] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ key:'createdAt',direction:-1 });
  const [windowState, setWindowState] = useState(() => initialCreate ? { mode:'create' } : null);
  const [notice, setNotice] = useState('');
  useEffect(() => { const timer = setTimeout(() => { setDebounced(filters); setPage(1); }, 300); return () => clearTimeout(timer); }, [filters]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 6000); return () => clearTimeout(timer); }, [notice]);
  const result = useMemo(() => queryClients(clients,debounced,sort,page,pageSize), [clients,debounced,sort,page,pageSize]);
  const banks = useMemo(() => [...new Set(clients.map(client => client.banco))].filter(Boolean).sort(), [clients]);
  const owners = useMemo(() => [...new Set(clients.map(client => client.responsavel))].filter(Boolean).sort(), [clients]);
  const selected = windowState?.id ? clients.find(client => client.id === windowState.id) : null;
  const updateFilter = (key,value) => setFilters(previous => ({ ...previous,[key]:value }));
  const toggleSort = key => { setSort(previous => ({ key,direction:previous.key === key ? -previous.direction : 1 })); setPage(1); };
  const countActive = clients.filter(client => client.status !== 'Arquivado').length;
  return <div className="clients-page space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="client-eyebrow mb-2">GESTÃO ADMINISTRATIVA</p><h1 className="text-2xl font-semibold tracking-tight">Clientes</h1><p className="text-sm text-[#737373] mt-2">Gestão e acompanhamento administrativo</p></div><Button icon={Plus} disabled={clientsLoading || Boolean(clientsError)} onClick={() => setWindowState({ mode:'create' })}>Novo cliente</Button></header>
    <div className="client-demo-banner"><span className="h-1.5 w-1.5 rounded-full bg-[#B78A48] shrink-0" /><p>Modo demonstração · Somente dados fictícios. Os cadastros são salvos exclusivamente neste navegador.</p></div>
    {notice && <div role="status" className="client-success">{notice}<button type="button" className="client-icon" aria-label="Dispensar mensagem" onClick={() => setNotice('')}><X size={16} /></button></div>}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{[[Users,'Clientes cadastrados',clients.length],[UserCheck,'Ativos',countActive],[Archive,'Arquivados',clients.length-countActive]].map(([Icon,label,count]) => <Card key={label}><div className="flex justify-between items-center"><span className="text-sm text-[#737373]">{label}</span><Icon size={19} className="text-[#547C68]" /></div><p className="text-3xl font-semibold mt-4">{clientsLoading || clientsError ? '—' : count}</p></Card>)}</div>
    <Card noPadding>
      <div className="client-filter-area"><div className="flex items-center justify-between gap-4 mb-5"><h2 className="font-semibold text-sm">Base de clientes</h2><span className="text-xs text-[#737373]">{result.total} {result.total === 1 ? 'registro' : 'registros'}</span></div><div className="relative"><Search size={18} className="absolute left-4 top-3.5 text-[#737373]" /><input aria-label="Buscar clientes" className="client-search" placeholder="Buscar por nome, contratante, CPF/CNPJ ou ID…" value={filters.search} onChange={event => updateFilter('search',event.target.value)} /></div>
        <div className="client-filter-grid"><ClientField label="Banco" value={filters.banco} options={[{value:'',label:'Todos os bancos'},...banks]} onChange={event => updateFilter('banco',event.target.value)} /><ClientField label="Responsável" value={filters.responsavel} options={[{value:'',label:'Todos os responsáveis'},...owners]} onChange={event => updateFilter('responsavel',event.target.value)} /><ClientField label="CPF/CNPJ" placeholder="Somente números" inputMode="numeric" value={filters.documento} onChange={event => updateFilter('documento',event.target.value.replace(/\D/g,'').slice(0,14))} /><ClientField label="ID do cliente" placeholder="CLI-0001" value={filters.id} onChange={event => updateFilter('id',event.target.value)} /><ClientField label="Situação" value={filters.status} options={[{value:'',label:'Todas as situações'},...STATUSES]} onChange={event => updateFilter('status',event.target.value)} /></div>
        {Object.values(filters).some(Boolean) && <button type="button" className="text-xs font-medium text-[#547C68] mt-4 hover:underline" onClick={() => setFilters(initialFilters)}>Limpar filtros</button>}
      </div>
      {clientsLoading ? <div role="status" className="client-empty"><div className="client-spinner" />Carregando clientes…</div> : clientsError ? <div role="alert" className="client-empty"><p className="text-[#B95C59] max-w-lg">{clientsError}</p><Button variant="secondary" onClick={reloadClients}>Tentar novamente</Button></div> : !result.total ? <div className="client-empty"><Users size={34} className="text-[#aaa99f]" /><h3 className="font-semibold">Nenhum cliente encontrado</h3><p className="text-sm text-[#737373]">Ajuste os filtros ou cadastre um novo cliente fictício.</p><Button variant="secondary" onClick={() => setFilters(initialFilters)}>Limpar filtros</Button></div> : <>
        <div className="client-table-scroll custom-scrollbar" role="region" aria-label="Tabela de clientes" tabIndex={0}><table className="client-table"><thead><tr>{columns.map(([key,label]) => <th key={key} scope="col" aria-sort={sort.key === key ? sort.direction === 1 ? 'ascending' : 'descending' : 'none'}><button type="button" onClick={() => toggleSort(key)}>{label}<ArrowDownUp size={12} className={sort.key === key ? 'text-[#547C68]' : 'opacity-40'} /></button></th>)}<th scope="col">Ações</th></tr></thead><tbody>{result.rows.map(client => <tr key={client.id}><td><button className="client-name" onClick={() => setWindowState({ mode:'view',id:client.id })}>{client.nome}</button><span className="block text-[11px] text-[#92928a] mt-1">{client.id}</span></td><td>{client.contratante || '—'}</td><td className="whitespace-nowrap">{documentMask(client.documento)}</td><td className="whitespace-nowrap">{phoneMask(client.telefone)}</td><td>{client.banco}</td><td>{client.servico}</td><td>{client.responsavel}</td><td><span className={`client-badge ${client.status === 'Arquivado' ? 'archived' : ''}`}>{client.status}</span></td><td className="whitespace-nowrap">{dateLabel(client.createdAt.slice(0,10))}</td><td><div className="flex"><button className="client-icon" aria-label={`Consultar ${client.nome}`} onClick={() => setWindowState({ mode:'view',id:client.id })}><Eye size={17} /></button><button className="client-icon" aria-label={`Editar ${client.nome}`} onClick={() => setWindowState({ mode:'edit',id:client.id })}><Pencil size={16} /></button></div></td></tr>)}</tbody></table></div>
        <footer className="client-pagination"><span className="text-xs text-[#737373]">{(result.page-1)*pageSize+1}–{Math.min(result.page*pageSize,result.total)} de {result.total} registros</span><div className="flex items-center gap-3"><label className="text-xs text-[#737373] flex items-center gap-2">Por página<select aria-label="Registros por página" className="rounded-lg border border-[#E8E7E3] p-2 bg-white" value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); }}>{[5,10,20].map(size => <option key={size}>{size}</option>)}</select></label><button type="button" className="client-icon" aria-label="Página anterior" disabled={result.page <= 1} onClick={() => setPage(result.page-1)}><ChevronLeft size={18} /></button><span className="text-xs">{result.page} / {result.pages}</span><button type="button" className="client-icon" aria-label="Próxima página" disabled={result.page >= result.pages} onClick={() => setPage(result.page+1)}><ChevronRight size={18} /></button></div></footer>
      </>}
    </Card>
    {windowState?.mode === 'create' || windowState?.mode === 'edit' && selected ? <ClientForm key={selected?.id ?? 'new'} client={selected} onUnsavedChange={onUnsavedChange} onClose={() => setWindowState(null)} onSaved={message => { setNotice(message); setWindowState(null); }} /> : windowState?.mode === 'view' && selected ? <ClientDetails client={selected} onClose={() => setWindowState(null)} onEdit={() => setWindowState({ mode:'edit',id:selected.id })} onNotice={setNotice} /> : null}
  </div>;
}
