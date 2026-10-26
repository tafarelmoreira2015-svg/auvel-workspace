import { lazy, Suspense, useContext, useRef, useState } from 'react';
import { Scale, Briefcase, Calendar } from 'lucide-react';
import ClientsPage from './modules/clientes/ClientsPage.jsx';
import { AuthContext } from './contexts/AuthContext.js';
import Sidebar from './components/layout/Sidebar.jsx';
import Header from './components/layout/Header.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import PlaceholderView from './modules/PlaceholderView.jsx';
import GeradorDocumentos from './modules/GeradorDocumentos.jsx';
const ExtrajudicialPage = lazy(() => import('./modules/extrajudicial/ExtrajudicialPage.jsx'));

const App = () => {
  const { user } = useContext(AuthContext);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [newClientOnEntry, setNewClientOnEntry] = useState(false);
  const clientDirty = useRef(false);
  const procedureDirty = useRef(false);
  const [linkedClientId,setLinkedClientId] = useState(null);
  const [linkedProcedureId,setLinkedProcedureId] = useState(null);
  const [newProcedureOnEntry,setNewProcedureOnEntry] = useState(false);
  const navigate = view => {
    if (currentView === 'clientes' && view !== 'clientes' && clientDirty.current && !window.confirm('Há um formulário de cliente com alterações não salvas. Descartar e sair de Clientes?')) return false;
    if (currentView === 'extrajudicial' && view !== 'extrajudicial' && procedureDirty.current && !window.confirm('Há um registro extrajudicial com alterações não salvas. Descartar e sair?')) return false;
    setNewClientOnEntry(false);setNewProcedureOnEntry(false);setLinkedClientId(null);setLinkedProcedureId(null);setCurrentView(view);return true;
  };
  const openNewClient = () => { setNewClientOnEntry(true); setCurrentView('clientes'); };
  const openNewProcedure = () => { if(navigate('extrajudicial'))setNewProcedureOnEntry(true); };
  const openProcedure = id => { if(navigate('extrajudicial'))setLinkedProcedureId(id); };
  const openClient = id => { if(navigate('clientes'))setLinkedClientId(id); };
  const dashboard = <Dashboard onOpenClients={() => navigate('clientes')} onNewClient={openNewClient} onOpenProcedures={() => navigate('extrajudicial')} onNewProcedure={openNewProcedure} />;

  if (!user) return <Login />;

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return dashboard;
      case 'clientes': return <ClientsPage initialCreate={newClientOnEntry} initialClientId={linkedClientId} onOpenProcedure={openProcedure} onUnsavedChange={value => { clientDirty.current = value; }} />;
      case 'extrajudicial': return <ExtrajudicialPage initialCreate={newProcedureOnEntry} initialProcedureId={linkedProcedureId} onOpenClient={openClient} onUnsavedChange={value => { procedureDirty.current = value; }} />;
      case 'judicial': return <PlaceholderView title="Controle Judicial" description="Gestão de processos, prazos, audiências e integrações judiciais." icon={Scale} />;
      case 'homologacao': return <PlaceholderView title="Homologações e Acordos" description="Negociações bancárias, controle de descontos e pastas digitais." icon={Briefcase} />;
      case 'gerador': return <GeradorDocumentos />;
      case 'agenda': return <PlaceholderView title="Agenda e Produtividade" description="Controle seus prazos, retornos e compromissos operacionais." icon={Calendar} />;
      default: return dashboard;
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
                <Suspense fallback={<div role="status" className="py-16 text-center text-sm text-[#737373]">Carregando módulo…</div>}>{renderView()}</Suspense>
              </div>
            </main>
          </div>
        </div>

  );
};

export default App;
