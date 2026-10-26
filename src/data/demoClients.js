import { emptyClient } from '../modules/clientes/clientModel.js';

// Identificadores gerados para demonstração, sem vínculo com pessoas reais.
function demoDocument(index) {
  let raw = `900000${String(index).padStart(3, '0')}`;
  for (let size = 9; size <= 10; size++) {
    const rest = raw.split('').reduce((sum,n,i) => sum + Number(n) * (size + 1 - i), 0) % 11;
    raw += rest < 2 ? '0' : String(11 - rest);
  }
  return raw;
}
export function createDemoClients() {
  return Array.from({ length: 20 }, (_, index) => ({
    ...emptyClient(), id: `CLI-${String(index + 1).padStart(4, '0')}`,
    nome: `Titular demonstração ${String(index + 1).padStart(2, '0')}`,
    contratante: index % 3 === 0 ? `Contratante fictício ${index + 1}` : '',
    documento: demoDocument(index + 1), telefone: '11900000000', email: `cliente${index + 1}@example.invalid`,
    banco: ['Banco Exemplo A','Banco Exemplo B','Financeira Demonstração'][index % 3],
    tipoContrato: 'Empréstimo pessoal', numeroContrato: `DEMO-${index + 1}`, responsavel: ['Equipe Alfa','Equipe Beta'][index % 2],
    dataEntrada: '2026-01-15', createdAt: '2026-01-15T12:00:00.000Z', updatedAt: '2026-01-15T12:00:00.000Z',
    status: index >= 17 ? 'Arquivado' : 'Ativo', etapa: 'Administrativo',
    historico: [{ id: `seed-${index}`, data: '2026-01-15T12:00:00.000Z', autor: 'Sistema demonstrativo', descricao: 'Cadastro fictício inicial.' }],
  }));
}
