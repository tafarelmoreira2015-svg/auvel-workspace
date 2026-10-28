import { useContext, useEffect, useState } from 'react';
import { Archive, ArrowRight, Check, Pencil, RotateCcw } from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext.js';
import { AuthContext } from '../../../contexts/AuthContext.js';
import Button from '../../../components/ui/Button.jsx';
import FloatingWindow from './FloatingWindow.jsx';
import { dateLabel, documentMask, moneyLabel, phoneMask, cepMask } from '../clientModel.js';
import ClientProcedures from './ClientProcedures.jsx';
import ClientCases from './ClientCases.jsx';
import ClientHomologations from './ClientHomologations.jsx';
import RelatedActivities from '../../agenda/components/RelatedActivities.jsx';

const tabs = ['Visão geral','Dados pessoais','Contratos','Histórico','Extrajudicial','Judicial','Homologação','Agenda'];
const personal = [['nome','Nome do titular'],['contratante','Nome do contratante'],['documento','CPF/CNPJ',documentMask],['rg','RG'],['nascimento','Nascimento',dateLabel],['telefone','Telefone',phoneMask],['email','E-mail'],['cep','CEP',cepMask],['endereco','Endereço'],['numero','Número'],['complemento','Complemento'],['bairro','Bairro'],['cidade','Cidade'],['estado','Estado']];
const contract = [['banco','Instituição financeira'],['numeroContrato','Número do contrato'],['dataContrato','Data do contrato',dateLabel],['tipoContrato','Tipo de contrato'],['servico','Serviço contratado'],['valorContrato','Valor do contrato',moneyLabel],['saldoDevedor','Saldo devedor informado',moneyLabel],['parcelas','Quantidade de parcelas'],['parcelasAtraso','Parcelas em atraso'],['entrada','Entrada',moneyLabel],['valorBem','Valor do bem / empréstimo',moneyLabel],['jurosMensal','Juros A.M. (%)'],['jurosAnual','Juros A.A. (%)'],['iof','IOF',moneyLabel],['iofAdicional','IOF adicional',moneyLabel],['valorFinanciado','Valor financiado',moneyLabel],['jurosAplicada','Juros aplicados (%)'],['registro','Registro do contrato',moneyLabel],['tarifaCadastro','Tarifa de cadastro',moneyLabel],['tarifaAvaliacao','Tarifa de avaliação',moneyLabel]];
const transitions = { Administrativo:['Extrajudicial'], Extrajudicial:['Encaminhado ao processual'], 'Encaminhado ao processual':['Processual'], Processual:['Finalizado','Homologação'], Homologação:['Finalizado'], Finalizado:[] };
function Facts({ fields, client }) {
  return <dl className="client-facts">{fields.map(([key,label,format]) => <div key={key}><dt>{label}</dt><dd>{client[key] !== '' && client[key] != null ? format ? format(client[key]) : client[key] : 'Não informado'}</dd></div>)}</dl>;
}
export default function ClientDetails({ client, onClose, onEdit, onNotice, onOpenProcedure, onOpenCase, onOpenHomologation, onOpenAgenda, onUnsavedChange }) {
  const [tab, setTab] = useState('Visão geral');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [dirty,setDirty]=useState(false);
  useEffect(()=>{onUnsavedChange?.(dirty);return()=>onUnsavedChange?.(false);},[dirty,onUnsavedChange]);
  const canLeave=()=>!dirty||window.confirm('Descartar a atividade ainda não salva?');
  const { changeClientStatus, advanceClient } = useContext(AppContext);
  const { user } = useContext(AuthContext);
  const archived = client.status === 'Arquivado';
  const confirm = () => {
    try {
      if (pending.type === 'status') changeClientStatus(client.id, pending.value, user.nome);
      else advanceClient(client.id, pending.value, user.nome);
      setPending(null); setError(''); onNotice('Ficha atualizada e alteração registrada no histórico.');
    } catch (err) { setError(err.message); setPending(null); }
  };
  return <FloatingWindow title="Ficha do cliente" subtitle={`${client.id} · Ambiente demonstrativo`} onClose={onClose} dirty={dirty}>
    <div className="client-profile-head"><div className="client-avatar">{client.nome.slice(0, 1)}</div><div className="min-w-0 flex-1"><p className="text-xs text-[#737373] mb-1">TITULAR</p><h3 className="text-xl font-semibold break-words">{client.nome}</h3><p className="text-sm text-[#737373] mt-1">{documentMask(client.documento)}</p></div><span className={`client-badge ${archived ? 'archived' : ''}`}>{client.status}</span></div>
    <div className="client-profile-actions"><Button variant="secondary" icon={Pencil} onClick={()=>{if(canLeave())onEdit();}}>Editar informações</Button><Button variant="ghost" icon={archived ? RotateCcw : Archive} onClick={() => setPending({ type:'status', value:archived ? 'Ativo' : 'Arquivado' })}>{archived ? 'Reativar cliente' : 'Arquivar cliente'}</Button></div>
    {error && <div role="alert" className="client-alert mx-6">{error}</div>}
    {pending && <div className="client-confirm" role="alert"><p className="font-medium">{pending.type === 'status' ? `${pending.value === 'Arquivado' ? 'Arquivar' : 'Reativar'} este cliente?` : `Encaminhar para ${pending.value}?`}</p><p className="text-sm text-[#737373] mt-1">{pending.type === 'status' ? 'O cadastro, contratos e histórico serão preservados.' : 'Apenas a etapa administrativa será registrada. Nenhum processo será criado.'}</p><div className="flex gap-2 mt-3"><Button icon={Check} onClick={confirm}>Confirmar alteração</Button><Button variant="secondary" onClick={() => setPending(null)}>Cancelar</Button></div></div>}
    <nav className="client-tabs" aria-label="Seções da ficha">{tabs.map(item => <button type="button" key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => {if(canLeave())setTab(item);}}>{item}</button>)}</nav>
    <div className="client-profile-content">
      {tab === 'Visão geral' && <><Facts client={client} fields={[["status","Situação"],["responsavel","Responsável"],["dataEntrada","Data de entrada",dateLabel],["createdAt","Data de cadastro",value => new Date(value).toLocaleDateString('pt-BR')],["servico","Serviço contratado"],["banco","Instituição financeira"]]} /><section className="client-flow"><p className="client-eyebrow">ACOMPANHAMENTO ADMINISTRATIVO</p><h4 className="text-lg font-semibold mt-2">{client.etapa}</h4><p className="text-sm text-[#737373] mt-2">Organize o próximo encaminhamento. As integrações extrajudiciais, judiciais e de homologação serão disponibilizadas em fases futuras.</p><div className="flex flex-wrap gap-2 mt-4">{!archived && transitions[client.etapa]?.map(stage => <Button key={stage} variant="secondary" icon={ArrowRight} onClick={() => setPending({ type:'stage', value:stage })}>{stage === 'Finalizado' ? 'Concluir acompanhamento' : `Encaminhar: ${stage}`}</Button>)}{archived && <p className="text-sm text-[#737373]">Reative o cadastro para realizar novos encaminhamentos.</p>}{client.etapa === 'Finalizado' && <p className="text-sm text-[#547C68]">Acompanhamento administrativo concluído.</p>}</div></section><section className="mt-6"><h4 className="text-sm font-semibold mb-2">Observações internas</h4><p className="text-sm text-[#737373] whitespace-pre-wrap break-words">{client.observacoes || 'Nenhuma observação registrada.'}</p></section></>}
      {tab === 'Dados pessoais' && <Facts client={client} fields={personal} />}
      {tab === 'Contratos' && <><Facts client={client} fields={contract} /><h4 className="text-sm font-semibold mt-6 mb-3">Seguros informados</h4>{client.seguros.length ? <ul className="space-y-2">{client.seguros.map(item => <li key={item.id} className="flex justify-between gap-4 text-sm border-b border-[#E8E7E3] py-3"><span>{item.nome}</span><span>{moneyLabel(item.valor)}</span></li>)}</ul> : <p className="text-sm text-[#737373]">Nenhum seguro informado.</p>}<p className="text-xs text-[#737373] mt-6">Valores informados para demonstração. Nenhum cálculo financeiro ou parecer jurídico é gerado.</p></>}
      {tab === 'Histórico' && <ol className="client-timeline">{[...client.historico].reverse().map(entry => <li key={entry.id}><p className="text-sm font-medium break-words">{entry.descricao}</p><p className="text-xs text-[#737373] mt-2">{new Date(entry.data).toLocaleString('pt-BR')} · {entry.autor}</p></li>)}</ol>}
      {tab === 'Extrajudicial' && <ClientProcedures clientId={client.id} onOpenProcedure={onOpenProcedure} />}
      {tab === 'Judicial' && <ClientCases clientId={client.id} onOpenCase={onOpenCase} />}
      {tab === 'Homologação' && <ClientHomologations clientId={client.id} onOpenHomologation={onOpenHomologation} />}
      {tab==='Agenda'&&<RelatedActivities clienteId={client.id} onDirtyChange={setDirty} onOpenAgenda={onOpenAgenda}/>}
    </div>
  </FloatingWindow>;
}
