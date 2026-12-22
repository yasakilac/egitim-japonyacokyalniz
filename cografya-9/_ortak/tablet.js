/* Tablet ekranı ve oyunlar. Etkinlik penceresi sabit ölçülü bir tablettir; ekrana ölçeklenir, KAYDIRMA YOKTUR.
   Her etkinlik ekranlara bölünür: OYUN[tür](d) -> [ekran]. ekran: {el, say:[okunacak metinler], n: puanlı hedef sayısı, ok: ilk denemede doğru, coz()}
   el_, esc, store, sfx, cropImg, makeSlice, spkBtn, srcFor, ttsStop… shell.html'den gelir. */
let OLC=1,AKTIF=null;   // tabletin ölçeği · açık tablet
const RENK=['#00798a','#b3560a','#1c7340','#1d4a9c','#9b1230'];
const otoSes=()=>store.get('kb:oto')==='1';   // sesli okuma kullanıcı açınca başlar
function oku(liste){   // metinleri sırayla okur (hazır Microsoft sesi)
 ttsStop();const git=i=>{if(i>=liste.length)return;const s=srcFor(liste[i]);if(!s){git(i+1);return}player=new Audio(s);player.onended=()=>git(i+1);player.play().catch(()=>{})};git(0);
}
const konus=(...t)=>{if(otoSes())oku(t)};
const dugme=(cls,html,fn)=>{const b=el_('button',cls,html);b.type='button';if(fn)b.onclick=fn;return b};
const DUNYA='<svg class="t-dunya" viewBox="0 0 100 104" aria-hidden="true"><ellipse cx="50" cy="100" rx="26" ry="4" fill="#0002"/><g class="gv"><circle cx="50" cy="50" r="42" fill="#3fa9d8" stroke="#00596b" stroke-width="4"/><path d="M20 28q14-14 28-14q6 8-4 14t-6 16q-10 4-16-4t-6-8ZM60 16q18 6 24 20q-6 8-14 2t-12-6q-4-10 2-16ZM54 62q14-6 26 2q-4 16-18 22q-10-4-8-14ZM14 58q10 2 12 12l-2 8q-10-8-10-20Z" fill="#8cc152"/><circle cx="37" cy="48" r="7" fill="#fff"/><circle cx="63" cy="48" r="7" fill="#fff"/><g class="goz"><circle cx="38" cy="49" r="3.600" fill="#231f20"/><circle cx="62" cy="49" r="3.600" fill="#231f20"/></g><path class="agiz" d="M38 62q12 12 24 0" fill="none" stroke="#231f20" stroke-width="4" stroke-linecap="round"/><path class="agiz2" d="M40 69q10-9 20 0" fill="none" stroke="#231f20" stroke-width="4" stroke-linecap="round"/></g></svg>';

/* ── ekran ── */
function ekran(cls,say){
 const E={el:el_('div','t-ekran '+(cls||'')),say:say||[],n:0,ok:0,bitti:false,coz:null};
 const yuz=c=>{E.el.classList.remove('mutlu','uzgun');void E.el.offsetWidth;E.el.classList.add(c)};
 E.dogru=h=>{if(!h.hata)E.ok++;yuz('mutlu');sfx('good')};
 E.yanlis=h=>{h.hata=true;yuz('uzgun');sfx('wrong');konus('Tekrar dene.')};
 E.tamam=coz=>{if(E.bitti)return;E.bitti=true;if(!coz&&E.n){yuz('mutlu');sfx('ok');konfeti(E.el,16);konus(['Harika!','Doğru!','Aferin!'][E.el.textContent.length%3])}if(E.degisti)E.degisti()};
 return E;
}
function balon(metin,sesli){const b=el_('div','t-soru',DUNYA+'<div class="t-balon"><span>'+esc(metin).replace(/\n/g,'<br>')+'</span></div>');b.lastChild.prepend(spkBtn(sesli||metin,'t-ses'));return b}
function kutu(icerik,oran){const k=el_('div','t-sig');icerik.style.width='min(100cqw,calc(100cqh*'+oran+'))';k.appendChild(icerik);return k}   // içeriği oranını bozmadan alana sığdırır
const kesitOran=(p,[x0,y0,x1,y1])=>(x1-x0)*ASP[p-1][0]/((y1-y0)*ASP[p-1][1]);
function gorsel(g){
 if(g.grafik){const k=kutu(EK_IXB.grafikResim(g.grafik),800/460);k.classList.add('t-canli');return k}   // sorunun yanında canlı grafik
   // kitaptan görsel; dokununca büyür
 const im=()=>cropImg(g.page,g.kutu),o=kesitOran(g.page,g.kutu),i=im();i.classList.add('t-gor');i.tabIndex=0;i.setAttribute('role','button');i.setAttribute('aria-label','Görseli büyüt');i.insertAdjacentHTML('beforeend','<span class="t-buyut">🔍</span>');
 i.onclick=()=>{const p=el_('div','t-tam'),k=im();p.append(kutu(k,o),el_('span','t-kapat','✕ Kapat'));p.onclick=()=>p.remove();AKTIF.sahne.appendChild(p);sfx('pop')};i.onkeydown=e=>{if(e.key==='Enter')i.onclick()};
 const k=kutu(i,o);k.classList.add('t-golge');return k;
}
const govde=(...x)=>{const g=el_('div','t-govde');g.append(...x.filter(Boolean));return g};
function konfeti(_,n){const yer=AKTIF&&AKTIF.sahne;if(!yer)return;for(let i=0;i<n;i++){const k=el_('i','t-konf');k.style.cssText='left:'+(5+Math.random()*90)+'%;background:'+['#e08730','#1c7340','#1d9fad','#1d4a9c','#ec0c4c','#ffd24a'][i%6]+';animation-delay:'+Math.random()*.4+'s;--s:'+(Math.random()*2-1)*120+'px';yer.appendChild(k);setTimeout(()=>k.remove(),2600)}}
const parcala=(n,m)=>{const k=Math.ceil(n/m),o=[];let i=0;for(let j=0;j<k;j++){const b=Math.ceil((n-i)/(k-j));o.push([i,i+b]);i+=b}return o};
function karistir(a){a=[...a];let h=a.reduce((s,x)=>(s*31+String(x.v??x).length*7+3)>>>0,17);for(let i=a.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=(h>>>8)%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}

/* ── sürükle-bırak (parmak + fare) ve dokun-seç-dokun ── */
function surukle(el,aktif,birak){
 const alti=e=>{const c=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x!==el&&!el.contains(x)&&x.closest('.t-hedef'));return c&&c.closest('.t-hedef')};
 let sx=0,sy=0,on=false,son=null;el.classList.add('t-tasi');
 el.addEventListener('pointerdown',e=>{if(!aktif()||e.button||e.target.closest('.spk'))return;sx=e.clientX;sy=e.clientY;on=false;el.setPointerCapture(e.pointerId);
  const mv=m=>{const dx=m.clientX-sx,dy=m.clientY-sy;if(!on&&Math.hypot(dx,dy)<7)return;if(!on){on=true;el.classList.add('suruk')}el.style.transform='translate('+dx/OLC+'px,'+dy/OLC+'px) rotate(2deg) scale(1.06)';const h=alti(m);if(h!==son){son&&son.classList.remove('ust');h&&h.classList.add('ust');son=h}};
  const up=u=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);if(!on)return;el._surdu=true;setTimeout(()=>el._surdu=false,0);const h=u.type==='pointerup'?alti(u):null;son&&son.classList.remove('ust');son=null;el.classList.remove('suruk');el.style.transform='';if(h)birak(h);else sfx('back')};
  el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)});
}
function yerlestir(E,{kartlar,hedefler,koy,tekrar}){   // kart.v === hedef.v ise yerleşir, değilse geri döner
 let sec=null;const boya=()=>kartlar.forEach(k=>{k.el.classList.toggle('sec',sec===k);k.el.setAttribute('aria-pressed',sec===k)});
 const dene=(k,h)=>{if(h.dolu||k.bitti)return;if(k.v===h.v){h.dolu=true;if(!tekrar)k.bitti=true;sec=tekrar?sec:null;koy(k,h);h.el.classList.add('dolu','yerlesti');E.dogru(h);boya();if(hedefler.every(x=>x.dolu))bit()}
  else{h.el.classList.remove('sars');void h.el.offsetWidth;h.el.classList.add('sars');E.yanlis(h);if(!tekrar)sec=null;boya()}};
 const bit=c=>{kartlar.forEach(k=>{if(!k.bitti)k.el.classList.add('artan')});E.tamam(c)};
 E.n=hedefler.length;
 kartlar.forEach(k=>{surukle(k.el,()=>!k.bitti&&!E.bitti,el=>{const h=hedefler.find(h=>h.el===el);if(h)dene(k,h)});
  k.el.onclick=e=>{if(k.bitti||E.bitti||k.el._surdu)return;e.stopPropagation();sec=sec===k?null:k;sfx('pop');boya()}});
 hedefler.forEach(h=>{h.el.classList.add('t-hedef');h.el.addEventListener('click',()=>{if(sec)dene(sec,h)});h.el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===h.el&&h.el.tagName!=='BUTTON'){e.preventDefault();if(sec)dene(sec,h)}});if(h.el.tagName!=='BUTTON')h.el.tabIndex=0});
 E.coz=()=>{hedefler.filter(h=>!h.dolu).forEach(h=>{const k=kartlar.find(k=>!k.bitti&&k.v===h.v);h.dolu=true;if(!tekrar)k.bitti=true;koy(k,h);h.el.classList.add('dolu','coz')});sec=null;boya();bit(true)};
}
const kartEl=(html,i)=>{const b=dugme('t-kart',html);b.style.setProperty('--r',RENK[i%5]);return b};

