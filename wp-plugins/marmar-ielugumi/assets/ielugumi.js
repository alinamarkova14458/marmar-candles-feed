(function(){
let FONTCSS='';const FB=(window.MMI&&MMI.fonts)||'';
const FONTS=FB?Promise.all([['Marcellus','400','marcellus-latin-ext','U+0100-02AF,U+1E00-1EFF'],['Marcellus','400','marcellus-latin','U+0000-00FF,U+2000-206F,U+20AC,U+2122'],['Figtree','300 900','figtree-latin-ext','U+0100-02AF,U+1E00-1EFF'],['Figtree','300 900','figtree-latin','U+0000-00FF,U+2000-206F,U+20AC,U+2122']].map(([f,w,n,r])=>fetch(FB+n+'.woff2').then(x=>x.blob()).then(b=>new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(`@font-face{font-family:${f};font-weight:${w};src:url(${fr.result}) format("woff2");unicode-range:${r}}`);fr.readAsDataURL(b)})))).then(a=>{FONTCSS=a.join('')}).catch(()=>{}):Promise.resolve();
const $=id=>document.getElementById(id);
if(!$('mmi'))return;
const ga=m=>{try{window.gtag&&gtag('event','invitation_download',{design:cur.id,method:m})}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const up=s=>String(s).toLocaleUpperCase('lv');
const WD=['Svētdien','Pirmdien','Otrdien','Trešdien','Ceturtdien','Piektdien','Sestdien'];
const ML=['janvārī','februārī','martā','aprīlī','maijā','jūnijā','jūlijā','augustā','septembrī','oktobrī','novembrī','decembrī'];
const MD=['janvārim','februārim','martam','aprīlim','maijam','jūnijam','jūlijam','augustam','septembrim','oktobrim','novembrim','decembrim'];
const pd=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};

/* ---------- zīmējumi ---------- */
function candles(){const cols=['#D68684','#A9BBA5','#EFC9A9','#735360','#D68684'];let h='<path d="M0 0h1080v430c-180 150-900 150-1080 0z" fill="#F3DAD6"/>';
 for(let i=0;i<5;i++){const x=260+i*140,ht=[220,270,300,270,220][i],y=480-ht,c=cols[i];
  h+=`<clipPath id="ck${i}"><rect x="${x-22}" y="${y}" width="44" height="${ht}" rx="10"/></clipPath><rect x="${x-22}" y="${y}" width="44" height="${ht}" rx="10" fill="#fff"/><g clip-path="url(#ck${i})">`;
  for(let j=-2;j<14;j++)h+=`<path d="M${x-30} ${y+j*40+34}l60 -34v18l-60 34z" fill="${c}"/>`;
  h+=`</g><path d="M${x} ${y}v-18" stroke="#504E4A" stroke-width="3"/><path d="M${x} ${y-78}c5 22 20 30 20 46a20 20 0 0 1-40 0c0-16 15-24 20-46z" fill="#F2B24C"/><path d="M${x} ${y-44}c3 8 8 12 8 19a8 8 0 0 1-16 0c0-7 5-11 8-19z" fill="#fff6dc"/>`;}
 return h}
function bricks(){let h='';const R=['#D9372C','#A9281F'],B=['#1D5FA8','#154A85'],Y=['#F4C430','#D3A51C'],G=['#3A9B4B','#2B7A39'];
 function b(x,y,n,c,d){for(let i=0;i<n;i++)h+=`<rect x="${x+i*90+22}" y="${y-22}" width="46" height="26" rx="6" fill="${d}"/>`;
  h+=`<rect x="${x}" y="${y}" width="${n*90}" height="100" rx="10" fill="${c}"/><rect x="${x}" y="${y+78}" width="${n*90}" height="22" rx="10" fill="${d}" opacity=".55"/>`}
 b(180,400,4,...B);b(540,400,4,...R);b(270,300,2,...Y);b(450,300,4,...G);b(360,200,3,...R);b(630,200,1,...Y);b(450,100,2,...B);b(60,400,1,...G);b(930,400,1,...Y);return h}
