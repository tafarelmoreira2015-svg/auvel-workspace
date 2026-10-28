import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppContext } from './AppContext.js';
import mockData from '../data/mockData.js';
import { clientService } from '../modules/clientes/clientService.js';
import { clientEvolution } from '../modules/clientes/clientModel.js';
import useProcedures from './useProcedures.js';
import useJudicialCases from './useJudicialCases.js';
import { judicialService } from '../modules/judicial/judicialService.js';
import useHomologations from './useHomologations.js';
import useAgenda from './useAgenda.js';

export default function AppProvider({ children }) {
  const procedureState = useProcedures();
  const judicialState = useJudicialCases();
  const homologationState = useHomologations();
  const agendaState = useAgenda();
  const [data, setData] = useState(mockData);
  const [clients, setClients] = useState([]);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [clientsError, setClientsError] = useState('');
  const reloadClients = useCallback(async () => {
    setClientsLoading(true);
    try { const result = await Promise.resolve().then(() => clientService.list()); setClients(result); setClientsError(''); }
    catch (error) { setClientsError(error.message); }
    finally { setClientsLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => clientService.list()).then(result => {
      if (active) { setClients(result); setClientsError(''); setClientsLoading(false); }
    }).catch(error => { if (active) { setClientsError(error.message); setClientsLoading(false); } });
    const sync = event => { if (event.key === 'auvel.clientes.demo.v1' || event.key === null) reloadClients(); };
    window.addEventListener('storage', sync);
    return () => { active = false; window.removeEventListener('storage', sync); };
  }, [reloadClients]);
  const saveClient = (values, actor, clientId) => setClients(clientService.save(values, actor, clientId));
  const changeClientStatus = (clientId, status, actor) => setClients(clientService.changeStatus(clientId, status, actor));
  const advanceClient = (clientId, stage, actor) => setClients(clientService.advance(clientId, stage, actor));
  const forwardProcedure = (...args) => {
    const result=judicialService.forward(...args);
    judicialState.replaceCases(result.cases);procedureState.replaceProcedures(result.procedures);
    return result.caseId;
  };
  const dashboardData = useMemo(() => ({ ...data, clientes:clients, extrajudicial:procedureState.procedures, judicial:judicialState.cases, homologacao:homologationState.homologations, tarefas:agendaState.activities, evolucaoClientes:clientEvolution(clients) }), [data,clients,procedureState.procedures,judicialState.cases,homologationState.homologations,agendaState.activities]);
  return <AppContext.Provider value={{ data: dashboardData, setData, clients, clientsLoading, clientsError, reloadClients, saveClient, changeClientStatus, advanceClient, ...procedureState, ...judicialState, ...homologationState, ...agendaState, forwardProcedure }}>{children}</AppContext.Provider>;
}
