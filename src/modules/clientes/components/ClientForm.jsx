import { useContext, useEffect, useRef, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { AuthContext } from '../../../contexts/AuthContext.js';
import { AppContext } from '../../../contexts/AppContext.js';
import Button from '../../../components/ui/Button.jsx';
import ClientField from './ClientField.jsx';
import FloatingWindow from './FloatingWindow.jsx';
import { cepMask, documentMask, emptyClient, moneyInput, parseMoney, phoneMask, SERVICES, STATES, STATUSES, today, validateClient } from '../clientModel.js';

const personal = [
  ['nome','Nome completo do titular','text',true], ['contratante','Nome do contratante (se houver)'],
  ['documento','CPF/CNPJ','document',true], ['rg','RG'], ['nascimento','Data de nascimento','date'], ['telefone','Telefone','phone',true],
  ['email','E-mail','email'], ['cep','CEP','cep'], ['endereco','Endereço'], ['numero','Número'], ['complemento','Complemento'], ['bairro','Bairro'], ['cidade','Cidade'], ['estado','Estado','state'],
];
const contractual = [
  ['banco','Instituição financeira','text',true], ['numeroContrato','Número do contrato'], ['dataContrato','Data do contrato','date'], ['tipoContrato','Tipo de contrato'],
  ['valorContrato','Valor do contrato','money'], ['saldoDevedor','Saldo devedor informado','money'], ['parcelas','Quantidade de parcelas','integer'], ['parcelasAtraso','Parcelas em atraso','integer'], ['servico','Serviço contratado','service',true],
];
const optional = [
  ['entrada','Valor de entrada','money'], ['valorBem','Valor do veículo / empréstimo / imóvel','money'], ['jurosMensal','Taxa de juros A.M. (%)','rate'], ['jurosAnual','Taxa de juros A.A. (%)','rate'],
  ['iof','IOF','money'], ['iofAdicional','IOF adicional','money'], ['valorFinanciado','Valor financiado','money'], ['jurosAplicada','Taxa de juros aplicada (%)','rate'], ['registro','Taxa de registro de contrato','money'], ['tarifaCadastro','Tarifa de cadastro','money'], ['tarifaAvaliacao','Tarifa de avaliação','money'],
];

export default function ClientForm({ client, onClose, onSaved, onUnsavedChange }) {
  const { user } = useContext(AuthContext);
  const { saveClient } = useContext(AppContext);
  const [values, setValues] = useState(() => client ? structuredClone(client) : emptyClient());
  const [initial] = useState(() => JSON.stringify(values));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const form = useRef(null);
  const dirty = initial !== JSON.stringify(values);
  useEffect(() => { onUnsavedChange?.(dirty); return () => onUnsavedChange?.(false); }, [dirty,onUnsavedChange]);
  useEffect(() => {
    if (!dirty) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload',warn);
    return () => window.removeEventListener('beforeunload',warn);
  }, [dirty]);
  const update = (key, value) => { setValues(previous => ({ ...previous, [key]: value })); setErrors(previous => ({ ...previous, [key]: undefined })); };
  const field = ([key,label,kind='text',required=false]) => {
    const format = { document:documentMask, phone:phoneMask, cep:cepMask, money:moneyInput }[kind];
    const options = kind === 'state' ? [{ value:'',label:'Selecione a UF' }, ...STATES] : kind === 'service' ? SERVICES : kind === 'status' ? STATUSES : undefined;
    return <ClientField key={key} name={key} label={kind === 'money' ? `${label} (R$)` : label} error={errors[key]} required={required} value={format ? format(values[key]) : values[key]} type={['date','email'].includes(kind) ? kind : ['integer','rate'].includes(kind) ? 'number' : 'text'} min={['integer','rate'].includes(kind) ? '0' : undefined} step={kind === 'integer' ? '1' : kind === 'rate' ? '0.0001' : undefined} max={kind === 'date' ? today() : undefined} maxLength={kind === 'document' ? 18 : kind === 'phone' ? 16 : kind === 'cep' ? 9 : 250} inputMode={['document','phone','cep','integer'].includes(kind) ? 'numeric' : kind === 'money' ? 'decimal' : undefined} options={options} onChange={event => update(key, kind === 'money' ? parseMoney(event.target.value) : kind === 'document' ? documentMask(event.target.value) : kind === 'phone' ? phoneMask(event.target.value) : kind === 'cep' ? cepMask(event.target.value) : event.target.value)} />;
  };
  const submit = async event => {
    event.preventDefault();
    const nextErrors = validateClient(values);
    setErrors(nextErrors); setMessage('');
    if (Object.keys(nextErrors).length) { setMessage('Revise os campos destacados antes de salvar.'); requestAnimationFrame(() => form.current?.querySelector('[aria-invalid="true"]')?.focus()); return; }
    setSaving(true);
    try { await Promise.resolve(); saveClient(values, user.nome, client?.id); onSaved(client ? 'Cadastro atualizado.' : 'Cliente cadastrado.'); }
    catch (error) { setErrors(error.fields ?? {}); setMessage(error.message); requestAnimationFrame(() => { const target = form.current?.querySelector('[aria-invalid="true"]') ?? form.current?.querySelector('[role="alert"]'); target?.scrollIntoView({block:'center'}); target?.focus(); }); }
    finally { setSaving(false); }
  };
  return <FloatingWindow title={client ? 'Editar cliente' : 'Novo cliente'} subtitle="Gestão administrativa · Cadastro demonstrativo" onClose={onClose} dirty={dirty}>
    <form ref={form} onSubmit={submit} noValidate>
      <div className="client-demo-notice">Ambiente demonstrativo. Utilize somente dados fictícios. Nunca insira dados pessoais reais ou informações confidenciais.</div>
      {message && <div role="alert" className="client-alert mx-6 mt-5">{message}</div>}
      <fieldset className="client-form-section"><legend><span>01</span> Dados pessoais</legend><p>Informações do titular e meios de contato.</p><div className="client-form-grid">{personal.map(field)}</div></fieldset>
      <fieldset className="client-form-section"><legend><span>02</span> Dados contratuais</legend><p>Condições informadas para acompanhamento administrativo.</p><div className="client-form-grid">{contractual.map(field)}</div>
        <details className="client-optional" open={Boolean(errors.seguros) || optional.some(([key]) => errors[key]) || undefined}><summary>Informações financeiras complementares <span>Opcional</span></summary><div className="client-form-grid mt-5">{optional.map(field)}</div>
          <div className="flex justify-between items-center gap-3 mt-6 mb-3"><h3 className="text-sm font-medium">Seguros</h3><Button variant="secondary" icon={Plus} onClick={() => update('seguros', [...values.seguros, { id:crypto.randomUUID(), nome:'',valor:'' }])}>Adicionar seguro</Button></div>
          {values.seguros.length === 0 && <p className="text-sm text-[#737373]">Nenhum seguro informado.</p>}
          {values.seguros.map((item,index) => <div key={item.id} className="client-insurance"><ClientField label={`Seguro ${index + 1}`} value={item.nome} maxLength={150} onChange={event => update('seguros', values.seguros.map((entry,i) => i === index ? { ...entry,nome:event.target.value } : entry))} /><ClientField label="Valor do seguro (R$)" inputMode="decimal" value={moneyInput(item.valor)} onChange={event => update('seguros', values.seguros.map((entry,i) => i === index ? { ...entry,valor:parseMoney(event.target.value) } : entry))} /><button type="button" aria-label={`Remover seguro ${index + 1}`} className="client-icon self-end mb-1" onClick={() => update('seguros',values.seguros.filter((_,i) => i !== index))}><Trash2 size={18} /></button></div>)}
          {errors.seguros && <p role="alert" className="text-sm text-[#B95C59] mt-2">{errors.seguros}</p>}
        </details>
      </fieldset>
      <fieldset className="client-form-section"><legend><span>03</span> Gestão administrativa</legend><p>Organização interna e acompanhamento da equipe.</p><div className="client-form-grid">{[['dataEntrada','Data de entrada','date',true],['responsavel','Responsável','text',true],['status','Situação','status',true]].map(field)}<ClientField className="client-wide" label="Observações internas" multiline maxLength={5000} value={values.observacoes} onChange={event => update('observacoes', event.target.value)} /></div></fieldset>
      <footer className="client-form-footer"><span className="text-xs text-[#737373]">* Campos obrigatórios · Salvo neste navegador</span><div className="flex gap-2"><Button variant="secondary" onClick={() => { if (!dirty || window.confirm('Descartar as alterações ainda não salvas?')) onClose(); }}>Cancelar</Button><Button type="submit" icon={Save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar cliente'}</Button></div></footer>
    </form>
  </FloatingWindow>;
}
