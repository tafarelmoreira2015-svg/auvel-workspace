import Button from '../ui/Button.jsx';
import { Search, Bell, Plus } from 'lucide-react';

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

export default Header;
