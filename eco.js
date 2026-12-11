/* Taggram · клиент экономики (подключается сервером автоматически). Всё хранится на сервере: баланс ★/TON, подарки, маркет, крафт, Premium. */
(()=>{
if(window.__eco)return;window.__eco={A,get S(){return S},ON,get tab(){return tab},get openId(){return openId},get E(){return E}};
const Q=s=>document.querySelector(s);
const E={me:null,cat:null,catAt:0,sig:''};
const n0=n=>Number(n||0).toLocaleString('en-US');
const tonS=x=>String(+(+x||0).toFixed(2));
const STAR='<i class="st">★</i>',DIA='<i class="dm">💎</i>';
const money=(cur,p)=>cur==='ton'?DIA+tonS(p):STAR+n0(p);
Object.assign(ERR,{no_stars:'Не хватает звёзд',no_ton:'Не хватает TON',sold:'Уже продано',own:'Это ваш подарок',listed:'Подарок выставлен на маркет — снимите его с продажи',need_premium:'Нужен Premium',bad_price:'Неверная цена',bad_amount:'Неверная сумма или адрес',no_item:'Подарок не найден',need_items:'Выберите минимум 2 подарка',too_early:'Бонус уже получен, зайдите позже',gift_forbidden:'Подарки отправляются через магазин подарков',bad_emoji:'Нужен эмодзи',forbidden:'Нет доступа'});
const bad=e=>toast(ERR[e&&e.error]||(e&&e.net?'Нет связи с сервером':'Что-то пошло не так'));
const api=(p,b)=>onApi(p,b);
const logged=()=>{if(ON.tok&&ON.me)return true;toast('Войдите в аккаунт');return false};
const gname=slug=>{try{return G(slug).n}catch(e){return slug}};
const art=slug=>{try{return artSvg(G(slug),'100%')}catch(e){return''}};

/* ---------- данные ---------- */
async function refresh(){
  if(!ON.tok||!ON.me)return;
  try{
    const r=await api('/eco/me'),sig=JSON.stringify([r.stars,r.ton,r.prem,r.emo,r.pbg&&r.pbg.uid,r.items.map(i=>i.uid+(i.list?i.list.price:'')),r.tx[0]&&r.tx[0].ts]);
    E.me=r;S.stars=r.stars;
    S.gifts=r.items.map(i=>({id:i.uid,g:i.g,from:i.from||'',ts:i.ts,nft:i}));
    if(sig!==E.sig){E.sig=sig;try{save()}catch(e){}if(!Q('#eov')||Q('#eov').hidden){if(!Q('#back.open')&&['profile','wallet'].includes(tab))render()}else ovRender()}
  }catch(e){}
}
async function catalog(force){
  if(E.cat&&!force&&Date.now()-E.catAt<20000)return E.cat;
  const r=await api('/eco/catalog');E.cat=r.gifts;E.catAt=Date.now();return E.cat;
}
setInterval(()=>{if(!document.hidden)refresh()},12000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(()=>{if(ON.es&&!ON.es.__eco){ON.es.__eco=1;ON.es.addEventListener('eco',refresh);refresh()}},1500);

/* ---------- карточка подарка ---------- */
function pat(sy){let P=[];for(let i=0;i<7;i++){const a=i/7*6.283+.3;P.push([100+58*Math.cos(a),104+66*Math.sin(a)])}for(let i=0;i<11;i++){const a=i/11*6.283;P.push([100+90*Math.cos(a),104+100*Math.sin(a)])}
  return`<svg class="np" viewBox="0 0 200 208" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${P.map(p=>`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" font-size="19" text-anchor="middle" dominant-baseline="central" fill="#fff" opacity=".25">${esc(sy.e)}</text>`).join('')}</svg>`}
function card(it,o){o=o||{};
  const c=`--c1:${esc(it.bd.c1)};--c2:${esc(it.bd.c2)}`;
  return`<${o.tag||'div'} class="ec${o.mini?' mini':''}${o.big?' big':''}${o.sel?' sel':''}" style="${c}${o.delay?';animation-delay:'+o.delay+'ms':''}" ${o.attrs||''}>${pat(it.sy)}<div class="ea" style="filter:hue-rotate(${+it.md.hr||0}deg) drop-shadow(0 8px 8px rgba(0,0,0,.35))">${art(it.g)}</div>${o.ck?'<span class="ck">✓</span>':''}<span class="ecr"><span>#${n0(it.num)}</span></span>${o.name?`<span class="ecn">${esc(gname(it.g))}</span>`:''}${o.price?`<span class="ecp">${o.price}</span>`:''}</${o.tag||'div'}>`}
const rows=it=>`<div class="card" style="margin:12px 0;padding:6px 14px"><div class="kv"><b>${esc(it.md.n)}</b><small>Модель · ${it.md.r}%</small></div><div class="kv"><b>${esc(it.bd.n)}</b><small>Фон · ${it.bd.r}%</small></div><div class="kv"><b>${esc(it.sy.e)} ${esc(it.sy.n)}</b><small>Узор · ${it.sy.r}%</small></div><div class="kv"><b>#${n0(it.num)}</b><small>Номер</small></div></div>`;

/* подмена старой NFT-карточки на серверную */
const _nft=nftHTML;nftHTML=function(x,mini){return x&&x.nft&&x.nft.uid?card(x.nft,{mini:mini,tag:'div'}):_nft(x,mini)};
const _gi=giftInfo;giftInfo=function(id){const x=S.gifts.find(y=>y.id===id);if(x&&x.nft&&x.nft.uid)return itemSheet(x.nft,true);return _gi(id)};

/* ---------- сообщение-подарок в чате (как в Telegram) ---------- */
const _mh=msgsHTML;
msgsHTML=function(c){
  const html=_mh(c),t=document.createElement('template');t.innerHTML=html;
  t.content.querySelectorAll('.m.gift[data-mid]').forEach(el=>{
    const m=c.msgs.find(x=>x.id===el.dataset.mid);if(!m||!m.gn||!m.gn.uid)return;
    const n=m.gn,mine=m.f==='me',meta=el.querySelector('i:last-child');
    el.classList.add('tgm');
    el.innerHTML=`<div class="tgc" style="--c1:${esc(n.bd.c1)};--c2:${esc(n.bd.c2)}">${pat(n.sy)}<span class="ecr"><span>подарок</span></span>
      <div class="ea gbox" style="filter:hue-rotate(${+n.md.hr||0}deg) drop-shadow(0 8px 8px rgba(0,0,0,.35))">${art(n.g)}</div>
      <h5>${mine?'Подарок для '+esc(c.name):'Подарок от '+esc(c.name)}</h5><div class="sub">${esc(gname(n.g))} #${n0(n.num)}</div>
      <table><tr><td>Модель</td><td>${esc(n.md.n)}</td></tr><tr><td>Фон</td><td>${esc(n.bd.n)}</td></tr><tr><td>Узор</td><td>${esc(n.sy.n)}</td></tr></table>
      ${m.t?`<p class="note">${esc(m.t)}</p>`:''}<button class="go" data-a="viewgift" data-mid="${esc(m.id)}">Посмотреть</button>${meta?meta.outerHTML:''}</div>`;
  });
  return t.innerHTML;
};
document.addEventListener('click',e=>{const b=e.target.closest('.tgc .ea');if(!b)return;const r=b.getBoundingClientRect();try{nyPuff(r.left+r.width/2,r.top+r.height/2,14,70,['✦','✧','★','❄'],900)}catch(x){}if(navigator.vibrate)try{navigator.vibrate(12)}catch(x){}});

/* ---------- полноэкранный слой (маркет, магазин, крафт) ---------- */
const OV=[];
function ovEl(){let o=Q('#eov');if(!o){o=document.createElement('div');o.id='eov';o.className='eov';o.hidden=true;document.body.appendChild(o)}return o}
function ovPush(v){OV.push(v);ovRender();ovEl().hidden=false;if(v.load)v.load()}
function ovPop(){OV.pop();if(OV.length)ovRender();else ovEl().hidden=true}
function ovClose(){OV.length=0;ovEl().hidden=true}
function ovRender(){const v=OV[OV.length-1];if(!v)return;const o=ovEl(),m=E.me||{stars:0,ton:0};
  const st=o.querySelector('.ebody'),top=st?st.scrollTop:0;
  o.innerHTML=`<div class="eh"><button class="bk" data-a="ovback" aria-label="Назад">${I('back')}</button><div class="tt"><b>${esc(v.title)}</b>${v.sub?`<small>${esc(v.sub)}</small>`:''}</div><button class="bal" data-a="wallet">${STAR} ${n0(m.stars)}<br>${DIA} ${tonS(m.ton)}</button></div>${v.chips?`<div class="ech">${v.chips()}</div>`:''}<div class="ebody">${v.body()}</div>`;
  const nb=o.querySelector('.ebody');if(nb)nb.scrollTop=top}

/* ---------- магазин подарков для получателя («Подарок для …») ---------- */
function target(t){
  if(!t||t==='self')return null;
  if(String(t).startsWith('u:')){const u=S.users.find(x=>x.id===t.slice(2));return u&&u.rid?{rid:u.rid,name:u.name}:null}
  const c=chat(t);return c&&c.rid?{rid:c.rid,name:c.name}:null}
let SH={tab:'all',cat:'all',to:null};
shopSheet=function(){
  if(!logged()){closeSheet();return}
  const t=shopFor;closeSheet();
  if(!t||t==='self'){openMarket();return}
  const to=target(t);if(!to){toast('Подарки можно отправлять только реальным пользователям Taggram');return}
  SH={tab:'all',cat:'all',to:to};
  ovPush({title:'Подарок для '+to.name,body:shopBody,chips:null,load:async()=>{try{await catalog();ovRender()}catch(e){bad(e)}}});
};
function shopBody(){
  const tabs=[['all','Все'],['mine','Мои'],['coll','Коллекционные']];
  let h=`<div class="etabs">${tabs.map(([k,n])=>`<button class="${SH.tab===k?'on':''}" data-a="shoptab" data-k="${k}">${n}</button>`).join('')}</div>`;
  if(!E.cat)return h+'<div class="eempty">Загрузка…</div>';
  if(SH.tab==='all'){
    const list=E.cat.filter(g=>SH.cat==='all'||g.c===SH.cat);
    h+=`<div class="ech" style="padding:0 0 10px">${NYCH.map(([c,e,n])=>`<button class="${SH.cat===c?'on':''}" data-a="shopcat" data-c="${c}">${e} ${n}</button>`).join('')}</div>`;
    h+=`<div class="ecg">${list.map((g,i)=>`<button class="ec plain" data-a="giftbuy" data-id="${esc(g.id)}" style="animation-delay:${Math.min(i,12)*25}ms"><div class="ea">${art(g.id)}</div><span class="ecp">${STAR}${n0(g.p)}</span></button>`).join('')}</div>`;
  }else if(SH.tab==='mine'){
    const mine=(E.me?E.me.items:[]).filter(i=>!i.list);
    h+=mine.length?`<div class="ecg">${mine.map((i,k)=>card(i,{tag:'button',name:1,attrs:`data-a="giftgive" data-uid="${esc(i.uid)}"`,delay:k*25})).join('')}</div>`:'<div class="eempty">У вас пока нет подарков.<br>Купите их здесь или на маркете.</div>';
  }else{
    h+=`<div class="ecg">${E.cat.map((g,i)=>`<button class="ec plain" data-a="collopen" data-id="${esc(g.id)}" style="animation-delay:${Math.min(i,12)*25}ms"><div class="ea">${art(g.id)}</div><span class="ecr mk"><span>маркет</span></span><span class="ecp">${g.m?(g.m.stars?STAR+n0(g.m.stars)+'+':DIA+tonS(g.m.ton)+'+'):'—'}</span></button>`).join('')}</div>`;
  }
  return h;
}

/* ---------- маркет коллекции (как в Telegram) ---------- */
let MK={slug:'',cur:'',model:'',bg:'',pat:'',sort:'price',items:[],total:0,facets:{model:{},bg:{},pat:{}},busy:0};
function openMarket(slug){
  if(!logged())return;
  if(!slug){SH={tab:'coll',cat:'all',to:null};ovPush({title:'NFT-маркет',sub:'Покупка подарков у других',body:shopBody,load:async()=>{try{await catalog(true);ovRender()}catch(e){bad(e)}}});return}
  MK=Object.assign(MK,{slug,cur:'',model:'',bg:'',pat:'',sort:'price',items:[],total:0,busy:1});
  ovPush({title:gname(slug),sub:'…',body:mkBody,chips:mkChips,load:mkLoad});
}
async function mkLoad(){
  MK.busy=1;const qs=new URLSearchParams({slug:MK.slug,cur:MK.cur,model:MK.model,bg:MK.bg,pat:MK.pat,sort:MK.sort});
  try{const r=await api('/eco/market?'+qs);MK.items=r.items;MK.total=r.total;if(!MK.model&&!MK.bg&&!MK.pat)MK.facets=r.facets;}catch(e){bad(e)}
  MK.busy=0;const v=OV[OV.length-1];if(v&&v.mk){v.sub=MK.total+' '+plural(MK.total)}ovRender()}
const plural=n=>{const a=n%10,b=n%100;return b>10&&b<20?'предложений':a===1?'предложение':a>1&&a<5?'предложения':'предложений'};
function mkChips(){const v=OV[OV.length-1];if(v)v.mk=1;
  const f=(k,n)=>`<button class="${MK[k]?'on':''}" data-a="mkfacet" data-k="${k}">${MK[k]?esc(MK[k]):n} ⇅</button>`;
  return`<button data-a="mksort">${MK.sort==='price'?'⬆ Цена':MK.sort==='new'?'🕒 Новые':'# Номер'}</button><button class="${MK.cur?'on':''}" data-a="mkcur">${MK.cur==='ton'?'💎 Только TON':MK.cur==='stars'?'★ Только звёзды':'★💎 Все'}</button>${f('model','Модель')}${f('bg','Фон')}${f('pat','Узор')}`}
function mkBody(){
  if(MK.busy&&!MK.items.length)return'<div class="eempty">Загрузка…</div>';
  if(!MK.items.length)return'<div class="eempty">Предложений пока нет.<br>Вы можете выставить свой подарок из профиля.</div>';
  return`<div class="ecg">${MK.items.map((i,k)=>card(i,{tag:'button',price:money(i.list.cur,i.list.price),attrs:`data-a="mkitem" data-uid="${esc(i.uid)}"`,delay:Math.min(k,15)*25})).join('')}</div>`}

/* ---------- карточка конкретного подарка ---------- */
let CUR=null;
function itemSheet(it,mine){
  CUR=it;const own=mine||(E.me&&E.me.items.some(x=>x.uid===it.uid)),g=gname(it.g);
  const l=it.list;
  let btns='';
  if(own){
    btns=`<div class="btns" style="margin-top:10px"><button class="btn" style="flex:1" data-a="isend">Отправить</button>${l?`<button class="btn ghost" style="flex:1" data-a="iunlist">Снять с продажи</button>`:`<button class="btn ghost" style="flex:1" data-a="isell">Продать</button>`}</div>
    <div class="btns" style="margin-top:8px"><button class="btn ghost" style="flex:1" data-a="ibg">${E.me&&E.me.pbg&&E.me.pbg.uid===it.uid?'Снять с профиля':'На фон профиля'}</button><button class="btn ghost" style="flex:1" data-a="icraft">Крафт</button></div>`;
  }else if(l)btns=`<button class="btn" style="width:100%;margin-top:12px" data-a="ibuy">Купить за ${money(l.cur,l.price)}</button>`;
  sheet(`<div style="text-align:center">${card(it,{big:1})}<h3 style="margin:12px 0 2px">${esc(g)}</h3><div class="mute">${it.from?'От '+esc(it.from):'Коллекционный подарок'}${l?' · '+(own?'выставлен за ':'цена ')+money(l.cur,l.price):''}</div></div>${rows(it)}${btns}`);
}

/* ---------- кошелёк ---------- */
const EMO=['😎','🔥','⭐','👑','💎','🎄','❄️','🦄','🐍','🎁','🚀','💜','🌈','🍀','👻','🤖','😈','🥶','🎅','🧸'];
views.wallet=function(){
  if(!ON.tok||!ON.me)return`<h1>Кошелёк</h1><div class="empty">Войдите в аккаунт, чтобы пользоваться кошельком.</div>`;
  const m=E.me;if(!m){refresh();return`<h1>Кошелёк</h1><div class="empty">Загрузка…</div>`}
  const prem=m.prem>Date.now(),until=new Date(m.prem).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  const canDaily=Date.now()-(m.dailyAt||0)>20*36e5;
  return`<h1>Кошелёк</h1>
  <div class="wbal"><div>${STAR}<b>${n0(m.stars)}</b><small>Звёзды</small></div><div>${DIA}<b>${tonS(m.ton)}</b><small>TON</small></div></div>
  <div class="wact"><button data-a="wdep"><span>⬇️</span>Пополнить TON</button><button data-a="wconv"><span>🔁</span>TON → ★</button><button data-a="wout"><span>⬆️</span>Вывести</button></div>
  <div class="prem"><h3>✨ Taggram Premium</h3><p>${prem?'Активен до '+until+'. Эмодзи-статус рядом с именем виден всем.':'Эмодзи-статус рядом с именем, значок и фон профиля. '+m.cfg.premiumTon+' TON на 30 дней.'}</p>
    <button class="btn" data-a="wprem">${prem?'Продлить · '+m.cfg.premiumTon+' TON':'Купить · '+m.cfg.premiumTon+' TON'}</button>
    ${prem?`<div class="emo">${EMO.map(e=>`<button class="${m.emo===e?'on':''}" data-a="wemo" data-e="${e}">${e}</button>`).join('')}<button data-a="wemo" data-e="">✕</button></div>`:''}</div>
  <div class="card"><div class="wact" style="margin:0;grid-template-columns:repeat(3,1fr)"><button data-a="market"><span>🛍</span>Маркет</button><button data-a="craft"><span>⚗️</span>Крафт</button><button data-a="wdaily" ${canDaily?'':'style="opacity:.5"'}><span>🎁</span>Бонус +15 ★</button></div>${ON.admin?'<button class="btn ghost" style="width:100%;margin-top:10px" data-a="wadm">Админ: начисления, выводы, база</button>':''}</div>
  <div class="card"><h2 style="margin:0 0 6px">История</h2>${m.tx.length?m.tx.slice(0,25).map(x=>`<div class="tx"><span>${esc(x.t)}<br><small class="mute">${new Date(x.ts).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></span><b class="${x.s>0||x.ton>0?'p':x.s<0||x.ton<0?'m':''}">${x.s?(x.s>0?'+':'')+n0(x.s)+' ★':''}${x.ton?(x.ton>0?'+':'')+tonS(x.ton)+' 💎':''}</b></div>`).join(''):'<div class="empty" style="padding:12px">Пока пусто</div>'}</div>`;
};
const copy=t=>{try{navigator.clipboard.writeText(t);toast('Скопировано')}catch(e){toast(t)}};

/* ---------- крафт ---------- */
let CR={sel:new Set(),busy:0};
const CH={2:40,3:60,4:75,5:85};
function openCraft(pre){
  if(!logged())return;CR={sel:new Set(pre?[pre]:[]),busy:0};
  ovPush({title:'Крафт подарков',sub:'Объедините 2–5 подарков',body:craftBody});
}
function craftBody(){
  const my=(E.me?E.me.items:[]).filter(i=>!i.list),n=CR.sel.size;
  const info=`<div class="card" style="padding:12px 14px;margin-bottom:12px"><b>${n>=2?'Шанс успеха: '+CH[n]+'%':'Выберите минимум 2 подарка'}</b><div class="mute" style="font-size:13px;margin-top:4px">Чем больше подарков, тем выше шанс и выше редкость атрибутов нового подарка. При неудаче сгорает один случайный подарок из выбранных, остальные вернутся.</div></div>`;
  if(CR.busy)return`<div class="eempty"><div class="ecspin" style="font-size:64px">⚗️</div>Крафтим…</div>`;
  return info+(my.length?`<div class="ecpick">${my.map(i=>card(i,{tag:'button',name:1,sel:CR.sel.has(i.uid),ck:CR.sel.has(i.uid),attrs:`data-a="crsel" data-uid="${esc(i.uid)}"`})).join('')}</div><button class="btn more" data-a="crgo" ${n>=2?'':'disabled'}>Скрафтить (${n})</button>`:'<div class="eempty">Нет подарков для крафта.</div>')}

/* ---------- действия ---------- */
Object.assign(A,{
  ovback(){ovPop()},
  wallet(){closeSheet();ovClose();if(openId&&typeof closeChat==='function')closeChat();A.tab({t:'wallet'})},
  topup(){A.wallet()},
  market(){closeSheet();openMarket()},
  cases(){closeSheet();openCraft()},
  craft(){closeSheet();openCraft()},
  mkref(){},mkbuy(){},opencase(){},giftself(){openMarket()},
  shoptab(d){SH.tab=d.k;ovRender()},
  shopcat(d){SH.cat=d.c;ovRender()},
  collopen(d){openMarket(d.id)},
  mkitem(d){const it=MK.items.find(x=>x.uid===d.uid);if(it)itemSheet(it,false)},
  mksort(){MK.sort=MK.sort==='price'?'new':MK.sort==='new'?'num':'price';mkLoad()},
  mkcur(){MK.cur=MK.cur===''?'stars':MK.cur==='stars'?'ton':'';toast(MK.cur==='stars'?'Только предложения за звёзды':MK.cur==='ton'?'Только предложения за TON':'Все предложения');mkLoad()},
  mkfacet(d){
    const k=d.k,f=MK.facets[k]||{},names=Object.keys(f).sort((a,b)=>f[b]-f[a]);
    const t={model:'Модель',bg:'Фон',pat:'Узор'}[k];
    sheet(`<h3>${t}</h3><div class="eclist"><button class="it" data-a="mkset" data-k="${k}" data-v=""><b>Все</b></button>${names.map(n=>`<button class="it" data-a="mkset" data-k="${k}" data-v="${esc(n)}"><b style="flex:1">${esc(n)}</b><span class="mute">${f[n]}</span></button>`).join('')}</div>`)},
  mkset(d){MK[d.k]=d.v;closeSheet();mkLoad()},
  async giftbuy(d){
    if(!SH.to)return;const g=(E.cat||[]).find(x=>x.id===d.id);if(!g)return;
    sheet(`<div style="text-align:center"><div class="ec plain big" style="margin-bottom:10px"><div class="ea" style="top:12%">${art(g.id)}</div></div><h3 style="margin:4px 0">${esc(g.n)}</h3>
      <div class="mute">Модель, фон и узор выпадают случайно — у каждого подарка свой номер.</div>
      <input class="ecoin" id="gtxt" maxlength="120" placeholder="Подпись (необязательно)" autocomplete="off">
      <button class="btn" style="width:100%" data-a="giftgo" data-id="${esc(g.id)}">Отправить ${esc(SH.to.name)} за ${STAR} ${n0(g.p)}</button></div>`)},
  async giftgo(d){
    try{const r=await api('/eco/gift',{to:SH.to.rid,gift:d.id,text:(Q('#gtxt')||{}).value||''});
      closeSheet();ovClose();try{nyFly()}catch(e){}
      await refresh();toast('Подарок отправлен');
      setTimeout(()=>itemSheet(Object.assign({},r.msg.gn,{from:''}),false),350);
    }catch(e){bad(e);if(e.error==='no_stars'){closeSheet();ovClose();A.wallet()}}},
  giftgive(d){
    const it=E.me.items.find(x=>x.uid===d.uid);if(!it||!SH.to)return;
    sheet(`<div style="text-align:center">${card(it,{big:1})}<h3 style="margin:10px 0">${esc(gname(it.g))} #${n0(it.num)}</h3><input class="ecoin" id="gtxt" maxlength="120" placeholder="Подпись (необязательно)" autocomplete="off"><button class="btn" style="width:100%" data-a="givego" data-uid="${esc(it.uid)}">Передать ${esc(SH.to.name)}</button></div>`)},
  async givego(d){try{await api('/eco/send',{item:d.uid,to:SH.to.rid,text:(Q('#gtxt')||{}).value||''});closeSheet();ovClose();await refresh();toast('Вы передали подарок новому владельцу')}catch(e){bad(e)}},
  viewgift(d){
    const c=chat(openId),m=c&&c.msgs.find(x=>x.id===d.mid);if(!m||!m.gn)return;
    const mine=E.me&&E.me.items.some(x=>x.uid===m.gn.uid);
    itemSheet(Object.assign({},m.gn,{from:m.f==='me'?'':c.name}),mine)},
  /* карточка подарка */
  async ibuy(){const it=CUR;if(!it||!it.list)return;
    try{await api('/eco/buy',{item:it.uid});closeSheet();toast('Куплено! Подарок в вашем профиле');try{nyBurst(innerWidth/2,innerHeight*.45)}catch(e){}await refresh();if(OV.length&&MK.slug)mkLoad()}catch(e){bad(e);if(e.error==='no_stars'||e.error==='no_ton'){closeSheet();A.wallet()}}},
  isell(){const it=CUR;sheet(`<h3>Продать на маркете</h3><div class="mute">Комиссия ${Math.round(E.me.cfg.fee*100)}%.</div>
    <div class="btns" style="margin:10px 0"><button class="btn" id="sc1" style="flex:1" data-a="scur" data-c="stars">★ Звёзды</button><button class="btn ghost" id="sc2" style="flex:1" data-a="scur" data-c="ton">💎 TON</button></div>
    <input class="ecoin" id="sprice" inputmode="decimal" placeholder="Цена" autocomplete="off"><button class="btn" style="width:100%" data-a="sgo">Выставить</button>`);window.__sc='stars'},
  scur(d){window.__sc=d.c;Q('#sc1').className='btn'+(d.c==='stars'?'':' ghost');Q('#sc2').className='btn'+(d.c==='ton'?'':' ghost')},
  async sgo(){try{await api('/eco/list',{item:CUR.uid,cur:window.__sc||'stars',price:(Q('#sprice').value||'').replace(',','.')});closeSheet();toast('Выставлено на маркет');await refresh()}catch(e){bad(e)}},
  async iunlist(){try{await api('/eco/unlist',{item:CUR.uid});closeSheet();toast('Снято с продажи');await refresh()}catch(e){bad(e)}},
  async ibg(){const on=E.me.pbg&&E.me.pbg.uid===CUR.uid;try{await api('/eco/profile-bg',{item:on?'':CUR.uid});closeSheet();toast(on?'Фон профиля снят':'Подарок стал фоном профиля');await refresh();if(tab==='profile')render()}catch(e){bad(e)}},
  icraft(){closeSheet();openCraft(CUR.uid)},
  isend(){
    const cs=S.chats.filter(c=>c.rid&&!c.saved);
    sheet(`<h3>Кому отправить?</h3><div class="eclist">${cs.length?cs.map(c=>`<button class="it" data-a="isendto" data-id="${esc(c.id)}">${av(c,40)}<b>${esc(c.name)}</b></button>`).join(''):'<div class="eempty">Нет чатов с реальными пользователями</div>'}</div>`)},
  async isendto(d){const c=chat(d.id);if(!c||!c.rid)return;try{await api('/eco/send',{item:CUR.uid,to:c.rid});closeSheet();toast('Вы передали подарок новому владельцу');await refresh()}catch(e){bad(e)}},
  /* крафт */
  crsel(d){if(CR.sel.has(d.uid))CR.sel.delete(d.uid);else if(CR.sel.size<5)CR.sel.add(d.uid);ovRender()},
  async crgo(){
    if(CR.sel.size<2)return;CR.busy=1;ovRender();
    try{const [r]=await Promise.all([api('/eco/craft',{items:[...CR.sel]}),new Promise(r=>setTimeout(r,1500))]);
      CR={sel:new Set(),busy:0};await refresh();ovRender();
      if(r.win){try{nyBurst(innerWidth/2,innerHeight*.4)}catch(e){}sheet(`<div style="text-align:center"><h3>🎉 Крафт удался!</h3>${card(r.item,{big:1})}<h3 style="margin:10px 0 0">${esc(gname(r.item.g))} #${n0(r.item.num)}</h3>${rows(r.item)}</div>`)}
      else sheet(`<div style="text-align:center"><h3>Не повезло 😢</h3><div class="mute">Шанс был ${Math.round(r.chance*100)}%. Один подарок сгорел, остальные вернулись.</div><button class="btn" style="width:100%;margin-top:14px" data-a="closebg2">Ок</button></div>`)
    }catch(e){CR.busy=0;ovRender();bad(e)}},
  closebg2(){closeSheet()},
  /* кошелёк */
  wdep(){const d=E.me.deposit;
    sheet(`<h3>Пополнить TON</h3>${d.address?`<div class="mute">Отправьте TON на адрес с обязательным комментарием — баланс зачислится автоматически за 1–2 минуты.</div>
    <b style="font-size:13px">Адрес</b><div class="ecocopy"><span style="flex:1">${esc(d.address)}</span><button class="btn" style="padding:6px 12px" data-a="cp" data-t="${esc(d.address)}">Копия</button></div>
    <b style="font-size:13px">Комментарий (обязательно!)</b><div class="ecocopy"><span style="flex:1">${esc(d.comment)}</span><button class="btn" style="padding:6px 12px" data-a="cp" data-t="${esc(d.comment)}">Копия</button></div>
    <a class="btn" style="display:block;text-align:center;margin-top:10px;text-decoration:none" href="ton://transfer/${encodeURIComponent(d.address)}?text=${encodeURIComponent(d.comment)}">Открыть в кошельке</a>
    <p class="note">Без комментария перевод не зачислится автоматически.</p>`:`<div class="mute" style="margin:10px 0">Приём TON ещё не настроен: владелец сервиса должен указать свой кошелёк в переменной TON_ADDRESS на Render.</div>`}`)},
  cp(d){copy(d.t)},
  wconv(){const r=E.me.cfg.starsPerTon;sheet(`<h3>Обмен TON → ★</h3><div class="mute">Курс: 1 TON = ${r} ★ · доступно ${tonS(E.me.ton)} TON</div><input class="ecoin" id="cv" inputmode="decimal" placeholder="Сколько TON обменять" autocomplete="off" oninput="document.getElementById('cvr').textContent=Math.floor((+this.value.replace(',','.')||0)*${r})+' ★'"><div style="text-align:center;font:700 22px var(--font-d)" id="cvr">0 ★</div><button class="btn" style="width:100%;margin-top:10px" data-a="cvgo">Обменять</button>`)},
  async cvgo(){try{await api('/eco/convert',{ton:(Q('#cv').value||'').replace(',','.')});closeSheet();toast('Готово');await refresh();render()}catch(e){bad(e)}},
  wout(){sheet(`<h3>Вывод TON</h3><div class="mute">Заявка обрабатывается вручную администратором. Доступно ${tonS(E.me.ton)} TON, минимум 1 TON.</div><input class="ecoin" id="wa" inputmode="decimal" placeholder="Сумма TON" autocomplete="off"><input class="ecoin" id="wad" placeholder="Ваш TON-адрес" autocomplete="off"><button class="btn" style="width:100%" data-a="wogo">Отправить заявку</button>`)},
  async wogo(){try{await api('/eco/withdraw',{ton:(Q('#wa').value||'').replace(',','.'),address:Q('#wad').value});closeSheet();toast('Заявка отправлена');await refresh();render()}catch(e){bad(e)}},
  async wprem(){const c=E.me.cfg.premiumTon;if(E.me.ton<c){toast('Нужно '+c+' TON');A.wdep();return}
    try{await api('/eco/premium',{});try{nyBurst(innerWidth/2,innerHeight*.4)}catch(e){}toast('Premium активирован ✨');await refresh();render()}catch(e){bad(e)}},
  async wemo(d){try{await api('/eco/emoji',{emoji:d.e});toast(d.e?'Эмодзи-статус установлен':'Эмодзи-статус убран');await refresh();render()}catch(e){bad(e)}},
  async wadm(){
    let w=[];try{w=(await api('/admin/withdraws')).list}catch(e){bad(e);return}
    sheet(`<h3>Админ · деньги</h3><input class="ecoin" id="ga" placeholder="@username" autocomplete="off"><input class="ecoin" id="gs" inputmode="numeric" placeholder="Звёзды (+/−)" autocomplete="off"><input class="ecoin" id="gt" inputmode="decimal" placeholder="TON (+/−)" autocomplete="off"><input class="ecoin" id="gg" placeholder="id подарка (необязательно, напр. m_29)" autocomplete="off">
    <button class="btn" style="width:100%" data-a="wadmgo">Начислить</button>
    <h3 style="margin-top:16px">Заявки на вывод (${w.length})</h3>${w.map(x=>`<div class="ecocopy"><span style="flex:1">@${esc(x.user)} · ${tonS(x.ton)} TON<br>${esc(x.address)}</span><button class="btn" style="padding:6px 12px" data-a="wadmdone" data-id="${esc(x.id)}">Готово</button></div>`).join('')||'<div class="mute">Нет заявок</div>'}
    <button class="btn ghost" style="width:100%;margin-top:14px" data-a="wexport">Скачать базу (db.json)</button>`)},
  async wadmgo(){try{await api('/admin/grant',{user:Q('#ga').value,stars:Q('#gs').value,ton:(Q('#gt').value||'').replace(',','.'),gift:Q('#gg').value.trim()});toast('Начислено')}catch(e){bad(e)}},
  async wadmdone(d){try{await api('/admin/withdraw-done',{id:d.id});toast('Отмечено');A.wadm()}catch(e){bad(e)}},
  async wexport(){try{const r=await fetch(ON.base+'/api/admin/export',{headers:{Authorization:'Bearer '+ON.tok}});const b=await r.blob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='db.json';a.click()}catch(e){toast('Не удалось скачать')}},
  async wdaily(){try{await api('/eco/daily',{});toast('+15 ★');await refresh();render()}catch(e){bad(e)}}
});

/* ---------- навигация: Чаты · Кошелёк · Настройки · Профиль ---------- */
if(!ico.wal)ico.wal='<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h2"/>';
renderNav=function(){
  const u=unreadAll(),rp=S.reports.filter(r=>r.st==='new').length;
  document.title=(u?'('+u+') ':'')+'Taggram';
  const T=[['chats','chat','Чаты',u],['wallet','wal','Кошелёк',0],['settings','gear','Настройки',0],['profile','user','Профиль',0],['admin','shield','Админ',rp]].filter(x=>x[0]!=='admin'||!ON.tok||ON.admin);
  const nv=Q('#nav');nv.style.setProperty('--n',T.length);
  nv.innerHTML=T.map(([k,i,t,b])=>`<button data-a="tab" data-t="${k}" class="${tab===k?'on':''}">${I(i)}${t}${b?`<span class="badge">${b}</span>`:''}</button>`).join('');
};

/* ---------- профиль: эмодзи-статус, фон из подарка, ссылки ---------- */
const _render=render;
render=function(){
  _render.apply(this,arguments);
  if(tab!=='profile'||!E.me)return;
  const sc=Q('#screen'),hero=sc.querySelector('.hero'),m=E.me;
  const nm=sc.querySelector('.hero .name');
  if(nm&&m.prem>Date.now()&&m.emo&&!nm.querySelector('.eemo')){const s=document.createElement('span');s.className='eemo';s.textContent=' '+m.emo;nm.insertBefore(s,nm.firstChild.nextSibling)}
  if(hero&&m.pbg&&!hero.classList.contains('ecohero')){
    const p=m.pbg;hero.classList.add('ecohero');hero.style.background=`radial-gradient(circle at 70% 20%,${p.bd.c1},${p.bd.c2})`;
    hero.insertAdjacentHTML('afterbegin',pat(p.sy)+`<div class="pa" style="filter:hue-rotate(${+p.md.hr||0}deg)">${art(p.g)}</div>`);
  }
  sc.querySelectorAll('[data-a="cases"]').forEach(b=>{b.dataset.a='craft';b.textContent='Крафт'});
  sc.querySelectorAll('[data-a="giftself"]').forEach(b=>b.remove());
};

/* имя собеседника с его эмодзи-статусом Premium */
const _onPeer=onPeer;
onPeer=function(p){const c=_onPeer(p);if(!c)return c;const u=S.users.find(x=>x.rid===p.id);if(u)u.prem=p.prem?1:0;if(p.emo)c.name=p.name+' '+p.emo;return c};

setTimeout(()=>{refresh();if(tab==='wallet'||tab==='profile')render();else renderNav()},800);
})();
