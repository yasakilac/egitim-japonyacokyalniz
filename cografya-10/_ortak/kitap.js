/* Kitabın içindeki rol parçaları: öğrenme çıktıları, açılış tanıtımı, ilerleme kaydı, öğretmene gönderme.  $, esc, store, el_, dugme… shell.html ve tablet.js'den gelir. */
const KR=(()=>{
 const K={},U=()=>+BOOK.num,A=()=>ROL.aktif();
 K.anahtar=a=>ROL.anahtar(U(),a);
 K.ogrenci=()=>{const a=A();return a&&a.rol==='ogrenci'?a.id:null};
 /* ── öğrenme çıktıları (konu başlığının yanında) ── */
 K.cikti=si=>{const b=$('ciktiBtn'),L=(BOOK.secs[si]||{}).cikti||[];b.hidden=!L.length;if(!L.length)return;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg><span>'+(L.length===1?esc(CIKTI[L[0]][0]):'Öğrenme çıktıları ('+L.length+')')+'</span>';b.onclick=()=>K.ciktiAc(si)};
 K.ciktiAc=si=>{const s=BOOK.secs[si],d=el_('dialog','kr-pencere');d.setAttribute('aria-label','Öğrenme çıktıları');
  d.innerHTML='<h2>Öğrenme çıktıları</h2><p class="kr-alt">'+esc(s.title)+'</p>';
  s.cikti.forEach(k=>{const[ad,L]=CIKTI[k],b=el_('section','','<small>'+esc(k)+'</small><h3>'+esc(ad)+'</h3><ol>'+L.map((x,i)=>'<li>'+'abcç'[i]+') '+esc(x)+'</li>').join('')+'</ol>');const o=spkBtn(ad,'t-ses kucuk');o.onclick=()=>oku([ad,...L]);b.querySelector('h3').prepend(o);d.appendChild(b)});
  if(OZET[s.kod])d.appendChild(dugme('kr-tamam oz','Sesli özet ve kartlar',()=>{d.close();K.ozetAc(si)}));d.insertAdjacentHTML('beforeend','<p class="kr-kaynak">Kaynak: MEB Coğrafya Dersi Öğretim Programı, 2026</p>');d.appendChild(dugme('kr-tamam','Tamam',()=>d.close()));
  d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>{ttsStop();d.remove()};document.body.appendChild(d);d.showModal()};
 /* ── konu özetleri + kitapta arama ── */
 K.ozetAc=si=>{const s=BOOK.secs[si],o=s&&OZET[s.kod];if(!o)return;closeModal();if(page!==s.page)go(s.page);curAct=null;tabletAc({page:s.page,title:'Özet: '+s.title,kod:'📝',segs:[],oz:s.kod,ix:{type:'ozet',...o}});try{history.replaceState(null,'','#oz'+si)}catch{}};
 K.ozetler=()=>{closeModal();const d=el_('dialog','kr-pencere');d.innerHTML='<h2>Konu özetleri</h2>';BOOK.secs.forEach((s,i)=>{if(OZET[s.kod])d.appendChild(dugme('kr-tamam oz',esc(s.kod+' · '+s.title),()=>{d.close();K.ozetAc(i)}))});d.appendChild(dugme('kr-tamam','Kapat',()=>d.close()));d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal()};
 let sira=0;K.ara=async q=>{const y=$('dkitap'),n=++sira;y.innerHTML='';if(q.trim().length<3)return;let L;try{L=await ROL.ara(q,ASSET)}catch{return}if(n!==sira)return;L.sort((a,b)=>(b.u===U())-(a.u===U()));
  y.innerHTML='<div class="note">Kitapta '+(L.length?L.length+' sayfada geçiyor':'geçmiyor')+'</div>';L.slice(0,8).forEach(x=>{const b=dugme('kr-bul','<b>'+(x.u===U()?'':x.u+'. ünite · ')+'s. '+x.no+'</b> …'+esc(x.on)+'<mark>'+esc(x.bul)+'</mark>'+esc(x.son)+'…',()=>{if(x.u===U())go(x.p);else location.href='../unite-'+x.u+'/index.html#p'+x.p});y.appendChild(b)})};
 /* ── açılış tanıtımı: Tamam, Tamam… ── */
 K.tur=()=>{const eski=page,ilk=BOOK.acts[0];closeModal();let i=0;
  const d=el_('dialog','kr-tur'),isik=el_('div','kr-isik'),k=el_('div','kr-kart');d.setAttribute('aria-label','Kitabı tanıyalım');d.append(isik,k);
  const hedef=s=>[...document.querySelectorAll(s)].find(x=>{const r=x.getBoundingClientRect();return r.width&&r.right>0&&r.left<innerWidth});
  const L=TUR.filter(t=>t[0]!=='.act-tab'||ilk);const bitir=()=>{removeEventListener('resize',yer);ttsStop();store.set('kb:tur','1');d.remove();go(eski)};
  const yer=()=>{const h=hedef(L[i][0]);if(!h)return;h.scrollIntoView({block:'nearest'});const r=h.getBoundingClientRect(),x=Math.max(4,r.left-6),y=Math.max(4,r.top-6),w=Math.min(innerWidth-4,r.right+6)-x,g=Math.min(innerHeight-4,r.bottom+6)-y;Object.assign(isik.style,{left:x+'px',top:y+'px',width:w+'px',height:g+'px'});
   const kw=k.offsetWidth,kh=k.offsetHeight,alt=y+g+14+kh<innerHeight;k.style.left=Math.max(10,Math.min(innerWidth-kw-10,x+w/2-kw/2))+'px';k.style.top=(alt?y+g+14:Math.max(10,y-kh-14))+'px'};
  const goster=()=>{while(i<L.length){if(L[i][0]==='.act-tab'&&!hedef('.act-tab'))go(ilk.page);if(hedef(L[i][0]))break;i++}   // bu ekranda görünmeyen düğme atlanır
   if(i>=L.length)return d.close();const[,s,b,m]=L[i];k.innerHTML='<b>'+s+' '+esc(b)+'</b><p>'+esc(m)+'</p><div><button type="button" class="gec">Geç</button><span>'+(i+1)+' / '+L.length+'</span></div>';
   k.lastChild.appendChild(dugme('kr-tamam',i===L.length-1?'Başla ▶':'Tamam',()=>{i++;goster()}));k.querySelector('.gec').onclick=()=>d.close();yer();k.querySelector('.kr-tamam').focus();konus(b,m)};
  d.onclose=bitir;d.addEventListener('keydown',e=>e.stopPropagation());document.body.appendChild(d);d.showModal();addEventListener('resize',yer);goster()};
 /* ── ilerleme kaydı (yalnız öğrenci rolünde) ── */
 let acildi=0,SON=null;
 K.cevap=(it,yanlis,hatali)=>{const id=K.ogrenci();if(!id||!SON)return;if(yanlis!=null&&!hatali)ROL.degistir(id,R=>{const y=(R.yan=R.yan||{})[it.q]||{n:0};R.yan[it.q]={o:yanlis,p:U()+'/'+SON.page,n:y.n+1,duz:false,t:Date.now()}});else if(yanlis==null&&!hatali){const R=ROL.al(id);if(R&&R.yan&&R.yan[it.q]&&!R.yan[it.q].duz)ROL.degistir(id,R=>{R.yan[it.q].duz=true;R.yan[it.q].t=Date.now()})}};   // ilk denemede doğru: yanılgı giderildi
 const ozKayit=(id,a,L)=>{const T=L.filter(e=>e.n),kt=L.filter(e=>e.kart),yaz=[['dinle',L[0].bitti,0,0],['kart',kt.every(e=>e.bitti),0,0],['test',T.every(e=>e.bitti),T.reduce((s,e)=>s+e.ok,0),T.length]],R=ROL.al(id);if(!R)return;yaz.forEach(([t,b,ok,n])=>{const k='ozet/'+a.oz+'/'+t,v=R.acts[k];if(b&&!(v&&v.ok===ok))ROL.degistir(id,R=>{R.acts[k]={b:1,ok,n,t:Date.now()}})})};
 K.kayit=(a,L)=>{const id=K.ogrenci();if(id&&a.oz)return ozKayit(id,a,L);if(!id||!a.segs||!a.segs.length)return;const P=L.filter(e=>!e.sonuc);if(!P.every(e=>e.gom?e.bitti:e.bitti||(e.gorsun&&e.goruldu)))return;
  const n=P.reduce((s,e)=>s+e.n,0),ok=P.reduce((s,e)=>s+Math.min(e.ok,e.n),0),k=K.anahtar(a),R=ROL.al(id);if(!R)return;const v=R.acts[k];if(v&&v.ok===ok&&v.n===n)return;ROL.degistir(id,R=>{R.acts[k]={b:1,ok,n,s:Math.min(36e3,Math.round((Date.now()-acildi)/1e3)),t:Date.now()}})};
 K.yok=(asama,p,n)=>{const id=K.ogrenci();if(id)ROL.degistir(id,R=>{R.yok={...R.yok,[asama]:p,n}})};
 let hareket=Date.now();['pointerdown','keydown','wheel','touchstart'].forEach(t=>addEventListener(t,()=>hareket=Date.now(),{passive:true,capture:true}));
 K.dakika=()=>{const id=K.ogrenci();if(!id||document.hidden||Date.now()-hareket>18e4)return;const g=ROL.bugun();ROL.degistir(id,R=>{R.gun[g]=(R.gun[g]||0)+1;R.son={u:U(),p:page}})};
 setInterval(K.dakika,6e4);
 /* ── öğretmene gönderme + dönüt ── */
 K.kilitli=a=>{const id=K.ogrenci(),R=id&&ROL.al(id);return!!R&&!R.gonder[K.anahtar(a)]};   // örnek cevap, kendi cevabını gönderince açılır
 const cevaplar=a=>{const d=a.ix;if(d.type==='gazete'){let v={};try{v=JSON.parse(store.get('kb:'+BOOK.id+':ix:'+d._id))||{}}catch{}return d.alanlar.map(x=>({q:x[1],y:v[x[0]]||''}))}return d.sorular.map((s,i)=>({q:s.q,y:store.get('kb:'+BOOK.id+':ix:'+d._id+':'+i)}))};
 K.tohum=a=>{SON=a;acildi=Date.now();const id=K.ogrenci(),R=id&&ROL.al(id),g=R&&R.gonder[K.anahtar(a)],d=a.ix;if(!g)return;const koy=(k,v)=>{try{if(localStorage.getItem(kisi(k))===null)store.set(k,v)}catch{}},t='kb:'+BOOK.id+':ix:'+d._id;   // başka cihazdan gelen kayıt: gönderilmiş cevaplar yerine yazılır
  if(d.type==='gazete')koy(t,JSON.stringify(Object.fromEntries(d.alanlar.map((x,i)=>[x[0],(g.c[i]||{}).y||'']))));else if(d.sorular)d.sorular.forEach((_,i)=>koy(t+':'+i,(g.c[i]||{}).y||''))};
 K.donut=(a,i)=>{const id=K.ogrenci(),R=id&&ROL.al(id),d=R&&R.donut[K.anahtar(a)];if(!d||ROL.durum(R,K.anahtar(a))==='bekliyor')return null;const o=d.ol[i];if(o==null&&!d.not)return null;return el_('div','t-donut'+(o===false||d.tekrar&&o!==true?' eksik':''),'<b>👩‍🏫 Öğretmenin:</b> '+(o==null?'':o?'✔ Yeterli. ':'✎ Geliştir. ')+esc(d.not))};
 K.gonderEkran=a=>{const S=ekran('t-son t-gonder',[]);S.sonuc=true;S.goster=()=>{const id=K.ogrenci(),k=K.anahtar(a),R=ROL.al(id);if(!R)return;const C=cevaplar(a),dolu=C.filter(c=>c.y.trim()).length,g=R.gonder[k],dr=ROL.durum(R,k),d=dr!=='bekliyor'&&R.donut[k],[ad]=ROL.DURUM[dr];
   S.el.innerHTML='<div class="t-kupa">'+({bos:'📨',bekliyor:'⏳',tekrar:'✎',tamam:'✅'})[dr]+'</div><h2>'+({bos:'Öğretmenine gönder',bekliyor:'Gönderildi',tekrar:'Öğretmenin geliştirmeni istiyor',tamam:'Öğretmenin baktı'})[dr]+'</h2><p>'+dolu+' / '+C.length+' soru cevaplı'+(g?' · '+g.no+'. gönderim · '+ad:'')+'</p>';
   if(d){if(d.not)S.el.appendChild(el_('div','t-donut'+(d.tekrar?' eksik':''),'<b>👩‍🏫 Öğretmenin:</b> '+esc(d.not)));if(!d.okundu)ROL.degistir(id,R=>{R.donut[k].okundu=true})}
   const ayni=g&&JSON.stringify(g.c)===JSON.stringify(C),b=dugme('t-buyuk',g?'📨 Yeniden gönder':'📨 Gönder',()=>{const t=Date.now();const y=ROL.degistir(id,R=>{R.gonder[k]={c:C,t,no:(R.gonder[k]?R.gonder[k].no:0)+1}});if(!y)return;konfeti(S.el,40);sfx('ok');S.goster();S.degisti()});b.disabled=!dolu||ayni;S.el.appendChild(b);
   S.el.appendChild(el_('p','kucuk',!dolu?'Önce en az bir soruyu cevapla.':ayni?'Cevabını değiştirirsen yeniden gönderebilirsin.':'Öğretmenin bu cihazı kullanmıyorsa giriş sayfandaki Görevlerim bölümünden dosyayı ilet.'));S.bitti=!!g};
  return S};
 /* ── başlangıç ── */
 K.basla=()=>{const a=A(),b=$('rolBtn'),R=K.ogrenci()&&ROL.al(K.ogrenci());b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/></svg><span>'+esc(R?R.ad:a?{ogretmen:'Öğretmen',veli:'Veli'}[a.rol]:'Giriş')+'</span>';b.hidden=!a;b.title='Sayfana dön';$('evBtn').onclick=()=>{ROL.gir(null);location.href='../index.html#giris'};b.onclick=()=>location.href='../index.html';
  $('turBtn').onclick=K.tur;if(R)ROL.degistir(R.id,R=>{R.son={u:U(),p:page}});
  if(store.get('kb:tur')!=='1'&&!modal)K.tur()};
 return K;
})();
/* öğrenci rolünde cevaplar kişiye özel saklanır: aynı cihazı kullanan öğrenciler birbirinin yazdığını görmez */
const kisi=k=>{const id=/^kb:unite-|^kb:tur$/.test(k)&&KR.ogrenci();return id?'o:'+id+':'+k:k};
