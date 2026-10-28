import { useContext, useState } from 'react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import ClientField from '../../clientes/components/ClientField.jsx';
import Button from '../../../components/ui/Button.jsx';
import useJudicialForm from '../useJudicialForm.js';
import '../../../styles/judicial.css';

export default function JudicialHandoff({procedure,onClose,onSaved,onDirtyChange}) {
  const {forwardProcedure}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [revision]=useState(procedure.revision);
  const {values,errors,change,form,message,saving,submit,cancel}=useJudicialForm({motivo:procedure.preparacaoJudicial?.motivo??'',confirmed:false},onDirtyChange);
  return <form ref={form} noValidate className="jud-record-form" onSubmit={event=>submit(event,()=>{
    const caseId=forwardProcedure(procedure.id,{...values,revision},user.nome);
    onSaved(`Processo ${caseId} criado em preparação. O procedimento original foi preservado.`);onClose();
  })}>
    <h4 className="text-sm font-semibold mb-3">Confirmar encaminhamento ao Judicial</h4>
    <p className="text-sm text-[#737373] mb-5">Será criado um registro judicial em “Aguardando distribuição”, sem CNJ. O cliente será reutilizado; contrato, movimentações, pendências e histórico extrajudicial permanecerão disponíveis.</p>
    {message&&<div className="client-alert mb-4" role="alert">{message}</div>}
    <ClientField label="Motivo do encaminhamento" required multiline maxLength={5000} value={values.motivo} error={errors.motivo} onChange={event=>change('motivo',event.target.value)}/>
    <label className="flex items-start gap-3 text-sm text-[#484c44] my-5"><input type="checkbox" className="mt-1 accent-[#547C68]" checked={values.confirmed} onChange={event=>change('confirmed',event.target.checked)}/>Confirmo a criação de um registro judicial demonstrativo vinculado a este procedimento.</label>
    <div className="flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={()=>cancel(onClose)}>Cancelar</Button><Button type="submit" disabled={saving||!values.confirmed}>{saving?'Encaminhando…':'Confirmar e criar processo'}</Button></div>
  </form>;
}
