import { useContext } from 'react';
import { LayoutDashboard, Users, FileText, Scale, Briefcase, Calendar, Settings, LogOut, Menu } from 'lucide-react';
import { AuthContext } from '../../contexts/AuthContext.js';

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

export default Sidebar;
