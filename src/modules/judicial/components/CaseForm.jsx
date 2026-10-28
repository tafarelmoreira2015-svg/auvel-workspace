import { useContext } from 'react';
import { Save } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import ClientField from '../../clientes/components/ClientField.jsx';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import { moneyInput, parseMoney, today } from '../../clientes/clientModel.js';
import { blankCase, cnjMask, JUDICIAL_STAGES } from '../judicialModel.js';
import useJudicialForm from '../useJudicialForm.js';

const fields=[['cnj','Número do processo CNJ'],['tribunal','Tribunal'],['comarca','Comarca'],['vara','Vara'],['classe','Classe processual'],['assunto','Assunto'],['parteContraria','Parte contrária'],['advogado','Advogado responsável'],['oab','Registro OAB (UF e número)'],['distribuicao','Data de distribuição','date'],['valorCausa','Valor da causa (R$)'],['etapa','Etapa atual']];
export default function CaseForm({judicialCase,onClose,onSaved,onUnsavedChange}) {
  const {clients,clientsLoading,clientsError,saveCase}=useContext(AppContext);
  const {user}=useContext(AuthContext);
  const {values,errors,change,form,dirty,message,saving,submit,cancel}=useJudicialForm(judicialCase?structuredClone(judicialCase):blankCase(),onUnsavedChange);
  return <FloatingWindow title={judicialCase?'Editar processo':'Novo processo'} subtitle="Judicial · Cadastro demonstrativo" onClose={onClose} dirty={dirty}>
    <form ref={form} noValidate onSubmit={event=>submit(event,()=>{saveCase(values,user.nome,judicialCase?.id);onSaved(judicialCase?'Processo atualizado.':'Processo cadastrado.');})}>
      <div className="client-demo-notice">Somente dados fictícios. Não há consulta oficial aos tribunais. O CNJ é opcional durante a preparação.</div>
      {(message||clientsError)&&<div role="alert" className="client-alert m-6">{message||clientsError}</div>}
      <fieldset className="client-form-section"><legend><span>01</span> Cliente vinculado</legend><p>Reutilize o cadastro central, sem duplicar dados pessoais.</p><ClientField label="Cliente" required disabled={Boolean(judicialCase)||clientsLoading} value={values.clienteId} error={errors.clienteId} options={[{value:'',label:'Selecione um cliente'},...clients.filter(client=>client.status!=='Arquivado'||client.id===values.clienteId).map(client=>({value:client.id,label:`${client.nome} · ${client.id}`}))]} onChange={event=>change('clienteId',event.target.value)}/></fieldset>
      <fieldset className="client-form-section"><legend><span>02</span> Dados processuais</legend><p>Campos ainda não definidos podem ser preenchidos após a distribuição.</p><div className="client-form-grid">{fields.map(([key,label,type='text'])=><ClientField key={key} label={label} type={type} required={key==='assunto'} value={key==='cnj'?cnjMask(values.cnj):key==='valorCausa'?moneyInput(values.valorCausa):values[key]} error={errors[key]} max={type==='date'?today():undefined} inputMode={key==='cnj'?'numeric':key==='valorCausa'?'decimal':undefined} maxLength={key==='cnj'?25:500} placeholder={key==='cnj'?'Opcional · aguardando distribuição':undefined} options={key==='etapa'?JUDICIAL_STAGES:undefined} onChange={event=>change(key,key==='cnj'?cnjMask(event.target.value):key==='valorCausa'?parseMoney(event.target.value):event.target.value)}/>)}</div></fieldset>
      <fieldset className="client-form-section"><legend><span>03</span> Observações internas</legend><p>Informações administrativas de apoio ao acompanhamento.</p><ClientField label="Observações" multiline maxLength={5000} value={values.observacoes} onChange={event=>change('observacoes',event.target.value)}/></fieldset>
      <footer className="client-form-footer"><span className="text-xs text-[#737373]">* Campos obrigatórios · Armazenamento local</span><div className="flex gap-2"><Button variant="secondary" onClick={()=>cancel(onClose)}>Cancelar</Button><Button type="submit" icon={Save} disabled={saving||clientsLoading||Boolean(clientsError)}>{saving?'Salvando…':'Salvar processo'}</Button></div></footer>
    </form>
  </FloatingWindow>;
}
