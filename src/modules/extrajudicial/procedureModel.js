import { normalizeText, today } from '../clientes/clientModel.js';
export const STAGES = ['Recebido','Conferência documental','Documentação pendente','Requerimento administrativo','Tratativas extrajudiciais','Aguardando retorno','Preparação para judicialização','Concluído'];
export const PRIORITIES = ['Baixa','Normal','Alta','Urgente'];
export const MOVEMENT_TYPES = ['Conferência de documentos','Solicitação documental','Requerimento administrativo','Protocolo realizado','Contato com banco','Retorno recebido','Diligência','Negociação','Atualização interna','Encaminhamento'];
export const blankProcedure = () => ({ clienteId:'',banco:'',numeroContrato:'',servico:'',descricao:'',responsavel:'',abertura:today(),prioridade:'Normal',etapa:'Recebido',prazo:'',proximaAcao:'',observacoes:'' });
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
export function dayNumber(value) { const [year,month,day] = value.split('-').map(Number); return Date.UTC(year,month-1,day)/86400000; }
export function deadlineInfo(deadline, reference = today(), completed = false) {
  if (completed) return {label:'Concluído',tone:'done'};
  if (!deadline) return {label:'Sem prazo',tone:'none'};
  if (!validDate(deadline)) return {label:'Prazo inválido',tone:'late'};
  const days = dayNumber(deadline)-dayNumber(reference);
  return { label:days < 0 ? 'Prazo vencido' : days <= 3 ? 'Prazo próximo' : 'Prazo futuro', tone:days < 0 ? 'late' : days <= 3 ? 'near' : 'future', days };
}
export function daysOpen(procedure, reference = today()) { return Math.max(0,dayNumber(procedure.encerramento || reference)-dayNumber(procedure.abertura)); }
export function validateProcedure(value, clients) {
  const errors = {};
  const client = clients.find(item => item.id === value.clienteId);
  if (!client) errors.clienteId = 'Selecione um cliente existente.';
  for (const [key,label] of [['banco','Banco'],['servico','Serviço'],['descricao','Descrição da demanda'],['responsavel','Responsável']]) if (!String(value[key] ?? '').trim()) errors[key] = `${label} é obrigatório.`;
  if (!validDate(value.abertura) || value.abertura > today()) errors.abertura = 'Informe uma data de abertura válida, até a data atual.';
  if (value.prazo && (!validDate(value.prazo) || value.prazo < value.abertura)) errors.prazo = 'O prazo deve ser uma data válida igual ou posterior à abertura.';
  if (!STAGES.includes(value.etapa)) errors.etapa = 'Selecione uma etapa válida.';
  if (!PRIORITIES.includes(value.prioridade)) errors.prioridade = 'Selecione uma prioridade válida.';
  return errors;
}
export function procedureStats(procedures) {
  return { total:procedures.length, andamento:procedures.filter(item => item.etapa !== 'Concluído').length, pendentes:procedures.filter(item => item.etapa === 'Documentação pendente' || item.pendencias.some(entry => !entry.concluida)).length, aguardando:procedures.filter(item => item.etapa === 'Aguardando retorno').length, concluidos:procedures.filter(item => item.etapa === 'Concluído').length };
}
export function queryProcedures(procedures, clients, filters, sort, reference = today()) {
  const clientMap = new Map(clients.map(client => [client.id,client]));
  const search = normalizeText(filters.search).trim();
  return procedures.map(item => ({...item,clienteNome:clientMap.get(item.clienteId)?.nome ?? 'Cliente indisponível'})).filter(item =>
    (!search || [item.clienteNome,item.banco,item.id].some(value => normalizeText(value).includes(search)))
    && (!filters.etapa || item.etapa === filters.etapa) && (!filters.responsavel || item.responsavel === filters.responsavel) && (!filters.prioridade || item.prioridade === filters.prioridade)
    && (!filters.prazo || deadlineInfo(item.prazo,reference,item.etapa === 'Concluído').tone === filters.prazo)
  ).sort((a,b) => {
    if (sort.key === 'prioridade') return (PRIORITIES.indexOf(a.prioridade)-PRIORITIES.indexOf(b.prioridade))*sort.direction;
    if (sort.key === 'etapa') return (STAGES.indexOf(a.etapa)-STAGES.indexOf(b.etapa))*sort.direction;
    return String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''),'pt-BR',{numeric:true})*sort.direction;
  });
}
