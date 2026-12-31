"use strict";
/* Ortak motor. Sayfa = seviyeler; seviye = soru havuzu; soru = aşamalar.
   Söylenebilecek her cümle havuzdaki veride durur: cumleler() hepsini toplar, ses-uret.mjs kaydeder. */
const VAR=typeof document!=='undefined';
const $=s=>document.querySelector(s);
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const sec=d=>d[R(0,d.length-1)];
const kar=d=>d.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const al=k=>{try{return localStorage.getItem('cik-'+k)}catch(_){return null}};
const koy=(k,v)=>{try{localStorage.setItem('cik-'+k,v)}catch(_){}};
const dizi=(n,f)=>Array.from({length:n},(_,i)=>f(i));
/* sayılara Türkçe ek */
const ek=(n,birler,onlar)=>`${n}'${n===0?birler[0]:n%10?birler[n%10]:onlar[n/10]}`;
const den=n=>ek(n,['dan','den','den','ten','ten','ten','dan','den','den','dan'],[,'dan','den','dan','tan','den','tan','ten','den','dan']);
const nin=n=>ek(n,['ın','in','nin','ün','ün','in','nın','nin','in','un'],[,'un','nin','un','ın','nin','ın','in','in','ın']);
const si=n=>ek(n,['ı','i','si','ü','ü','i','sı','si','i','u'],[,'u','si','u','ı','si','ı','i','i','ı']);

const RENK=[['#3b82f6','#1e40af'],['#ef4444','#991b1b'],['#eab308','#a16207'],['#22c55e','#15803d'],['#a855f7','#6b21a8'],['#f97316','#9a3412'],['#14b8a6','#0f766e']];
const renk=i=>`--b:${RENK[i%7][0]};--d:${RENK[i%7][1]}`;
const SAYFALAR=[
 ['1-giris','🎈','Giden Gitti','Çıkarma nedir?'],['2-zihinden','🐸','Zıp Zıp Geri','Zihinden'],['3-zar-fark','🎲','Zar Farkı','Aradaki fark'],
 ['4-kral-10','👑','Kral 10','10\'a kaç var?'],['5-ifade','🧩','İşlem Kur','Sayı kartları'],['6-kagit-tek','📒','Defterde','Alt alta'],
 ['7-iki-basamak','🧱','İki Basamaklı','Onluk, birlik'],['8-onluk-bozma','🔨','Onluk Bozma','Kır ve çıkar'],['9-problemler','🕵️','Problemler','Dinle, çöz']];
const OVGU=["Harika!","Süpersin!","Tam isabet!","Bravo!","Müthişsin!"];
const MOLA='Mola zamanı! Ayağa kalk, beş kez zıpla, bir yudum su iç.';
const ADIM='Adım adım birlikte yapalım.';
const BITTI='Aferin Eren! Bu durağı bitirdin.';
const ORTAK=[...OVGU,MOLA,ADIM,BITTI];

