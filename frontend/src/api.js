import {io} from 'socket.io-client';
import {mockFetch,mockSocket} from './mock';
export const MOCK=import.meta.env.VITE_MOCK==='1';
export const API=MOCK?'':(import.meta.env.VITE_API||'');
export const mediaUrl=m=>!m?'':/^(data:|https?:)/.test(m)?m:`${API}/uploads/${m}`;
export const api=async(path,method='GET',body)=>{
 if(MOCK)return mockFetch(path,method,body);
 const isForm=body instanceof FormData;
 const r=await fetch(API+'/api'+path,{method,headers:{...(isForm?{}:{'Content-Type':'application/json'}),Authorization:'Bearer '+localStorage.token},body:body?(isForm?body:JSON.stringify(body)):undefined});
 const d=await r.json().catch(()=>({}));
 if(r.status===401&&path!=='/login'){localStorage.clear();location.reload();}
 if(!r.ok)throw new Error(d.error||'Error');return d;};
export const connect=()=>MOCK?mockSocket():io(API,{auth:{token:localStorage.token}});