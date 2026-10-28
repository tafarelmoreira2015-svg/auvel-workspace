import {useContext,useState} from 'react';
import {Save} from 'lucide-react';
import {AppContext} from '../../../contexts/AppContext.js';
import {AuthContext} from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import ClientField from '../../clientes/components/ClientField.jsx';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import {moneyInput,parseMoney,today} from '../../clientes/clientModel.js';
import useFormState from '../../judicial/useJudicialForm.js';
import {blankHomologation,STAGES} from '../homologationModel.js';

const financialFields=[['valorOriginal','Valor original da dívida'],['saldoAtualizado','Saldo atualizado informado'],['propostaInicial','Proposta inicial'],['contrapropostaInicial','Contraproposta'],['valorNegociado','Valor negociado']];
export default function HomologationForm({record,onClose,onSaved,onUnsavedChange}){
  const {clients,clientsLoading,clientsError,saveHomologation}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [initial]=useState(()=>record?structuredClone(record):{...blankHomologation(),requestId:crypto.randomUUID()});
  const {values,errors,change,setValues,form,dirty,message,saving,submit,cancel}=useFormState(initial,onUnsavedChange);
  const field=(key,label,type='text',options)=><ClientField key={key} label={label} type={type} value={values[key]} error={errors[key]} required={['banco','responsavel','abertura'].includes(key)} options={options} maxLength={500} max={key==='abertura'?today():undefined} onChange={event=>change(key,event.target.value)}/>;
  const selectClient=id=>{const client=clients.find(item=>item.id===id);setValues(previous=>({...previous,clienteId:id,banco:client?.banco??'',numeroContrato:client?.numeroContrato??'',responsavel:client?.responsavel??''}));};
  return <FloatingWindow title={record?'Editar homologação':'Nova homologação'} subtitle="Negociações bancárias · Modo demonstração" onClose={onClose} dirty={dirty}>
    <form ref={form} noValidate onSubmit={event=>submit(event,()=>{saveHomologation(values,user.nome,record?.id);onSaved(record?'Homologação atualizada.':'Homologação cadastrada.');})}>
      <div className="client-demo-notice">Somente informações fictícias. Não informe dados bancários reais ou documentos confidenciais. Campos financeiros não preenchidos permanecem sem valor.</div>
      {(message||clientsError)&&<div role="alert" className="client-alert m-6">{message||clientsError}</div>}
      <fieldset className="client-form-section"><legend><span>01</span> Cliente e acompanhamento</legend><p>Reutilize o cadastro central. Contratos diferentes podem ter negociações próprias.</p><div className="client-form-grid"><ClientField className="client-wide" label="Cliente vinculado" required disabled={Boolean(record)||clientsLoading} value={values.clienteId} error={errors.clienteId} options={[{value:'',label:'Selecione o cliente'},...clients.filter(client=>client.status!=='Arquivado'||client.id===values.clienteId).map(client=>({value:client.id,label:`${client.nome} · ${client.id}`}))]} onChange={event=>selectClient(event.target.value)}/>{field('banco','Instituição financeira')}{field('numeroContrato','Número do contrato')}{field('responsavel','Responsável interno')}{field('abertura','Data de abertura','date')}{field('etapa',record?'Etapa atual':'Situação inicial','text',STAGES)}{field('proximaAcao','Próxima ação')}</div></fieldset>
      <fieldset className="client-form-section"><legend><span>02</span> Informações financeiras</legend><p>Valores informados, sem simulação de oferta ou pagamento.</p><div className="client-form-grid">{financialFields.map(([key,label])=><ClientField key={key} label={`${label} (R$)`} value={moneyInput(values[key])} inputMode="decimal" error={errors[key]} maxLength={22} onChange={event=>change(key,parseMoney(event.target.value))}/>)}{field('validadeProposta','Validade da proposta','date')}<label className="hom-confirm client-wide"><input type="checkbox" checked={values.saldoConfirmado} onChange={event=>change('saldoConfirmado',event.target.checked)}/>Confirmo que o saldo atualizado informado foi conferido pela equipe e pode ser usado como referência.</label><ClientField className="client-wide" label="Condições de pagamento" multiline maxLength={5000} value={values.condicoesPagamento} onChange={event=>change('condicoesPagamento',event.target.value)}/></div>{record?.acordo&&<p className="text-xs text-[#737373] mt-5">A referência registrada no acordo é preservada. Alterar estes valores não modifica o acordo ou comprovações existentes.</p>}</fieldset>
      <fieldset className="client-form-section"><legend><span>03</span> Observações internas</legend><p>Organize as informações de apoio à negociação.</p><ClientField label="Observações" multiline maxLength={5000} value={values.observacoes} onChange={event=>change('observacoes',event.target.value)}/></fieldset>
      <footer className="client-form-footer"><span className="text-xs text-[#737373]">* Campos obrigatórios · Armazenamento local</span><div className="flex gap-2"><Button variant="secondary" onClick={()=>cancel(onClose)}>Cancelar</Button><Button type="submit" icon={Save} disabled={saving||clientsLoading||Boolean(clientsError)}>{saving?'Salvando…':'Salvar homologação'}</Button></div></footer>
    </form>
  </FloatingWindow>;
}
