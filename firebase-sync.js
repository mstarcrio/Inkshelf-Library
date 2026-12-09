/* InkShelf cloud sync bridge. Keeps Firebase outside the original local-first app.
   Cloud data is accessible only to the authenticated user's UID via Firestore rules. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, doc, getDocFromServer, onSnapshot, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const config = window.INKSHELF_FIREBASE_CONFIG || {};
const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
const emit = (name, detail={}) => window.dispatchEvent(new CustomEvent('inkshelf-cloud-'+name, {detail}));
let auth, db, user = null, target = null, stopWatch = null;
let active = false, cloudExists = false, queued = null, writing = false, timer = null;
let generation = 0;
const autoKey = 'inkshelf-cloud-activated-uid-v1';
const MAX_BYTES = 850000; // Firestore documents are limited to ~1 MiB.
const status = (state, extra={}) => emit('status', {state, email:user?.email||'', hasCloud:cloudExists, active, ...extra});
function clearWatch(){
  generation++;
  if(stopWatch){ stopWatch(); stopWatch=null; }
  active=false; queued=null; writing=false; clearTimeout(timer);
}
function validatePayload(value){
  if(typeof value!=='string') throw Error('Invalid library payload');
  if(new TextEncoder().encode(value).length > MAX_BYTES) throw Error('Library is too large for the cloud document. Local backup is safe; export JSON first.');
  const parsed=JSON.parse(value);
  if(!parsed || !Array.isArray(parsed.manga) || !Array.isArray(parsed.collections) || !Array.isArray(parsed.activity)) throw Error('Invalid InkShelf library format');
  return parsed;
}
async function writeNow(payload){
  validatePayload(payload);
  if(!target || !user) throw Error('Sign in first');
  await setDoc(target, {payload, updatedAt:serverTimestamp()});
  cloudExists=true;
}
async function flush(){
  if(!active || !target || !queued || writing) return;
  const payload = queued; queued = null; writing = true;
  try {
    await writeNow(payload);
    status('syncing');
  } catch(e) {
    // A failed offline write remains safely stored in browser localStorage.
    if(!queued) queued = payload;
    status('error', {error:'Cloud save not confirmed: '+(e.message||e)});
  } finally {
    writing=false;
    if(queued && navigator.onLine) timer=setTimeout(flush,15000);
  }
}
function scheduleSave(payload){
  if(!active) return;
  try {validatePayload(payload)} catch(e){ status('error',{error:e.message}); return; }
  queued=payload; clearTimeout(timer); timer=setTimeout(flush,650);
}
function activate(){
  if(!user || !target) throw Error('Sign in first');
  if(stopWatch) stopWatch();
  active=true; localStorage.setItem(autoKey,user.uid);
  const currentGen=++generation;
  stopWatch=onSnapshot(target, snapshot=>{
    if(currentGen!==generation || !active) return;
    cloudExists=snapshot.exists();
    // Never replace newer in-memory changes with a stale/pending snapshot.
    if(snapshot.exists() && !snapshot.metadata.hasPendingWrites && !snapshot.metadata.fromCache && !queued && !writing){
      try{let payload=validatePayload(snapshot.data().payload);emit('data',{payload});}catch(e){status('error',{error:'Cannot read cloud library: '+e.message});return;}
    }
    status('syncing');
  },err=>status('error',{error:'Cloud listener: '+err.message}));
  status('syncing');
}
async function upload(payload){
  validatePayload(payload);
  if(!target)throw Error('Sign in first');
  // The first upload is explicit so a blank phone cannot erase the Mac collection.
  await writeNow(payload);
  activate();
}
async function download(){
  if(!target)throw Error('Sign in first');
  const snapshot=await getDocFromServer(target);
  if(!snapshot.exists()) throw Error('Nothing is stored in the cloud yet. Upload from your Mac first.');
  const payload=validatePayload(snapshot.data().payload);
  emit('data',{payload});
  activate();
}
window.InkShelfCloud = {
  configured: required.every(k=>typeof config[k]==='string' && config[k].trim()),
  signIn: async(email,password)=>{if(!auth)throw Error('Firebase configuration is missing');await signInWithEmailAndPassword(auth,email,password)},
  signOut: async()=>{if(auth) await signOut(auth)},
  upload, download, scheduleSave
};
window.dispatchEvent(new Event('inkshelf-cloud-ready'));
if(!window.InkShelfCloud.configured){status('unconfigured');} else {
  try{
    const app=initializeApp(config); auth=getAuth(app); db=getFirestore(app);
    status('signedout');
    onAuthStateChanged(auth,async nextUser=>{
      clearWatch();user=nextUser;const thisUid=nextUser?.uid;target=user?doc(db,'users',user.uid,'library','main'):null;cloudExists=false;
      if(!user){status('signedout');return;}
      status('connecting');
      try{
        const snap=await getDocFromServer(target);
        if(auth.currentUser?.uid!==thisUid)return;
        cloudExists=snap.exists();
        if(localStorage.getItem(autoKey)===user.uid && cloudExists)activate();
        else status('signedin');
      }catch(e){status('error',{error:'Could not check cloud: '+(e.message||e)});}
    });
  }catch(e){status('error',{error:e.message});}
}
window.addEventListener('online',()=>{if(active && queued) flush()});
