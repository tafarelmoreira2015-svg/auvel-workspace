import { useContext, useState } from 'react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import ClientField from '../../clientes/components/ClientField.jsx';
import { today } from '../../clientes/clientModel.js';
import { DEADLINE_STATUSES, DEADLINE_TYPES, EVENT_STATUSES, EVENT_TYPES, MOVEMENT_TYPES } from '../judicialModel.js';
import useJudicialForm from '../useJudicialForm.js';

export default function CaseRecordForm({kind,judicialCase,record,onClose,onSaved,onDirtyChange}) {
  const {saveCaseRecord}=useContext(AppContext);const {user}=useContext(AuthContext);
  const [revision]=useState(judicialCase.revision);
  const {values,errors,change,form,message,saving,submit,cancel}=useJudicialForm(record??{tipo:kind==='movement'?MOVEMENT_TYPES[0]:kind==='deadline'?DEADLINE_TYPES[0]:EVENT_TYPES[0],data:kind==='event'?`${today()}T09:00`:today(),descricao:'',responsavel:user.nome,observacoes:'',proximaAcao:'',status:kind==='deadline'?'Aberto':kind==='event'?'Agendado':'Registrado',local:''},onDirtyChange);
  const field=(key,label,type='text',options)=> <ClientField key={key} label={label} value={values[key]??''} error={errors[key]} type={type} options={options} required={['data','descricao','responsavel'].includes(key)} multiline={['descricao','observacoes'].includes(key)||undefined} maxLength={['descricao','observacoes'].includes(key)?5000:500} max={key==='data'&&kind==='movement'?today():undefined} onChange={event=>change(key,event.target.value)}/>;
  return <form className="jud-record-form" ref={form} noValidate onSubmit={event=>submit(event,()=>{saveCaseRecord(judicialCase.id,kind,values,user.nome,revision,record?.id);onSaved('Registro salvo e alteração incluída no histórico.');onClose();})}>
    <h4 className="text-sm font-semibold mb-4">{kind==='movement'?'Registrar movimentação':kind==='deadline'?record?'Editar prazo':'Cadastrar prazo':record?'Editar audiência/compromisso':'Cadastrar audiência/compromisso'}</h4>
    {kind==='deadline'&&<p className="text-xs text-[#737373] mb-5">Informe a data manualmente. O sistema não calcula prazos legais, dias úteis, suspensões ou feriados.</p>}
    {message&&<div role="alert" className="client-alert mb-4">{message}</div>}
    <div className="client-form-grid">{field('tipo','Tipo','text',kind==='movement'?MOVEMENT_TYPES:kind==='deadline'?DEADLINE_TYPES:EVENT_TYPES)}{field('data',kind==='event'?'Data e horário':'Data',kind==='event'?'datetime-local':'date')}{field('responsavel','Responsável')}{kind!=='movement'&&field('status','Situação','text',kind==='deadline'?DEADLINE_STATUSES:EVENT_STATUSES)}{kind==='event'&&field('local','Local / sala / modalidade')}<div className="client-wide">{field('descricao','Descrição')}</div>{kind==='movement'&&<div className="client-wide">{field('proximaAcao','Próxima ação')}</div>}<div className="client-wide">{field('observacoes','Observações')}</div></div>
    <div className="flex justify-end gap-2 mt-5"><Button variant="secondary" onClick={()=>cancel(onClose)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving?'Salvando…':'Salvar registro'}</Button></div>
  </form>;
}
