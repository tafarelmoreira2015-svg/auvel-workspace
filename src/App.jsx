import { useContext, useState } from 'react';
import { Users, FileText, Scale, Briefcase, Calendar } from 'lucide-react';
import { AuthContext } from './contexts/AuthContext.js';
import Sidebar from './components/layout/Sidebar.jsx';
import Header from './components/layout/Header.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import PlaceholderView from './modules/PlaceholderView.jsx';
import GeradorDocumentos from './modules/GeradorDocumentos.jsx';

const App = () => {
  const { user } = useContext(AuthContext);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  if (!user) return <Login />;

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

  );
};

export default App;
