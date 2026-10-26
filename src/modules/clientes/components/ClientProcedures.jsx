import { useContext } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import { dateLabel } from '../clientModel.js';
import Button from '../../../components/ui/Button.jsx';

export default function ClientProcedures({clientId,onOpenProcedure}) {
  const {procedures=[],proceduresLoading,proceduresError,reloadProcedures}=useContext(AppContext);
  if(proceduresLoading)return <p role="status" className="text-sm text-[#737373]">Carregando procedimentos vinculados…</p>;
  if(proceduresError)return <div role="alert" className="client-alert"><p>{proceduresError}</p><div className="mt-3"><Button variant="secondary" onClick={reloadProcedures}>Tentar novamente</Button></div></div>;
  const related=procedures.filter(item=>item.clienteId===clientId);
  return <section><h4 className="text-sm font-semibold mb-2">Procedimentos extrajudiciais</h4><p className="text-xs text-[#737373] mb-5">Acompanhamentos vinculados a este cliente pelo identificador único.</p>{!related.length?<p className="text-sm text-[#92928a]">Nenhum procedimento extrajudicial vinculado.</p>:<div className="space-y-3">{related.map(item=><button key={item.id} className="w-full border border-[#E8E7E3] rounded-lg p-4 flex justify-between items-center gap-4 text-left hover:bg-[#F8F7F4] transition-colors" onClick={()=>onOpenProcedure?.(item.id)}><div><p className="text-xs text-[#737373]">{item.id} · {dateLabel(item.abertura)}</p><p className="text-sm font-medium mt-2">{item.banco}</p><p className="text-xs text-[#547C68] mt-2">{item.etapa} · {item.responsavel}</p></div><ArrowUpRight size={17} className="text-[#547C68] shrink-0"/></button>)}</div>}</section>;
}
