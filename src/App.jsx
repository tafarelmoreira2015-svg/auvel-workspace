import { lazy, Suspense, useContext, useRef, useState } from 'react';
import ClientsPage from './modules/clientes/ClientsPage.jsx';
import { AuthContext } from './contexts/AuthContext.js';
import Sidebar from './components/layout/Sidebar.jsx';
import Header from './components/layout/Header.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import GeradorDocumentos from './modules/GeradorDocumentos.jsx';
const ExtrajudicialPage = lazy(() => import('./modules/extrajudicial/ExtrajudicialPage.jsx'));
const JudicialPage = lazy(() => import('./modules/judicial/JudicialPage.jsx'));
const HomologationPage = lazy(() => import('./modules/homologacao/HomologationPage.jsx'));
const AgendaPage = lazy(() => import('./modules/agenda/AgendaPage.jsx'));

const App = () => {
  const { user } = useContext(AuthContext);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [newClientOnEntry, setNewClientOnEntry] = useState(false);
  const clientDirty = useRef(false);
  const procedureDirty = useRef(false);
  const caseDirty = useRef(false);
  const homologationDirty = useRef(false);
  const agendaDirty = useRef(false);
  const [linkedActivityId,setLinkedActivityId] = useState(null);
  const [linkedHomologationId,setLinkedHomologationId] = useState(null);
  const [newHomologationOnEntry,setNewHomologationOnEntry] = useState(false);
  const [linkedCaseId,setLinkedCaseId] = useState(null);
  const [newCaseOnEntry,setNewCaseOnEntry] = useState(false);
  const [linkedClientId,setLinkedClientId] = useState(null);
  const [linkedProcedureId,setLinkedProcedureId] = useState(null);
  const [newProcedureOnEntry,setNewProcedureOnEntry] = useState(false);
  const navigate = view => {
    if (currentView === 'clientes' && view !== 'clientes' && clientDirty.current && !window.confirm('Há um formulário de cliente com alterações não salvas. Descartar e sair de Clientes?')) return false;
    if (currentView === 'extrajudicial' && view !== 'extrajudicial' && procedureDirty.current && !window.confirm('Há um registro extrajudicial com alterações não salvas. Descartar e sair?')) return false;
    if (currentView === 'judicial' && view !== 'judicial' && caseDirty.current && !window.confirm('Há um registro judicial com alterações não salvas. Descartar e sair?')) return false;
    if (currentView === 'homologacao' && view !== 'homologacao' && homologationDirty.current && !window.confirm('Há um registro de homologação com alterações não salvas. Descartar e sair?')) return false;
    if (currentView === 'agenda' && view !== 'agenda' && agendaDirty.current && !window.confirm('Há uma atividade com alterações não salvas. Descartar e sair da Agenda?')) return false;
    setNewClientOnEntry(false);setNewProcedureOnEntry(false);setNewCaseOnEntry(false);setNewHomologationOnEntry(false);setLinkedClientId(null);setLinkedProcedureId(null);setLinkedCaseId(null);setLinkedHomologationId(null);setLinkedActivityId(null);setCurrentView(view);return true;
  };
  const openNewClient = () => { setNewClientOnEntry(true); setCurrentView('clientes'); };
  const openNewProcedure = () => { if(navigate('extrajudicial'))setNewProcedureOnEntry(true); };
  const openProcedure = id => { if(navigate('extrajudicial'))setLinkedProcedureId(id); };
  const openClient = id => { if(navigate('clientes'))setLinkedClientId(id); };
  const openCase = id => { if(navigate('judicial'))setLinkedCaseId(id); };
  const openNewCase = () => { if(navigate('judicial'))setNewCaseOnEntry(true); };
  const openHomologation = id => { if(navigate('homologacao'))setLinkedHomologationId(id); };
  const openNewHomologation = () => { if(navigate('homologacao'))setNewHomologationOnEntry(true); };
  const openAgenda = id => { if(navigate('agenda'))setLinkedActivityId(typeof id==='string'?id:null); };
  const openRelated = activity => { if(activity.vinculoTipo==='extrajudicial')openProcedure(activity.vinculoId);else if(activity.vinculoTipo==='judicial')openCase(activity.vinculoId);else if(activity.vinculoTipo==='homologacao')openHomologation(activity.vinculoId); };
  const dashboard = <Dashboard onOpenClients={() => navigate('clientes')} onNewClient={openNewClient} onOpenProcedures={() => navigate('extrajudicial')} onNewProcedure={openNewProcedure} onOpenCases={() => navigate('judicial')} onNewCase={openNewCase} onOpenHomologations={() => navigate('homologacao')} onNewHomologation={openNewHomologation} onOpenAgenda={openAgenda} />;

  if (!user) return <Login />;

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return dashboard;
      case 'clientes': return <ClientsPage initialCreate={newClientOnEntry} initialClientId={linkedClientId} onOpenProcedure={openProcedure} onOpenCase={openCase} onOpenHomologation={openHomologation} onOpenAgenda={openAgenda} onUnsavedChange={value => { clientDirty.current = value; }} />;
      case 'extrajudicial': return <ExtrajudicialPage initialCreate={newProcedureOnEntry} initialProcedureId={linkedProcedureId} onOpenClient={openClient} onOpenCase={openCase} onOpenAgenda={openAgenda} onUnsavedChange={value => { procedureDirty.current = value; }} />;
      case 'judicial': return <JudicialPage initialCreate={newCaseOnEntry} initialCaseId={linkedCaseId} onOpenClient={openClient} onOpenProcedure={openProcedure} onOpenAgenda={openAgenda} onUnsavedChange={value => { caseDirty.current = value; }} />;
      case 'homologacao': return <HomologationPage initialCreate={newHomologationOnEntry} initialId={linkedHomologationId} onOpenClient={openClient} onOpenAgenda={openAgenda} onUnsavedChange={value => { homologationDirty.current = value; }} />;
      case 'gerador': return <GeradorDocumentos />;
      case 'agenda': return <AgendaPage initialActivityId={linkedActivityId} onOpenClient={openClient} onOpenRelated={openRelated} onUnsavedChange={value=>{agendaDirty.current=value;}} />;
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
