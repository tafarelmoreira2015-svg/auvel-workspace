import { createDemoStorage, DemoError } from '../../services/demoStorage.js';
import { clientService } from '../clientes/clientService.js';
import { createDemoProcedures } from '../../data/demoProcedures.js';
import { blankProcedure, MOVEMENT_TYPES, STAGES, validDate, validateProcedure } from './procedureModel.js';
import { today } from '../clientes/clientModel.js';
const uuid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const history = (descricao,autor) => ({id:uuid(),data:now(),autor,descricao});
const dateTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
export function createProcedureService(getClients = () => clientService.list(), getStorage = () => window.localStorage) {
  const storage = createDemoStorage(getStorage);
  function list() {
    const clients = getClients();
    return storage.collection('procedures', items => new Set(items.map(item => item?.id)).size === items.length && items.every(item =>
      item && typeof item.id === 'string' && typeof item.revision === 'string' && Object.keys(blankProcedure()).every(key => typeof item[key] === 'string')
      && !Object.keys(validateProcedure(item,clients)).length && dateTime(item.createdAt) && dateTime(item.updatedAt) && (!item.encerramento || validDate(item.encerramento))
      && Array.isArray(item.historico) && item.historico.every(entry => entry && typeof entry.id === 'string' && dateTime(entry.data) && typeof entry.descricao === 'string' && typeof entry.autor === 'string')
      && Array.isArray(item.movimentacoes) && item.movimentacoes.every(entry => entry && typeof entry.id === 'string' && MOVEMENT_TYPES.includes(entry.tipo) && validDate(entry.data) && typeof entry.descricao === 'string' && typeof entry.responsavel === 'string' && typeof entry.proximaAcao === 'string' && (!entry.prazo || validDate(entry.prazo)))
      && Array.isArray(item.pendencias) && item.pendencias.every(entry => entry && typeof entry.id === 'string' && typeof entry.descricao === 'string' && typeof entry.concluida === 'boolean' && (!entry.prazo || validDate(entry.prazo)))
      && (item.preparacaoJudicial === null || item.preparacaoJudicial && dateTime(item.preparacaoJudicial.data) && typeof item.preparacaoJudicial.motivo === 'string' && item.preparacaoJudicial.clienteId === item.clienteId)
    ), () => createDemoProcedures(clients));
  }
  function mutate(id,actor,description,change,revision) {
    const items = list();
    const current = items.find(item => item.id === id);
    if (!current) throw new DemoError('Procedimento não encontrado. Atualize a lista.');
    if (revision && current.revision !== revision) throw new DemoError('O procedimento foi alterado em outra janela. Feche e reabra a ficha antes de continuar.');
    const updated = change(current);
    const result = items.map(item => item.id === id ? {...updated,updatedAt:now(),revision:uuid(),historico:[...current.historico,history(typeof description === 'function' ? description(current,updated) : description,actor)]} : item);
    storage.save('procedures',result); return result;
  }
  const stageFields = (current,stage) => ({...current,etapa:stage,encerramento:stage === 'Concluído' ? current.encerramento || today() : '',preparacaoJudicial:!current.judicialId && current.preparacaoJudicial && stage !== 'Preparação para judicialização' ? {...current.preparacaoJudicial,status:'Preparação suspensa'} : current.preparacaoJudicial});
  function save(values,actor,id) {
    const clients = getClients();
    const errors = validateProcedure(values,clients);
    if (Object.keys(errors).length) throw new DemoError('Revise os campos destacados.',errors);
    if (!id && clients.find(client => client.id === values.clienteId)?.status === 'Arquivado') throw new DemoError('Reative o cliente antes de abrir um novo procedimento.',{clienteId:'Cliente arquivado.'});
    const clean = Object.fromEntries(Object.keys(blankProcedure()).map(key => [key,String(values[key] ?? '').trim()]));
    if (id) return mutate(id,actor,current=>`Dados administrativos atualizados.${current.etapa!==clean.etapa?` Etapa: ${current.etapa} → ${clean.etapa}.`:''}`,current => {
      if (current.clienteId !== clean.clienteId) throw new DemoError('O vínculo do cliente não pode ser alterado após a abertura.');
      return {...stageFields(current,clean.etapa),...clean};
    },values.revision);
    const items = list();
    const created = {...clean,id:`EXT-${uuid().slice(0,8).toUpperCase()}`,createdAt:now(),updatedAt:now(),revision:uuid(),encerramento:clean.etapa === 'Concluído' ? today() : '',movimentacoes:[],pendencias:[],preparacaoJudicial:null,historico:[history('Procedimento aberto e vinculado ao cliente existente.',actor)]};
    const result = [created,...items]; storage.save('procedures',result); return result;
  }
  function move(id,stage,actor,revision) {
    if (!STAGES.includes(stage)) throw new DemoError('Etapa inválida.');
    const current = list().find(item => item.id === id);
    if (!current) throw new DemoError('Procedimento não encontrado.');
    if (current.etapa === stage) return list();
    return mutate(id,actor,`Etapa alterada: ${current.etapa} → ${stage}.`,item => stageFields(item,stage),revision);
  }
  function addMovement(id,values,actor,revision) {
    const errors = {};
    if (!MOVEMENT_TYPES.includes(values.tipo)) errors.tipo = 'Selecione um tipo válido.';
    if (!validDate(values.data) || values.data > today()) errors.data = 'Informe uma data válida, até a data atual.';
    if (!values.descricao?.trim()) errors.descricao = 'Descreva a movimentação.';
    if (!values.responsavel?.trim()) errors.responsavel = 'Informe o responsável.';
    if (values.prazo && (!validDate(values.prazo) || values.prazo < values.data)) errors.prazo = 'Informe um prazo válido igual ou posterior à movimentação.';
    if (Object.keys(errors).length) throw new DemoError('Revise os campos da movimentação.',errors);
    return mutate(id,actor,`Movimentação registrada: ${values.tipo}.`,item => {
      if (values.data < item.abertura) throw new DemoError('A movimentação não pode ser anterior à abertura.',{data:'Data anterior à abertura.'});
      return {...item,proximaAcao:values.proximaAcao?.trim() || item.proximaAcao,prazo:values.prazo || item.prazo,movimentacoes:[...item.movimentacoes,{id:uuid(),tipo:values.tipo,data:values.data,descricao:values.descricao.trim(),responsavel:values.responsavel.trim(),proximaAcao:values.proximaAcao?.trim() || '',prazo:values.prazo || '',createdAt:now()}]};
    },revision);
  }
  function addPending(id,values,actor,revision) {
    if (!values.descricao?.trim()) throw new DemoError('Descreva a pendência.',{descricao:'Informe a pendência.'});
    if (values.prazo && !validDate(values.prazo)) throw new DemoError('Informe um prazo válido.',{prazo:'Data inválida.'});
    return mutate(id,actor,`Pendência adicionada: ${values.descricao.trim()}.`,item => {
      if (values.prazo && values.prazo < item.abertura) throw new DemoError('O prazo da pendência não pode ser anterior à abertura.',{prazo:'Prazo anterior à abertura.'});
      return {...item,pendencias:[...item.pendencias,{id:uuid(),descricao:values.descricao.trim(),prazo:values.prazo || '',concluida:false,createdAt:now(),concluidaEm:''}]};
    },revision);
  }
  function togglePending(id,pendingId,actor,revision) {
    return mutate(id,actor,'Situação de pendência atualizada.',item => {
      if (!item.pendencias.some(entry => entry.id === pendingId)) throw new DemoError('Pendência não encontrada.');
      return {...item,pendencias:item.pendencias.map(entry => entry.id === pendingId ? {...entry,concluida:!entry.concluida,concluidaEm:!entry.concluida ? now() : ''} : entry)};
    },revision);
  }
  function prepareJudicial(id,motivo,actor,revision) {
    if (!motivo.trim()) throw new DemoError('Informe o motivo da preparação.',{motivo:'Motivo obrigatório.'});
    return mutate(id,actor,`Pronto para judicialização. Motivo: ${motivo.trim()}. Nenhum processo judicial foi criado.`,item => {
      if(item.judicialId)throw new DemoError('Este procedimento já foi encaminhado. Consulte a pasta judicial vinculada.');
      return {...stageFields(item,'Preparação para judicialização'),preparacaoJudicial:{status:'Pronto para judicialização',data:now(),motivo:motivo.trim(),responsavel:actor,clienteId:item.clienteId}};
    },revision);
  }
  return {list,save,move,addMovement,addPending,togglePending,prepareJudicial};
}
export const procedureService = createProcedureService();
