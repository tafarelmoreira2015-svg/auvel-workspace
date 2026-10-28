import { ExternalLink, Pencil } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import { dateLabel, moneyLabel } from '../../clientes/clientModel.js';
import { deadlineInfo } from '../../extrajudicial/procedureModel.js';
import { chronological, cnjMask } from '../judicialModel.js';

export function CaseFacts({judicialCase,client}) {
  const fields=[['Cliente',client?.nome],['Número CNJ',judicialCase.cnj?cnjMask(judicialCase.cnj):'Aguardando numeração'],['Tribunal',judicialCase.tribunal],['Comarca',judicialCase.comarca],['Vara',judicialCase.vara],['Classe processual',judicialCase.classe],['Assunto',judicialCase.assunto],['Parte contrária',judicialCase.parteContraria],['Advogado responsável',judicialCase.advogado],['Registro OAB',judicialCase.oab],['Distribuição',judicialCase.distribuicao?dateLabel(judicialCase.distribuicao):'Ainda não informada'],['Valor da causa',moneyLabel(judicialCase.valorCausa)],['Etapa atual',judicialCase.etapa]];
  return <dl className="client-facts">{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'A definir'}</dd></div>)}</dl>;
}
export function CaseTimeline({records,history=false}) {
  return records.length?<ol className="client-timeline">{chronological(records).map(entry=><li key={entry.id}>{!history&&<span className="client-badge mb-3">{entry.tipo}</span>}<p className="text-sm whitespace-pre-wrap break-words">{entry.descricao}</p><p className="text-xs text-[#737373] mt-2">{history?new Date(entry.data).toLocaleString('pt-BR'):dateLabel(entry.data)} · {entry.autor??entry.responsavel}</p>{entry.proximaAcao&&<p className="text-xs text-[#737373] mt-3 break-words">Próxima ação: {entry.proximaAcao}</p>}{entry.observacoes&&<p className="text-xs text-[#737373] mt-2 whitespace-pre-wrap break-words">{entry.observacoes}</p>}</li>)}</ol>:<p className="jud-empty">Nenhum registro informado.</p>;
}
export function CaseSchedule({records,kind,onEdit,referenceDate}) {
  if(!records.length)return <p className="jud-empty">{kind==='deadline'?'Nenhum prazo informado.':'Nenhuma audiência ou compromisso informado.'}</p>;
  return <div className="space-y-3">{[...records].sort((a,b)=>a.data.localeCompare(b.data)).map(entry=>{
    const info=kind==='deadline'?deadlineInfo(entry.data,referenceDate,entry.status!=='Aberto'):null;
    return <article className="jud-schedule" key={entry.id}><div className="min-w-0 flex-1"><div className="flex flex-wrap gap-2 mb-3"><span className="client-badge">{entry.tipo}</span><span className={`jud-status ${info?.tone??''}`}>{entry.status}</span></div><p className="text-sm font-medium break-words">{entry.descricao}</p><p className={`text-sm mt-2 jud-status ${info?.tone??''}`}>{kind==='deadline'?dateLabel(entry.data):new Date(entry.data).toLocaleString('pt-BR')}{info&&entry.status==='Aberto'?` · ${info.label}`:''}</p><p className="text-xs text-[#737373] mt-2">Responsável: {entry.responsavel}</p>{entry.local&&<p className="text-xs text-[#737373] mt-2 break-words">Local: {entry.local}</p>}{entry.observacoes&&<p className="text-xs text-[#737373] mt-2 whitespace-pre-wrap break-words">{entry.observacoes}</p>}</div><button type="button" className="client-icon" title="Editar registro" aria-label={`Editar ${entry.tipo}: ${entry.descricao}`} onClick={()=>onEdit(entry)}><Pencil size={16}/></button></article>;
  })}</div>;
}
export function CaseOrigin({judicialCase,procedure,loading,error,onOpenProcedure,onRetry}) {
  if(!judicialCase.origem)return <div className="client-flow mt-0"><h4 className="font-semibold text-sm">Cadastro direto no Judicial</h4><p className="text-sm text-[#737373] mt-3">Este processo não possui encaminhamento extrajudicial vinculado.</p></div>;
  const origin=judicialCase.origem;
  return <section><div className="client-flow mt-0"><p className="client-eyebrow">ORIGEM DO ENCAMINHAMENTO</p><h4 className="text-lg font-semibold mt-3">{origin.procedimentoId}</h4><p className="text-sm text-[#737373] mt-3 break-words">{origin.motivo}</p><p className="text-xs text-[#737373] mt-3">{new Date(origin.data).toLocaleString('pt-BR')} · {origin.responsavel}</p><dl className="client-facts mt-5">{[['Instituição financeira',origin.banco],['Contrato',origin.numeroContrato],['Serviço',origin.servico]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'Não informado'}</dd></div>)}</dl><div className="mt-5"><Button variant="secondary" icon={ExternalLink} onClick={()=>onOpenProcedure(origin.procedimentoId)}>Abrir pasta extrajudicial</Button></div></div>
    {loading?<p role="status" className="jud-empty">Carregando histórico relacionado…</p>:error?<div role="alert" className="client-alert mt-5"><p>{error}</p><div className="mt-3"><Button variant="secondary" onClick={onRetry}>Tentar novamente</Button></div></div>:procedure?<><h4 className="text-sm font-semibold mt-7 mb-6">Histórico extrajudicial preservado</h4><CaseTimeline records={procedure.historico} history/><h4 className="text-sm font-semibold mt-7 mb-6">Movimentações extrajudiciais</h4><CaseTimeline records={procedure.movimentacoes}/></>:<p className="jud-empty">Procedimento original indisponível nesta base. Os dados do encaminhamento permanecem preservados.</p>}
  </section>;
}
