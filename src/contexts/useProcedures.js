import { useCallback, useEffect, useState } from 'react';
import { procedureService } from '../modules/extrajudicial/procedureService.js';
import { DEMO_STORAGE_KEY } from '../services/demoStorage.js';

export default function useProcedures() {
  const [procedures,setProcedures] = useState([]);
  const [proceduresLoading,setLoading] = useState(true);
  const [proceduresError,setError] = useState('');
  const reloadProcedures = useCallback(async () => {
    setLoading(true);
    try { const values = await Promise.resolve().then(() => procedureService.list()); setProcedures(values); setError(''); }
    catch (error) { setError(error.message); }
    finally { setLoading(false); }
  },[]);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => procedureService.list()).then(values => { if (active) { setProcedures(values);setError('');setLoading(false); } }).catch(error => { if (active) { setError(error.message);setLoading(false); } });
    const sync = event => { if (event.key === DEMO_STORAGE_KEY || event.key === null) reloadProcedures(); };
    window.addEventListener('storage',sync);
    return () => { active = false;window.removeEventListener('storage',sync); };
  },[reloadProcedures]);
  const act = (method,...args) => { const values = procedureService[method](...args); setProcedures(values); setError(''); return values; };
  return { procedures,proceduresLoading,proceduresError,reloadProcedures,replaceProcedures:setProcedures,saveProcedure:(...args)=>act('save',...args),moveProcedure:(...args)=>act('move',...args),addProcedureMovement:(...args)=>act('addMovement',...args),addProcedurePending:(...args)=>act('addPending',...args),toggleProcedurePending:(...args)=>act('togglePending',...args),prepareProcedureJudicial:(...args)=>act('prepareJudicial',...args) };
}
