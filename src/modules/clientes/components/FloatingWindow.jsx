import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GripHorizontal, Maximize2, Minus, X } from 'lucide-react';

export default function FloatingWindow({ title, subtitle, children, onClose, dirty = false }) {
  const [minimized, setMinimized] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dialog = useRef(null);
  const drag = useRef(null);
  const closeRef = useRef(onClose);
  const dirtyRef = useRef(dirty);
  useEffect(() => { closeRef.current = onClose; dirtyRef.current = dirty; });
  const close = () => { if (!dirtyRef.current || window.confirm('Descartar as alterações ainda não salvas deste formulário?')) closeRef.current(); };
  useEffect(() => {
    const previous = document.activeElement;
    const current = dialog.current;
    current?.focus();
    const handle = event => {
      if (event.key === 'Escape') { if (!dirtyRef.current || window.confirm('Descartar as alterações ainda não salvas deste formulário?')) closeRef.current(); }
      if (event.key === 'Tab') {
        if (current.classList.contains('minimized')) return;
        const focusable = [...current.querySelectorAll('button, input, select, textarea, [tabindex="0"]')].filter(element => !element.disabled && element.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === current)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === current)) { event.preventDefault(); first?.focus(); }
      }
    };
    current?.addEventListener('keydown', handle);
    return () => { current?.removeEventListener('keydown', handle); previous?.focus(); };
  }, []);
  useEffect(() => {
    const reset = () => setOffset({ x: 0, y: 0 });
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);
  const startDrag = event => {
    if (event.target.closest('button') || window.innerWidth < 768) return;
    const rect = dialog.current.getBoundingClientRect();
    drag.current = { startX: event.clientX, startY: event.clientY, offset, rect };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = event => {
    const state = drag.current;
    if (!state) return;
    const dx = Math.min(window.innerWidth - state.rect.right - 8, Math.max(8 - state.rect.left, event.clientX - state.startX));
    const dy = Math.min(window.innerHeight - state.rect.bottom - 8, Math.max(8 - state.rect.top, event.clientY - state.startY));
    setOffset({ x: state.offset.x + dx, y: state.offset.y + dy });
  };
  return createPortal(<div className={`client-window-layer ${minimized ? 'is-minimized' : ''}`}>
    <section ref={dialog} role="dialog" aria-modal={!minimized} aria-label={title} tabIndex={-1} className={`client-window ${minimized ? 'minimized' : ''}`} style={minimized ? undefined : { transform: `translate(${offset.x}px, ${offset.y}px)` }}>
      <header className="client-window-bar" onPointerDown={startDrag} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <div className="flex items-center gap-3 min-w-0"><GripHorizontal size={18} className="text-[#9b9b94] shrink-0" /><div className="min-w-0"><h2 className="font-semibold text-[#242424] truncate">{title}</h2>{!minimized && <p className="text-xs text-[#737373] mt-1">{subtitle}</p>}</div></div>
        <div className="flex gap-1"><button type="button" className="client-icon" aria-label={minimized ? 'Restaurar janela' : 'Minimizar janela'} onClick={() => setMinimized(value => !value)}>{minimized ? <Maximize2 size={17} /> : <Minus size={18} />}</button><button type="button" className="client-icon" aria-label="Fechar janela" onClick={close}><X size={18} /></button></div>
      </header>
      <div hidden={minimized} className="client-window-body custom-scrollbar">{children}</div>
    </section>
  </div>, document.body);
}
