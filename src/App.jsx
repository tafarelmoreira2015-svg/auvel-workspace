import { useContext, useRef, useState } from 'react';
import { FileText, Scale, Briefcase, Calendar } from 'lucide-react';
import ClientsPage from './modules/clientes/ClientsPage.jsx';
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
  const [newClientOnEntry, setNewClientOnEntry] = useState(false);
  const clientDirty = useRef(false);
  const navigate = view => {
    if (currentView === 'clientes' && view !== 'clientes' && clientDirty.current && !window.confirm('Há um formulário de cliente com alterações não salvas. Descartar e sair de Clientes?')) return;
    setNewClientOnEntry(false); setCurrentView(view);
  };
  const openNewClient = () => { setNewClientOnEntry(true); setCurrentView('clientes'); };

  if (!user) return <Login />;

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return <Dashboard onOpenClients={() => navigate('clientes')} onNewClient={openNewClient} />;
      case 'clientes': return <ClientsPage initialCreate={newClientOnEntry} onUnsavedChange={value => { clientDirty.current = value; }} />;
      case 'extrajudicial': return <PlaceholderView title="Demandas Extrajudiciais" description="Acompanhe procedimentos, análises e notificações antes da judicialização." icon={FileText} />;
      case 'judicial': return <PlaceholderView title="Controle Judicial" description="Gestão de processos, prazos, audiências e integrações judiciais." icon={Scale} />;
      case 'homologacao': return <PlaceholderView title="Homologações e Acordos" description="Negociações bancárias, controle de descontos e pastas digitais." icon={Briefcase} />;
      case 'gerador': return <GeradorDocumentos />;
      case 'agenda': return <PlaceholderView title="Agenda e Produtividade" description="Controle seus prazos, retornos e compromissos operacionais." icon={Calendar} />;
      default: return <Dashboard onOpenClients={() => navigate('clientes')} onNewClient={openNewClient} />;
    }
  };

  return (

        <div className="flex h-screen bg-[#F8F7F4] text-[#171717] font-sans overflow-hidden">
          <Sidebar
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
            currentView={currentView}
            setCurrentView={navigate}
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
