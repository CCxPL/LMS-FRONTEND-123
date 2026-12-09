import { API_BASE_URL } from '../api/axiosInstance';
const apiOrigin=()=>new URL(API_BASE_URL,window.location.origin).origin;
export const mediaUrl=(value?:string|null):string|undefined=>{
 if(!value)return undefined;
 // Old local upload URLs may point at localhost or an HTTP reverse proxy.
 const match=value.match(/^(?:https?:\/\/[^/]+)?(\/uploads\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+)$/);
 if(match)return apiOrigin()+match[1];
 if(value.startsWith('/api/'))return apiOrigin()+value;
 return value;
};
export const seconds=(value:string|number):number=>{
 const parts=String(value||'0').split(':');if(parts.length>3||parts.some(p=>!/^\d+$/.test(p)))throw new Error('Duration must be seconds or MM:SS');
 const n=parts.reduce((a,p)=>a*60+Number(p),0);if(!Number.isSafeInteger(n)||n>86400)throw new Error('Invalid duration');return n;
};
export const isTextLesson=(v:any)=>v.contentType==='text'||(!v.contentType&&!/^(https?:\/\/|\/uploads\/)/i.test(v.videoUrl||''));
