import { useContext } from 'react';
import { ArrowRight, FolderOpen } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import Button from '../../../components/ui/Button.jsx';
import JudicialHandoff from '../../judicial/components/JudicialHandoff.jsx';
import ProcedureRecordForm from './ProcedureRecordForm.jsx';

export default function ProcedureJudicial({procedure,formKind,onStart,onClose,onDirtyChange,onSaved,onOpenCase}) {
  const {cases=[],casesLoading,casesError,reloadCases}=useContext(AppContext);
  const caseId=procedure.judicialId??cases.find(item=>item.origem?.procedimentoId===procedure.id)?.id;
  if(caseId)return <section className="client-flow mt-0"><span className="client-badge">Encaminhado ao Judicial</span><h4 className="font-semibold mt-4">{caseId}</h4><p className="text-sm text-[#737373] mt-3">O registro judicial foi criado com o mesmo cliente. O procedimento extrajudicial e seu histórico continuam disponíveis nesta pasta.</p>{procedure.encaminhamentoJudicial&&<><p className="text-sm mt-4 break-words">{procedure.encaminhamentoJudicial.motivo}</p><p className="text-xs text-[#737373] mt-2">{new Date(procedure.encaminhamentoJudicial.data).toLocaleString('pt-BR')} · {procedure.encaminhamentoJudicial.responsavel}</p></>}<div className="mt-5"><Button variant="secondary" icon={FolderOpen} onClick={()=>onOpenCase(caseId)}>Abrir pasta do processo</Button></div></section>;
  if(casesLoading)return <p role="status" className="text-sm text-[#737373]">Verificando vínculos judiciais…</p>;
  if(casesError)return <div role="alert" className="client-alert"><p>{casesError}</p><div className="mt-3"><Button variant="secondary" onClick={reloadCases}>Tentar novamente</Button></div></div>;
  return <><div className="client-flow mt-0"><span className="client-badge">Encaminhamento administrativo</span><h4 className="font-semibold mt-4">{procedure.preparacaoJudicial?.status||'Preparação para judicialização'}</h4><p className="text-sm text-[#737373] mt-3">O encaminhamento cria um processo demonstrativo em preparação, somente após sua confirmação. Nenhuma distribuição ou consulta oficial é realizada.</p>{procedure.preparacaoJudicial&&<><p className="text-sm mt-4 break-words">{procedure.preparacaoJudicial.motivo}</p><p className="text-xs text-[#737373] mt-2">{new Date(procedure.preparacaoJudicial.data).toLocaleString('pt-BR')} · {procedure.preparacaoJudicial.responsavel}</p></>}</div>
    {formKind==='handoff'?<JudicialHandoff procedure={procedure} onClose={onClose} onSaved={onSaved} onDirtyChange={onDirtyChange}/>:formKind==='prepare'?<ProcedureRecordForm kind="prepare" procedure={procedure} onClose={onClose} onSaved={onSaved} onDirtyChange={onDirtyChange}/>:<div className="flex flex-wrap gap-2 mt-5"><Button variant="secondary" icon={ArrowRight} onClick={()=>onStart('handoff')}>Encaminhar ao Judicial</Button><Button variant="ghost" onClick={()=>onStart('prepare')}>Somente registrar preparação</Button></div>}
  </>;
}