const OYUN={};
/* ── çoktan seçmeli: her soru bir ekran ── */
function secenek(d,it,i){
 const E=ekran('t-sec',[it.q]),opts=it.opts||d.opts,puanli=it.ans!=null&&!d.sessiz,h={};E.n=puanli?1:0;
 const ic=el_('div','t-secler'+(opts.some(o=>o.length>34)?' tek':'')),why=el_('div','t-why');why.hidden=true;
 const neden=()=>{if(!it.why&&!it.s)return;why.hidden=false;why.innerHTML='<b>💡</b> <span>'+esc(it.why||'')+'</span>';if(h.hata&&it.s){why.appendChild(dugme('t-don','📖 Konuya dön: s. '+it.s,()=>go(it.s-(BOOK.ofs||0))))}};
 const bs=opts.map((o,k)=>{const b=kartEl('<b class="harf">'+'ABCDEF'[k]+'</b><span>'+esc(o)+'</span>',k);b.classList.add('t-op');ic.appendChild(b);
  b.onclick=()=>{if(E.bitti&&puanli)return;
   if(!puanli){E.secim=k;bs.forEach((x,j)=>x.classList.toggle('sec',j===k));sfx('pop');E.bitti=true;E.degisti&&E.degisti();E.ileri&&setTimeout(E.ileri,450);return}
   KR.cevap(it,k===it.ans?null:o,h.hata);
   if(k===it.ans){b.classList.add('ok');bs.forEach(x=>x!==b&&x.classList.add('sol'));E.dogru(h);neden();E.tamam()}
   else{b.classList.add('bad');b.disabled=true;E.yanlis(h);if(it.s){why.hidden=false;why.innerHTML='<b>🤔</b> <span>Bir daha düşün ya da konuya göz at.</span>';why.appendChild(dugme('t-don','📖 Konuya dön: s. '+it.s,()=>go(it.s-(BOOK.ofs||0))))}E.sig&&E.sig()}};return b});
 E.coz=puanli?()=>{bs[it.ans].classList.add('ok');bs.forEach((x,j)=>j!==it.ans&&x.classList.add('sol'));neden();E.tamam(true)}:null;
 E.el.append(balon(it.q),govde(d.gor&&gorsel(d.gor),ic),why);return E;
}
/* ── iki seçenekli: kartı sağa / sola at ── */
function atKart(d,it,i){
 const E=ekran('t-at',[it.q]),opts=it.opts||d.opts,puanli=it.ans!=null,h={};E.n=puanli?1:0;
 const kart=el_('div','t-atkart','<span class="mhr s">'+esc(opts[0])+'</span><span class="mhr l">'+esc(opts[1])+'</span><p>'+esc(it.q)+'</p>');kart.prepend(spkBtn(it.q,'t-ses'));
 const why=el_('div','t-why');why.hidden=true;
 const sonuc=c=>{const k=it.ans;kart.classList.add('dur',k===0?'sag':'sola');bt[k].classList.add('ok');bt[1-k].classList.add('sol');if(it.why){why.hidden=false;why.innerHTML='<b>💡</b> <span>'+esc(it.why)+'</span>'}if(h.hata&&it.s)why.appendChild(dugme('t-don','📖 Konuya dön: s. '+it.s,()=>go(it.s-(BOOK.ofs||0))));E.tamam(c)};
 const sec=k=>{if(E.bitti&&puanli)return;if(!puanli){E.secim=k;bt.forEach((b,j)=>b.classList.toggle('sec',j===k));kart.classList.remove('sag','sola');kart.classList.add(k?'sola':'sag');sfx('pop');E.bitti=true;E.degisti&&E.degisti();E.ileri&&setTimeout(E.ileri,500);return}
  KR.cevap(it,k===it.ans?null:opts[k],h.hata);
  if(k===it.ans){E.dogru(h);sonuc()}else{h.hata=true;E.el.classList.add('uzgun');sfx('wrong');kart.classList.add('sars');sonuc(true)}};
 const bt=opts.map((o,k)=>dugme('t-atb '+(k?'hayir':'evet'),(k?'✗ ':'✓ ')+esc(o),()=>sec(k)));
 let sx=null;kart.addEventListener('pointerdown',e=>{if((E.bitti&&puanli)||e.target.closest('.spk'))return;sx=e.clientX;kart.setPointerCapture(e.pointerId);kart.classList.add('suruk')});
 kart.addEventListener('pointermove',e=>{if(sx==null)return;const x=(e.clientX-sx)/OLC;kart.style.transform='translateX('+x+'px) rotate('+x/22+'deg)';kart.style.setProperty('--s',Math.max(0,Math.min(1,x/130)));kart.style.setProperty('--l',Math.max(0,Math.min(1,-x/130)))});
 const bir=e=>{if(sx==null)return;const x=(e.clientX-sx)/OLC;sx=null;kart.classList.remove('suruk');kart.style.transform='';kart.style.removeProperty('--s');kart.style.removeProperty('--l');if(e.type==='pointerup'&&Math.abs(x)>110)sec(x>0?0:1)};kart.addEventListener('pointerup',bir);kart.addEventListener('pointercancel',bir);
 E.coz=puanli?()=>sonuc(true):null;
 const orta=el_('div','t-atorta');orta.append(bt[1],kart,bt[0]);const m=el_('div','t-soru tekil',DUNYA+'<div class="t-balon"><span>Kartı doğru tarafa at ya da düğmeye bas.</span></div>');
 E.el.append(m,govde(d.gor&&gorsel(d.gor),orta),why);return E;
}
/* ── sütunu elle yükselt / alçalt: grafik çizme oyunu ── */
function ayarla(d,a){
 const E=ekran('t-ayar',[a.q]),h={},g=el_('div','t-olcum'),bar=el_('i','t-bar'),s=el_('input'),bil=el_('div','t-why','<b>↕️</b> <span>Sütunu yukarı ya da aşağı çek, sonra kontrol et.</span>');E.n=1;bar.style.background=a.renk;
 for(let i=0;i<=5;i++){const c=el_('div','t-cizgi','<span>'+(a.max/5*i).toLocaleString('tr-TR')+'</span>');c.style.setProperty('--p',i/5);g.appendChild(c)}
 s.type='range';s.min=0;s.max=1000;s.value=0;s.setAttribute('aria-label','Sütunun yüksekliği');const v=()=>s.value/1000*a.max,ciz=()=>{g.style.setProperty('--v',s.value/1000);s.setAttribute('aria-valuetext',Math.round(v())+' '+a.birim)};s.oninput=ciz;g.append(bar,s,el_('b','t-alt-ad',esc(a.ad)));ciz();
 const son=()=>{s.disabled=true;s.value=a.v/a.max*1000;g.classList.add('kaydi');ciz();bar.innerHTML='<b>'+a.v.toLocaleString('tr-TR')+'</b>';kb.hidden=true;bil.innerHTML='<b>💡</b> <span>'+esc(a.why)+'</span>'};
 const kb=dugme('t-buyuk','✔ Kontrol et',()=>{const f=v()-a.v;if(Math.abs(f)<=a.max*.04){E.dogru(h);son();E.tamam()}else{E.yanlis(h);bil.innerHTML='<b>'+(f<0?'⬆️':'⬇️')+'</b> <span>'+(f<0?'Az kaldı: sütunu biraz <b>yükselt</b>.':'Fazla oldu: sütunu biraz <b>alçalt</b>.').replace(/^Az kaldı|^Fazla oldu/,f<0?'Yetmedi':'Fazla oldu')+'</span>'}E.sig&&E.sig()});
 E.coz=()=>{son();E.tamam(true)};const sag=el_('div','t-sutun');sag.append(bil,kb);E.el.append(balon(a.q),govde(g,sag));return E;
}
/* ── bütün etkinliklerin listesi ── */
const TURAD={match:'🧩 Eşleştir',fill:'✏️ Boşluk doldur',sort:'🧺 Sepete at',foto:'🏷️ Etiketle',harita:'🗺️ Haritaya bırak',kavram:'🕸️ Kavram haritası',kure:'🌍 Keşfet',gozluk:'👓 Keşfet',sel:'🌊 Model',tahmin:'📊 Tahmin et',olcek:'🔭 Ölçek',zaman:'⏳ Zaman şeridi',grafik:'📊 Canlı grafik',denge:'⚖️ Model',write:'📝 Yaz',gom:'🧊 3B model',choice:'❓ Soru',gazete:'📰 Gazete',yoklama:'🗂️ Yoklama'};
OYUN.katalog=d=>{
 const F=[a=>badge(a)==='◆',a=>badge(a)==='★',a=>!'◆★'.includes(badge(a))],dolu=F.map(f=>BOOK.acts.some(f));if(!dolu[d.grup])d.grup=dolu.indexOf(true);const A=BOOK.acts.filter(F[d.grup]),dik=innerWidth/innerHeight<.8;
 return parcala(A.length,dik?8:12).map(([b,c])=>{const E=ekran('t-katalog',[]),g=el_('div','t-kartlar'),t=el_('div','t-turler');
  ['◆ Dene ve keşfet','★ Ek oyunlar','Kitaptaki etkinlikler'].forEach((ad,i)=>{if(!dolu[i])return;const x=dugme('t-buyuk'+(i===d.grup?'':' gri'),ad,()=>katalog(i));x.setAttribute('aria-pressed',i===d.grup);t.appendChild(x)});if(BOOK.secs.some(s=>OZET[s.kod]))t.appendChild(dugme('t-buyuk gri','🎧 Konu özetleri',KR.ozetler));
  A.slice(b,c).forEach((a,i)=>g.appendChild(Object.assign(kartEl('<small>'+(a.ix.type==='choice'&&a.ix.items.every(x=>(x.opts||a.ix.opts).length===2)?'👉 Sağa sola at':TURAD[a.ix.type])+' · s. '+PL(a.page)+'</small><span>'+esc(a.title)+'</span>',i),{onclick:()=>openAct(a.id)})));
  E.el.append(t,g);return E})};
