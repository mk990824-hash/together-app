// 웹 미리보기용 예시 가구
const SAMPLES=(()=>{
function M(name,mats){const m={name,tri:[],tm:[],tg:[],edge:[],soft:[],mats:mats.map(([name,color])=>({name,color}))};let g=0;
 m.ext=(P,z0,z1,mt,cur=0)=>{g++;const n=P.length,add=(a,b,c)=>{m.tri.push([...a,...b,...c]);m.tm.push(mt);m.tg.push(g)},nr=(a,b)=>{const x=b[1]-a[1],y=a[0]-b[0],l=Math.hypot(x,y);return[x/l,y/l,0]};
  const idx=P.map((_,i)=>i),cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);while(idx.length>2){let ok=0;for(let i=0;i<idx.length;i++){const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length],A=P[a],B=P[b],C=P[c];if(cr(A,B,C)<=0||idx.some(k=>k!==a&&k!==b&&k!==c&&cr(A,B,P[k])>=0&&cr(B,C,P[k])>=0&&cr(C,A,P[k])>=0))continue;add([...A,z0],[...C,z0],[...B,z0]);add([...A,z1],[...B,z1],[...C,z1]);idx.splice(i,1);ok=1;break}if(!ok)break}
  P.forEach((a,i)=>{const b=P[(i+1)%n],p=P[(i+n-1)%n];add([...a,z0],[...b,z0],[...b,z1]);add([...a,z0],[...b,z1],[...a,z1]);m.edge.push([...a,z0,...b,z0],[...a,z1,...b,z1]);cur?m.soft.push([...a,z0,...a,z1,...nr(p,a),...nr(a,b)]):m.edge.push([...a,z0,...a,z1])});return m};
 m.box=(x,y,z,w,d,h,mt)=>m.ext([[x,y],[x+w,y],[x+w,y+d],[x,y+d]],z,z+h,mt);return m}
const wood=['오크 무늬목','#c79f6d'],wh=['화이트 도장','#eeece6'],st=['브론즈 메탈','#7b6a58'],mb=['테라조 상판','#cfccc4'];
const a=M('카운터',[mb,wood,st]);a.box(0,0,860,2400,750,40,0);a.box(40,40,80,2320,690,780,1);a.box(60,80,0,2280,620,80,2);for(let i=0;i<5;i++)a.box(43+i*464,20,83,458,20,774,1);
for(const x of[300,2060]){a.box(x,360,900,40,40,520,2)}a.box(300,360,1420,1800,40,40,2);a.box(300,300,1180,1800,160,25,2);
const b=M('옷장',[wood,wh,st]);b.box(0,20,0,18,580,2200,0);b.box(1782,20,0,18,580,2200,0);b.box(18,20,2182,1764,571,18,0);b.box(18,20,60,1764,571,18,0);b.box(18,591,60,1764,9,2140,1);b.box(18,70,0,1764,18,60,0);for(const x of[606,1194])b.box(x,20,78,18,571,2104,0);for(const z of[260,460])b.box(18,20,z,588,571,18,0);b.box(624,20,1850,570,571,18,0);for(const x of[18,624])b.box(x,290,x>18?1770:2090,x>18?570:588,25,25,2);for(const z of[63,266])b.box(3,0,z,603,18,197,1);b.box(1206,0,63,294,18,2134,1);b.box(1503,0,63,294,18,2134,1);
const c=M('타원 테이블',[mb,wood]);const pill=(w,d,o)=>{const r=d/2-o,P=[];for(let i=0;i<=24;i++){const t=-Math.PI/2+Math.PI*i/24;P.push([w-d/2+r*Math.cos(t),d/2+r*Math.sin(t)])}for(let i=0;i<=24;i++){const t=Math.PI/2+Math.PI*i/24;P.push([d/2+r*Math.cos(t),d/2+r*Math.sin(t)])}return P};c.ext(pill(1600,800,0),700,740,0,1);c.ext(pill(1600,800,60),0,700,1,1);
const d=M('ㄱ자 벤치',[['패브릭','#b9b2a6'],wood]);d.ext([[0,0],[2000,0],[2000,1600],[1400,1600],[1400,600],[0,600]],300,430,0);d.ext([[40,40],[1960,40],[1960,1560],[1440,1560],[1440,560],[40,560]],0,300,1);
return[a,b,c,d]})();
if(typeof module!=='undefined')module.exports=SAMPLES;