const ART={
balloons:`<g stroke="#b9a8a4" stroke-width="2.5" fill="none"><path d="M250 330q-30 90 20 190"/><path d="M430 290q40 110 -10 230"/><path d="M620 300q-40 100 10 220"/><path d="M820 340q30 90 -20 180"/></g><ellipse cx="250" cy="200" rx="105" ry="130" fill="#D68684"/><path d="M238 328l12 18 12-18z" fill="#D68684"/><ellipse cx="430" cy="150" rx="112" ry="140" fill="#EFC9A9"/><path d="M418 288l12 18 12-18z" fill="#EFC9A9"/><ellipse cx="620" cy="165" rx="108" ry="135" fill="#A9BBA5"/><path d="M608 298l12 18 12-18z" fill="#A9BBA5"/><ellipse cx="820" cy="210" rx="102" ry="128" fill="#735360"/><path d="M808 336l12 18 12-18z" fill="#735360"/><g fill="#fff" opacity=".35"><ellipse cx="215" cy="150" rx="18" ry="34" transform="rotate(-20 215 150)"/><ellipse cx="392" cy="96" rx="18" ry="36" transform="rotate(-20 392 96)"/><ellipse cx="584" cy="112" rx="18" ry="34" transform="rotate(-20 584 112)"/><ellipse cx="786" cy="160" rx="17" ry="32" transform="rotate(-20 786 160)"/></g><g fill="#D68684"><circle cx="90" cy="120" r="9"/><circle cx="1000" cy="90" r="11"/><circle cx="960" cy="420" r="8"/></g><g fill="#EFC9A9"><circle cx="120" cy="400" r="11"/><circle cx="530" cy="440" r="8"/><circle cx="1010" cy="260" r="8"/></g><g fill="#A9BBA5"><circle cx="60" cy="270" r="8"/><circle cx="720" cy="430" r="10"/><circle cx="330" cy="430" r="7"/></g>`,
bear:`<g transform="translate(280 70)"><circle cx="150" cy="120" r="62" fill="#C99A78"/><circle cx="370" cy="120" r="62" fill="#C99A78"/><circle cx="150" cy="120" r="34" fill="#F3D7C2"/><circle cx="370" cy="120" r="34" fill="#F3D7C2"/><circle cx="260" cy="250" r="170" fill="#D9AE8C"/><ellipse cx="260" cy="305" rx="78" ry="62" fill="#F6E3D3"/><circle cx="198" cy="225" r="13" fill="#4a3a33"/><circle cx="322" cy="225" r="13" fill="#4a3a33"/><ellipse cx="260" cy="282" rx="20" ry="14" fill="#4a3a33"/><path d="M260 296v18m0 0q-18 16 -34 4m34 -4q18 16 34 4" stroke="#4a3a33" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="160" cy="285" r="20" fill="#EFA9A0" opacity=".7"/><circle cx="360" cy="285" r="20" fill="#EFA9A0" opacity=".7"/><path d="M205 96l55 -70 55 70z" fill="#EFA9A0"/><circle cx="260" cy="24" r="14" fill="#fff"/><path d="M222 78h76M236 58h48" stroke="#fff" stroke-width="6"/></g>`,
dino:`<ellipse cx="540" cy="505" rx="470" ry="40" fill="#CFE0BE"/><g fill="#8DB57A"><path d="M120 500c0-90 30-150 30-150s30 60 30 150z"/><path d="M70 500c0-60 22-100 22-100s22 40 22 100z"/><path d="M930 500c0-100 32-170 32-170s32 70 32 170z"/><path d="M880 500c0-60 22-100 22-100s22 40 22 100z"/></g><g fill="#5F9A55"><path d="M300 430c-70 0-150-20-190-80 60 30 120 20 170-10 40-90 150-120 260-110 60 6 110 30 140 70 30-70 40-150 60-190 14-28 50-50 90-44 44 6 66 40 60 70-6 28-40 36-80 34-10 60-20 160-70 230-40 56-110 70-180 70z"/><rect x="350" y="400" width="52" height="100" rx="24"/><rect x="440" y="410" width="52" height="92" rx="24"/><rect x="590" y="410" width="52" height="92" rx="24"/><rect x="680" y="396" width="52" height="104" rx="24"/></g><g fill="#D9803F"><path d="M470 232l26-44 26 44z"/><path d="M540 236l26-46 26 46z"/><path d="M610 252l24-42 24 42z"/><path d="M400 248l22-38 22 38z"/></g><g fill="#4C8245"><circle cx="460" cy="330" r="16"/><circle cx="540" cy="360" r="12"/><circle cx="600" cy="320" r="18"/><circle cx="390" cy="360" r="11"/></g><circle cx="872" cy="112" r="11" fill="#22331f"/><circle cx="875" cy="109" r="4" fill="#fff"/><path d="M880 150q24 6 40-8" stroke="#22331f" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="170" cy="110" r="52" fill="#F4C95D"/>`,
car:`<g fill="#fff"><ellipse cx="200" cy="110" rx="90" ry="34"/><ellipse cx="250" cy="84" rx="56" ry="34"/><ellipse cx="860" cy="150" rx="80" ry="30"/><ellipse cx="820" cy="126" rx="50" ry="30"/></g><rect x="0" y="400" width="1080" height="120" fill="#4A5560"/><g fill="#fff"><rect x="60" y="452" width="120" height="14" rx="7"/><rect x="290" y="452" width="120" height="14" rx="7"/><rect x="520" y="452" width="120" height="14" rx="7"/><rect x="750" y="452" width="120" height="14" rx="7"/><rect x="980" y="452" width="100" height="14" rx="7"/></g><path d="M250 380v-70c0-22 14-36 36-40l70-12 60-84c12-16 28-24 48-24h170c22 0 40 8 54 26l66 86 60 14c24 6 36 20 36 44v60z" fill="#D94F3D"/><path d="M388 256l48-68c6-8 14-12 24-12h66v80z" fill="#CFE6F5"/><path d="M552 176h76c10 0 18 4 24 12l52 68h-152z" fill="#CFE6F5"/><rect x="236" y="364" width="628" height="26" rx="13" fill="#B23A2B"/><circle cx="380" cy="392" r="62" fill="#22282e"/><circle cx="380" cy="392" r="26" fill="#D9DEE3"/><circle cx="720" cy="392" r="62" fill="#22282e"/><circle cx="720" cy="392" r="26" fill="#D9DEE3"/><rect x="800" y="300" width="44" height="26" rx="10" fill="#F4C95D"/><rect x="250" y="304" width="24" height="24" rx="8" fill="#fff"/><rect x="560" y="286" width="44" height="10" rx="5" fill="#B23A2B"/><g stroke="#9DB6C9" stroke-width="8" stroke-linecap="round"><path d="M90 300h110M60 340h130M120 260h70"/></g>`
};
/* ---------- dizaini ---------- */
const D=[
 {id:'min',label:'Minimālisms',type:'num',bg:'#fff',k:'Ielūgums',sub:'dzimšanas dienas ballīte',c:{k:'#111',n:'#111',name:'#111',sub:'#666',t:'#111',line:'#111'}},
 {id:'bal',label:'Baloni',type:'art',bg:'#FAF3F0',art:ART.balloons,k:'Nāc uz ballīti!',box:'#fff',c:{k:'#B9605F',name:'#735360',age:'#B9605F',t:'#504E4A'}},
 {id:'sve',label:'Svecītes',type:'art',bg:'#fff',art:candles(),k:'Ielūgums',box:null,c:{k:'#B9605F',name:'#735360',age:'#B9605F',t:'#504E4A'}},
 {id:'jub',label:'Jubileja',type:'num',bg:'#5B2333',frame:'#C9A46A',k:'Ielūgums uz jubileju',sub:'svinēsim kopā',c:{k:'#C9A46A',n:'#C9A46A',name:'#F6E9E1',sub:'#E3D2C8',t:'#F6E9E1',line:'#C9A46A'}},
 {id:'gad',label:'Pirmais gadiņš',type:'art',bg:'#FBF1EA',art:ART.bear,k:'Mans pirmais gadiņš',box:null,c:{k:'#C58F6B',name:'#7A5642',age:'#C58F6B',t:'#5a4a44'}},
 {id:'din',label:'Dinozauri',type:'art',bg:'#EEF3E6',art:ART.dino,k:'Dino ballīte!',box:'#fff',c:{k:'#5F8A4E',name:'#2F5D3A',age:'#D9803F',t:'#3F4A3A'}},
 {id:'mas',label:'Mašīnas',type:'art',bg:'#E9F1F7',art:ART.car,k:'Pilnā gaitā uz ballīti!',box:'#fff',c:{k:'#D94F3D',name:'#1F4E79',age:'#D94F3D',t:'#2D3B48'}},
 {id:'klu',label:'Klucīši',type:'art',bg:'#FFF8E6',art:bricks(),k:'Būvēsim ballīti kopā!',box:'#fff',c:{k:'#D9372C',name:'#1D5FA8',age:'#D9372C',t:'#2D3B48'}}
];
const SAMPLE={name:'Emīlija',age:'5',when:'Sestdien, 14. februārī, plkst. 12.00',place:'Rotaļu istabā „Pūce”',addr:'Brīvības ielā 100, Rīgā',rsvp:'Lūdzu, atbildi līdz 7. februārim · mamma Anna, 20 000 000'};

