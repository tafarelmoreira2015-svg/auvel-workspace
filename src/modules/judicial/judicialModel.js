import { digits, normalizeText, today } from '../clientes/clientModel.js';
import { deadlineInfo, validDate } from '../extrajudicial/procedureModel.js';

export const JUDICIAL_STAGES = ['Aguardando distribuição','Distribuído','Aguardando citação','Em andamento','Audiência','Aguardando decisão','Sentença','Cumprimento de sentença','Arquivado'];
export const MOVEMENT_TYPES = ['Atualização interna','Petição protocolada','Citação informada','Intimação informada','Decisão informada','Sentença informada','Audiência informada','Encaminhamento','Outro'];
export const DEADLINE_TYPES = ['Interno','Processual informado manualmente'];
export const DEADLINE_STATUSES = ['Aberto','Concluído','Cancelado'];
export const EVENT_TYPES = ['Audiência','Compromisso relacionado'];
export const EVENT_STATUSES = ['Agendado','Realizado','Cancelado'];
export const blankCase = () => ({clienteId:'',cnj:'',tribunal:'',comarca:'',vara:'',classe:'',assunto:'',parteContraria:'',advogado:'',oab:'',distribuicao:'',valorCausa:'',etapa:JUDICIAL_STAGES[0],observacoes:''});
export function cnjMask(value) {
  const raw = digits(value).slice(0,20);
  const sizes = [7,2,4,1,2,4], separators = ['-','.','.','.','.'];
  let offset = 0;
  return sizes.map((size,index) => { const part = raw.slice(offset,offset+size); offset += size; return part ? `${index ? separators[index-1] : ''}${part}` : ''; }).join('');
}
// Resolução CNJ 65, Anexo VIII: NNNNNNN + AAAA + J + TR + OOOO + DD ≡ 1 (mod 97).
export function validCNJ(value) {
  if (!String(value).trim()) return true;
  if (!/^\d{20}$|^\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}$/.test(String(value).trim())) return false;
  const raw = digits(value);
  if (/^0{7}/.test(raw) || !/[1-9]/.test(raw[13])) return false;
  return (raw.slice(0,7)+raw.slice(9)+raw.slice(7,9)).split('').reduce((rest,n) => (rest*10+Number(n))%97,0) === 1;
}
export function validateCase(value,clients) {
  const errors = {};
  if (!clients.some(client => client.id === value.clienteId)) errors.clienteId = 'Selecione um cliente existente.';
  if (!value.assunto?.trim()) errors.assunto = 'Informe o assunto do processo.';
  if (!validCNJ(value.cnj)) errors.cnj = 'Informe um CNJ válido com 20 dígitos ou deixe em branco durante a preparação.';
  if (!JUDICIAL_STAGES.includes(value.etapa)) errors.etapa = 'Selecione uma etapa válida.';
  if (value.distribuicao && (!validDate(value.distribuicao) || value.distribuicao > today())) errors.distribuicao = 'Informe uma data válida, até a data atual.';
  if (value.valorCausa !== '' && (!/^\d+(\.\d{1,2})?$/.test(String(value.valorCausa)) || Number(value.valorCausa) > 999999999999)) errors.valorCausa = 'Informe um valor monetário válido, positivo ou zero.';
  return errors;
}
export function validateRecord(kind,value) {
  const errors = {};
  if (!value.descricao?.trim()) errors.descricao = 'Informe uma descrição.';
  if (!value.responsavel?.trim()) errors.responsavel = 'Informe o responsável.';
  if (kind === 'movement') {
    if (!MOVEMENT_TYPES.includes(value.tipo)) errors.tipo = 'Selecione um tipo válido.';
    if (!validDate(value.data) || value.data > today()) errors.data = 'Informe uma data válida, até a data atual.';
  } else if (kind === 'deadline') {
    if (!DEADLINE_TYPES.includes(value.tipo)) errors.tipo = 'Selecione o tipo de prazo.';
    if (!validDate(value.data)) errors.data = 'Informe a data do prazo manualmente.';
    if (!DEADLINE_STATUSES.includes(value.status)) errors.status = 'Selecione uma situação válida.';
  } else if (kind === 'event') {
    if (!EVENT_TYPES.includes(value.tipo)) errors.tipo = 'Selecione o tipo de compromisso.';
    if (!validDate(value.data?.slice(0,10)) || !/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value.data)) errors.data = 'Informe data e horário válidos.';
    if (!EVENT_STATUSES.includes(value.status)) errors.status = 'Selecione uma situação válida.';
  } else errors.tipo = 'Tipo de registro inválido.';
  return errors;
}
export function caseStats(cases,reference=today()) {
  return { total:cases.length,ativos:cases.filter(item=>item.etapa!=='Arquivado').length,preparacao:cases.filter(item=>item.etapa===JUDICIAL_STAGES[0]).length,atrasados:cases.filter(item=>item.etapa!=='Arquivado'&&item.prazos.some(entry=>entry.status==='Aberto'&&deadlineInfo(entry.data,reference).tone==='late')).length };
}
export function queryCases(cases,clients,filters,sort) {
  const clientMap = new Map(clients.map(client=>[client.id,client.nome]));
  const search = normalizeText(filters.search).trim();
  return cases.map(item=>({...item,clienteNome:clientMap.get(item.clienteId)??'Cliente indisponível'})).filter(item=>(!search||[item.clienteNome,item.cnj,cnjMask(item.cnj),item.id,item.tribunal].some(value=>normalizeText(value).includes(search)))&&(!filters.etapa||item.etapa===filters.etapa)&&(!filters.tribunal||item.tribunal===filters.tribunal)&&(!filters.advogado||item.advogado===filters.advogado)).sort((a,b)=>String(a[sort.key]??'').localeCompare(String(b[sort.key]??''),'pt-BR',{numeric:true})*sort.direction);
}
export const chronological = records => [...records].sort((a,b)=>b.data.localeCompare(a.data)||String(b.createdAt??'').localeCompare(String(a.createdAt??'')));
