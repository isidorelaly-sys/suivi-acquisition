/* Version site web : fournit à l'application la base, le compte et le téléchargement, avec Firebase. */
(()=>{
const F=window.FB,cfg=window.FIREBASE_CONFIG;
if(!cfg?.apiKey){window.WEB='setup';window.claude={use:async()=>null};return}
window.WEB='on';
const app=F.initializeApp(cfg),auth=F.getAuth(app);
const fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
if(cfg.emulator){F.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(fs,'127.0.0.1',8080);window.__google=e=>F.signInWithCredential(auth,F.GoogleAuthProvider.credential(JSON.stringify({sub:e,email:e,email_verified:true})))}
/* lien d'invitation : ?c=CODE, gardé jusqu'à la création du compte */
const Q=new URLSearchParams(location.search),q=Q.get('c')||'',secours=Q.has('google');
if(/^[A-Za-z0-9]{6}$/.test(q))try{localStorage.setItem('acq-code',q.toUpperCase())}catch(e){}
if(location.search)history.replaceState(null,'',location.pathname+location.hash);
window.WEB_CODE=()=>{try{const c=localStorage.getItem('acq-code');localStorage.removeItem('acq-code');return c}catch(e){return null}};
const hasCode=()=>{try{return!!localStorage.getItem('acq-code')}catch(e){return false}};
const first=new Promise(r=>{const off=F.onAuthStateChanged(auth,u=>{off();r(u)})});
let owner=false;
const isOwner=async u=>{if(!u||u.isAnonymous)return false;const k='acq-owner-'+u.uid;
 try{await F.getDocFromServer(F.doc(fs,'cfg/main'));localStorage.setItem(k,'1');return true}catch(e){if(e.code==='permission-denied'){localStorage.removeItem(k);return false}return localStorage.getItem(k)==='1'}};
const ERR={'auth/network-request-failed':'Pas de connexion internet. Réessayez.','auth/popup-closed-by-user':'Connexion annulée.','auth/cancelled-popup-request':'Connexion annulée.','auth/popup-blocked':'La fenêtre Google a été bloquée. Autorisez les fenêtres pour ce site, puis réessayez.','auth/email-already-in-use':'Un compte existe déjà avec cette adresse. Touchez « Me connecter ».','auth/invalid-email':'Cette adresse mail n’est pas valide.','auth/weak-password':'Mot de passe trop court : 8 caractères au minimum.','auth/password-does-not-meet-requirements':'Mot de passe trop simple. Mélangez lettres et chiffres, 8 caractères au minimum.','auth/invalid-credential':'Adresse ou mot de passe incorrect.','auth/wrong-password':'Adresse ou mot de passe incorrect.','auth/user-not-found':'Adresse ou mot de passe incorrect.','auth/too-many-requests':'Trop d’essais. Attendez quelques minutes.','auth/operation-not-allowed':'Ce mode de connexion n’est pas encore activé. Prévenez votre responsable.'};
const why=x=>ERR[x.code]||'Connexion impossible ('+(x.code||'erreur')+').';
/* dernière personne connectée sur cet appareil : prénom, adresse et logo restent ici, jamais sur le site public */
const who=()=>{try{return JSON.parse(localStorage.getItem('acq-who')||'null')}catch(e){return null}};
let last='';window.WEB_WHO=o=>{const t=JSON.stringify({...o,mail:window.WEB_MAIL()});if(t!==last)try{localStorage.setItem('acq-who',last=t)}catch(e){}};
/* mot de passe ajouté au compte Google du responsable : même compte, mêmes droits */
window.WEB_PW={has:()=>!!auth.currentUser?.providerData.some(p=>p.providerId==='password'),
 set:async p=>{const u=auth.currentUser,c=F.EmailAuthProvider.credential(u.email,p),
  poser=async()=>{try{await F.linkWithCredential(u,c)}catch(x){if(x.code!=='auth/email-already-in-use')throw x;await F.updatePassword(u,p)}};
  try{try{await poser()}catch(x){if(x.code!=='auth/requires-recent-login')throw x;await F.reauthenticateWithPopup(u,new F.GoogleAuthProvider());await poser()}await u.reload()}catch(x){throw Error(why(x))}}};
const OEIL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/><path class="bar" d="M4 4l16 16"/></svg>';
function gate(msg){return new Promise(res=>{
 const d=document.createElement('div');d.className='gate';for(const n of['change','input','submit','click','keydown'])d.addEventListener(n,e=>e.stopPropagation());let neu=hasCode(),W=neu?null:who();document.body.appendChild(d);
 let tm;const fin=u=>{clearInterval(tm);d.remove();res(u)};window.__gate=fin;
 const draw=(m='',keep='')=>{
  d.innerHTML='<div class="gl"><span class="glg"></span><strong>Suivi acquisition</strong><p>Objectifs, rapports du soir et marchés du jour, au même endroit.</p><time class="clk"></time></div><div class="gr"><div class="gbox"><h1></h1><p class="gs"></p><form id="lg_f"><label class="fld">Adresse mail<input id="lg_m" type="email" autocomplete="username" inputmode="email" required></label><div class="fld"><label for="lg_p">Mot de passe</label><span class="gp"><input id="lg_p" type="password" autocomplete="'+(neu?'new-password':'current-password')+'" required'+(neu?' minlength="8" aria-describedby="lg_h"':'')+'><button type="button" id="lg_v" aria-pressed="false" aria-label="Afficher le mot de passe">'+OEIL+'</button></span>'+(neu?'<small id="lg_h">8 caractères au minimum</small>':'')+'</div><p id="lg_e" role="alert"></p><button class="btn" type="submit">'+(neu?'Créer mon compte':'Se connecter')+'</button></form>'+(neu?'':'<button class="mv" id="lg_o" type="button">Mot de passe oublié</button>')+'<div class="gn"><span>'+(neu?'Vous avez déjà un compte ?':'Première fois ici ?')+'</span><button class="btn sec" id="lg_t" type="button">'+(neu?'Me connecter':'Créer mon compte')+'</button></div>'+(secours?'<button class="mv" id="lg_r" type="button">Secours du responsable : compte Google</button>':'')+'</div></div>';
  const q=s=>d.querySelector(s),e=q('#lg_e'),say=(t,ok)=>{e.textContent=t;e.className=ok?'ok':''};
  q('h1').textContent=neu?'Créez votre compte':W?'Bon retour'+(W.n?', '+W.n:''):'Connexion';
  q('.gs').textContent=neu?'Vous ne le ferez qu’une seule fois.':W?'Votre mot de passe suffit.':'Avec votre adresse mail et votre mot de passe.';
  if(W?.logo){const g=new Image();g.alt='';g.src=W.logo;q('.glg').append(g)}
  if(W&&!neu){const x=document.createElement('button');x.type='button';x.className='mv';x.id='lg_n';x.textContent='Ce n’est pas moi';q('.gs').after(x);x.onclick=()=>{try{localStorage.removeItem('acq-who')}catch(_){}W=null;draw()}}
  say(m);q('#lg_m').value=keep||(!neu&&W?.mail)||'';
  const tic=()=>{const n=new Date();q('.clk').innerHTML='<b>'+n.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'</b><span>'+n.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}).replace(/^./,c=>c.toUpperCase()).replace(/ 1 /,' 1er ')+'</span>'};tic();clearInterval(tm);tm=setInterval(tic,5000);
  const go=async f=>{const b=q('#lg_f .btn'),l=b.textContent;if(b.disabled)return;say('');b.disabled=true;b.textContent='Connexion…';try{fin((await f()).user)}catch(x){say(why(x));b.disabled=false;b.textContent=l}};
  q('#lg_v').onclick=()=>{const p=q('#lg_p'),o=p.type==='password',b=q('#lg_v');p.type=o?'text':'password';b.setAttribute('aria-pressed',o);b.setAttribute('aria-label',o?'Masquer le mot de passe':'Afficher le mot de passe')};
  q('#lg_f').onsubmit=v=>{v.preventDefault();const a=q('#lg_m').value.trim(),p=q('#lg_p').value;go(()=>neu?F.createUserWithEmailAndPassword(auth,a,p):F.signInWithEmailAndPassword(auth,a,p))};
  q('#lg_t').onclick=()=>{const a=q('#lg_m').value;neu=!neu;draw('',neu&&W?'':a)};
  if(!neu)q('#lg_o').onclick=async()=>{const a=q('#lg_m').value.trim();if(!a)return say('Écrivez d’abord votre adresse mail.');try{auth.languageCode='fr';await F.sendPasswordResetEmail(auth,a);say('Si un compte existe avec cette adresse, un mail vient de partir pour choisir un mot de passe. Regardez aussi dans les spams.',1)}catch(x){say(why(x))}};
  if(secours)q('#lg_r').onclick=()=>go(()=>{const p=new F.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return F.signInWithPopup(auth,p)});
 };draw(msg);
})}
const session=(async()=>{
 let u=await first;
 for(let m='';;){if(!u||u.isAnonymous)u=await gate(m);owner=await isOwner(u);if(owner||!u.providerData.some(p=>p.providerId==='google.com'))return u;await F.signOut(auth);u=null;m='Ce compte Google n’est pas celui du responsable. Utilisez votre adresse et votre mot de passe.'}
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
