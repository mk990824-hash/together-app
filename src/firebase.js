// Firebase 연결. 앱 화면(index.html)은 여기서 내보내는 함수만 쓴다.
import {initializeApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,signInWithEmailAndPassword,sendPasswordResetEmail,onAuthStateChanged,signOut,connectAuthEmulator} from 'firebase/auth';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,onSnapshot,setDoc,updateDoc,deleteDoc,getDoc,Bytes,deleteField,arrayUnion,terminate,clearIndexedDbPersistence,connectFirestoreEmulator} from 'firebase/firestore';

const app=initializeApp({apiKey:'AIzaSyBajppXQzxaGgq6Dot3kHOAl_3xKcVr4qs',authDomain:'master-4928b.firebaseapp.com',projectId:'master-4928b',storageBucket:'master-4928b.firebasestorage.app',messagingSenderId:'1032182509998',appId:'1:1032182509998:web:0a43b850c01834e39e183f'});
const auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});
const db=initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
if(EMU){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)}

export const ROLE={o3usTRiooJeUmQMsPeefvYmsDBh1:'a','7yM0ek7MB9Qf4s7RHOPlvv6dC5y2':'b'};
export const onUser=f=>onAuthStateChanged(auth,f);
export const login=(e,p)=>signInWithEmailAndPassword(auth,e,p);
export const reset=e=>sendPasswordResetEmail(auth,e);
// 로그아웃하면 이 폰에 저장된 사본도 지운다
export const logout=async()=>{await signOut(auth);try{await terminate(db);await clearIndexedDbPersistence(db)}catch{}};

const COLL=['lists','items','saves','stocks','budget','meta'];
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v),copy=v=>JSON.parse(JSON.stringify(v));
export const canon=v=>Array.isArray(v)?'['+v.map(canon)+']':plain(v)?'{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+canon(v[k]))+'}':JSON.stringify(v??null);
// 바뀐 칸만 골라 보낸다. 그래서 둘이 같은 물건의 다른 칸을 동시에 고쳐도 서로 덮어쓰지 않는다
function diff(a,b,pre='',out={}){
 for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[k],y=b[k],p=pre+k;
  if(canon(x)===canon(y))continue;
  if(y===undefined)out[p]=deleteField();
  else if(plain(x)&&plain(y))diff(x,y,p+'.',out);
  else if(k==='msgs'&&Array.isArray(x)&&y.length>x.length&&canon(y.slice(0,x.length))===canon(x))out[p]=arrayUnion(...y.slice(x.length));
  else out[p]=y}
 return out}

let base={};
// 지금 화면의 내용(cur)과 마지막으로 맞춘 내용(base)을 견줘 바뀐 문서만 저장한다. 바뀐 묶음 이름을 돌려준다
export function push(cur,fail){const hit=new Set();
 for(const c of COLL){const o=base[c],n=cur[c];if(!o||!n)continue;
  for(const id of new Set([...Object.keys(o),...Object.keys(n)])){if(canon(o[id])===canon(n[id]))continue;hit.add(c);const r=doc(db,c,id);
   (!n[id]?deleteDoc(r):!o[id]?setDoc(r,copy(n[id])):updateDoc(r,diff(o[id],n[id]))).catch(e=>{if(e.code!=='not-found')fail(e)})}
  base[c]=copy(n)}
 return hit}
export function listen({flush,data,ready,fail}){const got=new Set(),offs=COLL.map(c=>onSnapshot(collection(db,c),{includeMetadataChanges:c==='meta'||c==='budget'},s=>{
  if(flush().has(c))return; // 방금 보낸 내용이 담긴 새 알림이 곧 온다
  const m={};s.forEach(d=>m[d.id]=d.data());base[c]=copy(m);data(c,m,s.metadata);
  if(!got.has(c)){got.add(c);if(got.size===COLL.length)ready()}},fail));
 return()=>{offs.forEach(f=>f());base={}}}

// 원본 사진: 문서 하나에 1MB까지만 들어가서 잘게 나눠 두고, 사진을 눌렀을 때만 받아온다
const PART=700*1024,part=(id,k)=>doc(db,'photos',id+'_'+k);
export async function putPhoto(id,file){const b=new Uint8Array(await file.arrayBuffer()),n=Math.ceil(b.length/PART);
 for(let k=0;k<n;k++)await setDoc(part(id,k),{d:Bytes.fromUint8Array(b.subarray(k*PART,(k+1)*PART))});
 return{id,n,type:file.type}}
export async function getPhoto(f){const a=await Promise.all(Array.from({length:f.n},(_,k)=>getDoc(part(f.id,k))));if(a.some(x=>!x.exists()))throw Error('missing');return new Blob(a.map(x=>x.data().d.toUint8Array()),{type:f.type})}
export const dropPhoto=f=>Promise.all(Array.from({length:f.n},(_,k)=>deleteDoc(part(f.id,k)))).catch(()=>{});