function katalog(grup){restoreNav();if(modal){modal.remove();modal=null}ttsStop();curAct=null;tabletAc({page,title:'Etkinlikler',kod:'🎮',segs:[],ix:{type:'katalog',grup:grup||0}})}
OYUN.choice=d=>d.items.map((it,i)=>((it.opts||d.opts).length===2?atKart:secenek)(d,it,i));
/* ── konu özeti: sesli özet, çevrilen kartlar, doğru mu yanlış mı ── */
OYUN.ozet=d=>{
 const E=ekran('t-dinle',[]),P=d.dinle.map(t=>el_('p','',esc(t))),kut=el_('div','t-parlar'),b=dugme('t-buyuk','▶ Dinle',()=>{if(player&&no>=0&&!player.ended){if(player.paused){player.play();yaz(1)}else{player.pause();yaz(0)}}else cal(0)});let no=-1;
 const yaz=c=>b.textContent=c?'⏸ Duraklat':no>=0?'▶ Sürdür':'▶ Dinle',boya=()=>P.forEach((p,i)=>p.classList.toggle('on',i===no));
 const cal=i=>{ttsStop();no=i;boya();const s=srcFor(d.dinle[i]);if(!s)return;const a=player=new Audio(s);a.onended=()=>{if(player!==a)return;if(i+1<P.length)cal(i+1);else{no=-1;boya();yaz(0);E.tamam()}};a.play().then(()=>yaz(1)).catch(()=>{no=-1;boya();yaz(0)})};
 E.goster=()=>{no=-1;boya();yaz(0)};P.forEach((p,i)=>{p.tabIndex=0;p.setAttribute('role','button');p.onclick=()=>cal(i);p.onkeydown=e=>{if(e.key==='Enter')cal(i)}});kut.append(...P);E.el.append(el_('div','t-soru',DUNYA+'<div class="t-balon"><span>🎧 Sesli özet: dinle ya da oku. Bir paragrafa dokunursan oradan başlar.</span></div>'),kut,b);
 const K=parcala(d.kart.length,4).map(([a,c])=>{const E=ekran('t-ozkart',['Kartlara dokun, arkasını çevir.']),g=el_('div','t-ozler');let kalan=c-a;E.kart=true;d.kart.slice(a,c).forEach(([on,arka],i)=>{const k=kartEl('<span>'+esc(on)+'</span>',i);let y=false,ilk=true;k.setAttribute('aria-expanded',false);k.onclick=()=>{y=!y;k.classList.toggle('arka',y);k.setAttribute('aria-expanded',y);k.innerHTML='<span>'+esc(y?arka:on)+'</span>';sfx('pop');if(y){konus(on+'. '+arka);if(ilk){ilk=false;if(!--kalan)E.tamam()}}E.sig&&E.sig()};g.appendChild(k)});E.el.append(balon('Kartlara dokun, arkasını çevir.'),g);return E});
 return[E,...K,...OYUN.choice({opts:['Doğru','Yanlış'],items:d.dy})]};
