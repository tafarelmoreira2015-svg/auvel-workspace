import {useContext,useState} from 'react';
import {AppContext} from '../../../contexts/AppContext.js';
import {AuthContext} from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import ClientField from '../../clientes/components/ClientField.jsx';
import {moneyInput,parseMoney,today} from '../../clientes/clientModel.js';
import useFormState from '../../judicial/useJudicialForm.js';
import {CHANNELS,PROPOSAL_ORIGINS,PROPOSAL_STATUSES} from '../homologationModel.js';

export default function NegotiationForm({record,kind,onClose,onSaved,onDirtyChange}){
  const {addHomologationContact,addHomologationProposal}=useContext(AppContext);const {user}=useContext(AuthContext);const [revision]=useState(record.revision);
  const initial=kind==='contact'?{data:today(),banco:record.banco,atendente:'',canal:CHANNELS[0],protocolo:'',descricao:'',propostaRecebida:'',contrapropostaEnviada:'',responsavel:record.responsavel,proximaAcao:'',retorno:''}:{data:today(),valor:'',origem:'Banco',condicoes:'',validade:'',status:'Em análise',observacoes:''};
  const {values,errors,change,form,message,saving,submit,cancel}=useFormState(initial,onDirtyChange);
  const field=(key,label,type='text',options)=><ClientField key={key} label={label} type={type} options={options} value={values[key]} error={errors[key]} multiline={['descricao','condicoes','observacoes'].includes(key)||undefined} maxLength={['descricao','condicoes','observacoes'].includes(key)?5000:500} max={key==='data'?today():undefined} min={['retorno','validade'].includes(key)?values.data:undefined} onChange={event=>change(key,event.target.value)}/>;
  const money=(key,label)=><ClientField key={key} label={`${label} (R$)`} inputMode="decimal" value={moneyInput(values[key])} error={errors[key]} maxLength={22} onChange={event=>change(key,parseMoney(event.target.value))}/>;
  return <form className="hom-record-form" ref={form} noValidate onSubmit={event=>submit(event,()=>{if(kind==='contact')addHomologationContact(record.id,values,user.nome,revision);else addHomologationProposal(record.id,values,user.nome,revision);onSaved(kind==='contact'?'Contato registrado e propostas preservadas no histórico.':'Proposta registrada.');onClose();})}>
    <h4 className="text-sm font-semibold mb-5">{kind==='contact'?'Registrar contato com o banco':'Registrar proposta / contraproposta'}</h4>{message&&<div role="alert" className="client-alert mb-4">{message}</div>}
    <div className="client-form-grid">{field('data',kind==='contact'?'Data do contato':'Data da proposta','date')}{kind==='contact'?<>{field('banco','Instituição financeira')}{field('atendente','Atendente (se informado)')}{field('canal','Canal','text',CHANNELS)}{field('protocolo','Número do protocolo')}{field('responsavel','Responsável interno')}<div className="client-wide">{field('descricao','Descrição do atendimento')}</div>{money('propostaRecebida','Proposta recebida')}{money('contrapropostaEnviada','Contraproposta enviada')}{field('proximaAcao','Próxima ação')}{field('retorno','Retorno previsto','date')}</>:<>{money('valor','Valor da proposta')}{field('origem','Origem','text',PROPOSAL_ORIGINS)}{field('status','Situação','text',PROPOSAL_STATUSES)}{field('validade','Validade','date')}<div className="client-wide">{field('condicoes','Condições de pagamento')}</div><div className="client-wide">{field('observacoes','Observações')}</div></>}</div>
    {kind==='proposal'&&<p className="text-xs text-[#737373] mt-5">Aceitar uma proposta não comprova pagamento ou quitação. Novos valores devem ser registrados em uma nova proposta para preservar o histórico.</p>}
    <div className="flex justify-end gap-2 mt-5"><Button variant="secondary" onClick={()=>cancel(onClose)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving?'Salvando…':'Salvar registro'}</Button></div>
  </form>;
}
