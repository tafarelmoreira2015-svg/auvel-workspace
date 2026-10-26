// Uma única base demonstrativa, mantendo a chave e o formato da Fase 2.
export const DEMO_STORAGE_KEY = 'auvel.clientes.demo.v1';
export class DemoError extends Error {
  constructor(message, fields = {}) { super(message); this.name = 'DemoError'; this.fields = fields; }
}
export function createDemoStorage(getStorage = () => window.localStorage) {
  function load() {
    let raw;
    try { raw = getStorage().getItem(DEMO_STORAGE_KEY); } catch { throw new DemoError('O armazenamento local está bloqueado. Libere o acesso no navegador e tente novamente.'); }
    if (raw === null) return { version:1 };
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.clients)) throw Error();
      return parsed;
    } catch { throw new DemoError('Os dados locais estão em formato inválido ou incompatível. Nenhum registro foi sobrescrito. Verifique o armazenamento deste navegador.'); }
  }
  function collection(name, validate, seed) {
    const base = load();
    if (!(name in base)) { const values = seed(); save(name,values); return values; }
    if (!Array.isArray(base[name]) || !validate(base[name])) throw new DemoError('Os dados locais estão em formato inválido ou incompatível. Nenhum registro foi sobrescrito. Verifique o armazenamento deste navegador.');
    return base[name];
  }
  function save(name, values) {
    const base = load();
    try { getStorage().setItem(DEMO_STORAGE_KEY, JSON.stringify({ ...base,[name]:values })); } catch { throw new DemoError('Não foi possível salvar no navegador. Verifique a permissão e o espaço de armazenamento; as alterações não foram gravadas.'); }
  }
  return { collection,save };
}