/* ── eşleştirme: kartı doğru satıra sürükle ── */
OYUN.match=d=>{const P=parcala(d.items.length,4);return P.map(([a,b],p)=>{
 const E=ekran('t-esle',[d.yon]),liste=el_('div','t-satirlar'),banka=el_('div','t-banka');
 const hed=d.items.slice(a,b).map((it,i)=>{const e=el_('div','t-satir','<div class="t-ad"><span>'+esc(it.q)+'</span></div><div class="t-yuva"></div>');if(it.q.length>2)e.firstChild.prepend(spkBtn(it.q,'t-ses kucuk'));liste.appendChild(e);return{el:e,v:d.bank[d.ans[a+i]]}});
 const vs=hed.map(h=>h.v),cel=d.bank.find((x,i)=>!vs.includes(x)&&d.ans.indexOf(i)>=0);if(P.length>1&&cel)vs.push(cel);
 const k=karistir(vs).map((v,i)=>{const e=kartEl(esc(v),i);banka.appendChild(e);return{el:e,v}});
 yerlestir(E,{kartlar:k,hedefler:hed,koy:(k,h)=>h.el.querySelector('.t-yuva').appendChild(k.el)});
 E.el.append(balon(d.yon),govde(d.gor&&gorsel(d.gor),liste,banka));return E})};
/* ── boşluk doldurma ── */
OYUN.fill=d=>parcala(d.cumleler.length,3).map(([a,b])=>{
 const E=ekran('t-bosluk',[d.yon,...d.cumleler.slice(a,b).map(c=>c.t)]),liste=el_('div','t-cumleler'),banka=el_('div','t-banka yatay'),C=d.cumleler.slice(a,b);
 const hed=C.map(c=>{const e=el_('div','t-cumle','<p>'+esc(c.t).replace('___','<span class="t-yuva"></span>')+'</p>');e.prepend(spkBtn(c.t,'t-ses kucuk'));liste.appendChild(e);return{el:e,v:c.ans}});
 const vs=C.map(c=>c.ans),cel=d.cumleler.find(c=>!vs.includes(c.ans));if(cel)vs.push(cel.ans);
 const k=karistir(vs).map((v,i)=>{const e=kartEl(esc(v),i);banka.appendChild(e);return{el:e,v}});
 yerlestir(E,{kartlar:k,hedefler:hed,koy:(k,h)=>h.el.querySelector('.t-yuva').appendChild(k.el)});
 E.el.append(balon(d.yon),banka,liste);return E});
