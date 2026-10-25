import { Plus } from 'lucide-react';
import Button from '../components/ui/Button.jsx';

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

export default PlaceholderView;
