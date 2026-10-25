import React, { useState, useEffect, useMemo, createContext, useContext } from 'react';
import { 
  LayoutDashboard, Users, FileText, Scale, Briefcase, Calendar, 
  Settings, LogOut, Menu, X, Search, Bell, ChevronRight, Plus, 
  Eye, EyeOff, CheckCircle2, AlertCircle, Clock, ArrowUpRight
} from 'lucide-react';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Cell
} from 'recharts';

// --- CONFIGURAÇÃO DE CORES (THEME) ---
const theme = {
  bgPrincipal: '#F8F7F4',
  branco: '#FFFFFF',
  pretoSuave: '#171717',
  grafite: '#242424',
  cinzaTexto: '#737373',
  cinzaBorda: '#E8E7E3',
  verdeInstitucional: '#547C68',
  ambar: '#B78A48',
  vermelho: '#B95C59',
};

// --- MOCK DATA (MODO DEMONSTRAÇÃO) ---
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

// --- CONTEXTOS ---
const AppContext = createContext();
const AuthContext = createContext();

// --- COMPONENTES DE UI PRIMITIVOS ---
const Card = ({ children, className = '', noPadding = false }) => (
  <div className={`bg-[#FFFFFF] border border-[#E8E7E3] rounded-xl shadow-sm overflow-hidden ${noPadding ? '' : 'p-6'} ${className}`}>
    {children}
  </div>
);