/* ── gruplama: desteden gelen kartı sepete at ── */
OYUN.sort=d=>{
 const E=ekran('t-sepet',[d.yon]),dst=el_('div','t-deste'),sep=el_('div','t-sepetler');E.n=d.bank.length;let c=-1,h={},kart=null;
 const S=d.groups.map((g,i)=>{const e=dugme('t-kova t-hedef','<b>'+esc(g)+'</b><div class="ici"></div>',()=>dene(i));e.style.setProperty('--r',RENK[i]);sep.appendChild(e);return e});
 const say=el_('span','t-kalan');
 const at=(x,g,cz)=>{const m=el_('span','t-minik'+(cz?' coz':''),esc(x.w));S[g].querySelector('.ici').appendChild(m);E.sig&&E.sig()};
 const sonraki=()=>{c++;h={};dst.innerHTML='';if(c>=d.bank.length){dst.appendChild(el_('div','t-bos','🎉 Deste bitti!'));E.tamam();return}
  const kalan=d.bank.length-c;for(let i=Math.min(3,kalan)-1;i>0;i--){const a=el_('div','t-kart alt');a.style.setProperty('--i',i);dst.appendChild(a)}
  kart=kartEl('<span>'+esc(d.bank[c].w)+'</span>',c);kart.prepend(spkBtn(d.bank[c].w,'t-ses kucuk'));kart.classList.add('gel');dst.appendChild(kart);say.textContent=kalan+' kart kaldı';dst.appendChild(say);surukle(kart,()=>true,e=>{const g=S.indexOf(e);if(g>=0)dene(g)});if(c>0)konus(d.bank[c].w)};
 const dene=g=>{if(c>=d.bank.length)return;const x=d.bank[c];if(g===x.g){S[g].classList.remove('yut');void S[g].offsetWidth;S[g].classList.add('yut');E.dogru(h);at(x,g);sonraki()}else{S[g].classList.remove('sars');void S[g].offsetWidth;S[g].classList.add('sars');E.yanlis(h)}};
 E.coz=()=>{if(c>=d.bank.length)return;d.bank.slice(c).forEach(x=>at(x,x.g,true));c=d.bank.length;dst.innerHTML='';dst.appendChild(el_('div','t-bos','Kartlar yerleşti.'));E.tamam(true)};
 sonraki();E.el.append(balon(d.yon),dst,sep);return[E]};
/* ── açık uçlu: her soru bir ekran, örnek cevap kartın arkasında ── */
OYUN.write=d=>d.sorular.map((s,i)=>{
 const E=ekran('t-yaz',[s.q]),key='kb:'+BOOK.id+':ix:'+d._id+':'+i,cev=el_('div','t-cevir'),ta=el_('textarea','t-defter'),arka=el_('div','t-arka','<b>💡 Örnek cevap</b><p>'+esc(s.a)+'</p>'),b=dugme('t-ornek','🔄 Örnek cevabı gör',()=>E.coz());
 ta.placeholder='Cevabını buraya yaz…';ta.value=store.get(key);ta.setAttribute('aria-label',s.q);ta.oninput=()=>{store.set(key,ta.value);E.bitti=ta.value.trim().length>2;E.degisti&&E.degisti()};E.bitti=ta.value.trim().length>2;arka.hidden=true;
 E.temizle=()=>store.set(key,'');E.cevrili=()=>!arka.hidden;
 E.coz=()=>{if(arka.hidden&&KR.kilitli(d._a)){toast('Örnek cevap, kendi cevabını öğretmenine gönderince açılır.');return}arka.hidden=!arka.hidden;cev.classList.toggle('acik',!arka.hidden);b.textContent=arka.hidden?'🔄 Örnek cevabı gör':'🔄 Örnek cevabı gizle';sfx('reveal');E.sig&&E.sig();E.degisti&&E.degisti()};
 cev.append(ta,arka);const sag=el_('div','t-sutun');sag.append(...[KR.donut(d._a,i)].filter(Boolean),cev,b);E.el.append(balon(s.q),govde(d.gor&&gorsel(d.gor),sag));return E});
/* ── fotoğraf: etiketi numaraya bırak ── */
OYUN.foto=d=>{
 const E=ekran('t-foto',[d.yon]),f=cropImg(d.page,d.kutu),bil=el_('div','t-why','<b>👆</b> <span>Önce bir etiket seç ya da etiketi numaranın üstüne sürükle.</span>'),bk=el_('div','t-banka');
 const k=d.turler.map((t,i)=>{const e=kartEl((i?'🏠 ':'🌿 ')+esc(t),i?1:2);bk.appendChild(e);return{el:e,v:i}});
 const hed=d.noktalar.map((n,i)=>{const b=dugme('k-nokta',String(i+1)),[x,y]=[(n.yer[0]-d.kutu[0])/(d.kutu[2]-d.kutu[0])*100,(n.yer[1]-d.kutu[1])/(d.kutu[3]-d.kutu[1])*100];b.style.left=x+'%';b.style.top=y+'%';f.appendChild(b);return{el:b,v:n.ans,why:(i+1)+'. '+n.why}});
 yerlestir(E,{kartlar:k,hedefler:hed,tekrar:true,koy:(k,h)=>{h.el.classList.add('t'+h.v);bil.innerHTML='<b>💡</b> <span>'+esc(h.why)+'</span>'}});
 E.el.append(balon(d.yon),govde(kutu(f,kesitOran(d.page,d.kutu)),bk),bil);return[E]};
/* ── fotoğrafı haritaya bırak ── */
OYUN.harita=d=>{
 const E=ekran('t-harita',[d.yon]),V=[150,10,460,172],m=el_('div','k-harita',EK_IXB.haritaIc(V.join(' '))),bk=el_('div','t-banka foto'),bil=el_('div','t-why','<b>👆</b> <span>Bir fotoğrafı tut, haritadaki yerine bırak.</span>');
 const k=d.items.map((it,i)=>{const e=kartEl('<span>'+esc(it.ad)+'</span>',i);e.prepend(cropImg(it.img.page,it.img.box));bk.appendChild(e);return{el:e,v:i}});
 const hed=d.sira.map((i,p)=>{const it=d.items[i],x=(it.yer[0]+180)*2,y=(84-it.yer[1])*2,b=dugme('k-pin','ABCDEFGH'[p]);b.style.left=(x-V[0])/V[2]*100+'%';b.style.top=(y-V[1])/V[3]*100+'%';b.setAttribute('aria-label','ABCDEFGH'[p]+' noktası');m.appendChild(b);return{el:b,v:i}});
 yerlestir(E,{kartlar:k,hedefler:hed,koy:(k,h)=>{k.el.classList.add('gitti');h.el.innerHTML='';h.el.appendChild(cropImg(d.items[h.v].img.page,d.items[h.v].img.box));bil.innerHTML='<b>📍</b> <span><b>'+esc(d.items[h.v].ad)+':</b> '+esc(d.items[h.v].why)+'</span>'}});
 E.el.append(balon(d.yon),govde(kutu(m,V[2]/V[3]),bk),bil);return[E]};
