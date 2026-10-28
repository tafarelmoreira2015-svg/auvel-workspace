import { useContext } from 'react';
import { Users, FileText, Scale, Briefcase, AlertCircle, Clock, ArrowUpRight } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { AppContext } from '../contexts/AppContext.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { homologationStats } from '../modules/homologacao/homologationModel.js';

const Dashboard = ({ onOpenClients, onNewClient, onOpenProcedures, onNewProcedure, onOpenCases, onNewCase, onOpenHomologations, onNewHomologation }) => {
  const { data, clientsLoading, clientsError, proceduresLoading, proceduresError, casesLoading, casesError, homologationsLoading, homologationsError } = useContext(AppContext);
  const homStats=homologationStats(data.homologacao);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className="space-y-6">
      {/* Header Dashboard */}
      <div>
        <h1 className="text-2xl font-semibold text-[#171717]">{greeting}. Seu ambiente de trabalho está pronto.</h1>
        <p className="text-[#737373] mt-1">Veja o que precisa da sua atenção hoje.</p>
      </div>

      {/* Widgets Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-[#547C68]/30 transition-colors cursor-pointer group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-[#F8F7F4] rounded-lg group-hover:bg-[#547C68]/10 transition-colors">
              <Users size={20} className="text-[#547C68]" />
            </div>
            <button type="button" onClick={onOpenClients} className="text-xs font-medium text-[#547C68] bg-[#547C68]/10 px-2 py-1 rounded-full">{clientsLoading ? 'Carregando…' : clientsError ? 'Indisponível' : `${data.clientes.filter(client => client.status !== 'Arquivado').length} ativos`}</button>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Clientes Cadastrados</h3>
            <p className="text-3xl font-semibold text-[#171717]">{clientsLoading || clientsError ? '—' : data.clientes.length}</p>
          </div>
        </Card>

        <Card className="hover:border-[#B78A48]/30 transition-colors cursor-pointer group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-[#F8F7F4] rounded-lg group-hover:bg-[#B78A48]/10 transition-colors">
              <FileText size={20} className="text-[#B78A48]" />
            </div>
            <button type="button" onClick={onOpenProcedures} className="text-xs font-medium text-[#737373] bg-[#F8F7F4] px-2 py-1 rounded-full">{proceduresLoading ? 'Carregando…' : proceduresError ? 'Indisponível' : `${data.extrajudicial.filter(item => item.etapa !== 'Concluído').length} em andamento`}</button>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Extrajudicial</h3>
            <p className="text-3xl font-semibold text-[#171717]">{proceduresLoading || proceduresError ? '—' : data.extrajudicial.length}</p>
          </div>
        </Card>

        <Card className="hover:border-[#B95C59]/30 transition-colors cursor-pointer group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-[#F8F7F4] rounded-lg group-hover:bg-[#B95C59]/10 transition-colors">
              <Scale size={20} className="text-[#B95C59]" />
            </div>
            <button type="button" onClick={onOpenCases} className="text-xs font-medium text-[#737373] bg-[#F8F7F4] px-2 py-1 rounded-full">{casesLoading?'Carregando…':casesError?'Indisponível':`${data.judicial.filter(item=>item.etapa!=='Arquivado').length} ativos`}</button>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Judicial</h3>
            <p className="text-3xl font-semibold text-[#171717]">{casesLoading||casesError?'—':data.judicial.length}</p>
          </div>
        </Card>

        <Card className="hover:border-[#242424]/30 transition-colors cursor-pointer group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-[#F8F7F4] rounded-lg group-hover:bg-[#242424]/10 transition-colors">
              <Briefcase size={20} className="text-[#242424]" />
            </div>
            <button type="button" onClick={onOpenHomologations} className="text-xs font-medium text-[#547C68] bg-[#547C68]/10 px-2 py-1 rounded-full">{homologationsLoading?'Carregando…':homologationsError?'Indisponível':`${homStats.negociacao} em negociação`}</button>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Homologações</h3>
            <p className="text-3xl font-semibold text-[#171717]">{homologationsLoading||homologationsError?'—':homStats.total}</p>
            {!homologationsLoading&&!homologationsError&&<p className="text-xs text-[#737373] mt-2">{homStats.aceitos} acordos aceitos · {homStats.concluidos} concluídas</p>}
          </div>
        </Card>
      </div>

      {/* Seção Central (Gráficos e Listas) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Gráfico de Evolução (Ocupa 2 colunas) */}
        <Card className="col-span-1 lg:col-span-2 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-[#171717]">Evolução de Clientes</h3>
            <select className="bg-[#F8F7F4] border-none text-sm text-[#737373] rounded-lg py-1 px-2 focus:ring-0 cursor-pointer">
              <option>Últimos 6 meses</option>
              <option>Este ano</option>
            </select>
          </div>
          <div className="flex-1 min-h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.evolucaoClientes} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E7E3" />
                <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E8E7E3', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}
                  itemStyle={{ color: '#171717', fontWeight: 500 }}
                />
                <Line type="monotone" dataKey="clientes" stroke="#547C68" strokeWidth={3} dot={{ r: 4, fill: '#547C68', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Atenção Necessária */}
        <Card className="col-span-1 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-[#171717]">Atenção Necessária</h3>
            <span className="bg-[#B95C59]/10 text-[#B95C59] text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1">
              <AlertCircle size={12} /> {data.tarefas.filter(t => t.urgencia === 'alta').length} críticas
            </span>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">
            {data.tarefas.map(tarefa => (
              <div key={tarefa.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-[#F8F7F4] transition-colors border border-transparent hover:border-[#E8E7E3] cursor-pointer">
                <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${tarefa.urgencia === 'alta' ? 'bg-[#B95C59]' : tarefa.urgencia === 'media' ? 'bg-[#B78A48]' : 'bg-[#547C68]'}`} />
                <div>
                  <p className="text-sm font-medium text-[#171717] leading-tight mb-1">{tarefa.titulo}</p>
                  <div className="flex items-center gap-2 text-xs text-[#737373]">
                    <span className="flex items-center gap-1"><Clock size={12}/> {tarefa.data}</span>
                    <span>•</span>
                    <span>{tarefa.tipo}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-[#E8E7E3]">
            <Button variant="ghost" fullWidth className="text-sm">Ver todas as tarefas <ArrowUpRight size={16}/></Button>
          </div>
        </Card>
      </div>

      {/* Gráfico Produtividade & Atalhos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-1 flex flex-col">
          <h3 className="text-lg font-semibold text-[#171717] mb-6">Produtividade Operacional</h3>
          <div className="flex-1 min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.produtividade} margin={{ top: 0, right: 0, left: -25, bottom: 0 }} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E8E7E3" />
                <XAxis type="number" hide />
                <YAxis dataKey="nome" type="category" axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} width={80} />
                <Tooltip cursor={{fill: '#F8F7F4'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }} />
                <Bar dataKey="valor" radius={[0, 4, 4, 0]} barSize={24}>
                  {data.produtividade.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#547C68' : index === 1 ? '#242424' : index === 2 ? '#B78A48' : '#737373'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="col-span-1 lg:col-span-2">
          <h3 className="text-lg font-semibold text-[#171717] mb-6">Acesso Rápido</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Novo Cliente', icon: Users, color: 'text-[#547C68]', bg: 'bg-[#547C68]/10' },
              { label: 'Novo Extrajudicial', icon: FileText, color: 'text-[#B78A48]', bg: 'bg-[#B78A48]/10' },
              { label: 'Novo Judicial', icon: Scale, color: 'text-[#B95C59]', bg: 'bg-[#B95C59]/10' },
              { label: 'Nova Homologação', icon: Briefcase, color: 'text-[#242424]', bg: 'bg-[#242424]/10' },
            ].map((action, idx) => (
              <button key={idx} onClick={idx === 0 ? onNewClient : idx === 1 ? onNewProcedure : idx === 2 ? onNewCase : onNewHomologation} className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl border border-[#E8E7E3] hover:border-transparent hover:shadow-md transition-all bg-white group">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${action.bg} group-hover:scale-110 transition-transform`}>
                  <action.icon size={24} className={action.color} />
                </div>
                <span className="text-sm font-medium text-[#242424] text-center leading-tight">{action.label}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>

    </div>
  );
};

export default Dashboard;
