/* Coğrafya keşif araçları. Her tür tek bir öge döndürür; tablet.js bunu bir ekrana koyar (sığdırma, ses, sayfalama orada). */
window.EK_IXB=(()=>{
const NS='http://www.w3.org/2000/svg';
const btn=(c,h,f)=>dugme(c,h,f);
const px=(lon,lat)=>[(lon+180)*2,(84-lat)*2];
const haritaIc=(vb,ic)=>'<svg xmlns="'+NS+'" viewBox="'+vb+'" role="img" aria-label="Harita"><rect x="0" y="0" width="720" height="290" class="deniz"/><path class="kara" d="'+HARITA.kara+'"/><path class="tr" d="'+HARITA.tr+'"/><g class="ust">'+(ic||'')+'</g></svg><small class="k-kay">Harita: Natural Earth (kamu malı)</small>';
const haritaSvg=(vb,ic)=>el_('div','k-harita',haritaIc(vb,ic));
const sutun=(...x)=>{const e=el_('div','t-sutun');e.append(...x);return e};
const yan=(...x)=>{const e=el_('div','ix-body k-yan');e.append(...x);return e};
const sigsin=r=>r.dispatchEvent(new Event('sig'));
const yonerge=t=>{const e=el_('p','k-yon','<span>'+esc(t)+'</span>');e.prepend(spkBtn(t,'t-ses kucuk'));return e};
const kutuYuzde=(k,[x,y])=>[(x-k[0])/(k[2]-k[0])*100,(y-k[1])/(k[3]-k[1])*100];

/* ── beş küre: keşfet + olay zinciri ── */
function kure(d){
 let r,olay=null,adim=0;
 const sek=el_('div','k-turler'),yon=el_('p','k-yon');yon.setAttribute('aria-live','polite');
 const f=cropImg(d.page,d.kutu);f.classList.add('k-foto');
 const W=d.kutu[2]-d.kutu[0],H=d.kutu[3]-d.kutu[1],oran=(H*ASP[d.page-1][1])/(W*ASP[d.page-1][0]);
 f.insertAdjacentHTML('beforeend','<svg class="k-ok" viewBox="0 0 100 '+(100*oran)+'"><defs><marker id="kok" markerWidth="4" markerHeight="4" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#e08730"/></marker></defs><g></g></svg>');
 const merkez=k=>{const [x,y]=kutuYuzde(d.kutu,d.kureler[k].yer);return[x,y*oran]};
 const kb=d.kureler.map((k,i)=>{const b=btn('k-kure','',()=>dokun(i));const [x,y]=kutuYuzde(d.kutu,k.yer);b.style.cssText='left:'+x+'%;top:'+y+'%;width:'+k.r*2/W*100+'%';b.setAttribute('aria-label',k.ad);f.appendChild(b);return b});
 const alt=el_('ol','k-zincir'),bilgi=el_('div','ix-model');bilgi.hidden=true;r=yan(kutu(f,kesitOran(d.page,d.kutu)),sutun(sek,yon,alt,bilgi));
 const oklar=()=>{f.querySelector('.k-ok g').innerHTML=olay==null?'':d.olaylar[olay].adimlar.slice(1,adim).map((a,i)=>{const p=merkez(d.olaylar[olay].adimlar[i][1]),q=merkez(a[1]);return p+''===q+''?'':'<path d="M'+p+'Q'+[(p[0]+q[0])/2,Math.min(p[1],q[1])-6]+' '+q+'" marker-end="url(#kok)"/>'}).join('')};
 function ciz(){[...sek.children].forEach((b,i)=>{b.classList.toggle('on',(olay==null?0:olay+1)===i)});alt.innerHTML='';bilgi.hidden=true;kb.forEach(b=>b.classList.remove('var','yok'));
  if(olay==null)yon.replaceChildren(...yonerge(d.yon).childNodes);
  else{const A=d.olaylar[olay].adimlar;A.slice(0,adim).forEach(a=>{alt.insertAdjacentHTML('beforeend','<li>'+esc(a[0])+' <b>'+esc(d.kureler[a[1]].ad)+'</b></li>');kb[a[1]].classList.add('var')});
   if(adim<A.length)yon.innerHTML='<b>'+(adim+1)+'. adım:</b> '+esc(A[adim][0])+' <b>Bu hangi kürede olur?</b>',yon.prepend(spkBtn(A[adim][0],'t-ses kucuk')),konus(A[adim][0]);
   else{yon.textContent='Zincir tamamlandı.';bilgi.hidden=false;bilgi.innerHTML='<b>Ne gördün?</b><p>'+esc(d.olaylar[olay].sonuc)+'</p>'}}
  oklar();sigsin(r)}
 function dokun(i){kb.forEach(b=>b.classList.remove('yok'));
  if(olay==null){kb.forEach((b,k)=>b.classList.toggle('var',k===i));bilgi.hidden=false;bilgi.innerHTML='<b>'+esc(d.kureler[i].ad)+'</b><p>'+esc(d.kureler[i].acik)+'</p>';sfx('pop');sigsin(r);return}
  const A=d.olaylar[olay].adimlar;if(adim>=A.length)return;
  if(A[adim][1]===i){adim++;sfx(adim===A.length?'ok':'good');ciz();if(adim===A.length)konfeti(r,24)}else{kb[i].classList.add('yok');sfx('wrong');yon.innerHTML='<b>'+(adim+1)+'. adım:</b> '+esc(A[adim][0])+' <b class="k-hata">'+esc(d.kureler[i].ad)+' değil. İpucu: '+esc(d.kureler[A[adim][1]].ipucu)+'</b>'}}
 const ac=o=>{olay=o;adim=0;ciz()};
 sek.append(btn('k-tur','Küreleri tanı',()=>ac(null)),...d.olaylar.map((o,i)=>btn('k-tur',esc(o.ad),()=>ac(i))));ciz();
 return r;
}

/* ── ölçek kaydırıcısı ── */
function olcek(d){
 let v=0;
 const ust=el_('div','k-olcek');const s=el_('input');s.type='range';s.min=0;s.max=d.olcekler.length-1;s.value=0;s.setAttribute('aria-label','Ölçek');
 const et=el_('div','k-etk');d.olcekler.forEach((o,i)=>et.appendChild(btn('',esc(o.ad),()=>{s.value=i;ciz()})));ust.append(s,et);
 const g=el_('div','k-olgor'),yazi=el_('div','ix-model');const yerel=cropImg(d.page,d.kutu);const [bx,by]=px(33.96,41.95);
 const m=haritaSvg('0 0 720 290','<circle cx="'+bx+'" cy="'+by+'" class="hedef"/>');const yk=kutu(yerel,kesitOran(d.page,d.kutu)),mk=kutu(m,2.48);g.append(yk,mk);const r=yan(g,sutun(yonerge(d.yon),ust,yazi)),svg=m.querySelector('svg');
 function ciz(){v=+s.value;const o=d.olcekler[v];[...et.children].forEach((b,i)=>b.classList.toggle('on',i===v));s.setAttribute('aria-valuetext',o.ad);yk.hidden=v!==0;mk.hidden=v===0;
  if(o.vb){svg.setAttribute('viewBox',o.vb);const c=svg.querySelector('.hedef'),w=+o.vb.split(' ')[2];c.setAttribute('r',w/70);c.style.strokeWidth=w/250;svg.style.setProperty('--ince',w/900)}
  yazi.innerHTML='<b>'+esc(o.ad)+' ölçek</b><p>'+esc(o.acik)+'</p>';sigsin(r)}
 s.oninput=ciz;ciz();return r;
}

/* ── önce tahmin et, sonra veriyi gör ── */
function tahmin(d){
 let acik=false;
 const g=el_('div','k-cubuklar');const s=el_('input','k-kay2');s.type='range';s.min=0;s.max=d.max;s.step=10;s.value=0;s.setAttribute('aria-label','Tahminin (mm)');
 const cub=(ad,cls)=>{const c=el_('div','k-cub '+cls,'<b></b><i></i><span>'+esc(ad)+'</span>');g.appendChild(c);return v=>{c.hidden=v==null;if(v!=null){c.querySelector('i').style.height=v/d.max*11+'em';c.querySelector('b').textContent=String(v).replace('.',',')+' mm'}}};
 cub(d.bilinen.ad,'mavi')(d.bilinen.v);const t=cub('Senin tahminin','gri'),ge=cub(d.gercek.ad,'kir'),yl=cub(d.ek.ad,'koyu');
 const son=el_('div','ix-model');const b=btn('t-buyuk','Gerçek değeri göster',()=>{acik=true;sfx('reveal');ciz()});const bw=el_('div','k-orta');bw.appendChild(b);const r=yan(g,sutun(yonerge(d.yon),s,bw,son));
 function ciz(){const v=+s.value;t(v);ge(acik?d.gercek.v:null);yl(acik?d.ek.v:null);s.disabled=acik;b.hidden=acik;son.hidden=!acik;
  const f=v-d.gercek.v;son.innerHTML='<b>'+(Math.abs(f)<=60?'Çok yaklaştın!':f<0?'Yağış, tahmininden fazlaydı.':'Yağış, tahmininden azdı.')+'</b><p>'+esc(d.acik)+'</p>';sigsin(r)}
 s.oninput=ciz;ciz();return r;
}

/* ── sel modeli (basitleştirilmiş; gerçek hidroloji hesabı değildir) ── */
const SEL={
 hesap(a){   // a: yagis mm · yatak 0-5 · kopru, depo, yer 0/1 (1 = önlem alındı)
  const kap=(.335+a.yatak*.153)*(a.kopru?1:.75)*(a.depo?1:.7),oran=a.yagis/420.6/kap,w=40+a.yatak*32,set=230-w/20;
  const su=oran<=1?300-(300-set)*oran:set-Math.min(65,22*(oran-1));
  const ev=(a.yer?[95,70,45,20,705,730,755,780]:[160,200,240,280,520,560,600,640]).map(x=>({x,y:SEL.zemin(x)}));
  return{oran,w,set,su,tasti:oran>1,ev:ev.map(e=>({...e,su:e.y>su})),harcama:a.yatak+(a.kopru?2:0)+(a.depo?1:0)+(a.yer?6:0)}},
 zemin:x=>x<150?205-(150-x)*.967:x>650?205-(x-650)*.967:230-Math.abs(x-400)*.1};
function sel(d){
 const ILK={yagis:30,yatak:0,kopru:0,depo:0,yer:0};let r,a={...ILK},tamam=[0,0,0,0],yol=null;
 const cv=el_('div','k-sel'),son=el_('p','k-sonuc');son.setAttribute('aria-live','polite');
 const ay=el_('div','k-ayar');
 const kay=(k,ad,mx,adim,yaz)=>{const l=el_('label','','<span>'+esc(ad)+' <b></b></span>'),i=el_('input');i.type='range';i.min=0;i.max=mx;i.step=adim;i.oninput=()=>{a[k]=+i.value;ciz()};l.appendChild(i);ay.appendChild(l);return()=>{i.value=a[k];l.querySelector('b').textContent=yaz(a[k])}};
 const sec=(k,ad,o)=>{const l=el_('div','k-secim','<span>'+esc(ad)+'</span>');const bs=o.map((t,i)=>{const b=btn('ix-opt',esc(t),()=>{a[k]=i;sfx('pop');ciz()});l.appendChild(b);return b});ay.appendChild(l);return()=>bs.forEach((b,i)=>{b.classList.toggle('on',a[k]===i);b.setAttribute('aria-pressed',a[k]===i)})};
 const gun=[kay('yagis','Üç günlük yağış',450,10,v=>v+' mm'+(v===30?' (normal ağustos)':v===420?' (Ağustos 2021)':'')),kay('yatak','Çay yatağını genişlet',5,1,v=>v?v+' puan':'dar (0 puan)'),
  sec('kopru','Köprü',['Alçak','Yükselt (2 puan)']),sec('depo','Tomruk deposu',['Çay kenarında','Uzağa taşı (1 puan)']),sec('yer','Yerleşme',['Vadi tabanında','Yamaca taşı (6 puan)'])];
 const go_=el_('ol','k-gorev');r=yan(sutun(kutu(cv,800/360),son,el_('p','ix-note','Bu, neden-sonuç ilişkisini göstermek için basitleştirilmiş bir modeldir; gerçek bir sel hesabı değildir. Puanlar oyun içindir.')),sutun(yonerge(d.yon),ay,go_));
 const G=['Yağışı normal ağustos düzeyine (30 mm) getir ve çayı izle.','Hiç önlem almadan yağışı 2021’deki düzeye (420 mm) çıkar.','420 mm yağışta, '+d.butce+' puanı aşmadan hiçbir evi su basmasın.','Aynı sonuca bambaşka bir yolla ulaş (yerleşmeyi taşıyarak ya da taşımadan).'];
 function ciz(){const h=SEL.hesap(a),n=h.ev.filter(e=>e.su).length,z=SEL.zemin,L=400-h.w/2,R=400+h.w/2,kp=h.set-(a.kopru?40:4);
  if(a.yagis===30&&!h.harcama)tamam[0]=1;if(a.yagis>=420&&!h.harcama)tamam[1]=1;
  if(a.yagis>=420&&h.harcama<=d.butce&&!n){if(yol!=null&&yol!==a.yer)tamam[3]=1;if(!tamam[2]){sfx('ok');konfeti(r,40)}tamam[2]=1;if(yol==null)yol=a.yer}
  let s='<svg viewBox="0 0 800 360" role="img" aria-label="Vadi kesiti: '+(h.tasti?'çay taştı, '+n+' ev etkilendi':'çay yatağında akıyor')+'"><rect width="800" height="360" fill="'+(a.yagis>200?'#b9c7cf':'#dfebf1')+'"/>';
  for(let i=0;i<a.yagis/6;i++){const x=(i*137)%800,y=(i*71)%170;s+='<path d="M'+x+' '+y+'l-4 14" stroke="#6b93a6" stroke-width="2"/>'}
  s+='<rect x="0" y="'+h.su+'" width="800" height="'+(360-h.su)+'" fill="#1d9fad"/><path d="M0 60L150 205L'+L+' '+z(L)+'L'+(L+6)+' 300L'+(R-6)+' 300L'+R+' '+z(R)+'L650 205L800 60V360H0Z" fill="#7a9a4a"/><path d="M'+(L+6)+' 300H'+(R-6)+'" stroke="#5a3b00" stroke-width="4"/>';
  s+='<rect x="'+(L-22)+'" y="'+(kp-7)+'" width="'+(h.w+44)+'" height="7" fill="#60718d"/><path d="M'+(L-14)+' '+kp+'V'+z(L-14)+'M'+(R+14)+' '+kp+'V'+z(R+14)+'" stroke="#60718d" stroke-width="6"/>';
  if(!a.depo)[0,1,2].forEach(i=>s+='<rect x="'+(L-52+i*3)+'" y="'+(z(L-40)-7-i*7)+'" width="32" height="6" rx="3" fill="#8a5a2b"/>');
  h.ev.forEach(e=>s+='<g><rect x="'+(e.x-12)+'" y="'+(e.y-20)+'" width="24" height="22" fill="'+(e.su?'#d2232a':'#fdf4ed')+'" stroke="#231f20"/><path d="M'+(e.x-16)+' '+(e.y-20)+'L'+e.x+' '+(e.y-34)+'L'+(e.x+16)+' '+(e.y-20)+'Z" fill="'+(e.su?'#9b1230':'#e08730')+'" stroke="#231f20"/></g>');
  const ya=h.su<205?250+(205-h.su)/.967:(230-h.su)*10;if(h.tasti)s+='<rect x="'+(400-ya)+'" y="'+h.su+'" width="'+2*ya+'" height="'+Math.max(0,h.set-h.su)+'" fill="#1d9fad" opacity=".35"/>';
  cv.innerHTML=s+'</svg>';gun.forEach(f=>f());
  const N=[];if(!a.yatak)N.push('yatak dar');if(!a.kopru)N.push('köprü alçak');if(!a.depo)N.push('tomruklar suyu tıkıyor');if(!a.yer)N.push('evler vadi tabanında');
  son.className='k-sonuc '+(n?'kotu':'iyi');son.innerHTML='<b>'+(n?'Çay taştı: 8 evden '+n+' tanesini su bastı.':h.tasti?'Çay taştı ama evlere ulaşmadı.':'Çay yatağında akıyor.')+'</b> '+(n&&N.length?'Etkiyi artıranlar: '+N.join(', ')+'. ':'')+'<span class="'+(h.harcama>d.butce?'k-hata':'')+'">Harcanan: '+h.harcama+' / '+d.butce+' puan'+(h.harcama>d.butce?' (bütçe aşıldı)':'')+'</span>';
  go_.innerHTML=G.map((g,i)=>'<li class="'+(tamam[i]?'ok':'')+'">'+(tamam[i]?'✔ ':'')+esc(g)+'</li>').join('')+(tamam.every(x=>x)?'<li class="son">'+esc(d.sonuc)+'</li>':'');sigsin(r)}
 ciz();return r;
}

/* ── zaman şeridi + harita ── */
function zaman(d){
 const r=el_('div','ix-body k-dikey'),A=-300,B=2000,X=y=>(y-A)/(B-A)*100,yl=y=>y<0?'MÖ '+-y:String(y);let k=0;r.appendChild(yonerge(d.yon));
 const ser=el_('div','k-serit'),ks=el_('div','k-kisiler');
 d.caglar.forEach((c,i)=>{const e=el_('div','k-cag c'+i,'<span>'+esc(c.ad)+'</span>'),x=X(Math.max(A,c.bas));e.style.left=x+'%';e.style.width=X(Math.min(B,c.son))-x+'%';ser.appendChild(e)});
 const cb=d.kisiler.map((p,i)=>{const e=el_('i','k-omur');e.style.left=X(p.d)+'%';e.style.width=X(p.o)-X(p.d)+'%';e.style.top=42+(i%4)*13+'%';e.onclick=()=>sec(i);ser.appendChild(e);const b=btn('ix-opt',esc(p.ad),()=>sec(i));ks.appendChild(b);return[e,b]});
 const alt=el_('div','k-iki'),kart=el_('div','ix-model'),m=haritaSvg('100 30 400 130','<path class="cizgi"/>'+d.kisiler.map(p=>{const [x,y]=px(...p.yer);return '<circle cx="'+x+'" cy="'+y+'" r="2.6" class="kisi"/>'}).join(''));const ci=[...m.querySelectorAll('.kisi')];ci.forEach((c,i)=>c.onclick=()=>sec(i));
 alt.append(kart,kutu(m,400/130));r.append(ser,ks,alt);
 function sec(i){k=i;const p=d.kisiler[i],c=d.caglar.findIndex(c=>p.d+40>=c.bas&&p.d+40<c.son)/* olgunluk çağına göre: Humboldt Yakın Çağ */,es=d.kisiler.filter((q,j)=>j!==i&&q.d<p.o&&q.o>p.d).map(q=>q.ad);
  cb.forEach(([e,b],j)=>{e.classList.toggle('on',j===i);b.classList.toggle('on',j===i)});ci.forEach((q,j)=>q.classList.toggle('on',j===i));m.querySelector('.ust').appendChild(ci[i]);
  kart.innerHTML='<b>'+esc(p.ad)+'</b> <span>('+yl(p.d)+' – '+yl(p.o)+')</span><p>'+esc(d.caglar[c].ad)+' · '+esc(p.yerad)+'</p><p>'+esc(p.eser)+'</p>'+(es.length?'<p>Aynı dönemde yaşayanlar: '+es.map(esc).join(', ')+'</p>':'');sigsin(r)}
 sec(0);return r;
}

/* ── coğrafyacının gözlükleri: tek manzara, her alt dal kendi gördüğünü canlandırır ── */
// manzara: tema/gorsel/manzara.jpg (GPT ile çizildi) + gri kopyası; ALAN: gözlüğün renkli bıraktığı bölgeler (800x450)
const ALAN={gok:'M0 0H800V200H560L500 165L450 150L375 125L300 88L285 86L262 100L178 52L110 100L50 92L0 112Z',dag:'M0 112L50 92L100 98L178 54L262 100L288 86L375 125L450 150L415 175L300 172L250 165L215 190L200 165L140 150L0 145Z',
 deniz:'M560 202H800V415Q700 410 608 395L585 340L570 305L600 290L560 268L562 245L600 240Z',ova:'M0 210L200 200L250 230L300 270L400 285L570 300L592 370H0Z',orman:'M0 145L140 150L205 190L190 215L190 245L0 270Z',tarla:'M145 302H330L362 366H110Z',
 hayvan:'M156 236H200V280H156ZM324 28H388V82H324ZM694 320H732V338H694ZM660 336H700V352H660ZM726 334H764V350H726Z',koy:'M246 166H284V192H246ZM280 188H320V214H280ZM326 172H362V196H326ZM308 210H350V240H308Z',kent:'M410 145H510V232H410ZM426 222H524V264H426Z',okul:'M358 220H426V258H358ZM352 194H396V226H352Z',
 park:'M360 288H490V360H360Z',kultur:'M504 154H552V234H504ZM406 256H484V290H406ZM68 248H160V318H68Z',devlet:'M200 226H274V302H200Z',fabrika:'M498 276H572V364H498Z',liman:'M562 180H762V260H562Z',toprak:'M0 366H592L600 401H0Z',kaya:'M0 400H604L612 450H0Z'};
const NEHIR='M225 120Q205 180 238 208T330 270T480 288T620 288';
const MANZARA=(()=>{
 const C=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>',kisi=(x,y,c)=>'<g stroke="#fff" stroke-width="1.2">'+C(x,y-9,3.4,c)+'<path d="M'+(x-4)+' '+y+'q0-6 4-6t4 6Z" fill="'+c+'"/></g>';
 return'<image href="../_ortak/gorsel/manzara-gri.jpg" width="800" height="450"/><image class="renkli" href="../_ortak/gorsel/manzara.jpg" width="800" height="450"/><g class="bin">'+[
  '<path d="M250 112l32 40M118 112l-36 32" class="ok"/><path d="M0 407Q120 400 250 411T604 418M0 428Q150 420 300 433T608 440" class="cz beyaz"/>',
  '<path d="M770 190Q560 180 430 120T330 62" class="ok kalin"/><path d="M760 150Q580 140 470 90T380 40" class="ok kalin"/>'+[...Array(14)].map((_,i)=>'<path d="M'+(196+i*6)+' '+(i%2?78:90)+'l-5 15" class="yag"/>').join('')+'<text x="188" y="42">4 °C</text><text x="598" y="180">18 °C</text>',
  '<path d="M222 135Q205 180 238 208T330 270" class="ok"/><path d="M345 275L402 284" class="ok"/><path d="M490 290L590 287" class="ok"/><path d="M620 300q12-9 24 0t24 0t24 0t24 0M640 283q12-9 24 0t24 0t24 0" class="cz beyaz"/><path d="M620 378H770" class="ok beyaz"/><path d="M30 414H560" class="su"/>',
  '<path d="M0 146L140 151M0 207L190 201" class="cz beyaz" stroke-dasharray="7 5"/><text x="30" y="137">çayır</text><text x="24" y="182">iğne yapraklı</text><text x="24" y="238">geniş yapraklı</text>',
  '<path d="M0 368H592M0 377H594M0 401H600" class="cz beyaz"/><path d="M340 340V366" class="ok"/>',
  [[265,196],[300,217],[344,199],[329,242]].map(a=>kisi(a[0],a[1],'#1d4a9c')).join('')+[...Array(42)].map((_,i)=>kisi(420+(i%9)*11+(i%2)*4,190+Math.floor(i/9)*16,'#1d4a9c')).join('')+'<path d="M362 178Q388 158 414 172" class="ok kalin"/>',
  '<ellipse cx="460" cy="202" rx="58" ry="66" class="hal"/>'+[[265,179],[300,201],[344,184],[329,225]].map(a=>'<circle cx="'+a[0]+'" cy="'+a[1]+'" r="21" class="hal"/>').join(''),
  '<path d="M0 112L50 92L100 99L178 54L262 100L288 87L375 125L450 150" class="sinir"/><path d="M625 205Q618 300 650 408" class="sinir"/>',
  '<path d="M468 216L428 236" class="ok"/><path d="M272 196Q300 246 356 240" class="ok"/>'+[[414,356],[424,350],[444,350],[456,356],[402,266],[388,266]].map((a,i)=>kisi(a[0],a[1],i%2?'#9b1230':'#00798a')).join(''),
  [[528,198,42],[444,274,36],[115,284,44]].map(a=>'<circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+a[2]+'" class="hal"/>').join(''),
  '<path d="M345 335L494 330" class="ok kalin"/><path d="M560 286Q590 272 604 246" class="ok kalin"/><path d="M758 236Q778 230 794 214" class="ok kalin"/>'
 ].map((s,i)=>'<g data-b="'+i+'">'+s+'</g>').join('')+'</g>';
})();
function gozluk(d){
 let r;const G=d.gozlukler,yonK=yonerge(d.yon),yon=yonK.lastChild;yon.setAttribute('aria-live','polite');let oyun=false,tak=null,gor=G.map(()=>new Set()),tur=0,dogru=0,yanlis=new Set();
 const mod=el_('div','k-turler'),mb=[btn('k-tur','👓 Gözlükleri dene',()=>basla(false)),btn('k-tur','❓ Hangi gözlük takılı?',()=>basla(true))];mod.append(...mb);
 const f=el_('div','k-foto k-manzara','<svg viewBox="0 0 800 450" role="img"><defs><filter id="kgb"><feGaussianBlur stdDeviation="4"/></filter><mask id="kgm" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g filter="url(#kgb)" fill="#fff">'+Object.entries(ALAN).map(([k,y])=>'<path data-k="'+k+'" d="'+y+'"/>').join('')+'<path data-k="nehir" d="'+NEHIR+'" fill="none" stroke="#fff" stroke-width="26"/></g></mask><marker id="kgo" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill="#d2232a"/></marker></defs>'+MANZARA+'</svg><div class="k-cerceve"><i></i><i></i></div>');
 const svg=f.querySelector('svg'),kat=[...svg.querySelectorAll('[data-k]')],bin=[...svg.querySelectorAll('[data-b]')],cer=f.querySelector('.k-cerceve');
 const say=el_('div','k-gozler'),bilgi=el_('div','ix-model');
 const gb=[];d.gruplar.forEach((ad,k)=>{const s=el_('div','k-gozgrup g'+k,'<h4>'+esc(ad)+'</h4>');G.forEach((z,i)=>{if(z.grup!==k)return;const b=btn('k-goz','<svg viewBox="0 0 34 14" aria-hidden="true"><circle cx="8" cy="7" r="5.500"/><circle cx="26" cy="7" r="5.500"/><path d="M13.500 6q3.500-3 7 0"/></svg><span>'+esc(z.ad)+'</span>',()=>sec(i));gb[i]=b;s.appendChild(b)});say.appendChild(s)});
 r=yan(sutun(yonK,kutu(f,800/450),el_('p','ix-note','Manzara (yapay zekâ çizimi) ve üzerindeki değerler temsilîdir.')),sutun(mod,say,bilgi));
 const goster=i=>{kat.forEach(k=>k.style.display=i!=null&&G[i].gor.includes(k.dataset.k)?'':'none');const re=svg.querySelector('.renkli');i==null?re.removeAttribute('mask'):re.setAttribute('mask','url(#kgm)');bin.forEach((b,k)=>b.classList.toggle('on',k===i));f.querySelectorAll('.k-nokta').forEach(n=>n.remove());svg.setAttribute('aria-label',i==null?'Dağ, orman, akarsu, köy, kent, tarla, liman ve denizden oluşan manzara':oyun?'Bilinmeyen bir gözlükle görünen manzara':G[i].ad+' gözlüğüyle manzara');
  cer.classList.remove('tak');if(i!=null){void cer.offsetWidth;cer.classList.add('tak')}};
 const biten=()=>gor.filter((s,i)=>s.size===G[i].noktalar.length).length;
 function anlat(){const z=G[tak],n=biten();bilgi.hidden=false;bilgi.style.animation='none';bilgi.innerHTML='<b>'+esc(z.ad)+'</b><p>'+esc(z.tanim)+' <b>Sorusu:</b> '+esc(z.soru)+'</p><ol class="k-acik">'+z.noktalar.map((p,j)=>'<li>'+(gor[tak].has(j)?esc(p[2]):'<i>Manzarada '+(j+1)+' numaraya dokun.</i>')+'</li>').join('')+'</ol>';
  gb.forEach((b,i)=>b.classList.toggle('bitti',gor[i].size===G[i].noktalar.length));yon.textContent=n===G.length?'Bütün gözlükleri denedin! '+d.sonuc:'Manzara hep aynı, gördüğün değişiyor. Numaralara dokun, sonra başka bir gözlük tak. ('+n+' / '+G.length+')';sigsin(r)}
 function sec(i){
  if(!oyun){tak=i;sfx('pop');goster(i);gb.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',k===i)});
   G[i].noktalar.forEach((p,j)=>{const b=btn('k-nokta'+(gor[i].has(j)?' gorundu':''),String(j+1),()=>{gor[i].add(j);b.classList.add('gorundu');sfx('pop');anlat();yon.textContent=(j+1)+'. '+p[2]+(biten()===G.length?' '+yon.textContent:'')});b.style.left=p[0]/8+'%';b.style.top=p[1]/4.5+'%';b.setAttribute('aria-label',(j+1)+'. nokta');f.appendChild(b)});anlat();konus(G[i].ad,G[i].soru);return}
  if(tur>=G.length)return;const c=d.sira[tur],z=G[c];
  if(i===c){if(!yanlis.size)dogru++;sfx('ok');tur++;yanlis=new Set();bilgi.hidden=false;bilgi.innerHTML='<b>✔ '+esc(z.ad)+'</b><p>'+esc(z.tanim)+'</p>';soru()}
  else{yanlis.add(i);sfx('wrong');gb[i].classList.add('bad');bilgi.hidden=false;bilgi.innerHTML='<b class="k-hata">'+esc(G[i].ad)+' değil.</b><p>İpucu: bu gözlüğü takan şunu sorar: '+esc(z.soru)+'</p>'}sigsin(r)}
 function soru(){gb.forEach(b=>b.classList.remove('bad'));if(tur<G.length){goster(d.sira[tur]);yon.textContent='Soru '+(tur+1)+' / '+G.length+': Manzarada canlanan yerlere bak. Hangi gözlük takılı?'}
  else{goster(null);yon.textContent='Bitti! '+G.length+' gözlükten '+dogru+' tanesini ilk denemede buldun. '+d.sonuc}}
 function basla(o){oyun=o;tak=null;tur=dogru=0;yanlis=new Set();mb.forEach((b,i)=>{b.classList.toggle('on',!!i===o);b.setAttribute('aria-pressed',!!i===o)});gb.forEach((b,i)=>{b.classList.remove('on','bad');b.classList.toggle('bitti',!o&&gor[i].size===G[i].noktalar.length);b.removeAttribute('aria-pressed')});bilgi.hidden=true;bilgi.style.animation='';
  if(o)soru();else{goster(null);yon.textContent='Bu manzaraya her coğrafyacı başka bir gözle bakar. Bir gözlük tak.'}}
 basla(false);return r;
}
/* ── canlı grafik: sütunlar büyür/küçülür, sıralanır, yüzdeye döner ── */
const say_=(v,o)=>v.toLocaleString('tr-TR',{minimumFractionDigits:o,maximumFractionDigits:o});
function grafikCiz(d,sec){   // sütunları değerden değere yumuşakça taşır; {el, git(durum)}
 const f=el_('div','k-grafik','<svg viewBox="0 0 800 460" role="img"></svg>'),svg=f.firstChild,X0=78,X1=790,Y0=398,Y1=34;let su=null,ist=0;
 const tablo=D=>{const m=d.modlar[D.mod],S=d.seri.map((s,i)=>i).filter(i=>D.acik[i]&&(!m.seriler||m.seriler.includes(i))),top=k=>d.seri.reduce((t,s)=>t+s.v[k],0);
  const v=d.seri.map((s,i)=>s.v.map((x,k)=>!S.includes(i)?0:m.oran==='toplam'?x/top(k)*100:m.oran!=null?x/d.seri[m.oran].v[k]*(m.carpan||1):x)),puan=k=>S.reduce((t,i)=>t+v[i][k],0),yer=d.kat.map((x,k)=>k);if(D.sirala)yer.sort((a,b)=>puan(b)-puan(a));
  return{v,en:m.max,x:d.kat.map((_,k)=>yer.indexOf(k)),g:d.seri.map((_,i)=>S.includes(i)?1:0)}};
 function boya(T,m){const n=d.kat.length,W=(X1-X0)/n,Y=v=>Y0-(Y0-Y1)*v/T.en;let h='';const adim=m.max/5;
  for(let i=0;i<=5;i++){const y=Y0-(Y0-Y1)*i/5;h+='<path d="M'+X0+' '+y+'H'+X1+'" class="iz"/><text x="'+(X0-8)+'" y="'+(y+6)+'" text-anchor="end" class="ek">'+say_(adim*i,0)+'</text>'}
  h+='<text x="6" y="18" class="ek">'+esc(m.birim)+'</text>';const G=T.g.reduce((a,b)=>a+b,0)||1;
  d.kat.forEach((ad,k)=>{const x=X0+W*T.x[k]+W*.1,w=W*.8;let sol=x,alt=0;
   d.seri.forEach((s,i)=>{const v=T.v[i][k],bw=d.yigin?w*.8:w/G*T.g[i],bx=d.yigin?x+w*.1:sol,y=Y(alt+v),yh=Y(alt)-y;sol+=d.yigin?0:bw;if(T.g[i]<.02)return;
    h+='<g data-k="'+k+'" data-s="'+i+'"><rect x="'+(bx+1.5)+'" y="'+y+'" width="'+Math.max(0,bw-3)+'" height="'+Math.max(0,yh)+'" rx="'+(d.yigin?0:4)+'" fill="'+s.renk+'"/>'+(T.g[i]<.9?'':d.yigin?(yh>20?'<text x="'+(bx+bw/2)+'" y="'+(y+yh/2+6)+'" text-anchor="middle" class="ic">'+say_(v,m.on)+'</text>':''):'<text x="'+(bx+bw/2)+'" y="'+(y-6)+'" text-anchor="middle" class="de">'+say_(v,m.on)+'</text>')+'</g>';if(d.yigin)alt+=v});
   h+='<text x="'+(x+w/2)+'" y="'+(Y0+24)+'" text-anchor="middle" class="ka'+(ad===d.vurgu?' vur':'')+'">'+ad.split('-').map((p,j)=>'<tspan x="'+(x+w/2)+'" dy="'+(j?20:0)+'">'+esc(p)+'</tspan>').join('')+'</text>'});
  svg.innerHTML=h}
 svg.addEventListener('click',e=>{const g=e.target.closest('[data-k]');if(g&&sec)sec(+g.dataset.k,+g.dataset.s)});
 function git(D,sifirdan){const H=tablo(D),m=d.modlar[D.mod];if(!su||sifirdan)su={...H,v:H.v.map(a=>a.map(()=>0))};const B=su,t0=performance.now(),no=++ist,ms=matchMedia('(prefers-reduced-motion:reduce)').matches?0:sifirdan?1800:800,ara=(a,b,p)=>a+(b-a)*p;
  svg.setAttribute('aria-label',m.ad+': '+d.kat.map((k,i)=>k+' '+d.seri.map((s,j)=>H.g[j]?s.ad+' '+say_(H.v[j][i],m.on):'').filter(Boolean).join(', ')).join('; '));
  const kare=t=>{if(no!==ist)return;const p=ms?Math.min(1,Math.max(0,(t-t0)/ms)):1,q=1-(1-p)**3;su={v:H.v.map((a,i)=>a.map((x,k)=>ara(B.v[i][k],x,q))),en:ara(B.en,H.en,q),x:H.x.map((x,k)=>ara(B.x[k],x,q)),g:H.g.map((x,i)=>ara(B.g[i],x,q))};boya(su,m);if(p<1)requestAnimationFrame(kare)};if(ms){boya(su,m);requestAnimationFrame(kare)}else kare(0)}
 return{el:f,git};
}
const grafikResim=d=>{const g=grafikCiz(d);g.git({mod:0,acik:d.seri.map(()=>true)},true);return g.el};
function grafik(d){
 const D={mod:0,acik:d.seri.map(()=>true),sirala:false},bil=el_('div','ix-model'),lej=el_('div','k-turler'),mod=el_('div','k-turler');
 const G=grafikCiz(d,(k,i)=>{const m=d.modlar[D.mod];sfx('pop');bil.innerHTML='<b>'+esc(d.kat[k])+'</b><p>'+esc(d.seri[i].ad)+': <b>'+say_(d.seri[i].v[k],d.on)+' '+esc(d.birim)+'</b></p>';sigsin(r)});
 const mb=d.modlar.map((m,i)=>btn('k-tur',esc(m.ad),()=>{D.mod=i;sfx('pop');ciz()})),lb=d.seri.map((s,i)=>{const b=btn('k-tur k-lej','<i style="background:'+s.renk+'"></i>'+esc(s.ad),()=>{if(D.acik[i]&&D.acik.filter(Boolean).length<2)return;D.acik[i]=!D.acik[i];sfx('pop');ciz()});return b});
 const sr=btn('k-tur','⇅ Büyükten küçüğe sırala',()=>{D.sirala=!D.sirala;sfx('pop');ciz()}),oy=btn('t-buyuk','▶ Sütunları yükselt',()=>{sfx('reveal');G.git(D,true)});
 mod.append(...mb,sr);lej.append(...lb);const r=yan(kutu(G.el,800/460),sutun(yonerge(d.yon),oy,mod,lej,bil));
 function ciz(ilk){const m=d.modlar[D.mod];mb.forEach((b,i)=>{b.classList.toggle('on',i===D.mod);b.setAttribute('aria-pressed',i===D.mod)});sr.classList.toggle('on',D.sirala);sr.setAttribute('aria-pressed',D.sirala);lb.forEach((b,i)=>{b.classList.toggle('kapali',!D.acik[i]);b.disabled=!!(m.seriler&&!m.seriler.includes(i));b.setAttribute('aria-pressed',D.acik[i])});if(m.seriler&&!m.seriler.some(i=>D.acik[i]))m.seriler.forEach(i=>{D.acik[i]=true;lb[i].classList.remove('kapali')});bil.innerHTML='<p>'+esc(m.acik)+'</p>';G.git(D,ilk===true);sigsin(r)}
 ciz(true);return r;
}
/* ── kaynak dengesi (temsilî model): tüketim yenilenmeyi aşınca stok azalır ── */
const DENGE=(t,artis)=>{let s=100;const o=[[s,t]];for(let y=1;y<=30;y++){s=Math.max(0,Math.min(100,s+(100-t)*.08));if(artis)t*=1.02;o.push([s,t])}return o};
function denge(d){
 let t=170,artis=false,yil=0,sa=0;const f=el_('div','k-grafik','<svg viewBox="0 0 800 460" role="img" aria-label="Yenilenme, tüketim ve kaynak stoku"></svg>'),svg=f.firstChild,bil=el_('div','ix-model'),s=el_('input','k-kay2'),et=el_('div','k-orta'),oy=btn('t-buyuk','',()=>oyna()),ar=btn('k-tur','📈 Tüketim her yıl %2 artsın',()=>{artis=!artis;ar.classList.toggle('on',artis);ar.setAttribute('aria-pressed',artis);dur()});
 s.type='range';s.min=50;s.max=200;s.step=10;s.value=t;s.setAttribute('aria-label','Yıllık tüketim');s.oninput=()=>{t=+s.value;dur()};
 const r=yan(kutu(f,800/460),sutun(yonerge(d.yon),et,s,ar,oy,bil));
 function dur(){clearInterval(sa);sa=0;yil=0;ciz()}
 function oyna(){if(sa)return dur();yil=0;sfx('reveal');ciz();sa=setInterval(()=>{if(!r.isConnected)return clearInterval(sa);yil++;if(yil>=30){clearInterval(sa);sa=0;const son=DENGE(t,artis)[30][0];sfx(son>=99?'ok':'wrong');if(son>=99)konfeti(r,24)}ciz()},130)}
 function ciz(){const Y=DENGE(t,artis),[st,tk]=Y[yil],B=(x,v,c,ad)=>{const h=Math.min(320,v*1.05);return'<rect x="'+x+'" y="'+(390-h)+'" width="84" height="'+h+'" rx="8" fill="'+c+'"/><text x="'+(x+42)+'" y="'+(380-h)+'" text-anchor="middle" class="de">'+Math.round(v)+'</text><text x="'+(x+42)+'" y="416" text-anchor="middle" class="ka">'+ad+'</text>'},renk=st>60?'#1c7340':st>25?'#e08730':'#c0392b';
  svg.innerHTML=B(14,100,'#1c7340','Yenilenen')+B(116,tk,'#e08730','Tüketilen')+'<rect x="244" y="70" width="120" height="320" rx="16" fill="#fff" stroke="#00596b" stroke-width="6"/><rect x="250" y="'+(384-st*3.08)+'" width="108" height="'+st*3.08+'" rx="10" fill="'+renk+'"/><text x="304" y="56" text-anchor="middle" class="de">%'+Math.round(st)+'</text><text x="304" y="416" text-anchor="middle" class="ka">Kaynak stoku</text>'
   +'<path d="M440 70V390H784" fill="none" stroke="#00596b" stroke-width="3"/>'+[0,50,100].map(v=>'<text x="432" y="'+(396-v*3.1)+'" text-anchor="end" class="ek">%'+v+'</text>').join('')+[0,10,20,30].map(v=>'<text x="'+(440+v*11.2)+'" y="416" text-anchor="middle" class="ek">'+v+'</text>').join('')+'<text x="612" y="444" text-anchor="middle" class="ek">yıl</text><polyline points="'+Y.slice(0,yil+1).map((p,i)=>(440+i*11.2)+','+(390-p[0]*3.1)).join(' ')+'" fill="none" stroke="'+renk+'" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="'+(440+yil*11.2)+'" cy="'+(390-st*3.1)+'" r="9" fill="'+renk+'"/>';
  et.innerHTML='Yıllık tüketim: <b>'+t+'</b> (yenilenen: 100)';oy.textContent=sa?'■ Durdur':'▶ 30 yılı oynat';const bos=Y.findIndex(p=>p[0]<=0);
  bil.innerHTML=yil<30?'<p>'+esc(yil?yil+'. yıl':d.gorev)+'</p>':'<p><b>'+(Y[30][0]>=99?'Stok korundu! ':bos>0?bos+'. yılda kaynak bitti. ':'Stok %'+Math.round(Y[30][0])+' düzeyine indi. ')+'</b>'+esc(Y[30][0]>=99?d.iyi:d.kotu)+'</p>';sigsin(r)}
 ciz();return r;
}
return{grafik,grafikResim,denge,_DENGE:DENGE,gozluk,kure,olcek,tahmin,sel,zaman,haritaIc,_SEL:SEL};
})();