/* ── kavram haritası ── */
OYUN.kavram=d=>{
 const E=ekran('t-kavram',[d.yon]),hed=[],ag=el_('ul','k-agac'),bk=el_('div','t-banka yatay');
 const dal=n=>{const li=el_('li','',n.bag?'<small>'+esc(n.bag)+'</small>':'');if(n.sabit)li.appendChild(el_('span','k-dugum sabit',esc(n.ad)));else{const s=el_('span','k-dugum t-yuva');li.appendChild(s);hed.push({el:s,v:n.ad})}if(n.alt){const u=el_('ul');n.alt.forEach(x=>u.appendChild(dal(x)));li.appendChild(u)}return li};ag.appendChild(dal(d.kok));
 const k=d.sira.map((i,j)=>{const e=kartEl(esc(hed[i].v),j);bk.appendChild(e);return{el:e,v:hed[i].v}});
 yerlestir(E,{kartlar:k,hedefler:hed,koy:(k,h)=>h.el.appendChild(k.el)});E.el.append(balon(d.yon),bk,ag);return[E]};
/* ── keşif araçları (etkilesim.js) + ardından soruları ── */
['kure','gozluk','sel','tahmin','olcek','zaman','grafik','denge'].forEach(t=>OYUN[t]=d=>{const E=ekran('t-kesif t-'+t,[d.yon]),x=EK_IXB[t](d);E.kesif=E.gorsun=true;E.el.appendChild(x);x.addEventListener('sig',()=>E.sig&&E.sig());return[E,...(d.ayar?d.ayar.map(a=>ayarla(d,a)):[]),...(d.soru&&d.soru.items?OYUN.choice(d.soru):[])]});
/* ── gömülü etkinlik (icerik/gom/*.html): adımlarını tabletin okları yönetir ── */
OYUN.gom=d=>{const E=ekran('t-gom',[]),f=el_('iframe');f.title=d.dosya;f.src='../_ortak/gom/'+d.dosya;E.gom=null;let son='';const yolla=m=>f.contentWindow&&f.contentWindow.postMessage(m,'*'),ses=dugme('spk t-ses','🔊',()=>son&&speak(son,ses));ses.setAttribute('aria-label','Soruyu dinle');
 E.adim=n=>yolla({adim:n});E.temizle=()=>yolla({sifir:1});
 const al=e=>{if(!f.isConnected)return removeEventListener('message',al);if(e.source!==f.contentWindow||!e.data||!e.data.gom)return;const ilk=!E.gom;E.gom=e.data;E.bitti=e.data.i===e.data.n-1;if(ilk)yolla({ses:store.get('kb:sfx')!=='0'});const o=e.data.oku.replace(/\u00a0/g,' ');if(o!==son){son=o;konus(...(ilk&&E.baslik?[E.baslik]:[]),o)}E.degisti&&E.degisti()};addEventListener('message',al);
 E.el.append(f,ses);return[E]};
/* ── gazete: adım adım yazılır, yanda sayfa oluşur ── */
OYUN.gazete=d=>{
 const key='kb:'+BOOK.id+':ix:'+d._id;let v={},img='';try{v=JSON.parse(store.get(key))||{}}catch{}
 const p=(t,bos)=>'<p class="'+(t?'':'bos')+'">'+esc(t||bos).replace(/\n/g,'<br>')+'</p>';
 const sayfa=()=>'<header>'+esc(v.gazete||'Coğrafya Postası')+'</header><h2 class="'+(v.baslik?'':'bos')+'">'+esc(v.baslik||'Haber başlığı')+'</h2>'+(img?'<img alt="Haber görseli" src="'+img+'">':'')+p(v.olay,'Ne oldu, nerede, ne zaman?')+p(v.neden,'Neden ve nasıl oldu?')+p(v.onem,'Coğrafya bilgisi neden önemli?')+(v.yazar?'<small>Haber: '+esc(v.yazar)+'</small>':'');
 const E1=d.adimlar.map(ad=>{const al=ad.map(i=>d.alanlar[i]),E=ekran('t-gazete',al.map(a=>a[1])),g=el_('div','k-gazete'),f=el_('div','t-sutun');const ciz=()=>{g.innerHTML=sayfa();E.sig&&E.sig()};E.goster=ciz;
  al.forEach(([id,q,ph,n])=>{const l=el_('label','k-alan','<b>'+esc(q)+'</b>'),t=el_(n>1?'textarea':'input','ix-ta');if(n>1)t.rows=n+2;t.placeholder=ph;t.value=v[id]||'';t.oninput=()=>{v[id]=t.value;store.set(key,JSON.stringify(v));E.bitti=al.every(a=>v[a[0]]);g.innerHTML=sayfa();E.sig&&E.sig();E.degisti&&E.degisti()};l.firstChild.prepend(spkBtn(q,'t-ses kucuk'));l.appendChild(t);f.appendChild(l)});
  E.bitti=al.every(a=>v[a[0]]);E.temizle=()=>store.set(key,'');E.el.append(balon(d.yon),govde(f,g));ciz();return E});
 const S=ekran('t-gazete',[d.sonyon]),g=el_('div','k-gazete'),f=el_('div','t-sutun'),fi=el_('input');fi.type='file';fi.accept='image/*';S.goster=()=>{g.innerHTML=sayfa()};
 fi.onchange=()=>{const x=fi.files[0];if(!x)return;const o=new FileReader();o.onload=()=>{img=o.result;S.goster();S.sig&&S.sig()};o.readAsDataURL(x)};
 const gl=el_('label','k-alan','<b>Görsel, grafik ya da harita ekle</b>');gl.append(fi,el_('small','','Görsel yalnız bu ekranda kalır; pencere kapanınca yeniden seçmen gerekir.'));
 const yaz=dugme('t-buyuk','🖨 Yazdır / PDF kaydet',()=>{const w=window.open('','_blank');if(!w){toast('Tarayıcı yeni pencereyi engelledi.');return}
  w.document.write('<!doctype html><meta charset="utf-8"><title>Haber</title><style>body{font:16px/1.6 Georgia,serif;max-width:720px;margin:30px auto;padding:0 20px}header{font-size:34px;font-weight:700;text-align:center;border-block:3px double #000;padding:6px}h2{font-size:28px;line-height:1.2}img{max-width:100%;max-height:420px}.bos{display:none}</style>');w.document.body.innerHTML=sayfa();w.document.close();setTimeout(()=>w.print(),300)});
 const or=el_('div','t-why');or.hidden=true;or.innerHTML='<b>💡</b> <span>'+esc(d.sample).replace(/\n/g,'<br>')+'</span>';S.gorsun=true;S.cevrili=()=>!or.hidden;S.coz=()=>{if(or.hidden&&KR.kilitli(d._a)){toast('Örnek haber, kendi haberini öğretmenine gönderince açılır.');return}or.hidden=!or.hidden;S.sig&&S.sig();S.degisti&&S.degisti()};
 f.append(gl,yaz,or);S.el.append(balon(d.sonyon),govde(f,g));
 return[...E1,...OYUN.choice({opts:['Evet','Kısmen','Hayır'],items:d.olcutler.map(q=>({q}))}),S]};
