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
const ek=(n,birler,onlar,yuz,bin)=>`${n}'${n===0?birler[0]:n%10?birler[n%10]:n%100?onlar[n%100/10]:n%1000?yuz:bin}`;
const den=n=>ek(n,['dan','den','den','ten','ten','ten','dan','den','den','dan'],[,'dan','den','dan','tan','den','tan','ten','den','dan'],'den','den');
const nin=n=>ek(n,['ın','in','nin','ün','ün','in','nın','nin','in','un'],[,'un','nin','un','ın','nin','ın','in','in','ın'],'ün','in');
const si=n=>ek(n,['ı','i','si','ü','ü','i','sı','si','i','u'],[,'u','si','u','ı','si','ı','i','i','ı'],'ü','i');
const ya=n=>ek(n,['a','e','ye','e','e','e','ya','ye','e','a'],[,'a','ye','a','a','ye','a','e','e','a'],'e','e');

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
const BUYUDU='Harika! Sayılar büyüdü.';
const KILIT='Bu durak ikinci sınıfta açılır.';
/* basamaklar: [rozet, sınıf]. Her sayfa sayi:[...] ile basamak başına en büyük sayıyı verir (dizi kısaysa konu orada biter). */
const BAS=[['1. sınıf',1],['2. sınıf',2],['2. sınıf sonu',2],['3. sınıf',3],['3. sınıf sonu',3],['4. sınıf',4],['4. sınıf sonu',4]];
const yardimli=i=>!/sonu/.test(BAS[i][0]); /* "sonu" basamaklarında yardım azalır */

