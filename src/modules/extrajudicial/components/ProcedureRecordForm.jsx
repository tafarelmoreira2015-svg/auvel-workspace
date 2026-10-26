import { useContext, useEffect, useRef, useState } from 'react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import ClientField from '../../clientes/components/ClientField.jsx';
import Button from '../../../components/ui/Button.jsx';
import { MOVEMENT_TYPES } from '../procedureModel.js';
import { today } from '../../clientes/clientModel.js';

export default function ProcedureRecordForm({kind,procedure,onClose,onSaved,onDirtyChange}) {
  const context=useContext(AppContext);const {user}=useContext(AuthContext);
  const [revision]=useState(procedure.revision);
  const [values,setValues]=useState({tipo:MOVEMENT_TYPES[0],data:today(),descricao:'',responsavel:user.nome,proximaAcao:'',prazo:'',motivo:''});
  const [initial]=useState(()=>JSON.stringify(values));
  const [errors,setErrors]=useState({});const [message,setMessage]=useState('');const [saving,setSaving]=useState(false);
  const form=useRef(null);const dirty=initial!==JSON.stringify(values);
  useEffect(()=>{onDirtyChange(dirty);return()=>onDirtyChange(false);},[dirty,onDirtyChange]);
  const change=(key,value)=>{setValues(previous=>({...previous,[key]:value}));setErrors(previous=>({...previous,[key]:undefined}));};
  const submit=async event=>{
    event.preventDefault();setSaving(true);setMessage('');setErrors({});
    try {await Promise.resolve();if(kind==='movement')context.addProcedureMovement(procedure.id,values,user.nome,revision);else if(kind==='pending')context.addProcedurePending(procedure.id,values,user.nome,revision);else context.prepareProcedureJudicial(procedure.id,values.motivo,user.nome,revision);onSaved(kind==='prepare'?'Preparação administrativa registrada. Nenhum processo judicial foi criado.':'Registro salvo no procedimento.');onClose();}
    catch(error){setMessage(error.message);setErrors(error.fields??{});requestAnimationFrame(()=>form.current?.querySelector('[aria-invalid="true"]')?.focus());}finally{setSaving(false);}
  };
  const field=(key,label,type='text',options)=> <ClientField key={key} label={label} value={values[key]} type={type} options={options} error={errors[key]} required={['data','descricao','responsavel','motivo'].includes(key)} multiline={['descricao','motivo'].includes(key)||undefined} maxLength={['descricao','motivo'].includes(key)?5000:500} min={key==='data'?procedure.abertura:key==='prazo'?kind==='movement'?values.data:procedure.abertura:undefined} max={key==='data'?today():undefined} onChange={event=>change(key,event.target.value)}/>;
  return <form ref={form} className="ext-record-form" onSubmit={submit} noValidate><h4 className="font-semibold mb-4">{kind==='movement'?'Registrar movimentação':kind==='pending'?'Adicionar pendência':'Preparar encaminhamento ao Judicial'}</h4>{message&&<div role="alert" className="client-alert mb-4">{message}</div>}
    {kind==='prepare'?<><p className="text-sm text-[#737373] mb-4">A ação registra o estado “Pronto para judicialização”, o motivo, a data e o responsável. O cliente, os contratos e as movimentações serão preservados. A transferência efetiva estará disponível na Fase 4.</p>{field('motivo','Motivo da preparação')}</>:<div className="client-form-grid">{kind==='movement'&&<>{field('tipo','Tipo de movimentação','text',MOVEMENT_TYPES)}{field('data','Data','date')}{field('responsavel','Responsável')}{field('proximaAcao','Próxima ação')}</>}<div className="client-wide">{field('descricao',kind==='pending'?'Descrição da pendência':'Descrição')}</div>{field('prazo','Prazo interno','date')}</div>}
    <div className="flex justify-end gap-2 mt-5"><Button variant="secondary" onClick={()=>{if(!dirty||window.confirm('Descartar o registro não salvo?'))onClose();}}>Cancelar</Button><Button type="submit" disabled={saving}>{saving?'Salvando…':kind==='prepare'?'Confirmar preparação':'Salvar registro'}</Button></div>
  </form>;
}
