export const STATUS={new:'جديدة',planned:'مخططة',approval:'بانتظار الموافقة',ready:'جاهزة',assigned:'مسندة',running:'قيد التنفيذ',blocked:'متوقفة',review:'قيد المراجعة',revision:'تحتاج إلى تعديل',done:'مكتملة',failed:'فاشلة',canceled:'ملغاة'};
export const PRIORITY={1:'منخفضة',2:'عادية',3:'عالية',4:'عاجلة'};
export const KINDS={user:'المستخدم',project:'المشروع',task:'المهمة',agent:'الوكيل',decision:'القرار',knowledge:'قاعدة المعرفة',execution:'سجل التنفيذ'};
export const PLATFORMS={chatgpt:'ChatGPT',gemini:'Gemini',instinct:'Instinct',muse:'Muse',custom:'أخرى'};
export const PROVIDERS={chatgpt:'https://chatgpt.com/',gemini:'https://gemini.google.com/'};
export const now=()=>new Date().toISOString();
export const uid=()=>crypto.randomUUID();
const preset=()=>[['Instinct','instinct','مسؤول التنفيذ الرئيسي في سجل الوكلاء','تحليل، تخطيط، متابعة، تحقق','lead'],['Muse','muse','نقل يدوي بدون ربط آلي','محتوى، كتابة','standard'],['ChatGPT','chatgpt','نقل يدوي عبر النسخ واللصق','برمجة، كتابة، تحليل','standard'],['Gemini','gemini','نقل يدوي عبر النسخ واللصق','بحث، تنظيم، تحليل','standard']].map(([name,platform,description,skills,role])=>rec({name,platform,description,skills,role,suitable:'',template:'',connection:'manual',permission:'standard'}));
export const fresh=()=>({version:1,projects:[],tasks:[],agents:preset(),memory:[],achievements:[],activity:[],approvals:[],notifications:[],settings:{theme:'dark',backupDays:7,lastBackup:'',lastReminder:''}});
const DB='agent-hq-workspace-v1';
let opening;
function open(){return opening??=new Promise((ok,fail)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('workspace');r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();opening=null};ok(r.result)};r.onerror=()=>{opening=null;fail(r.error)};r.onblocked=()=>{opening=null;fail(new Error('أغلق تبويبات AGENT HQ الأخرى ثم حاول مجددًا.'))}})}
async function tx(mode,fn){const db=await open();return new Promise((ok,fail)=>{const t=db.transaction('workspace',mode),store=t.objectStore('workspace'),r=store.get('data');let data,error;
 r.onsuccess=()=>{try{data=r.result??fresh();if(fn){fn(data);store.put(data,'data')}}catch(e){error=e;t.abort()}};t.oncomplete=()=>ok(data);t.onabort=t.onerror=()=>fail(error||t.error||new Error('تعذّر الحفظ المحلي.'));});}
export const read=()=>tx('readonly');
export const init=()=>mutate(()=>{});
export const mutate=fn=>tx('readwrite',fn);
export const rec=(obj={})=>({id:uid(),created:now(),updated:now(),...obj});
export function log(s,action,title,detail='',links={}){s.activity.unshift(rec({action,title,detail,...links}));}
export function notify(s,title,detail='',key=''){if(key&&s.notifications.some(n=>n.key===key)) return;s.notifications.unshift(rec({title,detail,key,read:false}));}
export function remember(s,kind,title,body,links={}){s.memory.unshift(rec({kind,title,body,tags:'',archived:false,projectId:'',taskId:'',...links}));}
export function taskLog(s,t,action,detail=''){t.updated=now();t.history.unshift({time:t.updated,action,detail});log(s,action,t.title,detail,{taskId:t.id,projectId:t.projectId});}
export const taskProgress=s=>!s.length?0:Math.round(s.filter(t=>t.status==='done').length*100/s.length);
export const finished=t=>['done','failed','canceled'].includes(t.status);
export function related(s,t){return s.memory.filter(m=>!m.archived&&(m.taskId===t.id||(t.projectId&&(m.projectId===t.projectId||(!m.projectId&&m.kind==='decision'))))).slice(0,30)}
export function replace(s,b){for(const k of Object.keys(s)) delete s[k];Object.assign(s,structuredClone(b));}
