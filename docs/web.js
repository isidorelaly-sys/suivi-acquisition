/* Version site web : fournit à l'application la base, le compte et le téléchargement, avec Firebase. */
(()=>{
const F=window.FB,cfg=window.FIREBASE_CONFIG;
if(!cfg?.apiKey){window.WEB='setup';window.claude={use:async()=>null};return}
window.WEB='on';
const app=F.initializeApp(cfg),auth=F.getAuth(app);
const fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
if(cfg.emulator){F.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(fs,'127.0.0.1',8080);window.__google=e=>F.signInWithCredential(auth,F.GoogleAuthProvider.credential(JSON.stringify({sub:e,email:e,email_verified:true})))}
/* lien d'invitation : ?c=CODE */
const q=new URLSearchParams(location.search).get('c')||'';
if(/^[A-Za-z0-9]{6}$/.test(q))try{localStorage.setItem('acq-code',q.toUpperCase())}catch(e){}
if(location.search)history.replaceState(null,'',location.pathname+location.hash);
window.WEB_CODE=()=>{try{const c=localStorage.getItem('acq-code');localStorage.removeItem('acq-code');return c}catch(e){return null}};
const hasCode=()=>{try{return!!localStorage.getItem('acq-code')}catch(e){return false}};
const first=new Promise(r=>{const off=F.onAuthStateChanged(auth,u=>{off();r(u)})});
let owner=false;
const isOwner=async u=>{if(!u||u.isAnonymous)return false;const k='acq-owner-'+u.uid;
 try{await F.getDocFromServer(F.doc(fs,'cfg/main'));localStorage.setItem(k,'1');return true}catch(e){if(e.code==='permission-denied'){localStorage.removeItem(k);return false}return localStorage.getItem(k)==='1'}};
function gate(msg){return new Promise(res=>{
 const d=document.createElement('div');d.className='gate';
 d.innerHTML='<div class="gbox"><h1>Suivi acquisition</h1><p>Qui êtes-vous ?</p><button class="btn" id="g_s">Je suis superviseur</button><button class="btn sec" id="g_r">Je suis le responsable (RA)</button><p class="meta" id="g_e" role="alert"></p></div>';
 document.body.appendChild(d);const e=d.querySelector('#g_e');if(msg)e.textContent=msg;
 const go=async f=>{e.textContent='Connexion…';try{const c=await f();d.remove();res(c.user)}catch(x){e.textContent=x.code==='auth/network-request-failed'?'Pas de connexion internet. Réessayez.':x.code==='auth/popup-closed-by-user'||x.code==='auth/cancelled-popup-request'?'Connexion annulée.':'Connexion impossible ('+(x.code||'erreur')+').'}};
 d.querySelector('#g_s').onclick=()=>go(()=>F.signInAnonymously(auth));
 d.querySelector('#g_r').onclick=()=>go(()=>F.signInWithPopup(auth,new F.GoogleAuthProvider()));
 window.__gate=u=>{d.remove();res(u)};
})}
const session=(async()=>{
 let u=await first;
 if(!u&&hasCode())try{u=(await F.signInAnonymously(auth)).user}catch(e){}
 for(let m='';;){if(!u)u=await gate(m);owner=await isOwner(u);if(owner||u.isAnonymous)return u;await F.signOut(auth);u=null;m='Ce compte Google n’est pas celui du responsable.'}
})();
window.WEB_OUT=async()=>{await F.signOut(auth);location.reload()};
const snap=s=>({id:s.id,exists:s.exists(),data:()=>s.data(),metadata:s.metadata});
const db={doc:p=>({set:v=>F.setDoc(F.doc(fs,p),v),delete:()=>F.deleteDoc(F.doc(fs,p)),onSnapshot:(n,e)=>F.onSnapshot(F.doc(fs,p),{includeMetadataChanges:true},s=>n(snap(s)),e)}),
 collection:p=>({onSnapshot:(n,e)=>F.onSnapshot(F.collection(fs,p),{includeMetadataChanges:true},s=>n({docs:s.docs.map(snap),metadata:s.metadata}),e)})};
const user={isOwner:async()=>{await session;return owner},id:async()=>(await session).uid};
const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000);return{status:'saved'}}};
/* dictée du navigateur (Chrome) */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const dictation=SR&&(()=>{let fin=()=>{},par=()=>{},st=()=>{},on=false,r;return{onFinal:f=>fin=f,onPartial:f=>par=f,onState:f=>st=f,
 start:()=>new Promise((ok,no)=>{on=true;r=new SR();r.lang='fr-FR';r.continuous=true;r.interimResults=true;r.onresult=e=>{let t='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)fin({text:x[0].transcript.trim()});else t+=x[0].transcript}par({text:t})};r.onstart=()=>{st({state:'listening'});ok()};r.onerror=e=>{if(e.error==='not-allowed'){on=false;no({code:'not_granted'})}};r.onend=()=>{if(on)try{r.start();return}catch(e){}st({state:'idle'})};r.start()}),
 stop:async()=>{on=false;r?.stop()}}})();
window.claude={use:async n=>{if(n==='db'){await session;return db}return{user,downloads,dictation}[n]||null}};
if('serviceWorker'in navigator&&!cfg.emulator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
