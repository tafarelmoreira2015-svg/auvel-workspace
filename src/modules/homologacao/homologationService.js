import {createDemoStorage,DemoError} from '../../services/demoStorage.js';
import {clientService} from '../clientes/clientService.js';
import {normalizeText,today} from '../clientes/clientModel.js';
import {blankHomologation,debtReference,PROPOSAL_STATUSES,STAGES,toCents,validateAgreement,validateContact,validateHomologation,validateProposal} from './homologationModel.js';
const uuid=()=>crypto.randomUUID();const now=()=>new Date().toISOString();
const event=(descricao,autor)=>({id:uuid(),data:now(),createdAt:now(),descricao,autor});
const text=value=>String(value??'').trim();
const timestamp=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
const strings=(value,keys)=>keys.every(key=>typeof value[key]==='string');
const agreementShape=value=>value&&strings(value,['propostaId','valor','formaPagamento','parcelas','vencimento','statusPagamento','dataPagamento','evidenciaPagamento','dataQuitacao','evidenciaQuitacao','observacoes','autor'])&&['confirmado','pagamentoConfirmado','quitacaoConfirmada'].every(key=>typeof value[key]==='boolean')&&timestamp(value.createdAt)&&timestamp(value.updatedAt)&&(!value.referencia||typeof value.referencia.tipo==='string'&&toCents(value.referencia.valor)!==null);
function proposalEntry(values,actor,contactId=null){return {...values,id:uuid(),createdAt:now(),autor:actor,contactId};}
export function createHomologationService(getClients=()=>clientService.list(),getStorage=()=>window.localStorage){
  const storage=createDemoStorage(getStorage);
  function list(){
    const clients=getClients();
    return storage.collection('homologations',items=>new Set(items.map(item=>item?.id)).size===items.length&&items.every(item=>item&&typeof item.id==='string'&&typeof item.revision==='string'&&typeof item.requestId==='string'&&timestamp(item.createdAt)&&timestamp(item.updatedAt)
      &&Object.keys(blankHomologation()).every(key=>key==='saldoConfirmado'?typeof item[key]==='boolean':typeof item[key]==='string')&&!Object.keys(validateHomologation(item,clients)).length
      &&Array.isArray(item.historico)&&item.historico.every(entry=>entry&&strings(entry,['id','descricao','autor'])&&timestamp(entry.data)&&timestamp(entry.createdAt))
      &&Array.isArray(item.negociacoes)&&item.negociacoes.every(entry=>entry&&strings(entry,['id','data','banco','atendente','canal','protocolo','descricao','propostaRecebida','contrapropostaEnviada','responsavel','proximaAcao','retorno','autor'])&&!Object.keys(validateContact(entry)).length&&timestamp(entry.createdAt))
      &&Array.isArray(item.propostas)&&item.propostas.every(entry=>entry&&strings(entry,['id','data','valor','origem','condicoes','validade','status','observacoes','autor'])&&!Object.keys(validateProposal(entry)).length&&timestamp(entry.createdAt))
      &&Array.isArray(item.historicoAcordo)&&item.historicoAcordo.every(agreementShape)&&(item.acordo===null||agreementShape(item.acordo)&&!Object.keys(validateAgreement(item.acordo,item)).length)
    ),()=>[]);
  }
  function mutate(id,revision,actor,description,change){
    const records=list();const current=records.find(item=>item.id===id);
    if(!current)throw new DemoError('Homologação não encontrada. Atualize a lista.');
    if(current.revision!==revision)throw new DemoError('A homologação foi alterada em outra janela. Feche e reabra a pasta antes de continuar.');
    const next=change(current);
    const result=records.map(item=>item.id===id?{...next,revision:uuid(),updatedAt:now(),historico:[...current.historico,event(typeof description==='function'?description(current,next):description,actor)]}:item);
    storage.save('homologations',result);return result;
  }
  function save(values,actor,id){
    const clients=getClients();const errors=validateHomologation(values,clients);if(Object.keys(errors).length)throw new DemoError('Revise os campos destacados.',errors);
    const records=list();
    if(!id&&values.requestId&&records.some(item=>item.requestId===values.requestId))return records;
    if(!id&&clients.find(item=>item.id===values.clienteId)?.status==='Arquivado')throw new DemoError('Reative o cliente antes de abrir uma nova negociação.',{clienteId:'Cliente arquivado.'});
    if(values.numeroContrato?.trim()&&records.some(item=>item.id!==id&&item.clienteId===values.clienteId&&normalizeText(item.banco)===normalizeText(values.banco.trim())&&normalizeText(item.numeroContrato)===normalizeText(values.numeroContrato.trim())&&!['Cancelado','Concluído'].includes(item.etapa)))throw new DemoError('Já existe uma negociação ativa deste cliente, banco e contrato.',{numeroContrato:'Contrato já possui negociação ativa.'});
    const clean=Object.fromEntries(Object.keys(blankHomologation()).map(key=>[key,key==='saldoConfirmado'?values[key]:text(values[key])]));
    if(id)return mutate(id,values.revision,actor,(current)=>{
      const labels={banco:'instituição financeira',numeroContrato:'contrato',responsavel:'responsável',abertura:'data de abertura',observacoes:'observações',valorOriginal:'valor original',saldoAtualizado:'saldo atualizado',saldoConfirmado:'confirmação do saldo',propostaInicial:'proposta inicial',contrapropostaInicial:'contraproposta',valorNegociado:'valor negociado',validadeProposta:'validade da proposta',condicoesPagamento:'condições de pagamento',proximaAcao:'próxima ação'};
      return `Cadastro atualizado: ${Object.keys(clean).filter(key=>current[key]!==clean[key]).map(key=>key==='etapa'?`etapa (${current.etapa} → ${clean.etapa})`:labels[key]??key).join(', ')||'dados conferidos'}.`;
    },current=>{
      if(current.clienteId!==clean.clienteId)throw new DemoError('O cliente vinculado não pode ser substituído após a abertura.');
      return {...current,...clean};
    });
    const created={...clean,id:`HOM-${uuid().slice(0,8).toUpperCase()}`,requestId:values.requestId??uuid(),createdAt:now(),updatedAt:now(),revision:uuid(),negociacoes:[],propostas:[],acordo:null,historicoAcordo:[],historico:[event('Homologação demonstrativa aberta com cliente existente.',actor)]};
    const result=[created,...records];storage.save('homologations',result);return result;
  }
  function move(id,stage,actor,revision){
    if(!STAGES.includes(stage))throw new DemoError('Etapa inválida.');
    return mutate(id,revision,actor,current=>`Etapa alterada: ${current.etapa} → ${stage}.`,current=>({...current,etapa:stage}));
  }
  function addContact(id,values,actor,revision){
    const errors=validateContact(values);if(Object.keys(errors).length)throw new DemoError('Revise os dados do contato.',errors);
    return mutate(id,revision,actor,'Contato com a instituição financeira registrado.',current=>{
      if(values.data<current.abertura)throw new DemoError('O contato não pode ser anterior à abertura.',{data:'Data anterior à abertura.'});
      const contact={...Object.fromEntries(['data','banco','atendente','canal','protocolo','descricao','propostaRecebida','contrapropostaEnviada','responsavel','proximaAcao','retorno'].map(key=>[key,text(values[key])])),id:uuid(),createdAt:now(),autor:actor};
      const proposals=[...current.propostas];
      for(const [key,origin,status] of [['propostaRecebida','Banco','Recebida'],['contrapropostaEnviada','Contraproposta','Enviada']])if(contact[key]!=='')proposals.push(proposalEntry({data:contact.data,valor:contact[key],origem:origin,condicoes:'',validade:'',status,observacoes:`Registrada no contato ${contact.id}.`},actor,contact.id));
      return {...current,negociacoes:[...current.negociacoes,contact],propostas:proposals,proximaAcao:contact.proximaAcao||current.proximaAcao};
    });
  }
  function addProposal(id,values,actor,revision){
    const errors=validateProposal(values);if(Object.keys(errors).length)throw new DemoError('Revise os dados da proposta.',errors);
    if(values.status==='Aceita'&&values.validade&&values.validade<today())throw new DemoError('Não aceite uma proposta vencida. Registre uma nova proposta com validade atualizada.',{validade:'Proposta vencida.'});
    return mutate(id,revision,actor,`Proposta registrada: ${values.origem}, situação ${values.status}.`,current=>({...current,propostas:[...current.propostas,proposalEntry(Object.fromEntries(['data','valor','origem','condicoes','validade','status','observacoes'].map(key=>[key,text(values[key])])),actor)],...(values.status==='Aceita'?{etapa:'Acordo aceito',valorNegociado:values.valor}:{})}));
  }
  function changeProposal(id,proposalId,status,actor,revision){
    if(!PROPOSAL_STATUSES.includes(status))throw new DemoError('Situação de proposta inválida.');
    return mutate(id,revision,actor,`Situação da proposta ${proposalId}: ${status}.`,current=>{
      const proposal=current.propostas.find(item=>item.id===proposalId);if(!proposal)throw new DemoError('Proposta não encontrada.');
      if(current.acordo?.propostaId===proposalId&&status!=='Aceita')throw new DemoError('Esta proposta sustenta um acordo registrado. Preserve sua situação para manter o histórico financeiro.');
      if(status==='Aceita'&&proposal.status!=='Aceita'&&proposal.validade&&proposal.validade<today())throw new DemoError('A proposta expirou. Registre uma nova proposta antes de aceitar.');
      return {...current,propostas:current.propostas.map(item=>item.id===proposalId?{...item,status,updatedAt:now()}:item),...(status==='Aceita'?{etapa:'Acordo aceito',valorNegociado:proposal.valor}:{})};
    });
  }
  function saveAgreement(id,values,actor,revision){
    return mutate(id,revision,actor,(current,next)=>`Acordo ${current.acordo?'atualizado':'registrado'}: pagamento ${next.acordo.statusPagamento}.`,current=>{
      const errors=validateAgreement(values,current);if(Object.keys(errors).length)throw new DemoError('Revise os dados e confirmações do acordo.',errors);
      const previous=current.acordo;
      if(previous&&['Pago comprovado','Quitado comprovado'].includes(previous.statusPagamento)&&['propostaId','valor','formaPagamento','parcelas','vencimento'].some(key=>String(values[key])!==String(previous[key])))throw new DemoError('Os termos de um acordo com pagamento comprovado não podem ser alterados. Preserve os registros financeiros.');
      const agreement={...Object.fromEntries(['propostaId','valor','formaPagamento','parcelas','vencimento','statusPagamento','dataPagamento','evidenciaPagamento','dataQuitacao','evidenciaQuitacao','observacoes'].map(key=>[key,text(values[key])])),confirmado:true,pagamentoConfirmado:values.pagamentoConfirmado===true,quitacaoConfirmada:values.quitacaoConfirmada===true,referencia:previous?.referencia??debtReference(current),createdAt:previous?.createdAt??now(),updatedAt:now(),autor:actor};
      if(!['Pago comprovado','Quitado comprovado'].includes(agreement.statusPagamento)){agreement.dataPagamento='';agreement.evidenciaPagamento='';agreement.pagamentoConfirmado=false;}
      if(agreement.statusPagamento!=='Quitado comprovado'){agreement.dataQuitacao='';agreement.evidenciaQuitacao='';agreement.quitacaoConfirmada=false;}
      return {...current,acordo:agreement,valorNegociado:agreement.valor,historicoAcordo:previous?[...current.historicoAcordo,previous]:current.historicoAcordo};
    });
  }
  return {list,save,move,addContact,addProposal,changeProposal,saveAgreement};
}
export const homologationService=createHomologationService();
