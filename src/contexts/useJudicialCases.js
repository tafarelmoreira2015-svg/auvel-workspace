import { useCallback, useEffect, useState } from 'react';
import { judicialService } from '../modules/judicial/judicialService.js';
import { DEMO_STORAGE_KEY } from '../services/demoStorage.js';

export default function useJudicialCases() {
  const [cases,setCases]=useState([]);
  const [casesLoading,setLoading]=useState(true);
  const [casesError,setError]=useState('');
  const reloadCases=useCallback(async()=>{
    setLoading(true);
    try{const items=await Promise.resolve().then(()=>judicialService.list());setCases(items);setError('');}
    catch(error){setError(error.message);}finally{setLoading(false);}
  },[]);
  useEffect(()=>{
    let active=true;
    Promise.resolve().then(()=>judicialService.list()).then(items=>{if(active){setCases(items);setError('');setLoading(false);}}).catch(error=>{if(active){setError(error.message);setLoading(false);}});
    const sync=event=>{if(event.key===DEMO_STORAGE_KEY||event.key===null)reloadCases();};
    window.addEventListener('storage',sync);
    return()=>{active=false;window.removeEventListener('storage',sync);};
  },[reloadCases]);
  const act=(method,...args)=>{const items=judicialService[method](...args);setCases(items);setError('');return items;};
  const replaceCases=items=>{setCases(items);setError('');};
  return {cases,casesLoading,casesError,reloadCases,replaceCases,saveCase:(...args)=>act('save',...args),moveCase:(...args)=>act('move',...args),saveCaseRecord:(...args)=>act('saveRecord',...args)};
}