const ORTAK=[...OVGU,MOLA,ADIM,BITTI,BUYUDU,KILIT,...BAS.map(b=>`Artık ${b[0]}.`)];
const temiz=t=>t.replace(/<[^>]*>/g,' ').replace(/−/g,' eksi ').replace(/\+/g,' artı ').replace(/=/g,' eşittir ').replace(/[^\p{L}\p{N}\s.,?!':-]/gu,'').replace(/\s+/g,' ').trim();
const ozet=t=>{let h=2166136261;for(const c of temiz(t))h=Math.imul(h^c.codePointAt(0),16777619);return(h>>>0).toString(16)};
/* sayılı cümle parçalara bölünür; sayı da binlik + yüzlük + son iki basamak olarak okunur (ses sayısı patlamaz) */
const parcala=t=>temiz(t).split(/(\d+(?:'\p{L}+)?)/u).flatMap(x=>{
  const m=x.match(/^(\d+)(.*)$/);if(!m)return[x.replace(/^[^\p{L}\p{N}]+/u,'').trim()];
  const N=+m[1];if(N>=10000)return[x];
  const p=[N-N%1000,N%1000-N%100,N%100].filter(v=>v);if(!p.length)p.push(0);
  p[p.length-1]+=m[2];return p.map(String)}).filter(Boolean);
const SAYI_SESLERI=()=>[...dizi(100,i=>i),...dizi(9,i=>(i+1)*100),...dizi(9,i=>(i+1)*1000),10000].flatMap(n=>[String(n),den(n),nin(n),si(n),ya(n)]);
const tohum=n=>()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
const PARCA=new Set();
const metin=a=>Array.isArray(a)?a[0]:a; /* adım: "cümle" ya da ["cümle", çizim] */
function cumleler(cfg){
  const L=[...ORTAK,...(cfg.sozler||[])],ham=new Set(),asil=Math.random;
  for(const s of cfg.seviyeler){
    L.push(s.giris);
    for(const q of s.havuz||[]){
      for(const a of q.asamalar)L.push(a.soz,a.ipucu,...a.adim.map(metin));
      L.push(q.sonuc);
    }
    /* sayıları rastgele üretilen sorular: sayılar ayrı mp3; aradaki sözler sabit tohumlu bol örnekten toplanır */
    const ur=[];
    if(s.uret)ur.push(s.uret);
    if(s.gel)cfg.sayi.forEach((M,i)=>ur.push(()=>s.gel(M,yardimli(i))));
    Math.random=tohum(1);
    for(const u of ur)for(let j=0;j<600;j++)for(const a of u().asamalar)for(const t of [a.soz,a.ipucu,...a.adim.map(metin)])ham.add(t);
    Math.random=asil;
  }
  if(ham.size){
    for(const t of ham)for(const x of parcala(t))if(!/^\d/.test(x)){PARCA.add(x);L.push(x)}
    for(const x of SAYI_SESLERI()){PARCA.add(x);L.push(x)}
  }
  return [...new Set(L.map(temiz))];
}

/* ---------- sahne ---------- */
let mod=al('mod')==='gel'?'gel':'ogren',sinif=+(al('sinif')||4),yanlisSeri=0;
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
function soyle(t,on,parcali){ /* on: balonda görünmeden önce söylenen (övgü vb.) */
  sonParca=[...(on?[on]:[]),...(parcali?parcala(t):[t])];SOYLENEN.push(...sonParca);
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
  if(mod==='gel')el('div','','📏 '+BAS[merdiven()[kademe()]][0],stage).id='rozet';
  dugme(mod==='gel'?'🚀':'📘',()=>seviyeKarti(),'ikon',stage).id='mod'; /* ayar: sınıf ve mod seçimine döner */
  el('div','zone',null,stage).id='sol';el('div','zone',null,stage).id='sag';
  el('div','','🦉',stage).id='baykus';
  const b=el('div','','<span id="soz"></span>',stage);b.id='balon';
  dugme('🔊',()=>seslendir(...sonParca),'',b).id='oku';
  dugme(duzeyYazi(),kis,'',b).id='kis';
}
function patla(n=18){const d=innerHeight>innerWidth;for(let i=0;i<n;i++){const s=el('div','st','★',$('#fx'),`left:${d?390:420}px;top:${d?500:330}px;color:${['#fde047','#67e8f9','#f9a8d4','#86efac'][i%4]};--x:${(Math.random()-.5)*620}px;--y:${(Math.random()-.7)*460}px`);setTimeout(()=>s.remove(),1300)}}

/* ---------- sınıf (zorluk tavanı) ve mod ---------- */
const merdiven=()=>cfg.sayi.map((_,i)=>i).filter(i=>BAS[i][1]<=sinif&&(sinif===1?i===0:i>0)); /* gelişme 2. sınıftan başlar */
const kademe=()=>Math.max(0,Math.min(+(al('kad'+cfg.no)||0),merdiven().length-1));
const dogruSeri=v=>v===undefined?+(al('ds'+cfg.no)||0):koy('ds'+cfg.no,v);
function kadYaz(t){koy('kad'+cfg.no,t);dogruSeri(0);const r=$('#rozet');if(r)r.textContent='📏 '+BAS[merdiven()[t]][0]}
const aktif=()=>cfg.hepsi.filter(s=>(s.s||1)<=sinif&&(mod!=='gel'||s.gel));
function secim(ust,yenile,cls,stil){
  const k=el('div','secim '+cls,null,ust,stil),a=el('div','sira',null,k),b=el('div','sira',null,k);
  [1,2,3,4].forEach(n=>dugme(n+'.',()=>{sinif=n;koy('sinif',n);yenile()},'btn mod dar'+(sinif===n?' secili':''),a));
  el('span','','sınıf',a,'font-size:24px;align-self:center');
  [['ogren','📘 Öğrenme'],['gel','🚀 Gelişme']].forEach(([m,ad])=>dugme(ad,()=>{mod=m;koy('mod',m);yenile()},'btn mod'+(mod===m?' secili':''),b));
}
const yeniden=()=>{sev=0;no=0;seviyeKarti()};

/* ---------- girişler ---------- */
function tuslar(s,beklenen,dogru,yanlis){
  let y='';
  const g=el('div','','?',s);g.id='yaz';
  const k=el('div','tus',null,s),t={};
  [1,2,3,4,5,6,7,8,9,'⌫',0,'✔'].forEach(c=>{t[c]=dugme(c,()=>{
    Object.values(t).forEach(b=>b.classList.remove('parla'));
    if(c==='⌫')y=y.slice(0,-1);
    else if(c==='✔'){if(!y)return;if(+y===beklenen){dogru();return}y='';g.textContent='?';yanlis(g);return}
    else if(y.length<Math.max(2,String(beklenen).length))y+=c;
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
  const s=cfg.seviyeler[sev];
  if(!s.liste[no]){ /* soru şimdi üretilir (gelişme: o anki basamaktan), bir öncekinin aynısı olmasın */
    const g=mod==='gel',t=g?kademe():null,b=g?merdiven()[t]:0,onceki=s.liste[no-1]?.asamalar[0].soz;let y,i=0;
    do y=g?s.gel(cfg.sayi[b],yardimli(b)):s.uret();while(y.asamalar[0].soz===onceki&&++i<8);
    y.parcali=true;y.kad=t;s.liste[no]=y;
  }
  ekran();const q=s.liste[no],sol=$('#sol'),sag=$('#sag');
  let k=0,hatasiz=true,kilit=false; /* kilit: 2. yanlıştan adımlar açılana kadar giriş yok */
  if(q.ciz)q.ciz(sol);
  (function asama(){
    const a=q.asamalar[k];yanlisSay=0;window.cevapla=null;sag.innerHTML='';
    soyle(a.soz,undefined,q.parcali);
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
      if(q.kad!=null){dogruSeri(0);if(++yanlisSeri>=2){yanlisSeri=0;const t=kademe();if(t)kadYaz(t-1)}}
      if(dug){dug.classList.remove('salla');void dug.offsetWidth;dug.classList.add('salla')}
      if(yanlisSay===1){if(a.destek)a.destek(sol);soyle(a.ipucu,undefined,q.parcali)}
      else{kilit=true;sonra(400,adimAdim)}
    }
    function adimAdim(){ /* 2. yanlış: her adımı göster, sonra cevabı parlat */
      let i=0;kilit=false;if(a.destek)a.destek(sol);
      (function adim(){
        const x=a.adim[i];sag.innerHTML='';
        el('div','soru pop',metin(x),sag);if(Array.isArray(x))x[1](sol);
        soyle(metin(x),i===0?ADIM:undefined,q.parcali);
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
  let buyudu=false;
  if(q.kad!=null){yanlisSeri=0; /* 4 yanlışsız doğru: bir basamak yukarı (tavan: seçilen sınıf) */
    const d=hatasiz?dogruSeri()+1:0,t=kademe();dogruSeri(d);
    if(d>=4&&t<merdiven().length-1){kadYaz(t+1);buyudu=true}
  }
  no++;document.querySelectorAll('.nk')[no-1].className='nk ok';
  patla(hatasiz?22:10);
  const sag=$('#sag'),o=sec(OVGU);sag.innerHTML='';
  el('div','soru pop',`${o} ⭐`,sag,'font-size:48px');el('div','soru',q.sonuc,sag);
  window.cevapla=null; /* düğme yok: girişler kalktı, kısa kutlama, sonra kendiliğinden */
  if(buyudu){
    const ad=BAS[merdiven()[kademe()]][0];
    el('div','soru pop',`🎉 Artık ${ad}!`,sag,'font-size:40px;color:#fde047');
    cal('zafer');patla(50);soyle(`Artık ${ad}.`,BUYUDU);
  }else soyle(o);
  gecis(buyudu?2200:1200,buyudu?4500:2000,()=>{
    if(no<s.liste.length)return soruGoster();
    sev++;no=0;
    if(sev<cfg.seviyeler.length){koy('sev'+cfg.no,sev);seviyeKarti(true,sev%2===0)}else sayfaBitti();
  });
}
function havuzSec(s){ /* havuzdan n soru; sıra korunur (kolaydan zora), karisik ise karışır. Havuzsuz/gelişme: sorular anında üretilir */
  if(mod==='gel'||!s.havuz)return dizi(s.n||s.havuz.length,()=>null);
  const i=kar(s.havuz.map((_,i)=>i)).slice(0,s.n||s.havuz.length);
  if(!s.karisik)i.sort((a,b)=>a-b);
  return i.map(j=>s.havuz[j]);
}
function seviyeKarti(oto,mola){ /* oto: seviye arası (düğmesiz); ilk açılışta Başla gerekir (tarayıcı sesi) */
  zemin();cfg.seviyeler=aktif();const p=SAYFALAR[cfg.no-1];
  if(!cfg.seviyeler.length)return kilitKarti(p);
  if(sev>=cfg.seviyeler.length)sev=0;
  const s=cfg.seviyeler[sev];s.liste=havuzSec(s);seri=yanlisSeri=0;
  el('a','ikon','🗺️',stage,'left:30px;color:#fff').href='index.html';
  const k=el('div','kart',null,stage);
  el('div','pop',p[1],k,'font-size:130px;line-height:1.2');
  el('div','soru',`${p[2]}<br><small>${sev+1}. seviye: ${s.ad}</small>`,k,'font-size:54px');
  if(mola)el('div','soru','🤸 '+MOLA,k,'font-size:28px;max-width:700px;color:#fde047');
  if(!oto){secim(k,yeniden,'');const b=dugme('Başla ▶',soruGoster,'btn yes pop',k);window.cevapla=()=>b}
  soyle(s.giris,mola?MOLA:undefined);
  if(oto)gecis(2500,mola?9000:4500,soruGoster);
}
function kilitKarti(p){
  el('a','ikon','🗺️',stage,'left:30px;color:#fff').href='index.html';
  const k=el('div','kart',null,stage);
  el('div','pop',p[1],k,'font-size:130px;line-height:1.2');
  el('div','soru',`${p[2]}<br><small>${KILIT}</small>`,k,'font-size:54px');
  secim(k,yeniden,'');
  const h=dugme('Harita 🗺️',()=>location.href='index.html','btn',k);window.cevapla=()=>h;
  soyle(KILIT);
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
  c.hepsi=c.seviyeler;c.seviyeler=aktif();
  sev=+(al('sev'+c.no)||0);if(sev>=c.seviyeler.length)sev=0;
  seviyeKarti();
}

/* ---------- ortak çizimler ---------- */
/* n nesneyi satırlara dizer; döndürdüğü liste soldan sağa, yukarıdan aşağı */
function nesneler(ust,simge,n,y=150,sutun=5){
  const cok=n>10,w=cok?70:110;if(cok)sutun=10;
  return dizi(n,i=>{const sat=Math.floor(i/sutun),s=Math.min(sutun,n-sat*sutun);
    return el('div','ns pop',simge,ust,`left:${372-s*w/2+(i%sutun)*w+(w-78)/2}px;top:${y+sat*110}px;animation-delay:${i*.05}s${cok?';font-size:50px':''}`)});
}
/* kareli defterde alt alta çıkarma (1-4 basamak) */
function kagit(ust,a,b,sol_=200){
  const k=el('div','abs',null,ust,`left:${sol_}px;top:30px;width:330px;height:450px;border-radius:18px;color:#1e2a5a;box-shadow:0 12px 30px #0007;background:#fffef7 repeating-linear-gradient(#0000 0 44px,#93c5fd88 44px 45px);overflow:hidden`);
  el('div','abs','',k,'inset:0;background:repeating-linear-gradient(90deg,#0000 0 44px,#93c5fd88 44px 45px)');
  const n=String(a).length,cok=n>2,X=cok?[250,185,120,55]:[215,120],W=cok?64:90;
  const yaz=(v,x,y,c='#1e2a5a',boy=72)=>el('div','abs pop',v,k,`left:${x}px;top:${y}px;width:${W}px;font-size:${boy}px;line-height:90px;color:${c}`);
  const sutun=dizi(Math.max(2,n),c=>el('div','abs','',k,`left:${X[c]}px;top:20px;width:${W}px;height:400px;border-radius:20px`));
  if(a>9)dizi(Math.max(2,n),c=>yaz(['B','O','Y','Bn'][c],X[c],20,c%2?'#dc2626':'#2563eb',30));
  const alt=(m,y)=>String(m).split('').reverse().map((c,i)=>yaz(c,X[i],y));
  const ust_=alt(a,110);alt(b,200);el('div','abs','−',k,`left:${cok?0:30}px;top:200px;width:${cok?50:90}px;font-size:72px;line-height:90px`);
  el('div','abs','',k,`left:${cok?12:40}px;top:295px;width:${cok?306:270}px;height:7px;background:#1e2a5a;border-radius:4px`);
  const sonuc=[],not_=[];
  const duz=(c,v)=>{ust_[c].style.textDecoration='line-through 6px #dc2626';if(not_[c])not_[c].remove();not_[c]=yaz(v,X[c],58,'#dc2626',cok?40:48)};
  return {
    duz,
    yaz(c,v){if(!sonuc[c])sonuc[c]=yaz(v,X[c],310,'#15803d')},
    isik(c){sutun.forEach((s,i)=>s.style.background=i===c?'#fde04766':'')},
    onDusur(){duz(1,Math.floor(a/10)-1)},
    onEkle(){duz(0,a%10+10)}
  };
}
/* 3-4 basamaklı alt alta çıkarma: sütun sütun, gerekirse bozarak. yardim=false: tek cevap */
const SUTUN=['Birler','Onlar','Yüzler','Binler'];
function sutun(a,b,yardim=true){
  const rak=m=>String(m).split('').reverse().map(Number),A=rak(a),B=rak(b),R_=rak(a-b),cur=[...A],asamalar=[],adimlar=[];let K;
  const hepsiniYaz=()=>R_.forEach((v,c)=>K.yaz(c,v));
  for(let c=0;c<R_.length;c++){
    const alt=B[c]||0;
    if(cur[c]<alt){
      let k=c+1;while(!cur[k])k++;
      const eski=cur[c],sifir=k>c+1;
      for(let i=k;i>c;i--){cur[i]--;cur[i-1]+=10}
      const notlar=dizi(k-c+1,i=>[c+i,cur[c+i]]),boz=()=>notlar.forEach(([i,v])=>K.duz(i,v));
      const neden=sifir?'Komşuda 0 var. Daha soldaki basamaktan bozuyoruz.':'Soldaki komşudan bir tane bozuyoruz.';
      asamalar.push({soz:`${SUTUN[c]} basamağında ${eski} eksi ${alt} olmaz. Soldan bir tane bozalım. Kaç olur?`,baslik:`10 + ${eski} = ?`,cevap:eski+10,
        ipucu:`10 ile ${eski} birlikte say.`,adim:[neden,[`10 artı ${eski} eşittir ${eski+10}.`,boz]],basla(){K.isik(c)},sonrasi:boz});
      adimlar.push([`${SUTUN[c]} basamağında ${eski} eksi ${alt} olmaz. Bozalım.`,boz]);
    }
    const t=cur[c],r=t-alt;
    asamalar.push({soz:`${SUTUN[c]} basamağı. ${t} eksi ${alt} kaç eder?`,baslik:`${SUTUN[c]}: ${t} − ${alt}`,cevap:r,ipucu:'Büyük rakamdan küçük rakamı çıkar.',
      adim:[[`${t} eksi ${alt} eşittir ${r}.`,()=>K.yaz(c,r)]],basla(){K.isik(c)},sonrasi(){K.yaz(c,r);if(c===R_.length-1)K.isik()}});
    adimlar.push([`${SUTUN[c]}: ${t} eksi ${alt} eşittir ${r}.`,()=>K.yaz(c,r)]);
  }
  const tek={soz:`${a} eksi ${b} kaç eder? Alt alta çöz.`,baslik:`${a} − ${b} = ?`,cevap:a-b,ipucu:'Birlerden başla. Yetmezse soldan boz.',adim:adimlar,sonrasi:hepsiniYaz};
  return {ciz(sol){K=kagit(sol,a,b,200)},asamalar:yardim?asamalar:[tek],sonuc:`${a} eksi ${b} eşittir ${a-b}.`};
}
/* a: (alt, M] aralığından; b<a. bozmali=true ise en az bir sütunda bozma gerekir, false ise hiç gerekmez */
function sayilar(M,bozmali){
  const lo=M>999?1000:M>499?500:M>99?100:M>50?51:21;
  for(;;){
    const a=R(lo,M),b=R(M>999?100:11,a-1),B=String(b).split('').reverse(),A=String(a).split('').reverse();
    if(B.some((d,i)=>+d>+A[i])===bozmali)return[a,b];
  }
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
