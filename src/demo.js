// 예시안: Firebase 대신 이 폰에만 저장하는 연습용. 상대방 폰과는 이어지지 않는다
const FB=(()=>{const KEY='together-v1',now=new Date(),ago=n=>{const d=new Date(now.getFullYear(),now.getMonth()-n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const canon=v=>Array.isArray(v)?'['+v.map(canon)+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+canon(v[k]))+'}':JSON.stringify(v??null);
const cp='https://www.coupang.com/',oh='https://ohou.se/',cm='https://www.29cm.co.kr/';
const it=(id,list,cat,name,opt,price,a,b,url,x={})=>({id,list,cat,name,opt,price,url,qty:1,ok:{a,b},no:false,hide:false,msgs:[],...x});
const sample=()=>({v:4,names:{a:'',b:''},lists:[{id:'l1',name:'신혼집 채우기',bud:1200000,cats:[{id:'c1',name:'거실'},{id:'c2',name:'주방'},{id:'c3',name:'화장실'}],memo:{c1:'커튼 치수 재기, 러그 색 찾아보기'}},{id:'l2',name:'제주 여행',bud:300000,cats:[{id:'d1',name:'1일차'},{id:'d2',name:'2일차'}]}],items:[
it('i01','l1','c1','로봇청소기','화이트, 물걸레 겸용',649000,true,true,cp,{msgs:[{by:'b',t:'물걸레 되는 걸로 하자'},{by:'a',t:'좋아 화이트로!'}]}),
it('i02','l1','c1','2인용 소파','패브릭, 아이보리',420000,true,false,oh,{msgs:[{by:'b',t:'아이보리는 때 타지 않을까?',at:1798383335001}]}),
it('i03','l1','c1','원목 스툴','높이 45cm',58000,false,true,cm),
it('i04','l1','c2','에어프라이어','5.5L',129000,true,true,oh),
it('i05','l1','c2','와인잔 세트','6개입',45000,false,false,cm,{no:true}),
it('i06','l1','c2','커피머신','캡슐형',189000,false,true,cp,{hide:true}),
it('i07','l1','c3','수건 세트','그레이, 10장',32000,true,true,cm,{qty:2}),
it('i08','l1','c3','욕실 선반','스테인리스',27000,false,true,cp),
it('i09','l1','','멀티탭','4구, 2m',14000,true,true,cp,{bought:{by:'b',at:Date.now()-864e5}}),
it('i10','l2','d1','흑돼지 저녁','2인',66000,true,true,''),it('i11','l2','d2','카약 체험','2인',50000,false,true,'')],
budget:{[ago(0)]:{fix:2,common:[{id:'rent',n:'월세',a:300000,b:300000},{id:'care',n:'관리비',a:50000,b:50000},{id:'live',n:'생활비 (공과금 포함)',a:400000,b:400000},{id:'date',n:'데이트비',a:150000,b:150000}],a:{pay:3200000,fixed:[{id:'insure',n:'보험료',v:120000},{id:'phone',n:'통신비',v:55000},{id:'move',n:'교통비',v:70000}],etc:[{id:'e1',n:'용돈',v:400000}]},b:{pay:2900000,fixed:[{id:'insure',n:'보험료',v:90000},{id:'phone',n:'통신비',v:60000},{id:'move',n:'교통비',v:100000}],etc:[{id:'e3',n:'용돈',v:400000},{id:'e4',n:'부모님 선물',v:200000}]}}},
saves:[{id:'s1',who:'a',name:'결혼 적금',amt:700000,day:25,start:ago(14),end:'',base:0},{id:'s2',who:'a',name:'비상금',amt:300000,day:10,start:ago(6),end:'',base:2000000},{id:'s3',who:'b',name:'결혼 적금',amt:700000,day:25,start:ago(14),end:'',base:0},{id:'s4',who:'b',name:'청약',amt:100000,day:5,start:ago(20),end:'',base:0}],
stocks:[{id:'t1',who:'a',name:'국내 배당주 (예시)',qty:40,avg:52000,now:57500,div:2400,at:''},{id:'t2',who:'b',name:'지수 ETF (예시)',qty:85,avg:15200,now:14800,div:300,at:''}]});
const A=['lists','items','saves','stocks'],empty={v:4,names:{a:'',b:''},lists:[{id:'l0',name:'우리 살 것들',bud:0,cats:[]}],items:[],budget:{},saves:[],stocks:[]};
const split=s=>({...Object.fromEntries(A.map(k=>[k,Object.fromEntries(s[k].map(({id,...x})=>[id,x]))])),budget:s.budget,meta:{main:{names:s.names}}});
let s;try{s=JSON.parse(localStorage.getItem(KEY))}catch{}
if(!(s?.v>=4)||s.demo||!s.items.length)s=sample(); // 예시만 있거나 비어 있으면 새 예시로
const PH=new Map();
return{canon,putPhoto:async(id,f)=>{PH.set(id,f);return{id,n:1,type:f.type}},getPhoto:async f=>{if(!PH.has(f.id))throw Error('missing');return PH.get(f.id)},dropPhoto:f=>PH.delete(f.id),ROLE:{me:'a'},sample:()=>split(sample()),empty:()=>split(empty),onUser:f=>setTimeout(()=>f({uid:'me'})),
push(d){const o={v:4,names:d.meta?.main?.names||{a:'',b:''},budget:d.budget};for(const k of A)o[k]=Object.entries(d[k]).map(([id,x])=>({id,...x}));try{localStorage.setItem(KEY,JSON.stringify(o))}catch{}return new Set()},
listen(h){const d=split(s);for(const k in d)h.data(k,d[k],{});h.ready();return()=>{}}}})();
