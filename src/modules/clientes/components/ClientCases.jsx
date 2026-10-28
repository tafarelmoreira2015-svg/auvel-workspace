import { useContext } from 'react';
import { FolderOpen } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import Button from '../../../components/ui/Button.jsx';
import { cnjMask } from '../../judicial/judicialModel.js';

export default function ClientCases({clientId,onOpenCase}) {
  const {cases=[],casesLoading,casesError,reloadCases}=useContext(AppContext);
  if(casesLoading)return <p role="status" className="text-sm text-[#737373]">Carregando processos vinculados…</p>;
  if(casesError)return <div role="alert" className="client-alert"><p>{casesError}</p><div className="mt-3"><Button variant="secondary" onClick={reloadCases}>Tentar novamente</Button></div></div>;
  const related=cases.filter(item=>item.clienteId===clientId);
  return <section><h4 className="text-sm font-semibold mb-2">Processos judiciais</h4><p className="text-xs text-[#737373] mb-5">Registros vinculados ao cadastro central pelo identificador do cliente.</p>{!related.length?<p className="text-sm text-[#92928a]">Nenhum processo judicial vinculado.</p>:<div className="space-y-3">{related.map(item=><button type="button" key={item.id} className="w-full border border-[#E8E7E3] rounded-lg p-4 flex justify-between items-center gap-4 text-left hover:bg-[#F8F7F4] transition-colors" title="Abrir pasta do processo" aria-label={`Abrir pasta do processo ${item.id}`} onClick={()=>onOpenCase?.(item.id)}><div><p className="text-xs text-[#737373]">{item.id} · {item.tribunal||'Tribunal a definir'}</p><p className="text-sm font-medium mt-2">{item.cnj?cnjMask(item.cnj):'Aguardando numeração'}</p><p className="text-xs text-[#547C68] mt-2">{item.etapa}</p></div><FolderOpen size={18} aria-hidden="true" className="text-[#547C68] shrink-0"/></button>)}</div>}</section>;
}
