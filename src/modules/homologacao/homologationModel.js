import { normalizeText, today } from '../clientes/clientModel.js';
import { validDate } from '../extrajudicial/procedureModel.js';

export const STAGES=['Cliente recebido','Análise documental','Preparação da negociação','Contato com banco','Aguardando retorno','Proposta recebida','Contraproposta enviada','Acordo aceito','Aguardando pagamento','Aguardando formalização','Concluído','Suspenso','Cancelado'];
export const PROPOSAL_STATUSES=['Em análise','Enviada','Recebida','Aceita','Recusada','Expirada'];
export const PROPOSAL_ORIGINS=['Banco','Contraproposta'];
export const CHANNELS=['Telefone','E-mail','WhatsApp','Portal bancário','Presencial','Outro'];
export const PAYMENT_STATUSES=['Pendente','Em andamento','Pago comprovado','Quitado comprovado'];
export const MONEY_FIELDS=['valorOriginal','saldoAtualizado','propostaInicial','contrapropostaInicial','valorNegociado'];
export const blankHomologation=()=>({clienteId:'',banco:'',numeroContrato:'',responsavel:'',abertura:today(),etapa:STAGES[0],observacoes:'',valorOriginal:'',saldoAtualizado:'',saldoConfirmado:false,propostaInicial:'',contrapropostaInicial:'',valorNegociado:'',validadeProposta:'',condicoesPagamento:'',proximaAcao:''});
export function toCents(value){
  if(value===''||value==null)return null;
  if(!/^(0|[1-9]\d{0,10})(\.\d{1,2})?$/.test(String(value)))return null;
  const [whole,fraction='']=String(value).split('.');
  const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(cents)?cents:null;
}
export const fromCents=value=>`${value<0?'-':''}${Math.trunc(Math.abs(value)/100)}.${String(Math.abs(value)%100).padStart(2,'0')}`;
export function debtReference(value){
  if(value.saldoConfirmado&&toCents(value.saldoAtualizado)!==null)return {tipo:'Saldo atualizado confirmado',valor:value.saldoAtualizado};
  if(toCents(value.valorOriginal)!==null)return {tipo:'Valor original informado',valor:value.valorOriginal};
  return null;
}
export function discountSummary(value){
  const agreed=Boolean(value.acordo?.confirmado);
  const reference=agreed?value.acordo.referencia:debtReference(value);
  const negotiated=agreed?value.acordo.valor:value.valorNegociado;
  const base=reference?toCents(reference.valor):null;
  const amount=toCents(negotiated);
  if(base===null||amount===null)return {available:false,agreed,reference,reason:'Informe uma referência válida e o valor negociado para calcular.'};
  if(base===0)return {available:false,agreed,reference,reason:'O saldo de referência é zero. O percentual não pode ser calculado.'};
  const difference=base-amount;
  const absolute=BigInt(Math.abs(difference));const divisor=BigInt(base);
  const percentage=Number((absolute*10000n+divisor/2n)/divisor)/100*(difference<0?-1:1);
  return {available:true,agreed,reference,negotiated,amount:fromCents(difference),percentage,aboveReference:difference<0};
}
export function validateHomologation(value,clients){
  const errors={};
  if(!clients.some(item=>item.id===value.clienteId))errors.clienteId='Selecione um cliente existente.';
  for(const [key,label] of [['banco','Instituição financeira'],['responsavel','Responsável']])if(!value[key]?.trim())errors[key]=`${label} é obrigatório.`;
  if(!validDate(value.abertura)||value.abertura>today())errors.abertura='Informe uma data válida, até a data atual.';
  if(!STAGES.includes(value.etapa))errors.etapa='Selecione uma etapa válida.';
  for(const key of MONEY_FIELDS)if(value[key]!==''&&toCents(value[key])===null)errors[key]='Informe um valor monetário válido, positivo ou zero.';
  if(typeof value.saldoConfirmado!=='boolean')errors.saldoConfirmado='Confirme a situação do saldo.';
  if(value.saldoConfirmado&&toCents(value.saldoAtualizado)===null)errors.saldoAtualizado='Informe o saldo antes de confirmá-lo.';
  if(value.validadeProposta&&!validDate(value.validadeProposta))errors.validadeProposta='Informe uma data válida.';
  return errors;
}
export function validateContact(value){
  const errors={};
  if(!validDate(value.data)||value.data>today())errors.data='Informe uma data válida, até a data atual.';
  for(const [key,label] of [['banco','Instituição financeira'],['descricao','Descrição do atendimento'],['responsavel','Responsável']])if(!value[key]?.trim())errors[key]=`${label} é obrigatório.`;
  if(!CHANNELS.includes(value.canal))errors.canal='Selecione o canal de atendimento.';
  for(const key of ['propostaRecebida','contrapropostaEnviada'])if(value[key]!==''&&value[key]!=null&&toCents(value[key])===null)errors[key]='Informe um valor monetário válido.';
  if(value.retorno&&(!validDate(value.retorno)||value.retorno<value.data))errors.retorno='O retorno deve ser igual ou posterior ao contato.';
  return errors;
}
export function validateProposal(value){
  const errors={};
  if(!validDate(value.data)||value.data>today())errors.data='Informe uma data válida, até a data atual.';
  if(toCents(value.valor)===null)errors.valor='Informe o valor da proposta.';
  if(!PROPOSAL_ORIGINS.includes(value.origem))errors.origem='Selecione a origem.';
  if(!PROPOSAL_STATUSES.includes(value.status))errors.status='Selecione uma situação válida.';
  if(value.validade&&(!validDate(value.validade)||value.validade<value.data))errors.validade='A validade deve ser igual ou posterior à proposta.';
  return errors;
}
export function proposalStatus(proposal,reference=today()){
  return ['Em análise','Enviada','Recebida'].includes(proposal.status)&&proposal.validade&&proposal.validade<reference?'Expirada':proposal.status;
}
export function validateAgreement(value,record){
  const errors={};const proposal=record.propostas.find(item=>item.id===value.propostaId);
  if(!proposal||proposal.status!=='Aceita')errors.propostaId='Selecione uma proposta aceita.';
  if(value.confirmado!==true)errors.confirmado='Confirme explicitamente os termos do acordo.';
  if(toCents(value.valor)===null)errors.valor='Informe o valor acordado.';
  else if(proposal&&toCents(proposal.valor)!==toCents(value.valor))errors.valor='O valor deve corresponder à proposta aceita. Registre outra proposta se os termos mudaram.';
  if(!value.formaPagamento?.trim())errors.formaPagamento='Informe a forma de pagamento.';
  if(!/^\d+$/.test(String(value.parcelas))||Number(value.parcelas)<1||Number(value.parcelas)>10000)errors.parcelas='Informe de 1 a 10.000 parcelas.';
  if(!validDate(value.vencimento))errors.vencimento='Informe o vencimento.';
  if(!PAYMENT_STATUSES.includes(value.statusPagamento))errors.statusPagamento='Selecione a situação do pagamento.';
  const paid=['Pago comprovado','Quitado comprovado'].includes(value.statusPagamento);
  if(paid&&(value.pagamentoConfirmado!==true||!value.evidenciaPagamento?.trim()||!validDate(value.dataPagamento)||value.dataPagamento>today()))errors.evidenciaPagamento='Para confirmar o pagamento, registre a data, a referência da evidência conferida e a confirmação explícita.';
  if(value.statusPagamento==='Quitado comprovado'&&(value.quitacaoConfirmada!==true||!value.evidenciaQuitacao?.trim()||!validDate(value.dataQuitacao)||value.dataQuitacao>today()||value.dataQuitacao<value.dataPagamento))errors.evidenciaQuitacao='Para confirmar a quitação, registre evidência, confirmação e data válida igual ou posterior ao pagamento.';
  return errors;
}
export function homologationStats(records=[]){
  return {total:records.length,negociacao:records.filter(item=>!['Concluído','Cancelado','Suspenso'].includes(item.etapa)).length,aguardando:records.filter(item=>item.etapa==='Aguardando retorno').length,aceitos:records.filter(item=>item.etapa==='Acordo aceito'||item.acordo?.confirmado||item.propostas?.some(proposal=>proposal.status==='Aceita')).length,concluidos:records.filter(item=>item.etapa==='Concluído').length};
}
export const chronological=items=>[...items].sort((a,b)=>b.data.localeCompare(a.data)||b.createdAt.localeCompare(a.createdAt));
export function queryHomologations(records,clients,filters,sort){
  const names=new Map(clients.map(item=>[item.id,item.nome]));const search=normalizeText(filters.search).trim();
  return records.map(item=>({...item,clienteNome:names.get(item.clienteId)??'Cliente indisponível'})).filter(item=>(!search||[item.clienteNome,item.banco,item.numeroContrato].some(value=>normalizeText(value).includes(search)))&&(!filters.banco||item.banco===filters.banco)&&(!filters.etapa||item.etapa===filters.etapa)&&(!filters.responsavel||item.responsavel===filters.responsavel)).sort((a,b)=>String(a[sort.key]??'').localeCompare(String(b[sort.key]??''),'pt-BR',{numeric:true})*sort.direction);
}
