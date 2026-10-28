import { useEffect, useRef, useState } from 'react';

export default function useJudicialForm(initialValues,onDirtyChange) {
  const [values,setValues]=useState(initialValues);
  const [initial]=useState(()=>JSON.stringify(initialValues));
  const [errors,setErrors]=useState({});
  const [message,setMessage]=useState('');
  const [saving,setSaving]=useState(false);
  const form=useRef(null);
  const dirty=JSON.stringify(values)!==initial;
  useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false);},[dirty,onDirtyChange]);
  useEffect(()=>{if(!dirty)return;const warn=event=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
  const change=(key,value)=>{setValues(previous=>({...previous,[key]:value}));setErrors(previous=>({...previous,[key]:undefined}));};
  const focusError=()=>requestAnimationFrame(()=>{const element=form.current?.querySelector('[aria-invalid="true"]')??form.current?.querySelector('[role="alert"]');element?.scrollIntoView({block:'center'});element?.focus();});
  const submit=async(event,action)=>{
    event.preventDefault();if(saving)return;setSaving(true);setErrors({});setMessage('');
    try{await Promise.resolve();await action(values);}catch(error){setErrors(error.fields??{});setMessage(error.message);focusError();}finally{setSaving(false);}
  };
  const cancel=callback=>{if(!dirty||window.confirm('Descartar as alterações ainda não salvas?'))callback();};
  return {values,setValues,errors,message,saving,form,dirty,change,submit,cancel};
}
