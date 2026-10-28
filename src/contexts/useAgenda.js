import {useCallback,useEffect,useState} from 'react';
import {agendaService} from '../modules/agenda/agendaService.js';
import {localDateTime} from '../modules/agenda/agendaModel.js';
import {DEMO_STORAGE_KEY} from '../services/demoStorage.js';
export default function useAgenda(){
  const [activities,setActivities]=useState([]);const [agendaLoading,setLoading]=useState(true);const [agendaError,setError]=useState('');const [agendaNow,setNow]=useState(localDateTime);
  const reloadAgenda=useCallback(async()=>{setLoading(true);try{const items=await Promise.resolve().then(()=>agendaService.list());setActivities(items);setError('');}catch(error){setError(error.message);}finally{setLoading(false);}},[]);
  useEffect(()=>{
    let active=true;Promise.resolve().then(()=>agendaService.list()).then(items=>{if(active){setActivities(items);setError('');setLoading(false);}}).catch(error=>{if(active){setError(error.message);setLoading(false);}});
    const sync=event=>{if(event.key===DEMO_STORAGE_KEY||event.key===null)reloadAgenda();};window.addEventListener('storage',sync);
    const timer=setInterval(()=>setNow(localDateTime()),30000);return()=>{active=false;clearInterval(timer);window.removeEventListener('storage',sync);};
  },[reloadAgenda]);
  const act=(method,...args)=>{const items=agendaService[method](...args);setActivities(items);setError('');return items;};
  return {activities,agendaLoading,agendaError,agendaNow,reloadAgenda,saveActivity:(...args)=>act('save',...args),changeActivityStatus:(...args)=>act('changeStatus',...args),rescheduleActivity:(...args)=>act('reschedule',...args)};
}