const temiz=t=>t.replace(/<[^>]*>/g,' ').replace(/−/g,' eksi ').replace(/\+/g,' artı ').replace(/=/g,' eşittir ').replace(/[^\p{L}\p{N}\s.,?!':-]/gu,'').replace(/\s+/g,' ').trim();
const ozet=t=>{let h=2166136261;for(const c of temiz(t))h=Math.imul(h^c.codePointAt(0),16777619);return(h>>>0).toString(16)};
const metin=a=>Array.isArray(a)?a[0]:a; /* adım: "cümle" ya da ["cümle", çizim] */
function cumleler(cfg){
  const L=[...ORTAK,...(cfg.sozler||[])];
  for(const s of cfg.seviyeler){
    L.push(s.giris);
    for(const q of s.havuz){
      for(const a of q.asamalar)L.push(a.soz,a.ipucu,...a.adim.map(metin));
      L.push(q.sonuc);
    }
  }
  return [...new Set(L.map(temiz))];
}

/* ---------- sahne ---------- */
let stage,cfg,sev=0,no=0,tur=0,sonParca=[],yanlisSay=0,puan=0,seri=0,yildiz=0;
function fit(){
  const d=innerHeight>innerWidth,W=d?780:1280,H=d?1360:720,s=Math.min(innerWidth/W,innerHeight/H);
  document.body.classList.toggle('dik',d);
  stage.style.transform=`translate(${(innerWidth-W*s)/2}px,${(innerHeight-H*s)/2}px) scale(${s})`;
}
function el(tag,cls,html,ust,stil){const d=document.createElement(tag);if(cls)d.className=cls;if(html!=null)d.innerHTML=html;if(stil)d.style.cssText=stil;if(ust)ust.appendChild(d);return d}
function dugme(html,fn,cls,ust,stil){const b=el('button',cls,html,ust,stil);b.onclick=()=>{cal('tik');fn(b)};return b}
const sonra=(ms,fn)=>{const t=tur;setTimeout(()=>{if(t===tur)fn()},ms)}; /* ekran değiştiyse iptal */

/* ---------- ses ---------- */
let ac,sesAcik=al('ses')!=='0',muzik=false,konus=al('konus')!=='0',calan=null;
function nota(f,t=0,sure=.15,tip='triangle',g=.16){
  ac=ac||new (window.AudioContext||window.webkitAudioContext)();
  if(ac.state==='suspended')ac.resume();
  const o=ac.createOscillator(),k=ac.createGain(),b=ac.currentTime+t;
  o.type=tip;o.frequency.value=f;k.gain.setValueAtTime(g,b);k.gain.exponentialRampToValueAtTime(.001,b+sure);
  o.connect(k);k.connect(ac.destination);o.start(b);o.stop(b+sure);
}
const SES={
  tik:()=>nota(660,0,.07,'square',.06),
  say:i=>nota(500+(i%8)*60,0,.12,'sine',.22),
  dogru:()=>[523,659,784].forEach((f,i)=>nota(f,i*.09,.22)),
  yanlis:()=>[280,220].forEach((f,i)=>nota(f,i*.14,.2,'sine',.18)),
  zafer:()=>[523,659,784,1047,784,1047].forEach((f,i)=>nota(f,i*.13,.3))
};
const cal=(ad,x)=>{if(sesAcik)try{SES[ad](x)}catch(_){}};
const DUZEY=[1,.6,.3,0];
let duzey=+(al('duzey')||0)%4;
const duzeyYazi=()=>['🔊','🔉','🔈','🔇'][duzey]+' '+['100','60','30','0'][duzey];
function kis(b){duzey=(duzey+1)%4;koy('duzey',duzey);b.textContent=duzeyYazi();if(calan){calan.volume=DUZEY[duzey];calan.muted=!DUZEY[duzey]}}
const sus=()=>{if(calan){calan.onended=calan.onerror=null;calan.pause();calan=null}if(window.speechSynthesis)speechSynthesis.cancel()};
function seslendir(...p){
  sus();const t=p.shift();if(!t)return;
  calan=new Audio('ses/'+ozet(t)+'.mp3');calan.volume=DUZEY[duzey];calan.muted=!DUZEY[duzey];calan.onended=()=>seslendir(...p);
  calan.onerror=()=>{ /* mp3 yoksa tarayıcı sesi */
    if(!window.speechSynthesis||!DUZEY[duzey])return;
    const u=new SpeechSynthesisUtterance(temiz(t));u.lang='tr-TR';u.volume=DUZEY[duzey];u.onend=()=>seslendir(...p);speechSynthesis.speak(u)};
  calan.play().catch(()=>{});
}
const SOYLENEN=[]; /* sınama: her söylenen cümlenin mp3'ü olmalı */
function soyle(t,on){ /* on: balonda görünmeden önce söylenen (övgü vb.) */
  sonParca=on?[on,t]:[t];SOYLENEN.push(...sonParca);
  const b=$('#soz');if(b)b.innerHTML=t;if(konus)seslendir(...sonParca);
}

function zemin(){
  tur++;yanlisSay=0;window.cevapla=null;sus();stage.innerHTML='';
  for(let i=0;i<22;i++){const z=3+Math.random()*7;el('div','sp','',stage,`left:${Math.random()*100}%;top:${Math.random()*100}%;width:${z}px;height:${z}px;animation-delay:${Math.random()*3}s`)}
  ['🎈','🪁','☁️','🎈','☁️'].forEach((e,i)=>el('div','bal',e,stage,`left:${4+i*20}%;animation-duration:${18+i*4}s;animation-delay:-${i*5}s`));
  el('div','','★ '+yildiz,stage).id='xp';
  el('div','',null,stage).id='fx';
}
function ekran(){
  zemin();const s=cfg.seviyeler[sev],p=SAYFALAR[cfg.no-1];
  el('a','ikon','🗺️',stage,'left:30px;color:#fff').href='index.html';
  el('div','',`${p[1]} ${p[2]} · ${sev+1}/${cfg.seviyeler.length}`,stage).id='baslik';
  const n=el('div','',null,stage);n.id='dots';for(let i=0;i<s.liste.length;i++)el('div','nk'+(i<no?' ok':i===no?' su':''),'',n);
  if(s.puan){el('div','',`Puan ${puan} · Seri ${seri}🔥`,stage).id='puan';$('#dots').style.display='none'}
  el('div','zone',null,stage).id='sol';el('div','zone',null,stage).id='sag';
  el('div','','🦉',stage).id='baykus';
  const b=el('div','','<span id="soz"></span>',stage);b.id='balon';
  dugme('🔊',()=>seslendir(...sonParca),'',b).id='oku';
  dugme(duzeyYazi(),kis,'',b).id='kis';
}
function patla(n=18){const d=innerHeight>innerWidth;for(let i=0;i<n;i++){const s=el('div','st','★',$('#fx'),`left:${d?390:420}px;top:${d?500:330}px;color:${['#fde047','#67e8f9','#f9a8d4','#86efac'][i%4]};--x:${(Math.random()-.5)*620}px;--y:${(Math.random()-.7)*460}px`);setTimeout(()=>s.remove(),1300)}}

/* ---------- girişler ---------- */
function tuslar(s,beklenen,dogru,yanlis){
  let y='';
  const g=el('div','','?',s);g.id='yaz';
  const k=el('div','tus',null,s),t={};
  [1,2,3,4,5,6,7,8,9,'⌫',0,'✔'].forEach(c=>{t[c]=dugme(c,()=>{
    Object.values(t).forEach(b=>b.classList.remove('parla'));
    if(c==='⌫')y=y.slice(0,-1);
    else if(c==='✔'){if(!y)return;if(+y===beklenen){dogru();return}y='';g.textContent='?';yanlis(g);return}
    else if(y.length<2)y+=c;
    g.textContent=y||'?';
  },'pk'+(c==='✔'?' yes':c==='⌫'?' kir':''),k);t[c].dataset.t=c});
  window.cevapla=()=>{const h=String(beklenen);return t[y===h?'✔':h.startsWith(y)?h[y.length]:'⌫']};
}
function secenekler(s,liste,dogru,fn,yanlis){
  const k=el('div','sira',null,s);let hedef;
  liste.forEach((v,i)=>{const b=dugme(v,()=>v===dogru?fn():yanlis(b),'opt',k,renk(i));if(v===dogru)hedef=b;else b.dataset.yanlis=1});
  window.cevapla=()=>hedef;
}

/* ---------- soru akışı ---------- */
/* kendiliğinden ilerle: en az min ms bekle, ses sürüyorsa bitmesini bekle (en çok max ms) */
function gecis(min,max,fn){const t0=Date.now();(function b(){sonra(100,()=>{const t=Date.now()-t0;
  const caliyor=calan&&!calan.ended&&!calan.paused||window.speechSynthesis&&speechSynthesis.speaking;
  if(t>=min&&(!caliyor||t>=max))fn();else b()})})()}
function soruGoster(){
  ekran();const s=cfg.seviyeler[sev],q=s.liste[no],sol=$('#sol'),sag=$('#sag');
  let k=0,hatasiz=true,kilit=false; /* kilit: 2. yanlıştan adımlar açılana kadar giriş yok */
  if(q.ciz)q.ciz(sol);
  (function asama(){
    const a=q.asamalar[k];yanlisSay=0;window.cevapla=null;sag.innerHTML='';
    soyle(a.soz);
    if(a.basla)a.basla(sol);
    let bitti=false;
    const dogru=()=>{
      if(bitti||kilit)return;bitti=true;window.cevapla=null;cal('dogru');
      if(a.sonrasi)a.sonrasi(sol);
      if(++k<q.asamalar.length){sag.innerHTML='';el('div','soru pop','✅',sag,'font-size:90px');sonra(a.bekle||900,asama)}
      else soruBitti(q,hatasiz);
    };
    const giris=()=>{
      sag.innerHTML='';
      if(a.baslik!==false)el('div','soru',a.baslik||a.soz,sag,(a.baslik||a.soz).length>60?'font-size:26px':'');
      if(a.gir)a.gir(sag,dogru,yanlis,sol);
      else if(a.sec)secenekler(sag,a.sec,a.dogru,dogru,yanlis);
      else tuslar(sag,a.cevap,dogru,yanlis);
    };
    function yanlis(dug){
      if(bitti||kilit)return;
      cal('yanlis');hatasiz=false;seri=0;yanlisSay++;
      if(dug){dug.classList.remove('salla');void dug.offsetWidth;dug.classList.add('salla')}
      if(yanlisSay===1){if(a.destek)a.destek(sol);soyle(a.ipucu)}
      else{kilit=true;sonra(400,adimAdim)}
    }
    function adimAdim(){ /* 2. yanlış: her adımı göster, sonra cevabı parlat */
      let i=0;kilit=false;if(a.destek)a.destek(sol);
      (function adim(){
        const x=a.adim[i];sag.innerHTML='';
        el('div','soru pop',metin(x),sag);if(Array.isArray(x))x[1](sol);
        soyle(metin(x),i===0?ADIM:undefined);
        const b=dugme(++i<a.adim.length?'Devam ▶':'Ben yaparım ✋',()=>{
          if(i<a.adim.length)return adim();
          giris();const h=window.cevapla;if(h){const d=h();if(d)d.classList.add('parla')}
        },'btn yes pop',sag);
        window.cevapla=()=>b;
      })();
    }
    giris();
  })();
}
function soruBitti(q,hatasiz){
  const s=cfg.seviyeler[sev];
  puan+=hatasiz?10:5;if(hatasiz)seri++;
  if($('#puan'))$('#puan').textContent=`Puan ${puan} · Seri ${seri}🔥`;
  if(cfg.kazan)cfg.kazan(q);
  no++;document.querySelectorAll('.nk')[no-1].className='nk ok';
  patla(hatasiz?22:10);
  const sag=$('#sag'),o=sec(OVGU);sag.innerHTML='';
  el('div','soru pop',`${o} ⭐`,sag,'font-size:48px');el('div','soru',q.sonuc,sag);
  window.cevapla=null;soyle(o); /* düğme yok: girişler kalktı, kısa kutlama, sonra kendiliğinden */
  gecis(1200,2000,()=>{
    if(no<s.liste.length)return soruGoster();
    sev++;no=0;
    if(sev<cfg.seviyeler.length){koy('sev'+cfg.no,sev);seviyeKarti(true,sev%2===0)}else sayfaBitti();
  });
}
function havuzSec(s){ /* havuzdan n soru; sıra korunur (kolaydan zora), karisik ise karışır */
  const i=kar(s.havuz.map((_,i)=>i)).slice(0,s.n||s.havuz.length);
  if(!s.karisik)i.sort((a,b)=>a-b);
  return i.map(j=>s.havuz[j]);
}
function seviyeKarti(oto,mola){ /* oto: seviye arası (düğmesiz); ilk açılışta Başla gerekir (tarayıcı sesi) */
  zemin();const s=cfg.seviyeler[sev],p=SAYFALAR[cfg.no-1];
  s.liste=havuzSec(s);seri=0;
  el('a','ikon','🗺️',stage,'left:30px;color:#fff').href='index.html';
  const k=el('div','kart',null,stage);
  el('div','pop',p[1],k,'font-size:130px;line-height:1.2');
  el('div','soru',`${p[2]}<br><small>${sev+1}. seviye: ${s.ad}</small>`,k,'font-size:54px');
  if(mola)el('div','soru','🤸 '+MOLA,k,'font-size:28px;max-width:700px;color:#fde047');
  if(!oto){const b=dugme('Başla ▶',soruGoster,'btn yes pop',k);window.cevapla=()=>b}
  soyle(s.giris,mola?MOLA:undefined);
  if(oto)gecis(2500,mola?9000:4500,soruGoster);
}
function sayfaBitti(){
  const b_=JSON.parse(al('biten')||'[]');
  if(!b_.includes(cfg.no)){b_.push(cfg.no);koy('biten',JSON.stringify(b_));koy('yildiz',++yildiz)}
  koy('sev'+cfg.no,0);
  zemin();cal('zafer');
  const k=el('div','kart',null,stage),sonraki=SAYFALAR[cfg.no];
  el('div','pop','🏆',k,'font-size:150px;line-height:1.2');
  el('div','soru','Aferin Eren!',k,'font-size:72px;color:#fde047');
  const d=el('div','sira',null,k);let ilk;
  if(sonraki)ilk=dugme(`${sonraki[1]} ${sonraki[2]}`,()=>location.href=sonraki[0]+'.html','btn yes',d);
  const h=dugme('Harita 🗺️',()=>location.href='index.html','btn',d);
  window.cevapla=()=>ilk||h;
  patla(60);soyle(BITTI);
  if(sonraki)gecis(5000,7000,()=>location.href=sonraki[0]+'.html');
}
function sayfa(c){
  cfg=c;if(!VAR){globalThis.CFG=c;return}
  stage=$('#stage');yildiz=+(al('yildiz')||0);addEventListener('resize',fit);fit();
  if(c.harita)return c.harita();
  sev=+(al('sev'+c.no)||0);if(sev>=c.seviyeler.length)sev=0;
  seviyeKarti();
}

/* ---------- ortak çizimler ---------- */
/* n nesneyi satırlara dizer; döndürdüğü liste soldan sağa, yukarıdan aşağı */
function nesneler(ust,simge,n,y=150,sutun=5){
  return dizi(n,i=>{const sat=Math.floor(i/sutun),s=Math.min(sutun,n-sat*sutun);
    return el('div','ns pop',simge,ust,`left:${372-s*55+(i%sutun)*110+16}px;top:${y+sat*110}px;animation-delay:${i*.05}s`)});
}
/* kareli defterde alt alta çıkarma */
function kagit(ust,a,b,sol_=200){
  const k=el('div','abs',null,ust,`left:${sol_}px;top:30px;width:330px;height:450px;border-radius:18px;color:#1e2a5a;box-shadow:0 12px 30px #0007;background:#fffef7 repeating-linear-gradient(#0000 0 44px,#93c5fd88 44px 45px);overflow:hidden`);
  el('div','abs','',k,'inset:0;background:repeating-linear-gradient(90deg,#0000 0 44px,#93c5fd88 44px 45px)');
  const X=[215,120],yaz=(v,x,y,c='#1e2a5a',boy=72)=>el('div','abs pop',v,k,`left:${x}px;top:${y}px;width:90px;font-size:${boy}px;line-height:90px;color:${c}`);
  const sutun=[1,0].map(c=>el('div','abs','',k,`left:${X[c]}px;top:20px;width:90px;height:400px;border-radius:20px`));
  if(a>9){yaz('O',X[1],20,'#dc2626',30);yaz('B',X[0],20,'#2563eb',30)}
  const ust_=[],alt=(n,y)=>String(n).split('').reverse().map((c,i)=>yaz(c,X[i],y));
  ust_.push(...alt(a,110));alt(b,200);yaz('−',30,200);
  el('div','abs','',k,'left:40px;top:295px;width:270px;height:7px;background:#1e2a5a;border-radius:4px');
  const sonuc=[];
  return {
    yaz(c,v){if(!sonuc[c])sonuc[c]=yaz(v,X[c],310,'#15803d')},
    isik(c){sutun.forEach(s=>s.style.background='');if(c!=null)sutun[1-c].style.background='#fde04766'},
    onDusur(){if(this.d1)return;this.d1=1;ust_[1].style.textDecoration='line-through 6px #dc2626';yaz(Math.floor(a/10)-1,X[1],58,'#dc2626',48)},
    onEkle(){if(this.d2)return;this.d2=1;ust_[0].style.textDecoration='line-through 6px #dc2626';yaz(a%10+10,X[0],58,'#dc2626',48)}
  };
}
/* onluk çubuk + birlik küp modeli */
function model(ust,a){
  const kup=(x,y,c)=>el('div','abs pop','',ust,`left:${x}px;top:${y}px;width:26px;height:26px;border-radius:5px;background:${c};border:2px solid #fff;transition:opacity .6s,transform .6s`);
  const on=dizi(Math.floor(a/10),i=>el('div','abs pop','',ust,`left:${20+i*32}px;top:100px;width:28px;height:262px;border-radius:7px;border:2px solid #fff;background:repeating-linear-gradient(#22c55e 0 23px,#fff 23px 26px);transition:opacity .6s,transform .8s`));
  const birY=i=>[345+Math.floor(i/10)*34,100+(i%10)*26];
  const bir=dizi(a%10,i=>kup(...birY(i),'#f59e0b'));
  el('div','abs','onluk',ust,'left:20px;top:58px;font-size:28px');el('div','abs','birlik',ust,'left:338px;top:58px;font-size:28px');
  const sil=e=>{e.style.opacity=.15;e.style.transform='scale(.8)'};
  let boz=false;
  return {
    boz(){if(boz)return;boz=true;const r=on.pop();r.style.transform='rotate(35deg) translateY(60px)';r.style.opacity=0;
      dizi(10,i=>bir.push(kup(...birY(bir.length),'#22c55e')))},
    birSil(n){bir.slice(bir.length-n).forEach(sil)},
    onSil(n){on.slice(on.length-n).forEach(sil)}
  };
}
