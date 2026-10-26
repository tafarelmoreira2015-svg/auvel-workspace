import { createDemoClients } from '../../data/demoClients.js';
import { digits, emptyClient, FIELD_LABELS, STAGES, validateClient } from './clientModel.js';
import { createDemoStorage, DEMO_STORAGE_KEY, DemoError } from '../../services/demoStorage.js';

export const STORAGE_KEY = DEMO_STORAGE_KEY;
const id = () => globalThis.crypto.randomUUID();
const event = (descricao, autor) => ({ id: id(), data: new Date().toISOString(), descricao, autor });
function isStoredClient(client) {
  return client && typeof client.id === 'string' && typeof client.documento === 'string'
    && Object.keys(emptyClient()).filter(key => key !== 'seguros').every(key => typeof client[key] === 'string')
    && ['createdAt','updatedAt'].every(key => typeof client[key] === 'string' && Number.isFinite(Date.parse(client[key])))
    && !Object.keys(validateClient(client)).length && STAGES.includes(client.etapa)
    && Array.isArray(client.historico) && client.historico.every(entry => entry && typeof entry.id === 'string' && typeof entry.descricao === 'string' && typeof entry.autor === 'string' && Number.isFinite(Date.parse(entry.data)))
    && client.seguros.every(item => typeof item.id === 'string');
}
export class ClientError extends DemoError {}
export function createClientService(getStorage = () => window.localStorage) {
  const storage = createDemoStorage(getStorage);
  function read() {
    return storage.collection('clients', clients => clients.every(isStoredClient) && new Set(clients.map(client => client.id)).size === clients.length && new Set(clients.map(client => digits(client.documento))).size === clients.length, createDemoClients);
  }
  function write(clients) {
    storage.save('clients',clients);
  }
  function save(values, actor = 'Administrador', clientId) {
    const errors = validateClient(values);
    if (Object.keys(errors).length) throw new ClientError('Revise os campos destacados.', errors);
    const clients = read();
    if (clients.some(client => client.id !== clientId && digits(client.documento) === digits(values.documento))) throw new ClientError('Este CPF/CNPJ já está cadastrado, inclusive entre os arquivados.', { documento: 'CPF/CNPJ já cadastrado.' });
    const previous = clientId ? clients.find(client => client.id === clientId) : null;
    if (clientId && !previous) throw new ClientError('Cliente não encontrado. Atualize a lista e tente novamente.');
    if (previous && (values.updatedAt !== previous.updatedAt || values.revision !== previous.revision)) throw new ClientError('Este cadastro foi alterado em outra janela. Feche o formulário e reabra a ficha antes de editar.');
    const clean = Object.fromEntries(Object.entries(values).map(([key,value]) => [key, typeof value === 'string' ? value.trim() : value]));
    clean.documento = digits(clean.documento); clean.telefone = digits(clean.telefone); clean.cep = digits(clean.cep);
    const changed = previous ? Object.keys(clean).filter(key => !['updatedAt','revision','historico','createdAt','etapa','id'].includes(key) && JSON.stringify(clean[key]) !== JSON.stringify(previous[key])) : [];
    if (previous && !changed.length) return clients;
    const description = previous ? `Cadastro atualizado: ${changed.map(key => key === 'status' ? `situação (${previous.status} → ${clean.status})` : FIELD_LABELS[key] ?? key).join(', ')}.` : 'Cliente cadastrado no ambiente demonstrativo.';
    const client = { ...clean, id: previous?.id ?? `CLI-${id().slice(0, 8).toUpperCase()}`, revision:id(), etapa: previous?.etapa ?? 'Administrativo', createdAt: previous?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString(), historico: [...(previous?.historico ?? []), event(description, actor)] };
    const next = previous ? clients.map(item => item.id === client.id ? client : item) : [client, ...clients];
    write(next); return next;
  }
  function changeStatus(clientId, status, actor) {
    const client = read().find(item => item.id === clientId);
    if (!client) throw new ClientError('Cliente não encontrado.');
    return save({ ...client, status }, actor, clientId);
  }
  function advance(clientId, nextStage, actor) {
    const clients = read();
    const client = clients.find(item => item.id === clientId);
    if (!client) throw new ClientError('Cliente não encontrado.');
    const allowed = { Administrativo: ['Extrajudicial'], Extrajudicial: ['Encaminhado ao processual'], 'Encaminhado ao processual': ['Processual'], Processual: ['Finalizado','Homologação'], Homologação: ['Finalizado'], Finalizado: [] };
    if (client.status === 'Arquivado' || !allowed[client.etapa]?.includes(nextStage)) throw new ClientError('Encaminhamento indisponível para esta etapa ou cadastro arquivado.');
    const next = clients.map(item => item.id === clientId ? { ...item, etapa: nextStage, revision:id(), updatedAt: new Date().toISOString(), historico: [...item.historico, event(`Etapa administrativa: ${item.etapa} → ${nextStage}. Sem criação de registro processual.`, actor)] } : item);
    write(next); return next;
  }
  return { list: read, save, changeStatus, advance };
}
export const clientService = createClientService();
