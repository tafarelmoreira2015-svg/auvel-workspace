import { FileText, Clock } from 'lucide-react';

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

export default GeradorDocumentos;
