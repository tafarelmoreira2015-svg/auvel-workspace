import {useCallback,useEffect,useState} from 'react';
import {homologationService} from '../modules/homologacao/homologationService.js';
import {DEMO_STORAGE_KEY} from '../services/demoStorage.js';

export default function useHomologations(){
  const [homologations,setRecords]=useState([]);const [homologationsLoading,setLoading]=useState(true);const [homologationsError,setError]=useState('');
  const reloadHomologations=useCallback(async()=>{
    setLoading(true);try{const records=await Promise.resolve().then(()=>homologationService.list());setRecords(records);setError('');}catch(error){setError(error.message);}finally{setLoading(false);}
  },[]);
  useEffect(()=>{
    let active=true;
    Promise.resolve().then(()=>homologationService.list()).then(records=>{if(active){setRecords(records);setLoading(false);setError('');}}).catch(error=>{if(active){setError(error.message);setLoading(false);}});
    const sync=event=>{if(event.key===DEMO_STORAGE_KEY||event.key===null)reloadHomologations();};window.addEventListener('storage',sync);
    return()=>{active=false;window.removeEventListener('storage',sync);};
  },[reloadHomologations]);
  const act=(method,...args)=>{const records=homologationService[method](...args);setRecords(records);setError('');return records;};
  return {homologations,homologationsLoading,homologationsError,reloadHomologations,saveHomologation:(...args)=>act('save',...args),moveHomologation:(...args)=>act('move',...args),addHomologationContact:(...args)=>act('addContact',...args),addHomologationProposal:(...args)=>act('addProposal',...args),changeHomologationProposal:(...args)=>act('changeProposal',...args),saveHomologationAgreement:(...args)=>act('saveAgreement',...args)};
}