function fields(strict){
 const g=id=>$(id).value.trim(), d=pd(g('i-date')), t=g('i-time'), r=pd(g('i-rsvp')), c=g('i-cont');
 let when=''; if(d){when=WD[d.getDay()]+', '+d.getDate()+'. '+ML[d.getMonth()]; if(t)when+=', plkst. '+t.replace(':','.')} else if(t) when='Plkst. '+t.replace(':','.');
 let rsvp=''; if(r)rsvp='Lūdzu, atbildi līdz '+r.getDate()+'. '+MD[r.getMonth()]+(c?' · '+c:''); else if(c) rsvp='Atbildi, lūdzu: '+c;
 const f={name:g('i-name'),age:g('i-age'),when,place:g('i-place'),addr:g('i-addr'),rsvp};
 if(!strict){const empty=!Object.values(f).some(Boolean); for(const k in f) if(!f[k] && (empty||k==='name'||k==='when'||k==='place')) f[k]=SAMPLE[k]; if(empty) f.age=SAMPLE.age}
 return f}

function T(x,y,txt,o){if(!txt)return'';return `<text x="${x}" y="${y}" text-anchor="middle" font-family="${o.ff||'Figtree'}, sans-serif" font-size="${o.fs}" font-weight="${o.fw||400}" fill="${o.fill}"${o.ls?` letter-spacing="${o.ls}"`:''}${o.op?` opacity="${o.op}"`:''} data-max="${o.max||900}">${esc(txt)}</text>`}
const MAR='Marcellus';
function svg(d,f,idp){
 let h=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350"><rect width="1080" height="1350" fill="${d.bg}"/>`;
 const c=d.c, info=[f.when,f.place,f.addr].filter(Boolean);
 if(d.type==='art'){
  h+=`<g>${idp?d.art.replace(/ck(\d)/g,idp+'ck$1'):d.art}</g>`;
  h+=T(540,612,up(d.k),{ff:MAR,fs:30,ls:12,fill:c.k});
  h+=T(540,728,up(f.name),{ff:MAR,fs:108,ls:8,fill:c.name});
  h+=T(540,800,f.age?`svin ${f.age}. dzimšanas dienu`:'svin dzimšanas dienu',{ff:MAR,fs:44,ls:4,fill:c.age});
  const bh=74+info.length*56, by=860;
  if(d.box&&info.length)h+=`<rect x="90" y="${by}" width="900" height="${bh}" rx="44" fill="${d.box}"/>`;
  info.forEach((l,i)=>h+=T(540,by+72+i*56,l,{fs:37,fw:i?400:600,fill:c.t,max:820}));
  h+=T(540,by+bh+62,f.rsvp,{fs:27,fill:c.t,op:.8,max:900});
 }else{
  if(d.frame)h+=`<rect x="44" y="44" width="992" height="1262" fill="none" stroke="${d.frame}" stroke-width="1.5"/>`;
  h+=T(540,170,up(d.k),{ff:MAR,fs:29,ls:15,fill:c.k});
  if(f.age)h+=T(540,560,f.age,{ff:MAR,fs:f.age.length>2?300:400,fill:c.n,max:760});
  const ny=f.age?700:520;
  h+=T(540,ny,up(f.name),{ff:MAR,fs:86,ls:16,fill:c.name,max:860});
  h+=T(540,ny+58,up(d.sub),{fs:26,ls:9,fill:c.sub});
  h+=`<path d="M470 ${ny+112}h140" stroke="${c.line}" stroke-width="1.5"/>`;
  info.forEach((l,i)=>h+=T(540,ny+190+i*56,l,{fs:37,fw:i?400:600,fill:c.t,max:860}));
  h+=T(540,ny+190+info.length*56+34,f.rsvp,{fs:27,fill:c.t,op:.8,max:880});
 }
 h+=T(540,d.frame?1276:1304,'MARMARCANDLES.COM',{fs:19,ls:6,fill:d.type==='num'?c.t:c.t,op:.55});
 return h+'</svg>'}
