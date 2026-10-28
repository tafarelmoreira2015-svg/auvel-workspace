import {useContext} from 'react';
import {FolderOpen} from 'lucide-react';
import {AppContext} from '../../../contexts/AppContext.js';
import Button from '../../../components/ui/Button.jsx';

export default function ClientHomologations({clientId,onOpenHomologation}){
  const {homologations=[],homologationsLoading,homologationsError,reloadHomologations}=useContext(AppContext);
  if(homologationsLoading)return <p role="status" className="text-sm text-[#737373]">Carregando homologações vinculadas…</p>;
  if(homologationsError)return <div role="alert" className="client-alert"><p>{homologationsError}</p><div className="mt-3"><Button variant="secondary" onClick={reloadHomologations}>Tentar novamente</Button></div></div>;
  const related=homologations.filter(item=>item.clienteId===clientId);
  return <section><h4 className="text-sm font-semibold mb-2">Homologações relacionadas</h4><p className="text-xs text-[#737373] mb-5">Negociações vinculadas a este cliente, organizadas por instituição e contrato.</p>{!related.length?<p className="text-sm text-[#92928a]">Nenhuma homologação vinculada.</p>:<div className="space-y-3">{related.map(item=><button type="button" key={item.id} className="w-full border border-[#E8E7E3] rounded-lg p-4 flex justify-between items-center gap-4 text-left hover:bg-[#F8F7F4] transition-colors" title="Abrir pasta da homologação" onClick={()=>onOpenHomologation?.(item.id)}><div><p className="text-sm font-medium">{item.banco}</p><p className="text-xs text-[#737373] mt-2">Contrato: {item.numeroContrato||'Não informado'} · {item.responsavel}</p><p className="text-xs text-[#547C68] mt-2">{item.etapa}</p></div><FolderOpen size={18} aria-hidden="true" className="text-[#547C68] shrink-0"/></button>)}</div>}</section>;
}
