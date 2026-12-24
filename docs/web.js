/* Version site web : fournit à l'application la base, le compte et le téléchargement, avec Firebase. */
(()=>{
const F=window.FB,cfg=window.FIREBASE_CONFIG;
if(!cfg?.apiKey){window.WEB='setup';window.claude={use:async()=>null};return}
window.WEB='on';
const app=F.initializeApp(cfg),auth=F.getAuth(app);
const fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
if(cfg.emulator){F.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(fs,'127.0.0.1',8080);window.__google=e=>F.signInWithCredential(auth,F.GoogleAuthProvider.credential(JSON.stringify({sub:e,email:e,email_verified:true})))}
/* lien d'invitation : ?c=CODE, gardé jusqu'à la création du compte */
const q=new URLSearchParams(location.search).get('c')||'';
if(/^[A-Za-z0-9]{6}$/.test(q))try{localStorage.setItem('acq-code',q.toUpperCase())}catch(e){}
if(location.search)history.replaceState(null,'',location.pathname+location.hash);
window.WEB_CODE=()=>{try{const c=localStorage.getItem('acq-code');localStorage.removeItem('acq-code');return c}catch(e){return null}};
const hasCode=()=>{try{return!!localStorage.getItem('acq-code')}catch(e){return false}};
const first=new Promise(r=>{const off=F.onAuthStateChanged(auth,u=>{off();r(u)})});
let owner=false;
const isOwner=async u=>{if(!u||u.isAnonymous)return false;const k='acq-owner-'+u.uid;
 try{await F.getDocFromServer(F.doc(fs,'cfg/main'));localStorage.setItem(k,'1');return true}catch(e){if(e.code==='permission-denied'){localStorage.removeItem(k);return false}return localStorage.getItem(k)==='1'}};
const ERR={'auth/network-request-failed':'Pas de connexion internet. Réessayez.','auth/popup-closed-by-user':'Connexion annulée.','auth/cancelled-popup-request':'Connexion annulée.','auth/popup-blocked':'La fenêtre Google a été bloquée. Autorisez les fenêtres pour ce site, puis réessayez.','auth/email-already-in-use':'Un compte existe déjà avec cette adresse. Touchez « J’ai déjà un compte ».','auth/invalid-email':'Cette adresse mail n’est pas valide.','auth/weak-password':'Mot de passe trop court : 8 caractères au minimum.','auth/password-does-not-meet-requirements':'Mot de passe trop simple. Mélangez lettres et chiffres, 8 caractères au minimum.','auth/invalid-credential':'Adresse ou mot de passe incorrect.','auth/wrong-password':'Adresse ou mot de passe incorrect.','auth/user-not-found':'Adresse ou mot de passe incorrect.','auth/too-many-requests':'Trop d’essais. Attendez quelques minutes.','auth/operation-not-allowed':'Ce mode de connexion n’est pas encore activé. Prévenez votre responsable.'};
const why=x=>ERR[x.code]||'Connexion impossible ('+(x.code||'erreur')+').';
function gate(msg){return new Promise(res=>{
 const d=document.createElement('div');d.className='gate';for(const n of['change','input','submit','click','keydown'])d.addEventListener(n,e=>e.stopPropagation());let neu=hasCode();document.body.appendChild(d);
 const fin=u=>{d.remove();res(u)};window.__gate=fin;
 const draw=(m='',keep='')=>{
  d.innerHTML='<div class="gbox"><h1>Suivi acquisition</h1><p>'+(neu?'Superviseur : créez votre compte. Vous ne le ferez qu’une fois.':'Superviseur : connectez-vous.')+'</p><form id="lg_f"><label class="fld">Adresse mail<input id="lg_m" type="email" autocomplete="username" required></label><label class="fld">Mot de passe'+(neu?' (8 caractères au minimum)':'')+'<input id="lg_p" type="password" autocomplete="'+(neu?'new-password':'current-password')+'" required'+(neu?' minlength="8"':'')+'></label><label class="gsh"><input type="checkbox" id="lg_v"> Afficher le mot de passe</label><button class="btn" type="submit">'+(neu?'Créer mon compte':'Se connecter')+'</button></form><p class="meta" id="lg_e" role="alert"></p><button class="mv" id="lg_t" type="button">'+(neu?'J’ai déjà un compte':'Première connexion : créer mon compte')+'</button>'+(neu?'':'<button class="mv" id="lg_o" type="button">Mot de passe oublié</button>')+'<hr><button class="btn sec" id="lg_r" type="button">Je suis le RA : continuer avec Google</button></div>';
  const q=s=>d.querySelector(s),e=q('#lg_e');e.textContent=m;q('#lg_m').value=keep;
  const go=async f=>{e.textContent='Connexion…';try{fin((await f()).user)}catch(x){e.textContent=why(x)}};
  q('#lg_v').onchange=v=>{q('#lg_p').type=v.target.checked?'text':'password'};
  q('#lg_f').onsubmit=v=>{v.preventDefault();const a=q('#lg_m').value.trim(),p=q('#lg_p').value;go(()=>neu?F.createUserWithEmailAndPassword(auth,a,p):F.signInWithEmailAndPassword(auth,a,p))};
  q('#lg_t').onclick=()=>{const a=q('#lg_m').value;neu=!neu;draw('',a)};
  if(!neu)q('#lg_o').onclick=async()=>{const a=q('#lg_m').value.trim();if(!a){e.textContent='Écrivez d’abord votre adresse mail.';return}try{auth.languageCode='fr';await F.sendPasswordResetEmail(auth,a);e.textContent='Si un compte existe avec cette adresse, un mail vient de partir pour changer le mot de passe. Regardez aussi dans les spams.'}catch(x){e.textContent=why(x)}};
  q('#lg_r').onclick=()=>go(()=>{const p=new F.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return F.signInWithPopup(auth,p)});
 };draw(msg);
})}
const session=(async()=>{
 let u=await first;
 for(let m='';;){if(!u||u.isAnonymous)u=await gate(m);owner=await isOwner(u);if(owner||!u.providerData.some(p=>p.providerId==='google.com'))return u;await F.signOut(auth);u=null;m='Ce compte Google n’est pas celui du responsable. Si vous êtes superviseur, utilisez votre adresse et votre mot de passe.'}
})();
window.WEB_MAIL=()=>(auth.currentUser?.email||'').toLowerCase();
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