function fit(root){root.querySelectorAll('text[data-max]').forEach(t=>{const max=+t.dataset.max,w=t.getComputedTextLength();if(w>max){t.setAttribute('font-size',(+t.getAttribute('font-size')*max/w).toFixed(1));if(t.hasAttribute('letter-spacing'))t.setAttribute('letter-spacing',(+t.getAttribute('letter-spacing')*max/w).toFixed(1))}})}

let cur=D[1];
function render(){const pv=$('pv');pv.innerHTML=svg(cur,fields(false));const s=pv.firstChild;s.removeAttribute('width');s.removeAttribute('height');fit(s)}
function thumbs(){const th=$('th');D.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.title=d.label;b.setAttribute('aria-label',d.label);b.setAttribute('aria-pressed',d===cur);
  b.innerHTML=svg(d,d.id==='jub'?{...SAMPLE,name:'Anna',age:'30'}:SAMPLE,'t'+i);const s=b.firstChild;s.removeAttribute('width');s.removeAttribute('height');
  b.onclick=()=>{cur=d;th.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));render()};th.appendChild(b)});
  th.querySelectorAll('svg').forEach(fit)}

async function toBlob(){
 $('msg').style.color='';
 const f=fields(true); if(!f.name){$('msg').textContent='Ierakstiet jubilāra vārdu.';$('i-name').focus();return null}
 if(!f.when){$('msg').textContent='Izvēlieties ballītes datumu.';$('i-date').focus();return null}
 $('msg').textContent='';
 await FONTS;
 const tmp=document.createElement('div');tmp.style.cssText='position:absolute;left:-9999px;top:0;width:1080px';tmp.innerHTML=svg(cur,f,'x');document.body.appendChild(tmp);fit(tmp);
 const s=tmp.firstChild;s.insertAdjacentHTML('afterbegin','<style>'+FONTCSS+'</style>');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)],{type:'image/svg+xml'}));tmp.remove();
 const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
 const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;const cx=cv.getContext('2d');
 cx.drawImage(img,0,0);await new Promise(r=>setTimeout(r,120));cx.drawImage(img,0,0); // Safari: fonti ielādējas ar otro zīmēšanu
 URL.revokeObjectURL(url);
 return new Promise(r=>cv.toBlob(b=>r({blob:b,name:'ielugums-'+(f.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'ballite')+'.png'}),'image/png'))}
$('dl').onclick=async()=>{const r=await toBlob();if(!r)return;const a=document.createElement('a');a.href=URL.createObjectURL(r.blob);a.download=r.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
 $('msg').style.color='#2c6b3a';$('msg').textContent='Gatavs! Ielūgums ir lejupielādēts.';ga('download');};
if(navigator.canShare&&navigator.canShare({files:[new File([''],'a.png',{type:'image/png'})]})){$('sh').hidden=false;
 $('sh').onclick=async()=>{const r=await toBlob();if(!r)return;try{await navigator.share({files:[new File([r.blob],r.name,{type:'image/png'})]});ga('share')}catch(e){}}}
;(()=>{const sel=$('i-time');for(let m=8*60;m<=22*60;m+=15){const v=String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');sel.add(new Option(v,v))}})();
['i-name','i-age','i-date','i-time','i-place','i-addr','i-rsvp','i-cont'].forEach(id=>$(id).addEventListener('input',render));
document.fonts.ready.then(()=>{thumbs();render()});
})();