const Button = ({ children, variant = 'primary', icon: Icon, className = '', onClick, type = 'button', fullWidth = false }) => {
  const baseStyle = "inline-flex items-center justify-center gap-2 font-medium transition-colors rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-2";
  const variants = {
    primary: "bg-[#547C68] text-white hover:bg-[#436353] focus:ring-[#547C68]",
    secondary: "bg-white border border-[#E8E7E3] text-[#171717] hover:bg-[#F8F7F4] focus:ring-[#E8E7E3]",
    ghost: "bg-transparent text-[#737373] hover:text-[#171717] hover:bg-[#F8F7F4]",
    danger: "bg-[#B95C59] text-white hover:bg-[#9d4d4b] focus:ring-[#B95C59]",
  };
  
  return (
    <button 
      type={type} 
      onClick={onClick} 
      className={`${baseStyle} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
};

const Input = ({ label, id, type = 'text', placeholder, value, onChange, icon: Icon, rightIcon: RightIcon, onRightIconClick }) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label htmlFor={id} className="text-sm font-medium text-[#242424]">{label}</label>}
    <div className="relative flex items-center">
      {Icon && <Icon size={18} className="absolute left-3 text-[#737373]" />}
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full bg-white border border-[#E8E7E3] rounded-lg text-sm text-[#171717] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#547C68] focus:border-transparent transition-shadow
          ${Icon ? 'pl-10' : 'pl-3'} ${RightIcon ? 'pr-10' : 'pr-3'} py-2.5`}
      />
      {RightIcon && (
        <button type="button" onClick={onRightIconClick} className="absolute right-3 text-[#737373] hover:text-[#171717] focus:outline-none">
          <RightIcon size={18} />
        </button>
      )}
    </div>
  </div>
);

// --- TELA DE LOGIN ---
const LoginScreen = () => {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulação de delay de rede
    setTimeout(() => {
      login({ nome: 'Administrador', email: 'admin@auvel.com', role: 'admin' });
      setIsLoading(false);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="flex justify-center items-center gap-3 mb-4">
            <h1 className="text-4xl font-light tracking-tight text-[#171717]">
              au<span className="font-semibold text-[#547C68]">vel.</span>
            </h1>
          </div>
          <p className="text-[#737373] text-sm uppercase tracking-widest mb-2">Workspace</p>
          <p className="text-[#242424] font-medium">Gestão inteligente e alta performance.</p>
        </div>

        <Card className="shadow-lg shadow-[#E8E7E3]/50">
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="p-3 bg-[#F8F7F4] rounded-lg border border-[#E8E7E3] text-xs text-[#737373] mb-4">
              <span className="font-semibold text-[#B78A48]">Modo Demonstração:</span> Insira qualquer e-mail e senha para acessar o ambiente.
            </div>

            <Input 
              label="E-mail Corporativo" 
              id="email" 
              type="email" 
              placeholder="nome@auvel.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            
            <Input 
              label="Senha" 
              id="password" 
              type={showPassword ? "text" : "password"} 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              rightIcon={showPassword ? EyeOff : Eye}
              onRightIconClick={() => setShowPassword(!showPassword)}
              required
            />

            <div className="flex justify-between items-center pt-1">
              <label className="flex items-center gap-2 text-sm text-[#737373] cursor-pointer">
                <input type="checkbox" className="rounded border-[#E8E7E3] text-[#547C68] focus:ring-[#547C68]" />
                Lembrar-me
              </label>
              <button type="button" className="text-sm font-medium text-[#547C68] hover:underline">
                Esqueci minha senha
              </button>
            </div>

            <Button type="submit" fullWidth className="mt-4" disabled={isLoading}>
              {isLoading ? 'Autenticando...' : 'Entrar no Workspace'}
            </Button>
          </form>
        </Card>
        
        <div className="text-center mt-8 text-xs text-[#737373]">
          &copy; {new Date().getFullYear()} auvel. Todos os direitos reservados.
        </div>
      </div>
    </div>
  );
};

// --- COMPONENTES DE LAYOUT ---
const Sidebar = ({ isCollapsed, setIsCollapsed, currentView, setCurrentView }) => {
  const { logout, user } = useContext(AuthContext);

  const menuGroups = [
    {
      label: 'Visão Geral',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }
      ]
    },
    {
      label: 'Gestão Operacional',
      items: [
        { id: 'clientes', label: 'Clientes', icon: Users },
        { id: 'extrajudicial', label: 'Extrajudicial', icon: FileText },
        { id: 'judicial', label: 'Judicial', icon: Scale },
        { id: 'homologacao', label: 'Homologação', icon: Briefcase }
      ]
    },
    {
      label: 'Produtividade',
      items: [
        { id: 'gerador', label: 'Gerador de Documentos', icon: FileText },
        { id: 'agenda', label: 'Agenda', icon: Calendar }
      ]
    },
    {
      label: 'Sistema',
      items: [
        { id: 'configuracoes', label: 'Configurações', icon: Settings },
      ]
    }
  ];

  return (
    <aside className={`bg-[#FFFFFF] border-r border-[#E8E7E3] flex flex-col transition-all duration-300 z-20 h-screen sticky top-0 ${isCollapsed ? 'w-20' : 'w-64'}`}>
      {/* Header Sidebar */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#E8E7E3]">
        {!isCollapsed && (
          <h2 className="text-2xl font-light tracking-tight text-[#171717]">
            au<span className="font-semibold text-[#547C68]">vel.</span>
          </h2>
        )}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`p-2 rounded-lg text-[#737373] hover:bg-[#F8F7F4] hover:text-[#171717] transition-colors ${isCollapsed ? 'mx-auto' : ''}`}
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        {menuGroups.map((group, idx) => (
          <div key={idx} className="mb-6 px-3">
            {!isCollapsed && (
              <p className="px-3 mb-2 text-xs font-semibold text-[#737373] uppercase tracking-wider">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => setCurrentView(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm font-medium
                        ${isActive 
                          ? 'bg-[#F8F7F4] text-[#547C68]' 
                          : 'text-[#737373] hover:bg-[#F8F7F4] hover:text-[#171717]'
                        } ${isCollapsed ? 'justify-center' : ''}`}
                      title={isCollapsed ? item.label : ''}
                    >
                      <Icon size={18} className={isActive ? 'text-[#547C68]' : ''} />
                      {!isCollapsed && <span>{item.label}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Footer Profile */}
      <div className="p-4 border-t border-[#E8E7E3] bg-[#F8F7F4]/50">
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#547C68] text-white flex items-center justify-center font-semibold text-sm flex-shrink-0">
              {user?.nome?.charAt(0) || 'A'}
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-[#171717] truncate">{user?.nome}</p>
                <p className="text-xs text-[#737373] truncate">Administrador</p>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <button onClick={logout} className="p-2 text-[#737373] hover:text-[#B95C59] transition-colors rounded-lg hover:bg-white" title="Sair">
              <LogOut size={18} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};

const Header = () => {
  return (
    <header className="h-16 bg-[#FFFFFF]/80 backdrop-blur-md border-b border-[#E8E7E3] flex items-center justify-between px-6 sticky top-0 z-10">
      <div className="flex items-center w-96 relative">
        <Search size={18} className="absolute left-3 text-[#737373]" />
        <input 
          type="text" 
          placeholder="Busca global (CPF, Nome, Processo)..." 
          className="w-full bg-[#F8F7F4] border-none rounded-full pl-10 pr-4 py-2 text-sm text-[#171717] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#E8E7E3] transition-all"
        />
      </div>
      <div className="flex items-center gap-4">
        <button className="relative p-2 text-[#737373] hover:text-[#171717] transition-colors rounded-full hover:bg-[#F8F7F4]">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#B78A48] rounded-full border border-white"></span>
        </button>
        <Button icon={Plus} variant="primary" className="rounded-full shadow-sm shadow-[#547C68]/20">
          Novo
        </Button>
      </div>
    </header>
  );
};

// --- MÓDULOS (PÁGINAS) ---

const Dashboard = () => {
  const { data } = useContext(AppContext);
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
            <span className="text-xs font-medium text-[#547C68] bg-[#547C68]/10 px-2 py-1 rounded-full">+3 este mês</span>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Clientes Cadastrados</h3>
            <p className="text-3xl font-semibold text-[#171717]">{data.clientes.length}</p>
          </div>
        </Card>

        <Card className="hover:border-[#B78A48]/30 transition-colors cursor-pointer group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-[#F8F7F4] rounded-lg group-hover:bg-[#B78A48]/10 transition-colors">
              <FileText size={20} className="text-[#B78A48]" />
            </div>
            <span className="text-xs font-medium text-[#737373] bg-[#F8F7F4] px-2 py-1 rounded-full">Ativos</span>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Extrajudicial</h3>
            <p className="text-3xl font-semibold text-[#171717]">{data.extrajudicial.length}</p>
          </div>
        </Card>

        <Card className="hover:border-[#B95C59]/30 transition-colors cursor-pointer group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-[#F8F7F4] rounded-lg group-hover:bg-[#B95C59]/10 transition-colors">
              <Scale size={20} className="text-[#B95C59]" />
            </div>
            <span className="text-xs font-medium text-[#737373] bg-[#F8F7F4] px-2 py-1 rounded-full">Em andamento</span>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Judicial</h3>
            <p className="text-3xl font-semibold text-[#171717]">{data.judicial.length}</p>
          </div>
        </Card>

        <Card className="hover:border-[#242424]/30 transition-colors cursor-pointer group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-[#F8F7F4] rounded-lg group-hover:bg-[#242424]/10 transition-colors">
              <Briefcase size={20} className="text-[#242424]" />
            </div>
            <span className="text-xs font-medium text-[#547C68] bg-[#547C68]/10 px-2 py-1 rounded-full">2 novos</span>
          </div>
          <div>
            <h3 className="text-[#737373] text-sm font-medium mb-1">Homologações</h3>
            <p className="text-3xl font-semibold text-[#171717]">{data.homologacao.length}</p>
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
              <button key={idx} className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl border border-[#E8E7E3] hover:border-transparent hover:shadow-md transition-all bg-white group">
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

// --- PLACEHOLDER PARA OUTROS MÓDULOS (Preparação para Fases 2-6) ---
const PlaceholderView = ({ title, description, icon: Icon }) => (
  <div className="flex flex-col items-center justify-center h-[70vh] text-center max-w-md mx-auto">
    <div className="w-20 h-20 bg-[#F8F7F4] rounded-full flex items-center justify-center mb-6">
      <Icon size={40} className="text-[#E8E7E3]" />
    </div>
    <h2 className="text-2xl font-semibold text-[#171717] mb-2">{title}</h2>
    <p className="text-[#737373] mb-8">{description}</p>
    <Button variant="secondary" icon={Plus}>Adicionar Registro</Button>
  </div>
);

const GeradorDocumentos = () => (
  <div className="flex flex-col items-center justify-center h-[70vh] text-center max-w-md mx-auto">
    <div className="w-20 h-20 bg-[#547C68]/10 rounded-full flex items-center justify-center mb-6">
      <FileText size={40} className="text-[#547C68]" />
    </div>
    <h2 className="text-2xl font-semibold text-[#171717] mb-2">Gerador de Documentos</h2>
    <p className="text-[#737373] mb-6">Geração inteligente de documentos, com praticidade e precisão.</p>
    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F8F7F4] border border-[#E8E7E3] text-sm font-medium text-[#737373]">
      <Clock size={16} /> Módulo em preparação
    </div>
  </div>
);


// --- APP PRINCIPAL E ROTEAMENTO ---
const App = () => {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Mock global data
  const [data, setData] = useState(mockData);

  const login = (userData) => setUser(userData);
  const logout = () => setUser(null);

  if (!user) {
    return (
      <AuthContext.Provider value={{ login }}>
        <LoginScreen />
      </AuthContext.Provider>
    );
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return <Dashboard />;
      case 'clientes': return <PlaceholderView title="Gestão de Clientes" description="Base centralizada de informações. Crie e acompanhe o histórico detalhado de cada cliente." icon={Users} />;
      case 'extrajudicial': return <PlaceholderView title="Demandas Extrajudiciais" description="Acompanhe procedimentos, análises e notificações antes da judicialização." icon={FileText} />;
      case 'judicial': return <PlaceholderView title="Controle Judicial" description="Gestão de processos, prazos, audiências e integrações judiciais." icon={Scale} />;
      case 'homologacao': return <PlaceholderView title="Homologações e Acordos" description="Negociações bancárias, controle de descontos e pastas digitais." icon={Briefcase} />;
      case 'gerador': return <GeradorDocumentos />;
      case 'agenda': return <PlaceholderView title="Agenda e Produtividade" description="Controle seus prazos, retornos e compromissos operacionais." icon={Calendar} />;
      default: return <Dashboard />;
    }
  };

  return (
    <AuthContext.Provider value={{ user, logout }}>
      <AppContext.Provider value={{ data, setData }}>
        <div className="flex h-screen bg-[#F8F7F4] text-[#171717] font-sans overflow-hidden">
          <Sidebar 
            isCollapsed={isSidebarCollapsed} 
            setIsCollapsed={setIsSidebarCollapsed} 
            currentView={currentView}
            setCurrentView={setCurrentView}
          />
          <div className="flex-1 flex flex-col overflow-hidden relative">
            <Header />
            <main className="flex-1 overflow-y-auto p-6 lg:p-8 custom-scrollbar">
              <div className="max-w-7xl mx-auto">
                {renderView()}
              </div>
            </main>
          </div>
        </div>

        {/* Global Styles para Scrollbar Customizada inserida via tag style para não depender de arquivo css externo */}
        <style dangerouslySetInnerHTML={{__html: `
          .custom-scrollbar::-webkit-scrollbar {
            width: 6px;
            height: 6px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: transparent;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: #E8E7E3;
            border-radius: 10px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: #d1d0cb;
          }
          body {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            -webkit-font-smoothing: antialiased;
          }
        `}} />
      </AppContext.Provider>
    </AuthContext.Provider>
  );
};

export default App;