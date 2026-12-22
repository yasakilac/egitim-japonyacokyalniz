/* Roller ve kayıt (sunucu yok): her şey bu cihazın tarayıcısında durur; cihazlar arasında dosyayla taşınır.
   kayıt R = {id, ad, kod, ornek?, acts:{anahtar:{b,ok,n,s:saniye,t}}, yan:{soru:{o:seçilen yanlış,p:'ünite/sayfa',n,duz}}, gun:{'2026-12-21':dk}, gonder:{anahtar:{c:[{q,y}],t,no}}, donut:{anahtar:{not,ol:[bool|null],tekrar,t,okundu}}, yok:{on,son,n}, son:{u,p}} */
const FOLD={ä:'a',ö:'o',ü:'u',ß:'ss',ı:'i',ğ:'g',ş:'s',ç:'c',â:'a',î:'i',û:'u',é:'e',è:'e'};
const fold=s=>s.toLowerCase().replace(/[äöüßığşçâîûéè]/g,c=>FOLD[c]).replace(/\s+/g,' ').trim();
const ROL=(()=>{
 const oku=(s,k,d)=>{try{return JSON.parse(s.getItem(k))||d}catch{return d}},yaz=(s,k,v)=>{try{s.setItem(k,JSON.stringify(v));return true}catch{return false}},LS=()=>localStorage;
 const O={};
 O.anahtar=(u,a)=>u+'/'+a.page+'/'+a.title;
 O.bugun=t=>{const d=t?new Date(t):new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 O.aktif=()=>{try{return JSON.parse(sessionStorage.getItem('rol:aktif'))}catch{return null}};   // rol sekmeye özeldir: her yeni açılışta girişten seçilir
 O.gir=r=>{try{r?sessionStorage.setItem('rol:aktif',JSON.stringify(r)):sessionStorage.removeItem('rol:aktif')}catch{}};
 O.al=id=>oku(LS(),'rol:ogr:'+id,null);
 O.kaydet=R=>yaz(LS(),'rol:ogr:'+R.id,R);
 O.hepsi=on=>{const L=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(on||'rol:ogr:')){const r=oku(LS(),k,null);if(r)L.push(r)}}}catch{}return L.sort((a,b)=>a.ad.localeCompare(b.ad,'tr'))};
 O.sil=id=>{try{Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k==='rol:ogr:'+id||k.startsWith('o:'+id+':')).forEach(k=>localStorage.removeItem(k))}catch{}};
 O.bos=(ad,kod)=>({id:Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>(b%36).toString(36)).join('')+Date.now().toString(36),ad,kod:kod||'',acts:{},yan:{},gun:{},gonder:{},donut:{},yok:{}});
 O.ben=()=>{const a=O.aktif();return a&&a.rol==='ogrenci'?O.al(a.id):null};
 O.degistir=(id,f)=>{const R=O.al(id);if(!R)return null;f(R);O.kaydet(R);return R};   // yazmadan önce yeniden okunur: başka sekmenin yazdığı ezilmez
 O.sinif=()=>oku(LS(),'rol:sinif',null);O.sinifYaz=s=>yaz(LS(),'rol:sinif',s);
 O.durum=(R,k)=>{const g=R.gonder[k],d=R.donut[k];return !g?'bos':!d||g.t>d.t?'bekliyor':d.tekrar?'tekrar':'tamam'};
 O.DURUM={bos:['Gönderilmedi','gri'],bekliyor:['Dönüt bekliyor','sari'],tekrar:['Düzeltme istendi','turuncu'],tamam:['Dönüt verildi','yesil']};
 O.okunmamis=R=>Object.keys(R.donut).filter(k=>R.gonder[k]&&!R.donut[k].okundu&&O.durum(R,k)!=='bekliyor');

 /* ── kitap metninde arama (arama.js ilk aramada yüklenir) ── */
 const duz=s=>s.toLocaleLowerCase('tr').replace(/[öüığşçâîû]/g,c=>FOLD[c]);let ap=null;   // harf sayısı değişmez: bulunan yer asıl metinde de aynı yerdedir
 O.ara=(q,kok)=>{ap=ap||new Promise((ok,bad)=>{const s=document.createElement('script');s.src=kok+'arama.js';s.onload=ok;s.onerror=()=>{ap=null;bad(new Error('arama.js yok'))};document.head.appendChild(s)});
  return ap.then(()=>{const k=duz(q.trim()),L=[];if(k.length<3)return L;for(const u in ARAMA)ARAMA[u].s.forEach((t,i)=>{const d=duz(t);let j=d.indexOf(k),n=0;const ilk=j;while(j>=0){n++;j=d.indexOf(k,j+k.length)}if(n)L.push({u:+u,p:i+1,no:i+1+ARAMA[u].ofs,n,on:t.slice(Math.max(0,ilk-40),ilk),bul:t.slice(ilk,ilk+k.length),son:t.slice(ilk+k.length,ilk+k.length+60)})});return L})};

 /* ── dosya alışverişi ── */
 const S=(x,n)=>typeof x==='string'?x.slice(0,n):'',N=(x,m)=>Number.isFinite(+x)?Math.min(m,Math.max(0,+x)):0,GUN=/^\d{4}-\d\d-\d\d$/;
 const map=(o,f)=>{const r={};if(o&&typeof o==='object')Object.keys(o).slice(0,600).forEach(k=>{if(k==='__proto__')return;const v=f(o[k]&&typeof o[k]==='object'?o[k]:{},k,o[k]);if(v!=null)r[k.slice(0,160)]=v});return r};
 O.temiz=o=>{   // dosya güvenilmez girdidir: yalnız bilinen alanlar, sınırlı boyutta alınır
  if(!o||typeof o!=='object'||!/^[a-z0-9]{4,24}$/.test(o.id)||!S(o.ad,60).trim())return null;const T=4e12;
  return{id:o.id,ad:S(o.ad,60).trim(),no:S(o.no,40),kod:S(o.kod,16),acts:map(o.acts,a=>({b:a.b?1:0,ok:N(a.ok,99),n:N(a.n,99),s:N(a.s,36e3),t:N(a.t,T)})),yan:map(o.yan,y=>({o:S(y.o,200),p:S(y.p,12),n:N(y.n,99),duz:!!y.duz,t:N(y.t,T)})),gun:map(o.gun,(_,k,v)=>GUN.test(k)?N(v,1440):null),
   gonder:map(o.gonder,g=>({c:(Array.isArray(g.c)?g.c:[]).slice(0,20).map(x=>({q:S(x&&x.q,400),y:S(x&&x.y,6000)})),t:N(g.t,T),no:N(g.no,999)})),
   donut:map(o.donut,d=>({not:S(d.not,3000),ol:(Array.isArray(d.ol)?d.ol:[]).slice(0,20).map(x=>x===true?true:x===false?false:null),tekrar:!!d.tekrar,t:N(d.t,T),okundu:!!d.okundu})),
   yok:map({y:o.yok||{}},y=>({on:y.on==null?null:N(y.on,99),son:y.son==null?null:N(y.son,99),n:N(y.n,99)})).y,son:o.son&&{u:N(o.son.u,9),p:N(o.son.p,300)}}};
 O.paket=(R,yon)=>{const o=JSON.parse(JSON.stringify(R));delete o.ornek;
  if(yon==='veli')Object.values(o.gonder).forEach(g=>g.c=[]);   // veli dosyasında cevap metni yer almaz
  return{tur:'cog9-dosya',surum:1,yon,ogr:o}};
 O.indir=(R,yon)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(O.paket(R,yon))],{type:'application/json'}));a.download='cografya9-'+{ogretmen:'ogretmene',ogrenci:'donut',veli:'veli'}[yon]+'-'+R.ad.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9]+/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 O.birlestir=(eski,yeni,yon)=>{   // aynı öğrencinin iki kaydı: her parçada yeni olan kalır
  if(!eski)return yeni;const son=(a,b)=>{Object.keys(b).forEach(k=>{if(!a[k]||b[k].t>a[k].t)a[k]=b[k]})};
  son(eski.donut,yeni.donut);if(yon==='ogrenci')return eski;
  son(eski.acts,yeni.acts);son(eski.yan=eski.yan||{},yeni.yan);son(eski.gonder,yeni.gonder);Object.keys(yeni.gun).forEach(g=>eski.gun[g]=Math.max(eski.gun[g]||0,yeni.gun[g]));if(!yeni.no||yeni.ad!=='Numara '+yeni.no)eski.ad=yeni.ad;eski.no=yeni.no||eski.no;eski.kod=yeni.kod;eski.yok=yeni.yok;eski.son=yeni.son||eski.son;return eski};
 O.ac=metin=>{let p;try{p=JSON.parse(metin)}catch{return{hata:'Bu bir coğrafya kitabı dosyası değil.'}}
  const yon=p&&p.yon,R=p&&p.tur==='cog9-dosya'&&['ogretmen','ogrenci','veli'].includes(yon)?O.temiz(p.ogr):null;if(!R)return{hata:'Bu bir coğrafya kitabı dosyası değil.'};
  if(yon==='veli')return yaz(LS(),'rol:veli:'+R.id,R)?{yon,R}:{hata:'Tarayıcının kayıt alanı dolu ya da kapalı.'};
  const bos=yon==='ogretmen'&&R.no&&!O.al(R.id)&&O.hepsi().find(x=>!x.ornek&&x.no===R.no&&x.kod===R.kod&&!Object.keys({...x.acts,...x.gonder}).length);   // sınıf listesinden açılmış boş kayıt: ad kalır, öğrencinin dosyası yerine geçer
  if(bos&&R.ad==='Numara '+R.no)R.ad=bos.ad;
  const y=O.birlestir(O.al(R.id),R,yon);return O.kaydet(y)?(bos&&O.sil(bos.id),{yon,R:y}):{hata:'Tarayıcının kayıt alanı dolu ya da kapalı.'}};
 return O;
})();
