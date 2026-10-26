export const STATUSES = ['Ativo', 'Em acompanhamento', 'Arquivado'];
export const SERVICES = ['Revisão/Correção de contrato', 'Homologação/Negociação'];
export const STAGES = ['Administrativo', 'Extrajudicial', 'Encaminhado ao processual', 'Processual', 'Finalizado', 'Homologação'];
export const STATES = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
export const digits = value => String(value ?? '').replace(/\D/g, '');
export const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
export const dateLabel = value => value ? new Intl.DateTimeFormat('pt-BR').format(new Date(`${value}T12:00:00`)) : 'Não informado';
export const moneyLabel = value => value === '' || value == null ? 'Não informado' : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const moneyInput = value => value === '' || value == null ? '' : Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const parseMoney = value => { const raw = digits(value); return raw ? (Number(raw) / 100).toFixed(2) : ''; };
export function documentMask(value) {
  const raw = digits(value).slice(0, 14);
  const groups = raw.length <= 11 ? [3,3,3,2] : [2,3,3,4,2];
  const separators = raw.length <= 11 ? ['.','.','-'] : ['.','.','/','-'];
  let start = 0;
  return groups.map((size,index) => { const segment = raw.slice(start,start+size); start += size; return segment ? `${index ? separators[index-1] : ''}${segment}` : ''; }).join('');
}
export const phoneMask = value => digits(value).slice(0, 11).replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4,5})(\d{4})$/, '$1-$2');
export const cepMask = value => digits(value).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2');
export function validDocument(value) {
  const raw = digits(value);
  if (!/^\d{11}$|^\d{14}$/.test(raw) || /^(\d)\1+$/.test(raw)) return false;
  const check = (base, weights) => { const rest = base.split('').reduce((sum, n, i) => sum + Number(n) * weights[i], 0) % 11; return rest < 2 ? 0 : 11 - rest; };
  if (raw.length === 11) return check(raw.slice(0, 9), [10,9,8,7,6,5,4,3,2]) === Number(raw[9]) && check(raw.slice(0, 10), [11,10,9,8,7,6,5,4,3,2]) === Number(raw[10]);
  return check(raw.slice(0, 12), [5,4,3,2,9,8,7,6,5,4,3,2]) === Number(raw[12]) && check(raw.slice(0, 13), [6,5,4,3,2,9,8,7,6,5,4,3,2]) === Number(raw[13]);
}
export const MONEY_FIELDS = ['valorContrato', 'saldoDevedor', 'entrada', 'valorBem', 'iof', 'iofAdicional', 'valorFinanciado', 'registro', 'tarifaCadastro', 'tarifaAvaliacao'];
export const RATE_FIELDS = ['jurosMensal', 'jurosAnual', 'jurosAplicada'];
export const FIELD_LABELS = {
  nome:'nome do titular', contratante:'nome do contratante', documento:'CPF/CNPJ', rg:'RG', nascimento:'data de nascimento', telefone:'telefone', email:'e-mail', cep:'CEP', endereco:'endereço', numero:'número', complemento:'complemento', bairro:'bairro', cidade:'cidade', estado:'estado', banco:'instituição financeira', numeroContrato:'número do contrato', dataContrato:'data do contrato', tipoContrato:'tipo de contrato', valorContrato:'valor do contrato', saldoDevedor:'saldo devedor', parcelas:'quantidade de parcelas', parcelasAtraso:'parcelas em atraso', servico:'serviço contratado', entrada:'entrada', valorBem:'valor do bem', jurosMensal:'juros mensais', jurosAnual:'juros anuais', iof:'IOF', iofAdicional:'IOF adicional', valorFinanciado:'valor financiado', jurosAplicada:'juros aplicados', registro:'registro de contrato', tarifaCadastro:'tarifa de cadastro', tarifaAvaliacao:'tarifa de avaliação', seguros:'seguros', dataEntrada:'data de entrada', responsavel:'responsável', status:'situação', observacoes:'observações internas',
};
export function emptyClient() {
  return Object.fromEntries(['nome','contratante','documento','rg','nascimento','telefone','email','cep','endereco','numero','complemento','bairro','cidade','estado','banco','numeroContrato','dataContrato','tipoContrato','parcelas','parcelasAtraso','responsavel','observacoes', ...MONEY_FIELDS, ...RATE_FIELDS].map(key => [key, '']).concat([['servico', SERVICES[0]], ['dataEntrada', today()], ['status', 'Ativo'], ['seguros', []]]));
}
export function validateClient(client) {
  const errors = {};
  for (const [key, label] of [['nome','Nome do titular'],['telefone','Telefone'],['banco','Instituição financeira'],['responsavel','Responsável'],['dataEntrada','Data de entrada']]) if (!String(client[key] ?? '').trim()) errors[key] = `${label} é obrigatório.`;
  if (!validDocument(client.documento)) errors.documento = 'Informe um CPF ou CNPJ válido (somente fictício).';
  if (client.telefone && !/^[1-9]\d{9,10}$/.test(digits(client.telefone))) errors.telefone = 'Informe DDD e telefone com 10 ou 11 dígitos.';
  if (client.cep && digits(client.cep).length !== 8) errors.cep = 'O CEP deve ter 8 dígitos.';
  if (client.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email)) errors.email = 'Informe um e-mail válido.';
  if (client.estado && !STATES.includes(client.estado)) errors.estado = 'Selecione uma UF válida.';
  for (const key of ['nascimento','dataContrato','dataEntrada']) {
    const value = client[key];
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(`${value}T12:00:00`).toISOString().slice(0, 10) !== value || value > today())) errors[key] = 'Informe uma data válida, até hoje.';
  }
  for (const key of [...MONEY_FIELDS, ...RATE_FIELDS]) if (client[key] !== '' && client[key] != null && (!Number.isFinite(Number(client[key])) || Number(client[key]) < 0 || Number(client[key]) > 999999999999)) errors[key] = 'Informe um valor válido, positivo ou zero.';
  for (const key of ['parcelas','parcelasAtraso']) if (client[key] !== '' && (!/^\d+$/.test(String(client[key])) || Number(client[key]) > 10000)) errors[key] = 'Informe uma quantidade inteira entre 0 e 10.000.';
  if (Number(client.parcelasAtraso) > Number(client.parcelas)) errors.parcelasAtraso = 'Atrasos não podem superar a quantidade de parcelas.';
  if (!SERVICES.includes(client.servico)) errors.servico = 'Selecione um serviço válido.';
  if (!STATUSES.includes(client.status)) errors.status = 'Selecione uma situação válida.';
  if (!Array.isArray(client.seguros) || client.seguros.some(item => !item || typeof item.nome !== 'string' || !item.nome.trim() || item.valor === '' || item.valor == null || !Number.isFinite(Number(item.valor)) || Number(item.valor) < 0 || Number(item.valor) > 999999999999)) errors.seguros = 'Preencha o nome e o valor de cada seguro ou remova o item.';
  return errors;
}
export const normalizeText = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function clientEvolution(clients, now = new Date()) {
  return Array.from({ length: 6 }, (_,index) => {
    const month = new Date(now.getFullYear(),now.getMonth()-5+index,1);
    const nextMonth = new Date(month.getFullYear(),month.getMonth()+1,1);
    const label = month.toLocaleDateString('pt-BR',{month:'short'}).replace('.','');
    return { mes:label.charAt(0).toUpperCase()+label.slice(1), clientes:clients.filter(client => new Date(client.createdAt) < nextMonth).length };
  });
}
export function queryClients(clients, filters, sort, page, pageSize) {
  const search = normalizeText(filters.search).trim();
  const filtered = clients.filter(client => (!search || [client.nome,client.contratante,client.documento,digits(client.documento),client.id].some(value => normalizeText(value).includes(search))) && (!filters.banco || client.banco === filters.banco) && (!filters.responsavel || client.responsavel === filters.responsavel) && (!filters.documento || digits(client.documento).includes(digits(filters.documento))) && (!filters.id || client.id.toLowerCase().includes(filters.id.toLowerCase())) && (!filters.status || client.status === filters.status));
  filtered.sort((a,b) => String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), 'pt-BR', { numeric: true }) * sort.direction);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  return { rows: filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize), total: filtered.length, pages, page: currentPage };
}
