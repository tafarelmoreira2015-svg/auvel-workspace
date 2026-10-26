import { useContext, useEffect, useRef, useState } from 'react';
import { Save } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import ClientField from '../../clientes/components/ClientField.jsx';
import FloatingWindow from '../../clientes/components/FloatingWindow.jsx';
import { blankProcedure, PRIORITIES, STAGES, validateProcedure } from '../procedureModel.js';
import { today } from '../../clientes/clientModel.js';

export default function ProcedureForm({ procedure,onClose,onSaved,onUnsavedChange }) {
  const {clients,clientsLoading,clientsError,saveProcedure} = useContext(AppContext);
  const {user} = useContext(AuthContext);
  const [values,setValues] = useState(() => procedure ? {...procedure} : blankProcedure());
  const [initial] = useState(() => JSON.stringify(values));
  const [errors,setErrors] = useState({});
  const [message,setMessage] = useState('');
  const [saving,setSaving] = useState(false);
  const form = useRef(null);
  const dirty = initial !== JSON.stringify(values);
  useEffect(() => { onUnsavedChange?.(dirty); return () => onUnsavedChange?.(false); },[dirty,onUnsavedChange]);
  useEffect(() => { if (!dirty) return; const warn = event => {event.preventDefault();event.returnValue='';}; window.addEventListener('beforeunload',warn);return () => window.removeEventListener('beforeunload',warn); },[dirty]);
  const change = (key,value) => { setValues(previous => ({...previous,[key]:value}));setErrors(previous => ({...previous,[key]:undefined})); };
  const chooseClient = id => {
    const client = clients.find(item => item.id === id);
    setValues(previous => ({...previous,clienteId:id,banco:client?.banco ?? '',numeroContrato:client?.numeroContrato ?? '',servico:client?.servico ?? '',responsavel:client?.responsavel ?? ''}));
    setErrors({});
  };
  const submit = async event => {
    event.preventDefault(); const checked = validateProcedure(values,clients); setErrors(checked);setMessage('');
    if (Object.keys(checked).length) { setMessage('Revise os campos destacados.'); requestAnimationFrame(() => form.current?.querySelector('[aria-invalid="true"]')?.focus()); return; }
    setSaving(true);
    try { await Promise.resolve(); saveProcedure(values,user.nome,procedure?.id);onSaved(procedure ? 'Procedimento atualizado.' : 'Procedimento cadastrado.'); }
    catch (error) { setMessage(error.message);setErrors(error.fields ?? {});requestAnimationFrame(() => (form.current?.querySelector('[aria-invalid="true"]') ?? form.current?.querySelector('[role="alert"]'))?.scrollIntoView({block:'center'})); }
    finally { setSaving(false); }
  };
  const field = (key,label,type='text',options) => <ClientField key={key} label={label} value={values[key]} type={type} options={options} error={errors[key]} required={['clienteId','banco','servico','descricao','responsavel','abertura'].includes(key)} multiline={['descricao','observacoes'].includes(key) || undefined} maxLength={['descricao','observacoes'].includes(key)?5000:500} max={key==='abertura'?today():undefined} min={key==='prazo'?values.abertura:undefined} onChange={event=>change(key,event.target.value)} />;
  return <FloatingWindow title={procedure?'Editar procedimento':'Novo procedimento'} subtitle="Extrajudicial · Gestão administrativa" onClose={onClose} dirty={dirty}>
    <form ref={form} onSubmit={submit} noValidate><div className="client-demo-notice">Modo demonstração. Utilize somente informações fictícias; não anexe documentos nem informe dados confidenciais.</div>
      {(message || clientsError) && <div role="alert" className="client-alert m-6">{message || clientsError}</div>}
      <fieldset className="client-form-section"><legend><span>01</span> Cliente e contratação</legend><p>Selecione um cadastro existente. O vínculo será preservado após a abertura.</p><div className="client-form-grid"><ClientField className="client-wide" label="Cliente vinculado" required value={values.clienteId} error={errors.clienteId} disabled={Boolean(procedure) || clientsLoading} options={[{value:'',label:clientsLoading?'Carregando clientes…':'Selecione o cliente'},...clients.filter(client=>client.status!=='Arquivado'||client.id===values.clienteId).map(client=>({value:client.id,label:`${client.nome} · ${client.id}${client.status==='Arquivado'?' · Arquivado':''}`}))]} onChange={event=>chooseClient(event.target.value)} />{field('banco','Banco')}{field('numeroContrato','Número do contrato')}{field('servico','Serviço contratado')}</div></fieldset>
      <fieldset className="client-form-section"><legend><span>02</span> Acompanhamento administrativo</legend><p>Organize o responsável, a etapa e os próximos passos.</p><div className="client-form-grid">{field('responsavel','Responsável administrativo')}{field('abertura','Data de abertura','date')}{field('prioridade','Prioridade','text',PRIORITIES)}{field('etapa',procedure?'Etapa atual':'Etapa inicial','text',STAGES)}{field('prazo','Prazo interno','date')}{field('proximaAcao','Próxima ação')}<div className="client-wide">{field('descricao','Descrição da demanda')}</div><div className="client-wide">{field('observacoes','Observações')}</div></div></fieldset>
      <footer className="client-form-footer"><span className="text-xs text-[#737373]">* Campos obrigatórios · Salvo neste navegador</span><div className="flex gap-2"><Button variant="secondary" onClick={()=>{if(!dirty||window.confirm('Descartar as alterações não salvas?'))onClose();}}>Cancelar</Button><Button type="submit" icon={Save} disabled={saving||clientsLoading||Boolean(clientsError)}>{saving?'Salvando…':'Salvar procedimento'}</Button></div></footer>
    </form>
  </FloatingWindow>;
}
