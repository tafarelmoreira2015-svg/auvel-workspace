const mockData = {
  clientes: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, nome: `Cliente ${i + 1}`, status: 'Ativo' })),
  extrajudicial: Array.from({ length: 12 }, (_, i) => ({ id: i + 1, titulo: `Processo Administrativo ${i + 1}`, status: 'Em andamento' })),
  judicial: Array.from({ length: 8 }, (_, i) => ({ id: i + 1, processo: `000${i}123-45.2023.8.26.0000`, status: 'Ativo' })),
  homologacao: Array.from({ length: 10 }, (_, i) => ({ id: i + 1, cliente: `Cliente ${i + 1}`, status: 'Aguardando' })),
  tarefas: [
    { id: 1, titulo: 'Retorno Banco Itaú', tipo: 'Ligação', data: 'Hoje, 14:30', status: 'pendente', urgencia: 'alta' },
    { id: 2, titulo: 'Revisão de minuta de acordo', tipo: 'Administrativo', data: 'Hoje, 16:00', status: 'pendente', urgencia: 'media' },
    { id: 3, titulo: 'Audiência de conciliação', tipo: 'Judicial', data: 'Amanhã, 10:00', status: 'pendente', urgencia: 'alta' },
    { id: 4, titulo: 'Atualizar planilhas de saldo', tipo: 'Administrativo', data: 'Amanhã, 15:00', status: 'pendente', urgencia: 'baixa' },
  ],
  evolucaoClientes: [
    { mes: 'Jan', clientes: 4 }, { mes: 'Fev', clientes: 7 }, { mes: 'Mar', clientes: 10 },
    { mes: 'Abr', clientes: 15 }, { mes: 'Mai', clientes: 18 }, { mes: 'Jun', clientes: 20 }
  ],
  produtividade: [
    { nome: 'Acordos', valor: 12 }, { nome: 'Iniciais', valor: 8 },
    { nome: 'Notificações', valor: 25 }, { nome: 'Baixas', valor: 5 }
  ]
};

export default mockData;
