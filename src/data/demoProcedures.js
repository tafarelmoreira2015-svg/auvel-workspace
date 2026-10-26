import { blankProcedure, STAGES } from '../modules/extrajudicial/procedureModel.js';
import { today } from '../modules/clientes/clientModel.js';
function offsetDate(days) { const date = new Date(`${today()}T12:00:00`); date.setDate(date.getDate()+days); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
export function createDemoProcedures(clients) {
  return clients.filter(client => client.status !== 'Arquivado').slice(0,12).map((client,index) => {
    const timestamp = `${today()}T12:00:00.000Z`;
    return { ...blankProcedure(), id:`EXT-DEMO-${String(index+1).padStart(3,'0')}`, clienteId:client.id, banco:client.banco, numeroContrato:client.numeroContrato, servico:client.servico,
      descricao:'Acompanhamento administrativo fictício para demonstração da esteira.', responsavel:client.responsavel,
      abertura:offsetDate(-10-index), prazo:index%4 === 0 ? '' : offsetDate(index%4 === 1 ? -2 : index%4 === 2 ? 2 : 8), etapa:STAGES[index%STAGES.length], prioridade:['Normal','Alta','Baixa'][index%3], proximaAcao:'Conferir informações demonstrativas com a equipe.',
      createdAt:timestamp,updatedAt:timestamp,revision:`demo-${index}`, encerramento:index%STAGES.length === 7 ? today() : '', preparacaoJudicial:null,
      movimentacoes:[], pendencias:index%STAGES.length === 2 ? [{id:`pend-demo-${index}`,descricao:'Conferir documentação fictícia complementar',prazo:offsetDate(2),concluida:false,createdAt:timestamp,concluidaEm:''}] : [],
      historico:[{id:`history-demo-${index}`,data:timestamp,autor:'Sistema demonstrativo',descricao:'Procedimento fictício inicial, vinculado ao cliente existente.'}],
    };
  });
}