/* ── ünite başı / sonu yoklaması ── */
OYUN.yoklama=d=>{
 const K='kb:'+BOOK.id+':yoklama:',on=d.asama==='on',L=d.items.map((it,i)=>secenek({...d,sessiz:on},it,i)),S=ekran('t-son',[]),n=L.length;S.sonuc=true;
 const cub=(ad,p)=>'<div class="k-bar"><span>'+ad+'</span><i style="width:'+Math.max(3,p/n*55)+'%"></i><b>'+p+' / '+n+'</b></div>';
 S.goster=()=>{const eksik=L.filter(e=>!e.bitti).length;
  if(eksik){S.el.innerHTML='<div class="t-kupa">✋</div><h2>'+eksik+' soru cevapsız</h2><p>Geri dönüp bütün soruları cevapla.</p>';return}
  const p=on?L.filter((e,i)=>e.secim===d.items[i].ans).length:L.reduce((s,e)=>s+e.ok,0);store.set(K+d.asama,String(p));KR.yok(d.asama,p,n);
  if(on){S.el.innerHTML='<div class="t-kupa">🗂️</div><h2>Kaydedildi</h2><p>Doğru cevaplar şimdi gösterilmez. Ünitenin sonunda (s. '+((BOOK.acts.find(x=>x.ix.type==='yoklama'&&x.ix.asama==='son')||{}).page||'')+') aynı soruları yeniden çözüp gelişimini göreceksin.</p>';return}
  const o=store.get(K+'on');S.el.innerHTML='<div class="t-kupa">📈</div><h2>Gelişimin</h2><div class="t-barlar">'+(o!==''?cub('Ünite başı',+o):'<p>Ünite başı yoklamasını (s. '+((BOOK.acts.find(x=>x.ix.type==='yoklama'&&x.ix.asama==='on')||{}).page||'')+') çözmediğin için karşılaştırma yok.</p>')+cub('Ünite sonu',p)+'</div>';konfeti(S.el,40);sfx('ok')};
 S.temizle=()=>store.set(K+d.asama,'');return[...L,S]};
function sonEkran(L){   // puanlı etkinliklerin sonunda yıldızlar
 const S=ekran('t-son',[]);S.sonuc=true;
 S.goster=()=>{const P=L.filter(e=>e.n),n=P.reduce((s,e)=>s+e.n,0),ok=P.reduce((s,e)=>s+e.ok,0),kal=P.findIndex(e=>!e.bitti);
  if(kal>=0){S.el.innerHTML='<div class="t-kupa">✋</div><h2>Henüz bitmedi</h2><p>Tamamlanmamış ekranlar var.</p>';S.el.appendChild(dugme('t-buyuk','Oraya dön',()=>S.git(L.indexOf(P[kal]))));return}
  const r=ok/n,y=r>=.9?3:r>=.6?2:r>0?1:0;S.el.innerHTML='<div class="t-yildiz">'+[1,2,3].map(i=>'<span class="'+(i<=y?'var':'')+'" style="--i:'+i+'">★</span>').join('')+'</div><h2>'+['Bir daha dene','Güzel başlangıç','Çok iyi','Mükemmel'][y]+'!</h2><p><b>'+ok+' / '+n+'</b> ilk denemede doğru</p>';
  const d=el_('div','t-iki');d.append(dugme('t-buyuk gri','↺ Tekrar oyna',()=>S.bastan()));S.sonraki&&d.append(dugme('t-buyuk','Sonraki etkinlik ▶',S.sonraki));S.el.appendChild(d);if(y>1){konfeti(S.el,60);sfx('ok');konus('Tebrikler!')}};
 return S;
}

/* ── tablet penceresi ── */
function tabletAc(a){
 const i=actIdx(),back=el_('div','am-back'),am=el_('div','am tablet'),head=el_('div','t-ust'),sahne=el_('div','t-sahne'),foot=el_('div','t-alt'),d=a.ix;d._id=a.page+'-'+fold(a.title);d._a=a;KR.tohum(a);
 let L=[],k=0,kitap=false;const T=AKTIF={sahne};
 const bas=el_('div','t-baslik','<b class="t-no">'+esc(badge(a))+'</b><h2>'+esc(a.title)+'</h2>'+(a.segs.length?'<small>S. '+PL(a.page)+'</small>':''));bas.insertBefore(spkBtn(a.title,'t-ses'),bas.children[1]);
 const oto=dugme('t-ikon','',()=>{store.set('kb:oto',otoSes()?'0':'1');if(!otoSes())ttsStop();otoYaz()});const otoYaz=()=>{oto.innerHTML=(otoSes()?'🔊':'🔇')+'<span>Sesli okuma</span>';oto.setAttribute('aria-pressed',otoSes());oto.title='Başlık ve soruları kendiliğinden oku: '+(otoSes()?'açık':'kapalı')};otoYaz();
 const kt=dugme('t-ikon','📄<span>Kitap görünümü</span>',()=>{kitap=!kitap;goster(kitap?0:k)}),x=dugme('t-ikon t-x','✕',closeModal);x.title='Kapat (Esc)';x.setAttribute('aria-label','Kapat');
 head.append(bas,oto,kt,x);
 const geri=dugme('t-ok sol','‹',()=>git(k-1)),ileri=dugme('t-ok sag','›',()=>git(k+1));geri.setAttribute('aria-label','Önceki ekran');ileri.setAttribute('aria-label','Sonraki ekran');
 const yer=el_('div','t-yer'),noktalar=el_('div','t-noktalar'),sifir=dugme('t-altb','↺ Sıfırla',()=>{const G=L[0].gom;L.forEach(e=>e.temizle&&e.temizle());if(!G)kur();sfx('back')}),cz=dugme('t-altb cz','',()=>{const e=liste()[kk()];if(e.coz&&(!e.bitti||e.cevrili)){sfx('reveal');e.coz();e.sig()}});
 const oe=dugme('t-altb','‹ Önceki etkinlik',()=>openAct(BOOK.acts[i-1].id)),se=dugme('t-altb','Sonraki etkinlik ›',()=>openAct(BOOK.acts[i+1].id));oe.disabled=i<1;const liste_=dugme('t-altb','🎮 Tüm etkinlikler',()=>katalog(a.ix.grup));liste_.hidden=!a.segs.length;kt.hidden=!a.segs.length;se.disabled=i>=BOOK.acts.length-1;
 foot.append(liste_,oe,sifir,noktalar,cz,se);sahne.append(yer,geri,ileri);am.append(head,sahne,foot);back.appendChild(am);
 let kitapL=null,kitapK=0;const kk=()=>kitap?kitapK:k,liste=()=>kitap?kitapL:L;
 function kur(){
  L=OYUN[d.type](d);if(d.type!=='yoklama'&&L.some(e=>e.n))L.push(sonEkran(L.slice()));if(['write','gazete'].includes(d.type)&&KR.ogrenci())L.push(KR.gonderEkran(a));
  L.forEach((e,j)=>{e.git=git;e.bastan=()=>kur();e.sonraki=i<BOOK.acts.length-1?()=>openAct(BOOK.acts[i+1].id):null;e.ileri=()=>{if(k===j&&!kitap)git(j+1)}});L[0].say=[a.title,...L[0].say];L[0].baslik=a.title;kitap=false;goster(0);
 }
 function git(n){const g=liste()[kk()].gom;if(g)return liste()[kk()].adim(n>kk()?1:-1);if(n<0||n>=liste().length)return;sfx('pop');goster(n)}
 function goster(n){
  if(kitap&&!kitapL)kitapL=a.segs.map(s=>{const e=ekran('t-kitap'),w=makeSlice(a,s),[W,H]=ASP[s.page-1];e.el.appendChild(kutu(w,W/((Math.min(100,s.y1+1.4)-s.y0)/100*H)));return e});
  if(kitap)kitapK=n;else k=n;const e=liste()[n];yer.replaceChildren(e.el);
  e.sig=()=>sigdir(e.el);e.degisti=()=>{alt();e.sig()};e.goruldu=true;if(e.goster)e.goster();e.el.classList.remove('gir');void e.el.offsetWidth;e.el.classList.add('gir');alt();e.sig();kt.classList.toggle('on',kitap);
  if(!kitap&&e.say.length&&!e.bitti)konus(...e.say);else ttsStop();
 }
 function alt(){const Q=liste(),n=kk(),e=Q[n];if(!kitap)KR.kayit(a,L);noktalar.innerHTML='';if(Q.length>1)Q.forEach((q,j)=>{const b=dugme((j===n?'on ':'')+(q.sonuc?'son ':'')+(q.bitti?'bit':''),q.sonuc?'★':'',()=>git(j));b.setAttribute('aria-label','Ekran '+(j+1)+(q.bitti?' (tamamlandı)':''));noktalar.appendChild(b)});
  if(e.gom){noktalar.innerHTML='';for(let j=0;j<e.gom.n;j++)noktalar.appendChild(el_('span','t-adim'+(j===e.gom.i?' on':'')+(j<e.gom.bitti?' bit':'')));noktalar.appendChild(el_('b','',esc(e.gom.ad)))}
  geri.hidden=e.gom?!e.gom.geri:n<1;ileri.hidden=e.gom?!e.gom.ileri:n>=Q.length-1;ileri.classList.toggle('hazir',!!e.bitti);cz.hidden=!e.coz||(e.bitti&&!e.cevrili);cz.textContent=e.cevrili&&e.cevrili()?'✖ Çözümü gizle':'💡 Çözüm';sifir.hidden=kitap||!a.segs.length;if(!a.segs.length)oe.hidden=se.hidden=true}
 function olcekle(){   // tablet ekranı doldurur; içindeki her şey birlikte büyür/küçülür
  const w=innerWidth,h=innerHeight,dik=w/h<.8,W=dik?560:1240,H=Math.round(dik?Math.min(1240,Math.max(860,W*h/w)):Math.min(880,Math.max(600,W*h/w)));OLC=Math.min(w/W,h/H);am.classList.toggle('dik',dik);am.style.width=W+'px';am.style.height=H+'px';am.style.transform='translate(-50%,-50%) scale('+OLC+')';if(L.length)liste()[kk()].sig()}
 T.olcekle=olcekle;T.git=git;T.adim=n=>git(kk()+n);T.ekranlar=()=>L;
 back.onclick=e=>{if(e.target===back)closeModal()};document.body.appendChild(back);modal=back;
 const r=document.querySelector('.nav .r');if(r){navPh=navPh||document.createComment('nav');r.replaceWith(navPh);head.insertBefore(r,x)}
 olcekle();kur();attachDraw(sahne);x.focus({preventScroll:true});
}
function sigdir(el){   // yazı boyutunu, ekran kaydırmasız sığana dek küçült
 let f=26;const tas=()=>el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1||[...el.querySelectorAll('.t-sutun,.t-parlar,.t-satirlar,.t-cumleler,.t-secler,.t-banka,.t-kova,.t-atkart,.t-deste,.k-gazete,.t-kartlar,.t-ozler .t-kart,.k-yan,.k-dikey')].some(x=>x.getClientRects().length&&(x.scrollWidth>x.clientWidth+3||x.scrollHeight>x.clientHeight+3));
 const an=el.getAnimations({subtree:true}).map(a=>{const s=a.effect.getComputedTiming().endTime,t=a.currentTime;a.currentTime=isFinite(s)?s:0;return[a,t]});   // hareket sürerken değil, son hâliyle ölç
 do{el.style.fontSize=f+'px';f-=1}while(f>=11&&tas());
 an.forEach(([a,t])=>a.currentTime=t);
}
addEventListener('resize',()=>{if(modal&&AKTIF)AKTIF.olcekle()});
