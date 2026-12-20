
const foxPublicServerOnly=location.origin==="https://miafan.ru";
const foxDesktop = () => matchMedia('(min-width:941px)').matches &&
  !document.documentElement.matches('.fox-phone, .fox-compact');
const foxClubPlans = [
  {id:'BASIC', price:349, discount:0, hero:3, icon:'award', title:'Погружение в мир FOXIE'},
  {id:'PREMIUM', price:500, discount:10, hero:0, icon:'crown', title:'Расширенная коллекция'},
  {id:'VIP', price:750, discount:20, hero:1, icon:'gem', title:'Особые материалы клуба'}
];
const foxClubRows = [
  ['lock','Доступ к закрытому контенту',0],
  ['book','Ранний доступ к главам · в планах',0],
  ['image','Клубные иллюстрации',0],
  ['bookmark','Закрытые истории',0],
  ['layers','Расширенные коллекции',1],
  ['bag','Клубная скидка в магазине',1],
  ['award','Особое оформление личного кабинета',0],
  ['star','Закрытые события · в планах',2]
];
const foxClubTabs = ['Мой клуб','Контент','Коллекции','Бонусы','Магазин','Настройки'];
let foxClubTab = 0, foxClubHero = 'Все', foxClubMonth = 0, foxClubReview = 0;
const foxClubPlan = () => foxClubPlans.find(p => p.id === S.clubTier);
const foxClubDate = value => new Date(value).toLocaleDateString('ru-RU');
const foxClubRecords = () => [...S.arts, ...S.chapters, ...S.products].filter(item => !item.archived && !item.draft && !['draft','review','archived'].includes(item.status) && (item.access === 'club' || item.club));
const foxClubPublished = item => !item.releaseAt || !(Date.parse(item.releaseAt) > Date.now());
const foxClubActiveRecords = () => foxClubRecords().filter(foxPublic);
const foxClubStatus = () => clubActive() ? 'Активен' : S.clubEndedAt ? 'Отменён' : S.clubUntil && S.clubUntil <= Date.now() ? 'Истёк' : S.clubPending ? 'Ожидает подтверждения' : 'Гость';

function foxClubJump(id) {
  const section = document.getElementById(id);
  if (!section) return;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
}
// Single personal-account entry, independent of the separate club content hub.
function foxOpenPersonalCabinet() {
  foxProfileSetPane('overview');
  go('profile');
}
function foxClubEnter() {
  if (clubActive()) foxOpenPersonalCabinet();
  else if (route() === 'club') foxClubJump('fxPlans');
  else {
    window.addEventListener('hashchange', () => foxClubJump('fxPlans'), {once:true});
    go('club');
  }
}
function foxClubHeading(title, caption = '', action = '') {
  return `<div class="fc-heading"><h2>${title}</h2><p>${caption}</p>${action}</div>`;
}
const foxClubPeriod = 30 * 86400000;
function foxClubDialog(contents) { modal(contents); }
function foxClubPendingMatches(id, renew) {
  return S.clubPending?.plan === id && !!S.clubPending.renew === !!renew;
}
function foxClubPendingMarkup() { return ''; }
function foxClubOfferDetail(plan){
  const i=foxClubPlans.findIndex(p=>p.id===plan.id);
  return `<div class="fcOffer"><img alt="" src="${fcImages[i+1]}"><strong>${money(plan.price)} <small>за 30 дней</small></strong></div>
  <div class="fcIncluded"><h3>Что входит</h3>${fcCheck(i)}<p>${clubActive()&&foxClubPlans.findIndex(p=>p.id===S.clubTier)>=i?'Этот уровень уже входит в твою подписку.':'Подписка оформляется в сообществе FOXIE через VK Donut.'}</p></div>
  <div class="fcOfferControls"><div class="fox-club-detail-actions" data-fox-club-detail="${esc(plan.id)}">
    <button type="button" class="btn" data-vk-detail="purchase" hidden>Оформить подписку</button>
    <button type="button" class="btn" data-vk-detail="loading" disabled hidden>Проверяем VK ID…</button>
  </div><p class="roy-club3-account-note" data-vk-access role="status" aria-live="polite"></p><button class="fcOwnedLink" type="button" data-fc-member>Мой клуб</button></div>`;
}
function foxClubOpenCheckout(id, renew = false) {
  const plan=foxClubPlans.find(p=>p.id===id);
  if (!plan) return;
  foxClubDialog(`<div data-roy-plan="${esc(plan.id)}"><h2>Foxy Club · ${fcNames[foxClubPlans.indexOf(plan)]}</h2>${foxClubOfferDetail(plan)}</div>`);
}
function foxClubCancel() { window.open('https://vk.ru/miaemi','_blank','noopener,noreferrer'); }
function foxClubTable() { return royaleCompare(true); }
function foxClubPlansHtml() {
  return `<section class="fc-section" id="fxPlans" tabindex="-1" data-ref="V7-04">
    ${foxClubHeading('Тарифы членства','Оформление через VK Донат')}
    <div class="fc-plans">${foxClubTable()}${foxClubPlans.map((plan,index) => {
      const current = clubActive() && S.clubTier === plan.id;
      return `<article class="fc-panel fc-plan ${['fc-silver','fc-gold','fc-plum'][index]}">${img(V3['char'+plan.hero])}${index===1?'<span class="fc-rec">★ Рекомендуемый</span>':''}
        <h3>${I(plan.icon)} ${plan.id}</h3><p>${plan.title}</p><ul>${foxClubRows.filter(row => row[2] <= index).map(([,label]) => `<li>${I('check')}${label}</li>`).join('')}</ul>
        <div class="fc-price">${money(plan.price)} <small>/ месяц</small></div>
        <button class="btn ${index===1?'gold':''}" onclick="foxClubOpenCheckout('${plan.id}')">${current?'Текущий тариф':'Выбрать '+plan.id}</button>
      </article>`;
    }).join('')}</div></section>`;
}
const foxClubMonthTitle = date => date.toLocaleDateString('ru-RU', {month:'long'});
function foxClubReleases() {
  return [...foxClubRecords(),...foxStudioReleaseTeasers()].filter(item => item.releaseAt && Number.isFinite(new Date(item.releaseAt).getTime()))
    .sort((a,b) => new Date(a.releaseAt)-new Date(b.releaseAt));
}
function foxClubRelease(id, fromCalendar=false) {
  const item = foxClubReleases().find(entry => entry.id === id);
  if (!item) return;
  const upcoming = !foxClubPublished(item);
  modal(`<h2>${esc(item.title)}</h2><p>${foxClubDate(item.releaseAt)} · ${tierFor(item)}</p>
    <p>${esc(item.desc)}</p>${upcoming?`<p>Запланированный релиз</p><button class="btn" aria-pressed="${!!S.clubReminders?.includes(id)}" onclick="foxClubReminder('${id}',this)">${S.clubReminders?.includes(id)?'Выключить напоминание':'Напомнить в FOXIE'}</button>`:`<button class="btn" onclick="closeModal();${openRecord(item)}">Открыть материал</button>`}${fromCalendar?'<button class="link" onclick="foxClubCalendarAll(true)">← К списку релизов</button>':''}`);
}
async function foxClubReminder(id, button) {
  if (button.getAttribute('aria-busy')==='true' || !foxClubReleases().some(item => item.id === id)) return;
  button.setAttribute('aria-busy','true');
  try {
    if(await commitV4(() => {
      const reminders=S.clubReminders||[];
      S.clubReminders=reminders.includes(id)?reminders.filter(x=>x!==id):[...reminders,id];
    })){
      foxBadge();
      if(foxLayerControlLive(button)){
        const active=S.clubReminders.includes(id);
        button.textContent=active?'Выключить напоминание':'Напомнить в FOXIE';
        button.setAttribute('aria-pressed',String(active));
      }
    }
  } finally {button.removeAttribute('aria-busy');}
}
function foxClubCalendarAll(focus=false) {
  const items = foxClubReleases();
  modal(`<h2 ${focus?'tabindex="-1" data-club-release-list':''}>Календарь релизов FOXIE CLUB</h2>${items.length?items.map(item => `<p><button class="link" onclick="foxClubRelease('${item.id}',true)">${foxClubDate(item.releaseAt)} · ${esc(item.title)} · ${tierFor(item)}${foxClubPublished(item)?' · Дата прошла':''}</button></p>`).join(''):'<p>График пока не опубликован. Анонсы появятся после добавления дат в FOXIE Studio.</p>'}`);
  if(focus) document.querySelector('[data-club-release-list]')?.focus({preventScroll:true});
}
function foxClubCalendar() {
  const now = new Date();
  const items = foxClubReleases();
  return `<section class="fc-section" data-ref="V7-05">${foxClubHeading('Календарь клуба','Ежемесячные релизы и эксклюзивный контент','<button class="fc-link" onclick="foxClubCalendarAll()">Весь календарь релизов ↗</button>')}
    <div class="fc-calendar"><button class="fc-panel fc-calendar-control" onclick="foxClubChangeMonth(-4)" aria-label="Предыдущие четыре месяца">${I('calendar')}<b>График контента</b><small>‹ Предыдущие месяцы</small></button>
    ${Array.from({length:4}, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() + foxClubMonth + index, 1);
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
      const entries = items.filter(item => new Date(item.releaseAt) >= date && new Date(item.releaseAt) < end);
      return `<article class="fc-panel fc-month"><div>${img([A.mia,V3.gallery6,V3.gallery8,V3.gallery11][index])}<h3>${foxClubMonthTitle(date)}</h3></div>${entries.length?entries.slice(0,3).map(item => `<button class="link" onclick="foxClubRelease('${item.id}')">${new Date(item.releaseAt).getDate()} · ${esc(item.title)}</button>`).join(''):'<p>Анонсы появятся позже</p>'}</article>`;
    }).join('')}
    <button class="fc-panel fc-calendar-control" onclick="foxClubChangeMonth(4)" aria-label="Следующие четыре месяца">${I('infinity')}<b>Далее</b><small>Следующие месяцы ›</small></button></div></section>`;
}
function foxClubChangeMonth(delta) {
  foxClubMonth += delta;
  document.querySelector('[data-ref="V7-05"]').outerHTML = foxClubCalendar();
  document.querySelectorAll('.fc-calendar-control')[delta > 0 ? 1 : 0]?.focus({preventScroll:true});
}
const foxClubCategories = [
  ['Иллюстрации','Клубные арты','arts',V3.char0],
  ['Закрытые истории','Клубная манга','chapters',V3.chapter],
  ['Премиальные обои','Подборки для экрана','wallpapers',V3.gallery6],
  ['Материалы','Цифровые наборы','products',A.shop2]
];
const foxClubCollections = [
  ['FOXIE ARTBOOK','Иллюстрации и материалы',A.shop2],
  ['Midnight','Ночная серия',V3.gallery6],
  ['Героини × Лето','Тематическая подборка',A.group],
  ['Классика FOXIE','Истории и главы',V3.chapter]
];
function foxClubCards(cards, action, icon = '') {
  return `<div class="fc-cards" style="--cols:${cards.length}">${cards.map(([name,description,cover],index) => `<button class="fc-panel fc-cover" onclick="${action}(${index})">${img(cover)}${icon?I(icon):''}<strong>${esc(name)}</strong><small>${esc(description)}</small></button>`).join('')}</div>`;
}
function foxClubRecordList(items) {
  return items.length ? `<div class="fc-records">${items.map(item => `<div class="fc-panel"><strong>${esc(item.title)}</strong><p>${foxAccessBadge(item)} · ${esc(item.hero||'FOXIE')}</p><button class="btn outline small" onclick="closeModal();${openRecord(item)}">${access(item)?'Открыть':'Условия и превью'}</button></div>`).join('')}</div>` : '<p>Здесь пока нет опубликованных материалов.</p>';
}
/* The cabinet is a catalogue, not the protected media surface. It always uses
 * the same public artwork for guests and members, regardless of their rights. */
function foxClubTileCover(item){
  const kind=recordKind(item), forbidden=new Set([item.original,item.media]);
  const safe=source=>source&&!forbidden.has(source)&&safeimg(source)&&!/^data:image\/gif;/i.test(source);
  if(kind==='arts'){
    if(!item.designDemo&&(!item.original||item.image===item.original))forbidden.add(item.image);
    return [item.preview,item.poster,item.designDemo?item.image:null].find(safe)||'';
  }
  if(kind==='chapters'){
    for(const page of (item.pages||[]).slice(Math.max(0,Number(item.previewPages)||0)))forbidden.add(page);
    return [item.preview,item.poster,item.coverPublic===true?item.image:null].find(safe)||'';
  }
  for(const file of item.assets||[])forbidden.add(file?.data);
  return [item.preview,item.poster,item.image].find(safe)||'';
}
function foxClubMemberTiles(items,empty='Здесь пока нет опубликованных материалов.'){
  if(!items.length)return `<p class="fc-cabinet-empty">${empty}</p>`;
  return `<div class="fc-cabinet-tiles">${items.map((item,index)=>{
    const cover=foxClubTileCover(item), rights=foxEntitlement(item), kind=recordKind(item);
    const byline=kind==='arts'?'Иллюстрация':kind==='chapters'?'Глава манги':item.type||'Цифровой набор';
    const glyph=kind==='arts'?'image':kind==='chapters'?'book':'bag';
    return `<article class="fc-cabinet-tile${cover?'':' fc-cabinet-tile-placeholder'}" data-club-tile="${esc(item.id)}" ${foxAccessAttrs(item,rights)}>
      ${cover?img(cover):`<span class="fc-cabinet-tile-symbol" aria-hidden="true">${I(glyph)}</span>`}
      <div class="fc-cabinet-tile-caption"><p class="fc-cabinet-tile-kind">${esc(byline)}${item.hero?' · '+esc(item.hero):''}</p>
        <h3 id="fc-cabinet-tile-title-${index}">${esc(item.title)}</h3>
        <p class="fc-cabinet-tile-access">${foxAccessBadge(item)}</p>
        <button class="fc-cabinet-tile-action" aria-describedby="fc-cabinet-tile-title-${index}" onclick="${openRecord(item)}">${rights.unlocked?'Открыть':'Условия и превью'} <span aria-hidden="true">→</span></button>
      </div></article>`;
  }).join('')}</div>`;
}
function foxClubCategory(index) {
  const [name,,kind] = foxClubCategories[index];
  const items = foxClubActiveRecords().filter(item => kind === 'wallpapers' ? item.type === 'Обои' : recordKind(item) === kind);
  foxClubDialog(`<h2>${esc(name)}</h2>${foxClubRecordList(items)}`);
}
function foxClubCollection(index) {
  const [name, description] = foxClubCollections[index];
  const items = foxClubActiveRecords().filter(item => Array.isArray(item.collections) && item.collections.includes(name));
  foxClubDialog(`<h2>${esc(name)}</h2><p>${esc(description)}. Уровень доступа указан у каждого материала.</p>${foxClubRecordList(items)}`);
}
function foxClubHeroBonus(index) {
  foxClubOpenMember(3,heroes[index][0]);
}
const foxClubReviews = [
  ['Читатель','PREMIUM','Удобно видеть будущие релизы и доступные главы в одном кабинете.'],
  ['Коллекционер','VIP','У каждой героини есть отдельная подборка. Сразу видно, какие материалы открыты.']
];
function foxClubReviewsHtml() {
  const [author,level,quote] = foxClubReviews[foxClubReview];
  return `<section data-ref="V7-10">${foxClubHeading('Отзывы участников','Примеры оформления')}
    <div class="fc-panel fc-review"><button class="fc-round" onclick="foxClubReviewChange(-1)" aria-label="Предыдущий отзыв">‹</button>
    <div aria-live="polite"><div class="fc-review-author">${img(A.charMia)}<strong>${author}</strong><span>${level}</span><small>Демо</small><span class="fc-review-rating" aria-label="Демонстрационный рейтинг: 5 из 5">★★★★★</span></div>
    <blockquote>«${quote}»</blockquote></div><button class="fc-round" onclick="foxClubReviewChange(1)" aria-label="Следующий отзыв">›</button></div>
    <div class="fc-dots">${foxClubReviews.map((_,i)=>`<button aria-label="Отзыв ${i+1}" aria-pressed="${i===foxClubReview}" onclick="foxClubReviewSet(${i})"></button>`).join('')}</div></section>`;
}
function foxClubReviewSet(index) {
  const label = document.activeElement?.getAttribute('aria-label');
  foxClubReview = (index + foxClubReviews.length) % foxClubReviews.length;
  const region = document.querySelector('[data-ref="V7-10"]');
  region.outerHTML = foxClubReviewsHtml();
  [...document.querySelectorAll('[data-ref="V7-10"] button')].find(button => button.getAttribute('aria-label') === label)?.focus({preventScroll:true});
}
function foxClubReviewChange(delta) { foxClubReviewSet(foxClubReview + delta); }
function foxClubFaq() {
  const entries = [
    ['Что входит в подписку FOXIE CLUB?', 'BASIC открывает материалы базового уровня. Расширенные коллекции доступны на PREMIUM и VIP. Состав зависит от опубликованного каталога.'],
    ['В чём разница между тарифами?', foxClubPlans.map(p => p.id+' · '+money(p.price)+(p.discount?' · скидка '+p.discount+'%':'')).join('; ')+'. Окончательная цена указана в VK.'],
    ['Можно ли отменить подписку?', 'Автопродление отключается в VK. Уже оплаченный период не отменяется. Материалы, приобретённые отдельно, остаются в библиотеке. <button class="link" onclick="foxClubSettings()">Настройки подписки</button>'],
    ['Как оформить подписку и какие способы оплаты?', 'Подписка оформляется в VK Донат. После этого вернитесь в FOXIE и нажмите «Проверить доступ».'],
    ['Когда выходит новый контент?', 'Даты публикует FOXIE Studio. <button class="link" onclick="foxClubCalendarAll()">Открыть календарь релизов</button>']
  ];
  return `<div class="fc-faq">${entries.map(([question, answer]) => `<details class="fc-panel"><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div>`;
}
function foxClubOpenMember(index=0, hero='Все') {
  if(!Number.isInteger(index)||!foxClubTabs[index])return;
  foxClubTab=index;
  foxClubHero=hero;
  const focus=()=>document.querySelector('.fc-member-page .fc-member-nav [aria-current]')?.focus({preventScroll:true});
  if(route()==='club-member'){render(false);focus();}
  else {
    window.addEventListener('hashchange',()=>{if(route()==='club-member')focus();},{once:true});
    go('club-member');
  }
}
function foxClubSettings() {foxClubOpenMember(5);}
function foxClubMemberTab(index) {
  const hero=index===foxClubTab?foxClubHero:'Все';
  foxClubOpenMember(index,hero);
}
function foxClubHeroSelect(source) {
  const restore=source===document.activeElement;
  foxClubHero=source.value;
  render(false);
  if(restore)document.querySelector('.fc-member-page [data-club-hero-filter]')?.focus({preventScroll:true});
}
const foxClubRecommended = cards => `<div class="fc-cards" style="--cols:4">${cards.map(item => `<button class="fc-panel fc-cover" onclick="${openRecord(item)}">${img(access(item)?item.image:item.preview||A.shop5)}<strong>${esc(item.title)}</strong></button>`).join('')}</div>`;
function foxClubMemberHome(preview) {
  const active = clubActive(), plan = foxClubPlan();
  const records = foxClubActiveRecords().filter(item => access(item));
  const previewCards = foxClubCategories.map(([name,detail,,cover]) => [name,detail,cover]);
  return `<div class="fc-member-summary"><div class="fc-member-avatar">${img(A.charMia)}<div><strong>${active?'Привет, '+esc(S.name||'участник')+'!':'Кабинет участника'}</strong>
    <span>${active?esc(plan?.id||'BASIC'):'Предпросмотр для гостя'}</span><small>${active?'Активен до '+foxClubDate(S.clubUntil):'Выберите тариф, чтобы открыть клубные материалы.'}</small></div></div>
    <div class="fc-panel fc-member-perks"><b>${active?'Ваши привилегии':'Возможности кабинета'}</b><div>${[['lock',active?'Материалы '+records.length:'Доступ'],['image','Иллюстрации'],['star','Статус']].map(([icon,name])=>`<span>${I(icon)}${name}</span>`).join('')}</div></div></div>
    <h3>${active?'Доступные материалы':'Примеры разделов'}</h3>${active?(preview?(records.length?foxClubRecommended(records.slice(0,4)):'<p>Для этого уровня пока нет опубликованных материалов.</p>'):foxClubMemberTiles(records.slice(0,4),'Для этого уровня пока нет опубликованных материалов.')):foxClubCards(previewCards,'foxClubCategory')}
    ${preview?'':'<p><button class="btn" onclick="foxClubEnter()">'+(active?'Перейти к управлению':'Выбрать тариф')+'</button></p>'.replace('foxClubEnter()',active?'foxClubSettings()':'foxClubEnter()')}`;
}
function foxClubMember(preview = false) {
  const index = preview ? 0 : foxClubTab, plan = foxClubPlan();
  let body = foxClubMemberHome(preview);
  if (index === 1 || index === 3) {
    const hero=heroes.find(h=>h[0]===foxClubHero);
    const available=foxClubActiveRecords().filter(item=>!hero||foxHeroLinked(item,hero));
    body = `<div class="fc-cabinet-section-head"><h2>${index===1?'Клубный контент':foxClubHero==='Все'?'Бонусы от героинь':'Бонусы · '+esc(foxClubHero)}</h2><label>Героиня <select data-club-hero-filter onchange="foxClubHeroSelect(this)">${v2Options(['Все', ...foxListMap(h=>h[0])], foxClubHero)}</select></label></div>${foxClubMemberTiles(available)}`;
  }
  if (index === 2) body = `<h2>Коллекции клуба</h2>${foxClubCards(foxClubCollections,'foxClubCollection')}`;
  if (index === 4) body = `<h2>Клубный магазин</h2><p>Наборы продаются отдельно от подписки.</p>${btn('В магазин','shop')}`;
  if (index === 5) body = `<h2>Настройки членства</h2><p>Статус: ${foxClubStatus()}${plan?' · '+plan.id:''}${clubActive()?' · до '+foxClubDate(S.clubUntil):''}</p>
    ${btn('Посмотреть тарифы','club')}${clubActive()&&plan?`<button class="btn outline" onclick="foxClubOpenCheckout('${plan.id}',true)">Управлять тарифом в VK</button><button class="btn outline" onclick="foxClubCancel()">Открыть сообщество в VK</button>`:''}
    <p data-club-pending ${foxClubPendingMarkup()?'':'hidden'}>${foxClubPendingMarkup()}</p>
    <h3>История доступа</h3>${(S.clubHistory||[]).length?(S.clubHistory||[]).map(entry => `<p>${foxClubDate(entry.at)} · ${esc(entry.plan)} · ${entry.action==='cancel'?'Отмена':(entry.action==='renew'?'Продление до ':'Активация до ')+foxClubDate(entry.until)}</p>`).join(''):'<p>История пока пуста.</p>'}`;
  return `<div class="fc-member-frame ${preview?'fc-member-preview':''}">
    <nav class="fc-member-nav" aria-label="Кабинет клуба"><strong>${I('crown')} FOXIE <em>CLUB</em></strong>
    ${foxClubTabs.map((name,i) => i===3?'':`<button ${i===index?'aria-current="page"':''} onclick="foxClubMemberTab(${i})">${I(['home','image','layers','star','bag','user'][i])} ${name}</button>`).join('')}</nav>
    <div class="fc-member-body">${body}</div></div>`;
}
function foxClubPage() { return royalePage(false); }

function foxClubPaymentPanels() {
  return `<div class="fc-payment">${[['bag','Оплата','VK Донат'],['history','Продление','Условия в VK'],['check','Отмена подписки','Управление в VK'],['lock','Конфиденциальность','Банковские данные только в VK']].map(([icon,label,detail]) => `${icon==='lock'?'<a class="fc-panel" href="#info-privacy">':'<div class="fc-panel">'}${I(icon)}<b>${label}</b><small>${detail}</small>${icon==='lock'?'</a>':'</div>'}`).join('')}</div>
    <div class="fc-payment-note">Оплата проходит во ВКонтакте</div>`;
}

const foxClubPolls = () => (S.clubPolls || []).filter(poll => !poll.archived);
function foxClubEvents() {
  const polls = foxClubPolls();
  foxClubDialog(`<h2>События и голосования</h2><p>Голосование добровольное. В этой сборке виден только ваш локальный выбор, общей статистики нет.</p>
    ${polls.map((poll,index) => `<form class="fc-panel fc-poll" onsubmit="foxClubVote(event,${index})"><fieldset><legend>${esc(poll.title)}</legend>
      ${poll.options.map((option,i) => `<label><input name="vote" type="radio" value="${i}" required ${S.clubVotes?.[poll.id]===i?'checked':''} ${!clubActive()?'disabled':''}> ${esc(option)}</label>`).join('')}
      <button class="btn small" ${clubActive()?'':'disabled'}>Сохранить выбор</button>
      ${S.clubVotes?.[poll.id]!=null?`<button class="btn outline small" type="button" onclick="foxClubVote(null,${index},this.form)">Убрать голос</button>`:''}</fieldset>
      <p role="status" id="fox-vote-${index}">${S.clubVotes?.[poll.id]!=null?'Ваш голос сохранён локально.':''}</p></form>`).join('') || '<p>Студия ещё не опубликовала открытые голосования.</p>'}
    ${!clubActive()&&polls.length?'<p>Участвовать могут участники клуба. Это не меняет права на купленные материалы.</p>':''}`);
}
async function foxClubVote(event, index, form=event?.currentTarget) {
  event?.preventDefault();
  const poll = foxClubPolls()[index];
  if (!poll) return;
  const raw = event ? new FormData(form).get('vote') : null;
  const vote = raw === null ? null : Number(raw);
  if (event && (raw === null || !clubActive() || !Number.isInteger(vote) || vote < 0 || vote >= poll.options.length)) return;
  if (await commitV4(() => {
    const votes = {...S.clubVotes};
    if (vote === null) delete votes[poll.id];
    else votes[poll.id] = vote;
    S.clubVotes = votes;
  }) && foxLayerControlLive(form)) {
    foxClubEvents();
    document.getElementById('fox-vote-'+index)?.setAttribute('tabindex','-1');
    document.getElementById('fox-vote-'+index)?.focus();
  }
}
function foxStudioClubPanel() {
  const items = foxClubRecords();
  return `<section class="panel"><h2>Коллекции клуба</h2><p>Отметьте, в какие клубные подборки войдёт опубликованный материал.</p>
    ${items.map((item,index)=>`<form class="rowline fc-studio-collection" onsubmit="foxStudioClubSave(event,${index})"><strong>${esc(item.title)}</strong><fieldset><legend>Подборки</legend>
      ${foxClubCollections.map(([name],i)=>`<label><input type="checkbox" name="collection" value="${i}" ${Array.isArray(item.collections)&&item.collections.includes(name)?'checked':''}> ${esc(name)}</label>`).join('')}
      <button class="btn small">Сохранить</button></fieldset></form>`).join('')||'<p>Клубных материалов пока нет.</p>'}</section>
    <section class="panel"><h2>Клубные голосования</h2><p>Событие появляется только после ручной публикации. Подсчёт голосов между устройствами не подключён.</p>
    <form onsubmit="foxStudioPollCreate(event)"><label class="field">Вопрос<input name="title" maxlength="100" required></label>
    <label class="field">Варианты ответа, по одному в строке<textarea name="options" maxlength="400" required></textarea></label>
    <button class="btn">Опубликовать локально</button></form>
    ${foxClubPolls().map((poll,i)=>`<div class="rowline"><strong>${esc(poll.title)}</strong><span>${poll.options.length} вариант(а)</span><button class="link" onclick="foxStudioPollArchive(${i})">Закрыть голосование</button></div>`).join('')}</section>`;
}
async function foxStudioClubSave(event,index) {
  event.preventDefault();
  const item = foxClubRecords()[index];
  if (!item) return;
  const chosen = new FormData(event.currentTarget).getAll('collection').map(i=>foxClubCollections[Number(i)]?.[0]).filter(Boolean);
  const known = foxClubCollections.map(([name])=>name);
  if (await commitV4(()=>{ item.collections=[...(Array.isArray(item.collections)?item.collections:[]).filter(name=>!known.includes(name)),...new Set(chosen)]; })) toast('Клубные подборки сохранены');
}
async function foxStudioPollCreate(event) {
  event.preventDefault();
  const form=event.currentTarget, values=new FormData(form);
  const title=String(values.get('title')||'').trim();
  const options=[...new Set(String(values.get('options')||'').split(/[\r\n]+/).map(x=>x.trim()).filter(Boolean))];
  if(!title||title.length>100||options.length<2||options.length>5||options.some(x=>x.length>70)) {toast('Введите вопрос и от 2 до 5 разных вариантов до 70 символов.');return;}
  if(await commitV4(()=>{S.clubPolls=[{id:uid(),title,options,createdAt:Date.now()},...(S.clubPolls||[])];})) {render(false);toast('Голосование опубликовано локально');}
}
async function foxStudioPollArchive(index) {
  const poll=foxClubPolls()[index];
  if(poll&&await commitV4(()=>{poll.archived=true;poll.closedAt=Date.now();})) {render(false);toast('Голосование закрыто');}
}

/* Desktop test orders. Keep the portable on-disk schema and the existing
 * IndexedDB transaction boundary; the Storefront does not mutate this slice. */
function foxCreateCommerceRepository({getState,commit,quoteFor,signatureFor,snapshotItem,nextId,now}){
  const jobs=new Map();
  const durable=()=>getState().orders||[];
  const attempts=()=>getState().foxOrderAttempts||[];
  const paid=id=>durable().find(row=>row.id===id);
  const byOrder=id=>paid(id)||attempts().find(row=>row.id===id);
  const copy=row=>row?structuredClone(row):null;
  const orderItems=order=>Array.isArray(order.items)?order.items:[];
  const included=rows=>rows.flatMap(row=>[row,...(Array.isArray(row.included)?row.included:[])]);
  const purchasedIds=order=>new Set(included(orderItems(order)).map(row=>row.id));
  const summary=({id,date,status,total,totalKopecks})=>({id,date,status,total,totalKopecks});
  function createOrder(quote,origin){
    const signature=signatureFor(quote), ids=quote.items.map(item=>item.id);
    const pending=attempts().filter(order=>order.status==='pending');
    const matching=pending.find(order=>order.signature===signature);
    const changed=matching?null:pending.find(order=>(origin==='cart'&&order.origin==='cart')||(order.itemIds||[]).some(id=>ids.includes(id)));
    return {ids,signature,id:matching?.id||nextId(),status:matching?.status||'draft',changed:copy(changed)};
  }
  function checkoutTerminal(intent){
    const order=paid(intent.id);
    if(order)return {order:{...copy(order),status:order.status||'paid'},duplicate:true};
    if(byOrder(intent.id)?.status==='cancelled')return {error:'cancelled'};
    return null;
  }
  async function transition(intent,status){
    if(!['paid','pending','failed','cancelled'].includes(status))return {error:'invalid'};
    const terminal=checkoutTerminal(intent);
    if(terminal)return terminal;
    const quoteNow=()=>quoteFor(intent.origin==='cart'?getState().cart:intent.ids);
    const matches=quote=>quote.items.length>0&&signatureFor(quote)===intent.signature;
    if(status!=='cancelled'&&!matches(quoteNow()))return {error:'quote'};
    let result;
    const saved=await commit(()=>{
      // The state object can have been replaced by a preceding rollback.
      // Read again and construct the pinned edition inside the actual commit.
      const state=getState(), closed=checkoutTerminal(intent);
      if(closed){result=closed;return;}
      const quote=quoteNow(), before=byOrder(intent.id);
      if(status!=='cancelled'&&!matches(quote)){result={error:'quote'};return;}
      const date=now();
      const order=status==='paid'
        ? {id:intent.id,date,status,currency:'RUB',items:quote.items.map(snapshotItem),
           total:quote.total/100,totalKopecks:quote.total,discountKopecks:quote.discount}
        : status==='cancelled'&&before
          ? {...before,status,date}
          : {id:intent.id,signature:intent.signature,status,date,origin:intent.origin,itemIds:[...intent.ids],
             totalKopecks:quote.total,items:quote.items.map(item=>({id:item.id,title:item.title,price:Number(item.price)}))};
      const other=attempts().filter(row=>row.id!==intent.id);
      if(status==='paid'){
        const ids=purchasedIds(order);
        state.orders.unshift(order);
        state.owned=[...new Set([...state.owned,...ids])];
        state.cart=state.cart.filter(id=>!ids.has(id));
        state.foxOrderAttempts=other.map(row=>{
          const lines=row.itemIds;
          return row.status==='pending'&&Array.isArray(lines)&&lines.length&&lines.every(id=>ids.has(id))
            ? {...row,status:'cancelled',coveredByOrderId:order.id,closedAt:date}:row;
        });
      }else state.foxOrderAttempts=[order,...other].slice(0,200);
      result={order,quote};
    });
    if(!saved)return {error:'storage'};
    return {...result,order:result?.order?copy(result.order):undefined};
  }
  return Object.freeze({
    createOrder,
    getOrder:id=>copy(byOrder(id)),
    history:()=>[...durable(),...attempts()].map(summary).sort((a,b)=>String(b.date).localeCompare(String(a.date))),
    ownedIds:()=>[...new Set(getState().owned)],
    soldCounts(){
      const counts=new Map();
      for(const order of durable())if(!order.status||order.status==='paid'){
        for(const id of new Set(orderItems(order).map(item=>item.id)))counts.set(id,(counts.get(id)||0)+1);
      }
      return counts;
    },
    pinnedEdition(id,kind){
      let first=null,date='';
      for(const order of durable()){
        if(order.status&&!['paid','refunded'].includes(order.status))continue;
        const row=included(orderItems(order)).find(row=>row.id===id&&row.edition?.version===1&&row.edition.kind===kind);
        if(row&&(!first||String(order.date)<date)){first=row;date=String(order.date);}
      }
      return copy(first);
    },
    productSnapshot:id=>copy(durable().flatMap(orderItems).find(row=>row.id===id&&Array.isArray(row.assets))),
    async simulatePayment(intent,status){
      const running=jobs.get(intent.id);
      if(running){
        const result=await running;
        return result.order?{order:copy(result.order),duplicate:true}:result;
      }
      const job=Promise.resolve().then(()=>transition(intent,status));
      jobs.set(intent.id,job);
      try{return await job;}finally{jobs.delete(intent.id);}
    },
    async simulateRefund(id){
      const refundable=order=>order&&(!order.status||order.status==='paid');
      if(!refundable(paid(id)))return false;
      let changed=false;
      const saved=await commit(()=>{
        const order=paid(id);
        if(!refundable(order))return;
        order.status='refunded';
        order.refundedAt=now();
        order.refundNote='Тестовая отметка. Реального возврата и отзыва файлов нет.';
        changed=true;
      });
      return saved&&changed;
    },
  });
}

const foxShopCategories = [
  ['Все','layout',''],['Иллюстрации','image','char0'],['Манга','book','manga0'],
  ['Артбуки','book','shop2'],['Обои','image','gallery6'],['Коллекции','layers','gallery8'],['Клубные','crown','gallery7']
];
const foxShopDefaults = Object.freeze({category:'Все', query:'', hero:'Все', price:'Любая', access:'Все', sort:'Рекомендуемые', layout:'grid'});
const foxShopFilters = {...foxShopDefaults};
try{if(sessionStorage.getItem('foxie-desktop-shop-layout')==='list')foxShopFilters.layout='list';}catch(_){}
const foxPromo = {code:'FOXIE10', percent:10};
const foxShopPromoKey='foxie-desktop-shop-promo';
let foxShopPromo = '', foxPurchase = null;
try{if(sessionStorage.getItem(foxShopPromoKey)===foxPromo.code)foxShopPromo=foxPromo.code;}catch(_){}
const foxKopecks = amount => Math.round(Number(amount) * 100);
const foxMoney = kopecks => money(kopecks / 100);
const foxShopType = item => {
  if (item.club || item.access === 'club') return 'Клубные';
  if (item.type==='Подарочный набор'||item.gift===true) return 'Подарочные';
  if (recordKind(item) === 'arts' || item.type === 'Арт-пак') return 'Иллюстрации';
  if (recordKind(item) === 'chapters' || item.type === 'Манга') return 'Манга';
  if (item.type === 'Артбук') return 'Артбуки';
  if (item.type === 'Обои') return 'Обои';
  return 'Коллекции';
};
function foxShopEntries() {
  return [...S.products,...S.arts.filter(a=>a.access!=='free'),...S.chapters.filter(c=>c.price||c.club)].filter(
    item => foxPublic(item) && (item.club || item.access==='club' || foxKopecks(item.price)>0)
  );
}
// Existing file-only products retain their old behaviour. Only an explicit
// list of content IDs defines a bundle; never infer it from a label or artwork.
const foxHasBundle=item=>!!item&&recordKind(item)==='products'&&Object.hasOwn(item,'entitlementIds');
function foxBundleIds(ids){
  return Array.isArray(ids)&&ids.length>0&&ids.length<=50&&ids.every(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(id))&&new Set(ids).size===ids.length;
}
function foxBundleComposition(bundle){
  if(!foxHasBundle(bundle))return null;
  if(!foxBundleIds(bundle.entitlementIds))return {parts:[],invalid:true};
  const parts=bundle.entitlementIds.map(id=>byId(id));
  const eligible=part=>part&&['arts','chapters'].includes(recordKind(part))&&
    !part.club&&part.access!=='club'&&(foxPublic(part)||isOwned(part.id))&&
    (foxEntitlement(part).basis==='paid'||isOwned(part.id));
  return parts.every(eligible)?{parts,invalid:false}:{parts:[],invalid:true};
}
function foxBundleClaims(item,composition=foxBundleComposition(item)){
  return [item.id,...(composition?.parts||[]).map(part=>part.id)];
}
function foxBundleCartOverlap(item){
  const available=new Set(foxBundleClaims(item));
  return S.cart.some(id=>{
    if(id===item.id)return false;
    const row=foxCartItem(id);
    return !row.reason&&foxBundleClaims(row.item,row.composition).some(claim=>available.has(claim));
  });
}
const foxCartMessages=Object.freeze({
  unavailable:'Материал больше не доступен для покупки.',
  owned:'Уже в вашей коллекции.',
  club:'Этот материал входит в FOXIE CLUB и отдельно не продаётся.',
  notForSale:'Этот материал не продаётся отдельно.',
  duplicate:'Уже в корзине.',
  bundleUnavailable:'Состав сейчас недоступен. Комплект не будет оплачен.',
  bundleOwned:'Некоторые материалы уже в вашей библиотеке. Повторной оплаты не будет.',
  bundleOverlap:'Комплект и другая позиция содержат одинаковые материалы. Оставьте только одну из них.',

});
function foxCartItem(id) {
  const item=byId(id);
  if(!item)return {reason:'unavailable'};
  const rights=foxEntitlement(item);
  if(rights.state==='owned')return {item,reason:'owned'};
  if(!rights.listed)return {reason:'unavailable'};
  if(rights.basis==='club')return {item,reason:'club'};
  const price=foxKopecks(item.price);
  if(rights.basis!=='paid'||!['products','arts','chapters'].includes(recordKind(item))||!Number.isSafeInteger(price)||price<=0)
    return {item,reason:'notForSale'};
  const composition=foxBundleComposition(item);
  if(composition?.invalid)return {item,reason:'bundleUnavailable',composition};
  if(composition?.parts.some(part=>isOwned(part.id)))return {item,reason:'bundleOwned',composition};
  return {item,reason:null,composition};
}
function foxShopPoster(item, rights=foxEntitlement(item)) {
  if(recordKind(item)==='arts'&&!rights.unlocked)return foxArtPublicPoster(item)||A.shop5;
  if(recordKind(item)==='chapters'&&item.studioCoverName&&item.coverPublic)return foxMangaChapterCover(item);
  if(rights.basis==='club'&&!rights.unlocked)return item.preview||A.shop5;
  return item.image||A.shop5;
}
function foxShopQuote(ids = S.cart) {
  const items=[], skipped=[], candidates=[], counts=new Map();
  for(const id of new Set(ids)) {
    const row=foxCartItem(id);
    if(row.reason){skipped.push({id,reason:row.reason});continue;}
    const claims=foxBundleClaims(row.item,row.composition);
    candidates.push({item:row.item,claims});
    for(const claim of claims)counts.set(claim,(counts.get(claim)||0)+1);
  }
  for(const {item,claims} of candidates){
    if(claims.some(claim=>counts.get(claim)>1))skipped.push({id:item.id,reason:'bundleOverlap'});
    else items.push(item);
  }
  const subtotal = items.reduce((sum,item) => sum + foxKopecks(item.price),0);
  const automatic = clubActive()?(foxClubPlan()?.discount||0):0;
  const promo = foxShopPromo === foxPromo.code ? foxPromo.percent : 0;
  const percent = Math.max(automatic, promo);
  const discount = Math.round(subtotal * percent / 100);
  return {items, skipped, subtotal, percent, discount, total:subtotal-discount};
}
function foxShopTotals(quote) {
  return `<dl><dt>Сумма</dt><dd>${foxMoney(quote.subtotal)}</dd><dt>Скидка${quote.percent?' ('+quote.percent+'%)':''}</dt><dd>−${foxMoney(quote.discount)}</dd><dt><strong>Итого</strong></dt><dd><strong>${foxMoney(quote.total)}</strong></dd></dl>`;
}
function foxShopMini(showTitle = true) {
  const quote = foxShopQuote();
  return `<aside class="fxpanel fox-shop-basket">${showTitle?`<h3>${I('bag')} Ваша корзина (${quote.items.length})</h3>`:''}
    ${quote.items.length?quote.items.map(item => `<div class="fox-shop-line">${img(foxShopPoster(item),item.title)}<div><b>${esc(item.title)}</b><span>${foxMoney(foxKopecks(item.price))}</span></div><button class="link" aria-label="Удалить ${esc(item.title)}" data-fox-cart-remove="${esc(item.id)}" onclick="foxDesktopCartRemove(this.dataset.foxCartRemove,this)">×</button></div>`).join(''):'<p>Корзина пока пуста</p>'}
    ${quote.skipped.map(({id,reason},index)=>`<div class="fox-shop-line fox-shop-unavailable"><div><b>${esc(reason.startsWith('bundle')?byId(id)?.title||'Недоступная позиция':'Недоступная позиция')}</b><span>${foxCartMessages[reason]}</span></div><button class="link" aria-label="Удалить недоступную позицию ${index+1}" data-fox-cart-remove="${esc(id)}" onclick="foxDesktopCartRemove(this.dataset.foxCartRemove,this)">×</button></div>`).join('')}
    ${foxShopTotals(quote)}
    <button class="btn" ${quote.items.length?'':'disabled'} onclick="checkout()">Тестовое оформление →</button>
    <form class="fox-shop-promo" onsubmit="foxShopApplyPromo(event)"><label>Промокод<input name="code" maxlength="24" value="${esc(foxShopPromo)}" placeholder="FOXIE10"></label><button class="filter">Применить</button></form>
    <small>Промокод и скидка клуба применяются по наибольшему проценту.</small></aside>`;
}
async function foxDesktopCartRemove(id,source) {
  const from=route(), controls=[...document.querySelectorAll('[data-fox-cart-remove]')], index=controls.indexOf(source);
  if(!await commitV4(()=>{S.cart=S.cart.filter(value=>value!==id);})||route()!==from)return;
  const restore=document.activeElement===source;
  render(false);
  if(restore) {
    const buttons=[...document.querySelectorAll('[data-fox-cart-remove]')];
    const next=buttons[Math.max(0,Math.min(index,buttons.length-1))]||document.querySelector('.fox-shop-promo input');
    next?.focus({preventScroll:true});
  }
}
const foxCartPendingAdds=new Set();
async function foxDesktopCartAdd(id, overlay=false) {
  const from=route(), trigger=document.activeElement;
  if(foxCartPendingAdds.has(id))return false;
  const initial=foxCartItem(id);
  if(!initial.reason&&!S.cart.includes(id)&&foxBundleCartOverlap(initial.item)){
    toast(foxCartMessages.bundleOverlap);return false;
  }
  if(initial.reason||S.cart.includes(id)){
    toast(foxCartMessages[initial.reason||'duplicate']);
    return !initial.reason;
  }
  foxCartPendingAdds.add(id);
  try {
    let rejection;
    if(!await commitV4(()=>{
      const {reason}=foxCartItem(id);
      if(reason||S.cart.includes(id)){ rejection=reason||'duplicate';return; }
      if(foxBundleCartOverlap(byId(id))){rejection='bundleOverlap';return;}
      S.cart.push(id);
    }))return false;
    if(rejection){toast(foxCartMessages[rejection]);return rejection==='duplicate';}
    if(!overlay&&route()===from&&(from==='shop'||from.startsWith('art-')||from.startsWith('product-')||from.startsWith('hero-'))){
      const old=trigger?.closest('[data-fox-shop-item]');
      const matches=row=>row.dataset.foxShopItem===id;
      const index=[...document.querySelectorAll('[data-fox-shop-item]')].filter(matches).indexOf(old);
      const restore=trigger===document.activeElement;
      render(false);
      if(restore&&index>=0)[...document.querySelectorAll('[data-fox-shop-item]')].filter(matches)[index]
        ?.querySelector('[data-fox-shop-buy]')?.focus({preventScroll:true});
    }
    updateCart();
    toast('Добавлено в корзину');
    return true;
  } finally {foxCartPendingAdds.delete(id);}
}
function foxShopOpenLibrary(){
  closeModal();
  foxProfileSetPane('library');
  if(route()==='profile')foxProfileSelect('library');
  else go('profile');
}
function foxShopApplyPromo(event) {
  event.preventDefault();
  const code = String(new FormData(event.target).get('code')||'').trim().toUpperCase();
  if (code && code !== foxPromo.code) { toast('Промокод не найден'); return; }
  const active=document.activeElement, form=event.target;
  const restore=form.contains(active)?active.tagName.toLowerCase():null;
  foxShopPromo = code;
  try{if(code)sessionStorage.setItem(foxShopPromoKey,code);else sessionStorage.removeItem(foxShopPromoKey);}catch(_){}
  render(false);
  if(restore)document.querySelector('.fox-shop-promo '+restore)?.focus({preventScroll:true});
  toast(code ? 'Тестовый промокод применён' : 'Промокод убран');
}
const foxCheckoutOriginal = checkout;
const foxCartOriginal = cartPage;
cartPage = function() {
  return foxDesktop() ? page('Корзина','Тестовое оформление цифровых материалов FOXIE.',foxShopMini(false)+btn('Вернуться в магазин','shop','outline')) : foxCartOriginal();
};
checkout = function() {
  if(foxDesktop())return foxShopOpenCheckout(S.cart,undefined,modal,'cart');
  if(S.cart.some(id=>foxHasBundle(byId(id)))){
    toast('Этот комплект можно оформить только в версии для компьютера.');
    return;
  }
  return foxCheckoutOriginal();
};
const foxShopQuoteKey = quote => JSON.stringify([quote.total,quote.percent,quote.items.map(item => foxHasBundle(item)?[item.id,foxKopecks(item.price),item.entitlementIds,item.bundleRevision||'']:[item.id,foxKopecks(item.price)])]);
const foxCommerceRepository=foxCreateCommerceRepository({
  getState:()=>S,commit:change=>commitV4(change),quoteFor:ids=>foxShopQuote(ids),
  signatureFor:foxShopQuoteKey,snapshotItem:item=>foxShopOrderSnapshot(item),
  nextId:uid,now:()=>new Date().toISOString(),
});
const foxLocalCheckout=foxCommerceRepository;
function foxShopOpenCheckout(ids, done, present = modal, origin='direct') {
  const quote = foxShopQuote(ids);
  if(!quote.items.length){
    const bundleIssue=quote.skipped.find(row=>row.reason.startsWith('bundle'));
    toast(bundleIssue?foxCartMessages[bundleIssue.reason]:'Нет доступных позиций для оформления');
    return;
  }
  foxPurchase = {...foxLocalCheckout.createOrder(quote,origin),busy:false,done,present,origin};
  const prior=foxPurchase.status==='pending';
  const changed=foxPurchase.changed;
  const show = present===modal ? foxClubDialog : present;
  show(`<h2>Проверка тестового заказа</h2><ol class="fox-checkout-steps">
    <li><h3>Состав и итог · ₽ (RUB)</h3><ul class="fox-checkout-items">${quote.items.map(item=>{
      const bundle=foxHasBundle(item)?foxBundleComposition(item):null;
      const includes=bundle?.parts?.length?`<p>В комплекте: ${bundle.parts.map(part=>esc(part.title)).join(', ')}.</p>`:'';
      return `<li>${esc(item.title)} · ${foxMoney(foxKopecks(item.price))}${includes}${bundle&&item.bundleTerms?.trim()?foxBundleTermsMarkup(item.bundleTerms):''}</li>`;
    }).join('')}</ul>
    ${foxShopTotals(quote)}</li>
    <li><h3>Тестовый профиль</h3><p>Демо-покупатель FOXIE. Электронная почта и телефон не нужны.</p></li>
    <li><h3>Способ: «Тестовая оплата»</h3><p>Деньги не списываются. Данные карты не нужны.</p></li>
    <li><h3>Подтверждение</h3><p>После успешной симуляции материалы появятся в вашей локальной библиотеке.</p></li>
    </ol><p id="fox-order-status" role="status">${prior?'Тестовый заказ ожидает подтверждения. Доступ пока закрыт.':changed?`Состав, цена или скидка изменились. Прежний заказ (${foxMoney(changed.totalKopecks)}) не изменён. Проверьте новый итог перед подтверждением.`:''}</p><div class="actions">
    <button class="btn" onclick="foxOrderFinish('paid',this)">Подтвердить тестовую покупку</button>
    <button class="btn outline" onclick="foxOrderFinish('failed',this)">Симулировать отказ</button>
    <button class="btn outline" onclick="foxOrderFinish('pending',this)">Симулировать ожидание</button>
    <button class="btn outline" onclick="foxOrderFinish('cancelled',this)">Отмена</button>
    ${present!==modal&&quote.items.length===1?`<button class="btn outline" data-fox-cart-id="${esc(quote.items[0].id)}" ${S.cart.includes(quote.items[0].id)?'disabled':''} onclick="foxEmbeddedCartAdd(this)">${S.cart.includes(quote.items[0].id)?'Уже в корзине':'В общую корзину'}</button>`:''}</div>`);
}
async function foxEmbeddedCartAdd(control) {
  if(control.getAttribute('aria-busy')==='true')return;
  const intent=foxPurchase;
  control.setAttribute('aria-busy','true');
  try {
    const added=await foxDesktopCartAdd(control.dataset.foxCartId,true);
    if(!added||foxPurchase!==intent||!foxLayerControlLive(control))return;
    const hadFocus=document.activeElement===control;
    control.textContent='Уже в корзине';
    control.disabled=true;
    if(hadFocus)control.closest('.actions')?.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    const notice=document.getElementById('fox-order-status');
    if(notice&&!notice.textContent)notice.textContent='Материал в общей корзине. Доступ откроется только после тестовой покупки.';
  } finally{control.removeAttribute('aria-busy');}
}
function foxShopDismiss(present) {
  if (present===mrDialog) mrDismiss();
  else if (present===ivPopup) ivDismiss();
  else closeModal();
}
const foxLicensedFields = Object.freeze({
  arts:['image','original','preview','poster','media','width','height','resolution'],
  chapters:['image','pages','pageIds','panels','spread','spreads','direction','readingOrder']
});
const foxLicensedMedia = ['image','original','preview','poster','media'];
function foxShopOrderSnapshot(item,includeBundle=true) {
  const kind=recordKind(item), row={id:item.id,title:item.title,price:Number(item.price),priceKopecks:foxKopecks(item.price)};
  if(kind==='products')row.assets=(Array.isArray(item.assets)?item.assets:[])
    .filter(file=>file&&typeof file.data==='string'&&fx43Media.test(file.data))
    .map(file=>({name:String(file.name||'FOXIE'),data:file.data}));
  if(Object.hasOwn(foxLicensedFields,kind)){
    row.edition={version:1,kind};
    for(const key of foxLicensedFields[kind])if(item[key]!=null)row.edition[key]=structuredClone(item[key]);
  }
  if(includeBundle&&foxHasBundle(item)){
    const composition=foxBundleComposition(item);
    if(composition.invalid)throw Error('Состав комплекта недоступен');
    row.included=composition.parts.map(part=>foxShopOrderSnapshot(part,false));
    if(typeof item.bundleTerms==='string')row.terms=item.bundleTerms;
  }
  return row;
}
/* Do not mutate the public catalogue or infer an entitlement from an order.
 * Legacy purchases lack edition data and keep their original fallback. */
function foxLicensedRecord(id, live=byId(id)) {
  if((!foxDesktop()&&!(window.fm6Profile?.active()&&window.fm6Profile.isRoute(route())))||!live||!isOwned(id))return live;
  const kind=recordKind(live);
  const snapshot=foxCommerceRepository.pinnedEdition(id,kind);
  if(!snapshot||!Object.hasOwn(foxLicensedFields,kind))return live;
  const pinned={...live,kind,title:snapshot.title,price:snapshot.price};
  for(const key of foxLicensedFields[kind])pinned[key]=snapshot.edition[key];
  return pinned;
}
async function foxOrderFinish(state, button) {
  const transaction = foxPurchase, notice = document.getElementById('fox-order-status');
  if (!transaction || transaction.busy || !notice || !['paid','pending','failed','cancelled'].includes(state)) return;
  // Leaving an untouched quote is navigation, not a simulated transaction.
  // Explicit cancellation of an existing attempt retains its history behavior.
  if (state==='cancelled' && transaction.status==='draft') {
    foxPurchase=null;
    foxShopDismiss(transaction.present);
    return;
  }
  transaction.busy = true;
  button.disabled = true;
  try {
    const result=await foxLocalCheckout.simulatePayment(transaction,state);
    if(foxPurchase!==transaction||!foxLayerControlLive(button)||!notice.isConnected){
      if(result.order?.status==='paid')updateCart();
      return;
    }
    if(result.error||result.duplicate){
      notice.textContent=result.error==='quote'?'Состав или цена изменились. Откройте оформление заново.':
        result.error==='storage'?'Не удалось сохранить статус заказа. Корзина и права не изменились.':'Заказ уже закрыт. Откройте оформление заново.';
      return;
    }
    const {quote,order}=result;
    transaction.status=order.status;
    if(state==='cancelled'){foxPurchase=null;foxShopDismiss(transaction.present);return;}
    if(state!=='paid'){
      notice.textContent=state==='pending'?'Тестовый заказ ожидает подтверждения. Доступ пока закрыт.':'Тестовая оплата отклонена. Корзина сохранена.';
      return;
    }
    foxPurchase = null;
    updateCart();
    if (transaction.done) {
      foxShopDismiss(transaction.present);
      transaction.done();
      return;
    }
    render(false);
    foxClubDialog(`<h2>Тестовая покупка завершена</h2><p>Заказ ${esc(transaction.id)} · ${foxMoney(quote.total)}</p><p>Материалы доступны в вашей библиотеке.</p><div class="actions"><button class="btn" onclick="foxShopOpenLibrary()">Моя библиотека</button>${quote.items.length===1?`<button class="btn outline" onclick="closeModal();${openRecord(quote.items[0])}">Открыть материал</button>`:''}</div>`);
  } finally { transaction.busy = false; button.disabled = false; }
}
function foxOwnedProductSnapshot(id) {
  if (!isOwned(id)) return null;
  return foxCommerceRepository.productSnapshot(id);
}
function foxOrderFileMeta(file) {
  const match=String(file.data||'').match(/^data:([^;]+);base64,/);
  if(!match)return '';
  const count=file.data.length-match[0].length;
  const bytes=(count*3/4|0)-(file.data.endsWith('==')?2:file.data.endsWith('=')?1:0);
  return match[1]+' · '+Math.max(0,bytes).toLocaleString('ru-RU')+' байт';
}
function foxOwnedProductFiles(id) { return foxOwnedProductSnapshot(id)?.assets??null; }
const foxOrderStateLabel={paid:'Оплачен (тест)',pending:'Ожидает подтверждения',failed:'Отказ',cancelled:'Отменён',refunded:'Возврат отмечен (тест)'};
function foxOrderHistory(){
  const records=foxCommerceRepository.history();
  foxClubDialog(`<h2>История тестовых заказов</h2><p>Деньги не списываются и не возвращаются.</p>
    ${records.length?records.map(order=>`<div class="rowline"><span>${esc(order.date||'')} · ${esc(foxOrderStateLabel[order.status]||'Оплачен (тест)')} · ${foxMoney(order.totalKopecks??foxKopecks(order.total||0))}</span>
      <button class="link" data-order="${esc(order.id)}" onclick="foxOrderHistoryDetail(this.dataset.order)">Заказ ${esc(order.id)}</button></div>`).join(''):'<p>Пока заказов нет.</p>'}
    <button class="link" onclick="go('info-support')">Обращение в поддержку</button>`);
}
function foxOrderHistoryDetail(id){
  const order=foxLocalCheckout.getOrder(id);
  if(!order)return;
  foxClubDialog(`<h2>Тестовый заказ ${esc(id)}</h2><p>${esc(order.date||'')} · ${esc(foxOrderStateLabel[order.status]||'Оплачен (тест)')} · ${foxMoney(order.totalKopecks??foxKopecks(order.total||0))}</p>
    ${(order.items||[]).map(item=>`<div class="rowline"><span>${esc(item.title)} · ${money(item.price)}</span>
      ${isOwned(item.id)&&byId(item.id)?`<button class="link" data-item="${esc(item.id)}" onclick="foxOpenOwnedOrderItem(this.dataset.item)">Открыть</button>`:''}</div>`).join('')}
    ${order.coveredByOrderId?`<p>Ожидание закрыто: материалы уже получены по тестовому заказу ${esc(order.coveredByOrderId)}.</p>`:''}
    ${order.refundNote?`<p>${esc(order.refundNote)}</p>`:''}
    <div class="actions"><button class="link" onclick="foxOrderHistory()">Назад к списку</button>
    ${(order.status==='paid'||!order.status)?`<button class="link" data-order="${esc(id)}" onclick="foxRefundConfirm(this.dataset.order)">Отметить тестовый возврат</button>`:''}
    ${order.status==='pending'?`<button class="link" data-order="${esc(id)}" onclick="foxCancelPendingOrder(this)">Отменить ожидающий заказ</button>`:''}
    <button class="link" onclick="go('info-support')">Обращение в поддержку</button></div>`);
}
async function foxCancelPendingOrder(button){
  if(button.disabled)return;
  const order=foxLocalCheckout.getOrder(button.dataset.order);
  if(order?.status!=='pending')return;
  button.disabled=true;
  try{
    const result=await foxLocalCheckout.simulatePayment({...order,ids:order.itemIds||[]},'cancelled');
    if(!foxLayerControlLive(button))return;
    if(result.order?.status==='cancelled'&&!result.duplicate)foxOrderHistoryDetail(order.id);
    else toast('Не удалось отменить ожидающий заказ. Обновите список и повторите.');
  }finally{button.disabled=false;}
}
function foxOpenOwnedOrderItem(id){
  const record=byId(id);
  if(!record||!isOwned(id))return;
  closeModal();
  const kind=recordKind(record);
  if(kind==='products')showProduct(id);
  else if(kind==='chapters')openChapter(id);
  else if(kind==='arts')showArt(id);
}
function foxRefundConfirm(id){
  foxClubDialog(`<h2>Отметить учебный возврат?</h2><p>Запишется только тестовый статус заказа. Денежного возврата и отзыва ранее полученных файлов не будет.</p>
    <p id="fox-refund-status" role="status"></p><div class="actions"><button class="btn" data-order="${esc(id)}" onclick="foxRefundApply(this.dataset.order,this)">Записать тестовый возврат</button>
    <button class="link" data-order="${esc(id)}" onclick="foxOrderHistoryDetail(this.dataset.order)">Отмена</button></div>`);
}
async function foxRefundApply(id,button){
  if(button.disabled)return;
  button.disabled=true;
  try{
    const saved=await foxLocalCheckout.simulateRefund(id);
    if(!foxLayerControlLive(button))return;
    if(saved){foxOrderHistoryDetail(id);return;}
    const status=document.getElementById('fox-refund-status');
    if(status)status.textContent='Статус не сохранился.';
  }finally{button.disabled=false;}
}
const foxShopProfileBase=profilePage;
profilePage=function(){
  const base=foxShopProfileBase();
  return foxDesktop()?base.replace('</h1>','</h1><p><button class="link" onclick="foxOrderHistory()">История тестовых заказов</button></p>'):base;
};
function foxBundleList(rows, owned=false){
  if(!rows.length)return '';
  return '<ul aria-label="Работы в комплекте">'+rows.map(item=>{
    const current=byId(item.id);
    const link=current&&(owned||foxCanOpenDesktop(current))&&['arts','chapters'].includes(recordKind(current))
      ?btn(item.title,(recordKind(current)==='arts'?'art-':'chapter-')+item.id,'outline')
      :esc(item.title);
    return '<li>'+link+' <small>'+(isOwned(item.id)?'В библиотеке':'Не куплено')+'</small></li>';
  }).join('')+'</ul>';
}
function foxBundleTermsMarkup(terms){
  return typeof terms==='string'&&terms.trim()?'<section aria-label="Условия использования"><h3>Условия использования</h3><p>'+esc(terms)+'</p></section>':'';
}
function foxBundleDetails(bundle){
  const info=foxBundleComposition(bundle);
  if(!info)return '';
  if(info.invalid)return '<p class="notice">Состав сейчас недоступен. Комплект не может быть оформлен.</p>';
  const overlap=info.parts.some(part=>isOwned(part.id));
  const prices=info.parts.map(part=>foxKopecks(part.price)), bundlePrice=foxKopecks(bundle.price);
  const separate=prices.reduce((sum,price)=>sum+price,0);
  const comparable=!overlap&&prices.every(price=>Number.isSafeInteger(price)&&price>0)&&
    Number.isSafeInteger(separate)&&Number.isSafeInteger(bundlePrice)&&bundlePrice>0;
  const comparison=comparable?'<p>По отдельности: '+foxMoney(separate)+
    (separate>bundlePrice?' · Экономия: '+foxMoney(separate-bundlePrice):'')+'</p>':'';
  return foxBundleList(info.parts)+foxBundleTermsMarkup(bundle.bundleTerms)+(overlap?'<p class="notice">'+foxCartMessages.bundleOwned+'</p>':comparison);
}
const foxProductDetailBase=detailPage;
detailPage=function(id,kind){
  if (!foxDesktop() || kind!=='product') return foxProductDetailBase(id,kind);
  const files=foxOwnedProductFiles(id);
  if (!files) {
    const base=foxProductDetailBase(id,kind).replace('<h3>Состав набора</h3>',
      '<h3>Состав набора</h3>'+foxBundleDetails(byId(id)));
    return S.cart.includes(id) ? base.replace(`onclick="add('${id}')">В корзине</button>`, `onclick="go('cart')">В корзине</button>`) : base;
  }
  return fxShell('',`<div class="v4detail"><div class="v4crumb"><button class="btn outline" onclick="foxShopOpenLibrary()">← Моя библиотека</button></div>
    <section class="fxpanel v4detail-info"><span class="kicker">FOXIE / DIGITAL STORE</span><h1>${esc(foxOwnedProductSnapshot(id)?.title||'Купленный набор FOXIE')}</h1>
    <p>Ваша версия набора зафиксирована при покупке. Последующие изменения каталога не меняют её состав.</p>
    ${foxOwnedProductSnapshot(id)?.included?.length?'<h2>Работы из заказа</h2>'+foxBundleList(foxOwnedProductSnapshot(id).included,true):''}
    ${foxBundleTermsMarkup(foxOwnedProductSnapshot(id)?.terms)}
    <h2>Файлы из заказа</h2>${files.length?files.map((file,i)=>`<div class="rowline"><span><strong>${esc(file.name)}</strong><small> · ${esc(foxOrderFileMeta(file))}</small></span><button class="link" data-product="${esc(id)}" onclick="foxOwnedDownload(this.dataset.product,${i})">Скачать</button></div>`).join(''):'<p>В момент этой тестовой покупки файлы не были добавлены.</p>'}
    ${byId(id)?.image?img(byId(id).image,byId(id).title):''}</section></div>`);
};
function foxOwnedDownload(id,index) {
  const file=foxOwnedProductFiles(id)?.[index];
  if (!file || !fx43Media.test(file.data)) return;
  const link=document.createElement('a'), url=URL.createObjectURL(fx43Blob(file.data));
  link.href=url;link.download=file.name.replace(/[\/:*?"<>|\x00-\x1f]/g,'_');
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
const foxShopBase = shopPageV2;
shopPageV2 = function() { return foxDesktop() ? foxShopPage() : foxShopBase(); };
function foxShopCard(item) {
  const rights=foxEntitlement(item), inCart=S.cart.includes(item.id);
  const restricted=rights.basis==='club', granted=rights.unlocked;
  const image=foxShopPoster(item,rights);
  const wish = (S.wishlist||[]).includes(item.id);
  return `<article class="card fox-shop-card" data-fox-shop-item="${esc(item.id)}" ${foxAccessAttrs(item,rights)}><button class="cover" aria-label="Открыть ${esc(item.title)}" onclick="${openRecord(item)}">${img(image,item.title)}<span class="tag">${esc(rights.label)}</span></button>
    <button class="fox-shop-wish" aria-pressed="${wish}" aria-label="Список желаний: ${esc(item.title)}" onclick="foxShopWish('${item.id}')">${I('heart')}</button>
    <div class="card-body"><h3>${esc(item.title)}</h3><p>${esc(recordKind(item)==='chapters'&&item.spoiler?'Описание содержит спойлеры.':item.desc)}</p><div class="price-row"><b>${restricted?tierFor(item):foxMoney(foxKopecks(item.price))}</b>
    <button class="btn small" data-fox-shop-buy onclick="${granted||restricted?openRecord(item):inCart?"go('cart')":`add('${item.id}')`}">${I(restricted?'lock':'bag')} ${granted?'Открыть':restricted?'Превью':inCart?'В корзине':'Купить'}</button></div></div></article>`;
}
const foxShopWishPending=new Set();
async function foxShopWish(id) {
  if (!foxPublic(byId(id))||foxShopWishPending.has(id)) return;
  const source=document.activeElement, before=route(), action=source?.getAttribute('onclick');
  const section=source?.closest('section[data-ref]')?.dataset.ref;
  const scope=()=>section?document.querySelector('section[data-ref="'+CSS.escape(section)+'"]'):document;
  const matches=()=>[...(scope()?.querySelectorAll('.fox-shop-wish')||[])].filter(e=>e.getAttribute('onclick')===action);
  const instance=action?matches().indexOf(source):-1;
  foxShopWishPending.add(id);
  try{
    if (!await commitV4(() => {
      const list = S.wishlist || [];
      S.wishlist = list.includes(id) ? list.filter(x=>x!==id) : [...list,id];
    })||route()!==before)return;
    const restore=source===document.activeElement;
    render(false);
    if(restore&&instance>=0){
      const replacement=matches()[instance];
      (replacement||document.querySelector('[data-fox-shop-filter="access"]'))?.focus({preventScroll:true});
    }
  }finally{foxShopWishPending.delete(id);}
}
function foxShopSet(key,value) {
  if(!Object.hasOwn(foxShopDefaults,key))return;
  const trigger=document.activeElement;
  const focusKey=trigger?.dataset.foxShopFilter;
  foxShopFilters[key] = value;
  if (key === 'query') {
    const list=document.getElementById('fox-shop-list');
    if(list)list.innerHTML=foxShopResults();
    foxShopSyncReset();
  } else {
    if(key==='layout')try{sessionStorage.setItem('foxie-desktop-shop-layout',value);}catch(_){}
    render(false);
    if(focusKey)document.querySelector('[data-fox-shop-filter="'+CSS.escape(focusKey)+'"]')?.focus({preventScroll:true});
  }
}
function foxShopHasFilter(){
  return ['category','query','hero','price','access','sort'].some(key=>foxShopFilters[key]!==foxShopDefaults[key]);
}
function foxShopSyncReset(){
  const reset=document.querySelector('[data-fox-shop-filter="reset"]');
  if(reset)reset.hidden=!foxShopHasFilter();
}
function foxShopReset(){
  const layout=foxShopFilters.layout;
  Object.assign(foxShopFilters,foxShopDefaults,{layout});
  render(false);
  document.querySelector('[data-fox-shop-filter="query"]')?.focus({preventScroll:true});
}
function foxShopMatchesHero(item, name){
  if(name==='Все')return true;
  const h=heroes.find(hero=>hero[0]===name);
  return !!h&&foxHeroLinked(item,h);
}
function foxShopHits(f = foxShopFilters) {
  const query = f.query.trim().toLocaleLowerCase('ru');
  const hits = foxShopEntries().filter(item => {
    const type=foxShopType(item), price=foxKopecks(item.price);
    const searchable=[item.title,item.desc,item.hero,type,item.tags,item.heroes,item.characterIds,item.includes,item.contents]
      .flat(3).filter(value=>typeof value==='string').join(' ').toLocaleLowerCase('ru');
    return (f.category==='Все'||type===f.category) && foxShopMatchesHero(item,f.hero) &&
      (f.access==='Все'||(f.access==='Купленные'?isOwned(item.id):f.access==='Избранное'?(S.wishlist||[]).includes(item.id):type==='Клубные')) &&
      (f.price==='Любая'||type!=='Клубные'&&Number.isSafeInteger(price)&&price>0&&(f.price==='До 500 ₽'?price<=50000:price>50000)) &&
      (!query||query.split(/\s+/).every(word=>searchable.includes(word)));
  });
  const idTie=(a,b)=>String(a.id).localeCompare(String(b.id));
  const price=item=>foxShopType(item)==='Клубные'?null:foxKopecks(item.price);
  const comparePrice=(a,b,direction)=>{
    const x=price(a),y=price(b);
    return x===null?(y===null?idTie(a,b):1):y===null?-1:direction*(x-y)||idTie(a,b);
  };
  if (f.sort==='Сначала дешевле') hits.sort((a,b)=>comparePrice(a,b,1));
  if (f.sort==='Сначала дороже') hits.sort((a,b)=>comparePrice(a,b,-1));
  if (f.sort==='Новинки') hits.sort((a,b)=>fx43Date(b)-fx43Date(a)||idTie(a,b));
  return hits;
}
function foxShopResults() {
  const f=foxShopFilters, hits=foxShopHits(f);
  return hits.length?`<div class="fox-shop-cards ${f.layout==='list'?'fox-shop-list':''}">${(foxShopHasFilter()||f.layout==='list'?hits:hits.slice(0,4)).map(foxShopCard).join('')}</div>`:'<p class="empty" role="status">Товары по этим фильтрам не найдены.</p>';
}
function foxShopSelect(key,label,values) {
  return `<label>${label} <select aria-label="${label}" data-fox-shop-filter="${key}" onchange="foxShopSet('${key}',this.value)">${v2Options(values,foxShopFilters[key])}</select></label>`;
}

function foxShopBundle() {
  const items = foxShopQuote(foxShopEntries().map(item=>item.id)).items.slice(0,3);
  modal(`<h2>Подборка FOXIE</h2><ul>${items.map(item=>`<li>${esc(item.title)} · ${foxMoney(foxKopecks(item.price))}</li>`).join('')}</ul>
    ${items.length?`<button class="btn" onclick="foxShopOpenCheckout(${esc(JSON.stringify(items.map(item=>item.id)))})">Оформить выбранные материалы</button>`:'<p>Нет доступных материалов.</p>'}`);
}

const foxViewerBuyBase=ivBuyPrompt;
ivBuyPrompt=function() {
  if (!foxDesktop()) return foxViewerBuyBase();
  const item=ivCurrent(), session=IV;
  if (!item || access(item)) return;
  if (item.club || item.access==='club') {
    ivPopup(`<h2>FOXIE CLUB · ${tierFor(item)}</h2><p>Для этой работы нужен указанный уровень клуба или выше.</p><button class="ivprimary" onclick="ivFinish();go('club')">Посмотреть тарифы</button><button class="ivicon" onclick="ivDismiss()">Назад</button>`);
    return;
  }
  foxShopOpenCheckout([item.id],()=>{if (IV===session) ivUnlockReveal(item.id,session);},ivPopup);
};

/* Repository for desktop Reader records. The local adapter adopts the existing
 * v1 persisted fields: backups and the original compact Reader stay compatible. */
function foxCreateReaderRepository({state,commit,waitForWriter}) {
  const own=(map,id)=>map&&Object.hasOwn(map,id)?map[id]:undefined;
  const set=(map,id,value)=>Object.defineProperty(map,id,{value,writable:true,enumerable:true,configurable:true});
  const track=(id,mode)=>own(own(state().readingTracks,id),mode);
  const last=(id)=>own(state().readingState,id);
  const index=(id)=>own(state().progress,id);
  const finished=(id)=>state().finished?.includes(id)||false;
  const legacyBookmark=(id)=>own(state().mrBookmarks,id);
  const savedBookmarks=(id)=>own(state().foxBookmarks,id);
  const bookmarks=(id,legacyKey)=>{
    const entries=savedBookmarks(id);
    if(Array.isArray(entries))return entries;
    const old=legacyBookmark(id);
    return Number.isInteger(old)?[{id:'previous',index:old,key:legacyKey(old),note:''}]:[];
  };
  const same=(a,b)=>!!a&&a.index===b.index&&a.pageId===b.pageId&&a.scrollFraction===b.scrollFraction;
  const stage=Object.create(null);
  let draining=null;
  const storeProgress=({next,historical})=>{
    const data=state(),id=next.chapterId,mode=next.mode;
    if(same(track(id,mode),next))return;
    const prior=last(id);
    data.readingTracks??={};data.readingState??={};data.progress??={};
    const both=own(data.readingTracks,id)||{};
    set(data.readingTracks,id,both);
    if(historical&&!both.full)both.full=historical;
    if(prior&&['full','preview'].includes(prior.mode)&&!both[prior.mode])both[prior.mode]=prior;
    both[mode]=next;
    if(mode==='full'||!both.full){
      set(data.progress,id,next.index);
      set(data.readingState,id,next);
    }
  };
  async function flush(){
    if(draining)return draining;
    draining=Promise.resolve().then(async()=>{
      let ok=true;
      while(Object.keys(stage).length){
        // Do not take a speculative snapshot while checkout/another UI action
        // may still roll back. The adapter owns the actual write and warning.
        const waiting=waitForWriter();
        if(waiting)await waiting;
        const batch=Object.entries(stage).flatMap(([id,items])=>{
          delete stage[id];
          return Object.values(items);
        }).sort((a,b)=>a.sequence-b.sequence);
        if(batch.every(({next})=>same(track(next.chapterId,next.mode),next)))continue;
        ok=await commit(()=>batch.forEach(storeProgress))&&ok;
      }
      return ok;
    });
    try{return await draining;}finally{draining=null;}
  }
  let sequence=0;
  return Object.freeze({
    index,last,track,finished,bookmarks,legacyBookmark,
    trackedIds(){const data=state();return [...new Set(['progress','readingTracks','readingState'].flatMap(k=>Object.keys(data[k]||{})))];},
    isKnown(id){return index(id)!=null||!!own(state().readingTracks,id)||!!last(id)||
      !!savedBookmarks(id)?.length||legacyBookmark(id)!=null;},
    resume(id,mode,includeStaged=false){
      const prior=last(id);
      const get=m=>(includeStaged?stage[id]?.[m]?.next:null)||track(id,m);
      return get(mode)||(prior?.mode===mode?prior:null)||
        (mode==='full'?(get('preview')||(prior?.mode==='preview'?prior:null)):null);
    },
    stage(next,historical){
      const pending=stage[next.chapterId]?.[next.mode];
      if(same(pending?.next||track(next.chapterId,next.mode),next))return;
      (stage[next.chapterId]??=Object.create(null))[next.mode]={next,historical,sequence:++sequence};
    },
    flush,
    saveBookmark(id,entry,legacyKey,locate){
      return commit(()=>{
        const data=state(), existing=bookmarks(id,legacyKey);
        const duplicate=existing.find(row=>row.key===entry.key&&locate(row)===entry.index);
        const next={...entry,id:duplicate?.id||entry.id};
        set(data.foxBookmarks??={},id,[...existing.filter(row=>row.id!==next.id),next]);
        set(data.mrBookmarks??={},id,next.index);
      });
    },
    removeBookmark(id,entryId,legacyKey,locate){
      return commit(()=>{
        const data=state(), list=bookmarks(id,legacyKey).filter(row=>row.id!==entryId);
        set(data.foxBookmarks??={},id,list);
        const position=list.length?locate(list.at(-1)):-1;
        if(position>=0)set(data.mrBookmarks??={},id,position);else if(data.mrBookmarks)delete data.mrBookmarks[id];
      });
    },
    toggleFinished(id){
      return commit(()=>{
        const data=state();
        data.finished=finished(id)?data.finished.filter(item=>item!==id):[...data.finished,id];
      });
    },
  });
}
const foxReaderRepository=foxCreateReaderRepository({
  state:()=>S,commit:change=>commitV4(change),
  waitForWriter:()=>fxCommitBusy?(async()=>{
    while(fxCommitBusy){
      await fxWriteTail.catch(()=>{});
      if(fxCommitBusy)await new Promise(done=>setTimeout(done,0));
    }
  })():null,
});

const foxMangaBase = mangaPageV2;
mangaPageV2 = function() { return foxDesktop() ? foxMangaPage() : foxMangaBase(); };
const foxMangaState = {tab:'Все тайтлы', sort:'По каталогу', layout:'grid', resume:0, recommended:0};
const foxMangaTabs = ['Все тайтлы','Основные истории','Побочные сюжеты','Онгоинги','Завершённые','Бесплатные','Платные','Моя библиотека'];
const foxMangaChapters = () => S.chapters.filter(foxPublic);
const foxMangaConcepts = [['Мир лисичек',0],['Тени Миднайт',1],['Ночные эфиры',2],['Неоновый ритм',3],['Лунный контракт',4]];
function foxMangaSeries() {
  const groups = new Map(foxMangaConcepts.map(([name,art])=>[name,{name,art,chapters:[]}]));
  for (const chapter of foxMangaChapters()) {
    const name=chapter.series||'Мир лисичек';
    if (!groups.has(name)) groups.set(name,{name,chapters:[]});
    groups.get(name).chapters.push(chapter);
  }
  for (const group of groups.values()) group.chapters.sort((a,b)=>(a.volume||1)-(b.volume||1)||(a.chapterNumber||1)-(b.chapterNumber||1)||a.id.localeCompare(b.id));
  return [...groups.values()];
}
const foxMangaFree = c => !c.club && c.access!=='club' && (c.access==='free'||(!c.price&&c.access!=='paid'));
const foxMangaCover = group => group.art==null ? foxMangaChapterCover(group.chapters[0]) : V3['manga'+group.art];
const foxMangaChapterCover = c => access(c)||c.coverPublic ? c.image : c.preview||V3.chapter;
function foxMangaSelect(key,value) {
  const active=document.activeElement, selection=active?.getAttribute('onclick')||active?.getAttribute('onchange')||'';
  foxMangaState[key]=value;render(false);
  if(!selection.startsWith("foxMangaSelect('"+key+"'"))return;
  const destination={
    tab:'.fxbar button[aria-pressed=true]',
    sort:'select[aria-label="Сортировка серий"]',
    layout:'.fxbar button[onclick^="foxMangaSelect(\'layout\'"]',
    resume:'[data-ref="V4-03"]',
    recommended:'[data-ref="V4-08"]'
  }[key];
  if(!destination)return;
  // Carousel arrows re-render in place but have new absolute indexes. Retain
  // the operation (left/right) rather than the old target index.
  if(key==='resume'||key==='recommended'){
    const section=document.querySelector(destination);
    [...(section?.querySelectorAll('button.link')||[])].find(el=>el.textContent===active.textContent)?.focus({preventScroll:true});
  }else document.querySelector('#fox-manga-catalog '+destination)?.focus({preventScroll:true});
}
function foxMangaFiltered() {
  const f=foxMangaState, groups=foxMangaSeries();
  const options = {
    'Основные истории':g=>g.chapters.some(c=>!c.spinOff),
    'Побочные сюжеты':g=>g.chapters.some(c=>c.spinOff || c.short),
    'Онгоинги':g=>g.chapters.some(c=>c.seriesStatus==='ongoing'),
    'Завершённые':g=>g.chapters.some(c=>c.seriesStatus==='completed'),
    'Бесплатные':g=>g.chapters.some(foxMangaFree),
    'Платные':g=>g.chapters.some(c=>!foxMangaFree(c)),
    'Моя библиотека':g=>g.chapters.some(c=>isOwned(c.id)||foxReaderRepository.index(c.id)!=null||S.favorites.includes(c.id))
  };
  return groups.map((group,index)=>({group,index})).filter(({group})=>!options[f.tab]||options[f.tab](group)).sort((a,b)=>{
    if (f.sort==='По названию') return a.group.name.localeCompare(b.group.name,'ru');
    if (f.sort==='По новизне') return Math.max(0,...b.group.chapters.map(fx43Date))-Math.max(0,...a.group.chapters.map(fx43Date));
    return a.index-b.index;
  });
}
function foxMangaSeriesCard(group,index) {
  const available=group.chapters.length;
  return `<article class="card"><button class="cover" onclick="foxMangaOpen(${index})">${img(foxMangaCover(group),group.name)}<span class="tag">${available?'Из каталога':'Концепт'}</span></button>
    <div class="card-body"><h3>${esc(group.name)}</h3><p>${available?esc(group.chapters[0].desc):'История ещё не опубликована.'}</p>
    <small>${available?I('book')+' '+available+' гл.':''}</small><button class="btn small ${available?'':'outline'}" onclick="foxMangaOpen(${index})">${available?'Открыть серию':'Подробнее'}</button></div></article>`;
}
function foxMangaOpen(index) {
  const group=foxMangaSeries()[index];
  if (!group) return;
  if (!group.chapters.length) {info(group.name,'Концепт произведения. Опубликованных глав пока нет.');return;}
  go('series-'+group.chapters[0].id);
}

function foxMangaFollowIds(group){
  return [...S.chapters,...(S.archive||[])].filter(c=>recordKind(c)==='chapters'&&(c.series||'Мир лисичек')===group.name).map(c=>c.id);
}
async function foxMangaFollow(id) {
  const group=foxMangaSeries().find(g=>g.chapters.some(c=>c.id===id));
  if(!group)return;
  const aliases=new Set(foxMangaFollowIds(group)), main=group.chapters[0].id;
  if(await commitV4(()=>{
    const list=S.seriesFollows||[];
    S.seriesFollows=list.some(key=>aliases.has(key))?list.filter(key=>!aliases.has(key)):[...list,main];
  })){
    if(route().startsWith('series-')){
      render(false);
      document.querySelector('[data-series-follow="'+CSS.escape(main)+'"]')?.focus({preventScroll:true});
    }
  }
}
function foxMangaJump(tab){
  foxMangaSelect('tab',tab);
  foxClubJump('fox-manga-catalog');
}
/* Reading history is not an entitlement. Keep a locked entry and its full-track
 * position visible after expiry; only Reader's access gate may load its pages. */
function foxMangaLibraryChapters(){
  return [...new Set([...S.chapters,...(S.archive||[])].filter(c=>recordKind(c)==='chapters').map(c=>c.id))]
    .map(id=>foxLicensedRecord(id)).filter(foxReaderCanOpen);
}
function foxMangaKnown(c){
  return foxReaderRepository.isKnown(c.id)||S.favorites?.includes(c.id);
}
// Numeric-only backups carry no page identity or timestamp. For an inaccessible
// club chapter this is historical full progress only when it cannot be a
// currently available fragment (or the old reader already marked it complete).
// This projection never grants access and does not write during rendering.
function foxReaderHistoricalClubPosition(chapter,rights=foxEntitlement(chapter)){
  const id=chapter.id,index=foxReaderRepository.index(id);
  if(rights.unlocked||rights.basis!=='club'||!Number.isInteger(index)||index<0||
     foxReaderRepository.last(id)||foxReaderRepository.track(id,'full')||foxReaderRepository.track(id,'preview')||
     (index<rights.pageLimit&&!foxReaderRepository.finished(id)))return null;
  return {chapterId:id,pageId:'',index,scrollFraction:0,mode:'full',updatedAt:0};
}
function foxMangaReadingRows(){
  return foxReaderRepository.trackedIds()
    .map(id=>foxLicensedRecord(id)).filter(foxReaderCanOpen).map(chapter=>{
      const rights=foxEntitlement(chapter),locked=!rights.unlocked;
      const historical=foxReaderHistoricalClubPosition(chapter,rights);
      const prior=foxReaderRepository.last(chapter.id);
      const full=foxReaderRepository.track(chapter.id,'full')||(prior?.mode==='full'?prior:null)||historical;
      const mode=rights.unlocked||locked&&full?'full':'preview',saved=historical||foxReaderProgressAt(chapter.id,mode);
      const limit=mode==='full'?chapter.pages?.length||0:rights.pageLimit;
      // Resolve historical identity without relaxing mrLimit or rendering originals.
      const ix=saved?.pageId?(chapter.pages||[]).findIndex((_,i)=>foxReaderPageIdentity(chapter,i)===saved.pageId):-1;
      const oldIndex=foxReaderRepository.index(chapter.id);
      const legacy=Number.isInteger(oldIndex)&&(mode==='full'||!full)?oldIndex:0;
      const position=Math.max(0,Math.min(Math.max(0,limit-1),ix>=0?ix:saved?.pageId?0:saved?.index??legacy));
      return {chapter,limit,mode,position,locked,finished:mode==='full'&&foxReaderRepository.finished(chapter.id),at:saved?.updatedAt||0};
    }).filter(row=>row.limit>0||row.locked&&row.chapter.pages?.length).sort((a,b)=>b.at-a.at);
}
function foxMangaAccessLabel(c){
  const rights=foxEntitlement(c);
  return rights.basis==='club'&&!rights.unlocked
    ? `${!clubActive()&&S.clubUntil&&Number(S.clubUntil)<=Date.now()?'Клуб истёк · ':''}Доступ по тарифу ${rights.minTier}`
    : rights.label;
}
function foxMangaOpenRequiredTier(id){
  const chapter=foxLicensedRecord(id),rights=foxEntitlement(chapter);
  if(!foxDesktop()||!rights.canOpen||rights.basis!=='club'||rights.unlocked)return;
  foxClubOpenCheckout(rights.minTier);
}
function foxMangaOpenLibraryChapter(id){
  const chapter=foxLicensedRecord(id),rights=foxEntitlement(chapter);
  if(rights.canOpen&&rights.basis==='club'&&!rights.unlocked&&!rights.pageLimit)foxMangaOpenRequiredTier(id);
  else openChapter(id);
}
function foxMangaRow(c) {
  return `<button class="fox-manga-row fxpanel" data-chapter-id="${esc(c.id)}" onclick="foxMangaOpenLibraryChapter(this.dataset.chapterId)">${img(foxMangaChapterCover(c),c.title)}<span><b>${esc(c.title)}</b><small>Том ${Number(c.volume)||1} · глава ${Number(c.chapterNumber)||1}</small></span><span>${!c.pages?.length?'Готовится':access(c)?foxReaderRepository.finished(c.id)?'Прочитано':'Читать':esc(c.club||c.access==='club'?foxMangaAccessLabel(c):foxReaderTierLabel(c))} ›</span></button>`;
}
function foxMangaLibrary() {
  const chapters=foxMangaLibraryChapters(), known=foxMangaKnown;
  const club=c=>c.club||c.access==='club';
  const sections=[
    ['Приобретённые главы',chapters.filter(c=>isOwned(c.id))],
    ['Сохранённые бесплатные',chapters.filter(c=>foxMangaFree(c)&&known(c)&&!isOwned(c.id))],
    ['Клубные главы',chapters.filter(c=>club(c)&&!isOwned(c.id)&&(access(c)||known(c)))],
    ['Начатые',foxMangaReadingRows().filter(row=>!row.finished).map(row=>row.chapter)]
  ];
  return `<div class="fox-manga-library" ${foxMangaState.layout==='list'?'style="grid-template-columns:minmax(0,1fr)"':''}>${sections.map(([title,items])=>`<section class="fxsection"><h3>${title}</h3>${items.map(foxMangaRow).join('')||'<p class="empty">Глав пока нет.</p>'}</section>`).join('')}</div>`;
}

const foxReaderStateBase=mrState, foxReaderSettingsBase=mrSettings;
const foxReaderInStudio=()=>!!MR?.foxStudioPreview;
mrState=function() {
  foxReaderStateBase();
  if (!foxDesktop()) return;
  for (const key of ['brightness','contrast']) mr.style.setProperty('--fox-reader-'+key,Math.min(1.6,Math.max(.5,Number(mrPrefs[key])||1)));
};
mrSettings=function() {
  foxReaderSettingsBase();
  if (!foxDesktop()) return;
  const card=mr.querySelector('.mr-dialog .mr-card');
  if (!card) return;
  card.insertAdjacentHTML('beforeend', ['brightness','contrast'].map((key,i)=>`<label>${['Яркость','Контраст'][i]}<input type="range" min=".5" max="1.6" step=".05" value="${Number(mrPrefs[key])||1}" oninput="mr.style.setProperty('--fox-reader-${key}',this.value)" onchange="foxReaderLook('${key}',this.value)"></label>`).join(''));
};
function foxReaderLook(key,value) {
  mrPrefs[key] = Math.min(1.6,Math.max(.5,Number(value)||1));
  if(!foxReaderInStudio())foxSettingsSave('foxie-reader-prefs',{[key]:mrPrefs[key]},mrPrefs);
}
const foxReaderBuyBase=mrBuyPrompt;
mrBuyPrompt=function() {
  if (!foxDesktop()) return foxReaderBuyBase();
  if(foxReaderInStudio())return;
  const chapter=mrChapter(), session=MR;
  if (!chapter || access(chapter)) return;
  if (chapter.club||chapter.access==='club') {
    mrDialog(`<h2>Тариф ${tierFor(chapter)}</h2><p>Доступ к этой главе входит в FOXIE CLUB.</p><button class="mr-cta" onclick="mrDismiss();foxMangaOpenRequiredTier(MR.id)">Посмотреть тарифы</button>`);
    return;
  }
  foxShopOpenCheckout([chapter.id],()=>{
    if (MR===session && access(chapter)) {
      // Render against the new rights before any previous preview strip can intercept the jump.
      MR.index=Math.max(0,Math.min(chapter.pages.length-1,Math.max(MR.index,Number(chapter.previewPages)||0)));
      MR.end=false;MR.zoom=1;MR.x=MR.y=0;MR.foxFraction=0;
      mrRender();
      (mr.querySelector('[data-mr-thumb="'+MR.index+'"]')||mr.querySelector('[data-mr-close]'))?.focus({preventScroll:true});
    }
  },mrDialog);
};

/* Keep legacy bookmark storage readable, but locate desktop bookmarks by page identity
   so a CBR-style reorder or insertion cannot silently move a user's note. */
function foxPageKey(c,i) {
  const page=c.pages[i];
  const authored=c.pageIds?.[i];
  if(typeof authored==='string' && authored && c.pageIds.indexOf(authored)===c.pageIds.lastIndexOf(authored)) return 'author:'+authored;
  if(typeof page!=='string') return '';
  let hash=2166136261;
  for(let offset=0;offset<page.length;offset++) hash=Math.imul(hash^page.charCodeAt(offset),16777619);
  return 'image:'+page.length+':'+(hash>>>0).toString(36);
}
function foxBookmarkIndex(c,entry) {
  const live=mrLimit(c);
  if (!Number.isInteger(entry.index)) return -1;
  if (entry.index<live && entry.index>=0 && (!entry.key||foxPageKey(c,entry.index)===entry.key)) return entry.index;
  return entry.key ? c.pages.slice(0,live).findIndex((_,i)=>foxPageKey(c,i)===entry.key) : -1;
}
function foxReaderBookmarks(c) {
  return foxReaderRepository.bookmarks(c.id,index=>foxPageKey(c,index));
}
const foxOldBookmark=mrBookmark, foxOldPagePicker=mrPagePicker, foxOldContents=mrContents, foxReaderBaseRender=mrRender;
mrBookmark=function() {
  if(!foxDesktop()) return foxOldBookmark();
  if(foxReaderInStudio())return;
  return foxBookmarkDialog();
};
mrPagePicker=function(){
  if(!foxDesktop())return foxOldPagePicker();
  const c=mrChapter(), n=mrLimit(c);
  if(!c||!n)return;
  const entries=foxReaderBookmarks(c).map(entry=>foxBookmarkIndex(c,entry)).filter(index=>index>=0);
  const latest=entries.at(-1);
  mrDialog(`<h2>Страницы</h2><div class="mr-row">${Array.from({length:n},(_,i)=>`<button class="mr-icon ${i===MR.index?'on':''}" onclick="mrJump(${i})"${i===MR.index?' aria-current="page"':''}>${i+1}</button>`).join('')}</div>
    ${latest!=null?`<button class="mr-cta" onclick="mrJump(${latest})">К закладке · ${latest+1}</button>`:''}
    ${!foxReaderInStudio()?'<button class="mr-icon" onclick="foxBookmarkDialog()">Все закладки</button>':''}`);
};
mrContents=function(){
  if(!foxDesktop())return foxOldContents();
  const c=mrChapter();
  if(!c)return;
  const chapters=mrSeries(c);
  if(!chapters.some(entry=>entry.id===c.id))chapters.unshift(c);
  mrDialog(`<h2>${esc(c.series||'Содержание')}</h2>${chapters.map(entry=>`<button class="mr-chapter ${entry.id===c.id?'on':''}" data-reader-chapter="${esc(entry.id)}" ${entry.id===c.id?'aria-current="true"':''} onclick="foxReaderChooseChapter(this.dataset.readerChapter)"><span>${esc(entry.title)}<br><small>${entry.pages?.length||0} стр.</small></span><span>${!entry.pages?.length?'Готовится':access(entry)?foxReaderRepository.finished(entry.id)?'✓':'Читать':esc(foxReaderTierLabel(entry))}</span></button>`).join('')}`);
};
function foxReaderChooseChapter(id){
  if(MR?.id===id){mrDismiss();return;}
  const next=foxLicensedRecord(id);
  if(!foxReaderCanOpen(next))return;
  if(!next.pages?.length){
    mrDialog(`<h2>${esc(next.title)}</h2><p>Страницы ещё не опубликованы.</p><button class="mr-icon" onclick="mrContents()">К содержанию</button>`);
    return;
  }
  openReader(id,undefined,'contents');
}
function foxBookmarkDialog() {
  if(foxReaderInStudio())return;
  const c=mrChapter();
  if(!c||!mrLimit(c))return;
  const entries=[...foxReaderBookmarks(c)].map(entry=>({entry,index:foxBookmarkIndex(c,entry)})).sort((a,b)=>(a.index<0?Infinity:a.index)-(b.index<0?Infinity:b.index));
  mrDialog(`<h2>Закладки</h2>${MR.end?'<p>Выберите закладку, чтобы вернуться к сохранённой странице.</p>':`<form onsubmit="foxBookmarkSave(event)" class="fox-bookmark-form">
    <label>Заметка к странице ${MR.index+1}<input maxlength="160" name="note"></label><button class="mr-cta">Сохранить закладку</button></form>`}
    <ul class="fox-reader-bookmarks">${entries.map(({entry,index})=>{
      return `<li>${index>=0?`<button class="mr-icon" onclick="mrJump(${index})">Страница ${index+1}</button>`:'<span>Страница сейчас недоступна</span>'} ${esc(entry.note)}
        <button class="mr-icon" data-bookmark="${esc(entry.id)}" onclick="foxBookmarkRemove(this.dataset.bookmark)">Удалить</button></li>`;
    }).join('') || '<li>Закладок пока нет.</li>'}</ul>`);
}
async function foxBookmarkSave(event) {
  event.preventDefault();
  const c=mrChapter(),index=MR?.index,form=event.currentTarget,session=MR;
  if(!c||MR.end||!Number.isInteger(index)||index<0||index>=mrLimit(c))return;
  const note=String(new FormData(form).get('note')||'').trim().slice(0,160);
  if(await foxReaderRepository.saveBookmark(c.id,{id:uid(),index,key:foxPageKey(c,index),note},
      i=>foxPageKey(c,i),row=>foxBookmarkIndex(c,row))&&MR===session&&form.isConnected)foxBookmarkDialog();
}
async function foxBookmarkRemove(id) {
  const c=mrChapter(),session=MR,dialog=mr.querySelector('.mr-dialog .mr-card');
  if(!c)return;
  if(await foxReaderRepository.removeBookmark(c.id,id,i=>foxPageKey(c,i),row=>foxBookmarkIndex(c,row))&&
      MR===session&&dialog?.isConnected)foxBookmarkDialog();
}
const foxReaderBaseSeries=mrSeries;
mrSeries=function(c) {
  return foxDesktop()?foxReaderBaseSeries(c).filter(foxPublic):foxReaderBaseSeries(c);
};
const foxReaderBaseOpen=mrOpen;
mrOpen=function(id,index) {
  const chapter=byId(id);
  if(foxDesktop()&&chapter&&!isOwned(id)&&(chapter.draft||chapter.status==='draft'||!foxClubPublished(chapter))) {
    toast('Эта глава ещё не опубликована.');return;
  }
  foxReaderBaseOpen(id,index);
};
function foxAuthoredPanels(chapter,index) {
  if(index<0||index>=mrLimit(chapter))return [];
  const panels=chapter.panels?.[index];
  return Array.isArray(panels)?panels.filter(p=>p&&[p.x,p.y,p.w,p.h].every(Number.isFinite)&&p.x>=0&&p.y>=0&&p.w>=.02&&p.h>=.02&&p.x+p.w<=1.0001&&p.y+p.h<=1.0001).slice(0,45):[];
}
mrRender=function() {
  foxReaderBaseRender();
  const c=mrChapter();
  if(!foxDesktop()||!c||MR.end||!foxAuthoredPanels(c,MR.index).length)return;
  mr.querySelector('.mr-top')?.insertAdjacentHTML('beforeend',mrIcon('image','Кадры на этой странице','foxReaderPanel(0)'));
};
function foxReaderPanel(index) {
  const chapter=mrChapter(), pageIndex=MR?.index;
  if (!chapter||!Number.isInteger(pageIndex)) return;
  const list=foxAuthoredPanels(chapter,pageIndex), p=list[index];
  if (!p) return;
  mrDialog(`<h2>Кадр ${index+1} из ${list.length} · страница ${pageIndex+1}</h2>
    <div class="fox-panel-frame"><img alt="Кадр страницы ${pageIndex+1}" src="${safeimg(chapter.pages[pageIndex])}"></div>
    <div class="mr-row"><button class="mr-icon" ${index===0?'disabled':''} onclick="foxReaderPanel(${index-1})">‹ Предыдущий кадр</button>
    <button class="mr-icon" ${index===list.length-1?'disabled':''} onclick="foxReaderPanel(${index+1})">Следующий кадр ›</button></div>`);
  const frame=mr.querySelector('.fox-panel-frame'), image=frame?.querySelector('img');
  const fit=()=>{if(image.naturalWidth) frame.style.aspectRatio=(image.naturalWidth*p.w)+' / '+(image.naturalHeight*p.h);};
  if(image) {
    Object.assign(image.style,{width:`${100/p.w}%`,height:`${100/p.h}%`,left:`${-100*p.x/p.w}%`,top:`${-100*p.y/p.h}%`});
    if (image.complete) fit(); else image.addEventListener('load',fit,{once:true});
  }
}

/* Access-aware desktop Reader. The frozen handset implementation stays on the
 * V4.4.0 branches; this renderer mounts a small image window for long chapters. */
const foxReaderLegacyLimit=mrLimit, foxReaderLegacyJump=mrJump, foxReaderLegacyStep=mrStep;
const foxReaderLegacyProgress=mrSaveProgress, foxReaderLegacyClose=mrClose;
const foxReaderLegacyEntry=openChapter, foxReaderLegacyMark=mrMark;
const foxReaderLegacyDialog=mrDialog, foxReaderLegacyDismiss=mrDismiss;
const foxReaderLegacyFinish=mrFinishCard;
const foxReaderPageHashCache=new WeakMap();
function foxReaderPageIdentity(chapter,index) {
  const page=chapter?.pages?.[index], author=chapter?.pageIds?.[index];
  if(typeof author==='string' && author && chapter.pageIds.indexOf(author)===chapter.pageIds.lastIndexOf(author))return 'author:'+author;
  if(typeof page!=='string')return '';
  let cache=foxReaderPageHashCache.get(chapter);
  if(!cache){cache=new Map();foxReaderPageHashCache.set(chapter,cache);}
  // Cache only the fingerprint by image text, not an array of decoded images.
  if(!cache.has(page))cache.set(page,foxPageKey(chapter,index));
  return cache.get(page);
}
function foxReaderPublished(chapter){return foxPublic(chapter)}
function foxReaderCanOpen(chapter){return !!chapter&&!foxRetiredMangaDemo(chapter)&&recordKind(chapter)==='chapters'&&foxEntitlement(chapter).canOpen;}
mrLimit=function(chapter) {
  if(!foxDesktop())return foxReaderLegacyLimit(chapter);
  return foxReaderCanOpen(chapter)?foxEntitlement(chapter).pageLimit:0;
};
function foxReaderFindPage(chapter,pageId,hint) {
  const limit=mrLimit(chapter);
  if(!pageId||!limit)return -1;
  if(Number.isInteger(hint)&&hint>=0&&hint<limit&&foxReaderPageIdentity(chapter,hint)===pageId)return hint;
  if(typeof pageId!=='string')return -1;
  const direct=Array.isArray(chapter.pageIds)?chapter.pageIds.findIndex(id=>id===pageId||'author:'+id===pageId):-1;
  if(direct>=0&&direct<limit&&foxReaderPageIdentity(chapter,direct)===(pageId===chapter.pageIds[direct]?'author:'+pageId:pageId))return direct;
  if(!pageId.startsWith('image:'))return -1;
  const [,length]=pageId.split(':');
  for(let i=0;i<limit;i++)if(String(chapter.pages[i]?.length)===length&&foxReaderPageIdentity(chapter,i)===pageId)return i;
  return -1;
}
function foxReaderProgressAt(id,mode){
  return foxReaderRepository.resume(id,mode);
}
function openReader(chapterId,pageId,context) {
  if(!foxDesktop())return foxReaderLegacyEntry(chapterId,typeof pageId==='number'?pageId:undefined);
  if(foxReaderInStudio())return;
  const c=foxLicensedRecord(chapterId,foxContentRepository.reader('chapters',chapterId)||null);
  if(!foxReaderCanOpen(c)){toast('Эта глава недоступна или ещё не опубликована.');return;}
  if(!Array.isArray(c.pages)||!c.pages.length){
    info(c.title,'Страницы ещё не опубликованы. Вернитесь к каталогу, чтобы выбрать другую главу.');
    return;
  }
  const mode=access(c)?'full':'preview',saved=foxReaderRepository.resume(c.id,mode,true), explicit=(typeof pageId==='number'&&Number.isFinite(pageId))||typeof pageId==='string';
  const position=typeof pageId==='number'&&Number.isFinite(pageId)?Math.trunc(pageId):foxReaderFindPage(c,typeof pageId==='string'?pageId:saved?.pageId,saved?.index);
  const legacy=foxReaderRepository.last(c.id), oldIndex=foxReaderRepository.index(c.id);
  const fallback=Number.isInteger(saved?.index)?saved.index:mode==='preview'&&(legacy?.mode==='full'||foxReaderHistoricalClubPosition(c))?0:Number.isInteger(oldIndex)?oldIndex:0;
  const index=Math.max(0, Math.min(Math.max(0,mrLimit(c)-1), position<0?fallback:position));
  if(MR)foxReaderFlush();
  const restore=!explicit&&saved?.index!=null&&(!saved.pageId||position>=0)&&Number.isFinite(saved.scrollFraction)?saved.scrollFraction:0;
  foxReaderOpenIntent={id:c.id, fraction:restore, context:context||route()};
  try{return foxReaderBaseOpen(c.id,index);}finally{foxReaderOpenIntent=null;}
}
let foxReaderOpenIntent=null;
openChapter=function(id,index){return foxDesktop()?openReader(id,index,route()):foxReaderLegacyEntry(id,index);};
mrOpen=function(id,index){return foxDesktop()?openReader(id,index,route()):foxReaderBaseOpen(id,index);};

function foxReaderCount(chapter,index) {
  if(foxReaderInStudio())return (index+1)+' / '+mrLimit(chapter)+(mrLimit(chapter)<MR.foxStudioPreview.total?' доступных · '+MR.foxStudioPreview.total+' всего':'');
  return (index+1)+' / '+mrLimit(chapter)+(!access(chapter)?' доступных · '+chapter.pages.length+' всего':'');
}
function foxReaderTierLabel(c){return c.club||c.access==='club'?'Доступ по тарифу '+tierFor(c):money(c.price);}
// Reader selection stays on its page ID; spreads are a separate layout partition.
function foxReaderSpread(chapter,index){
  const n=mrLimit(chapter);
  if(!n||mrPrefs.mode!=='double')return [index,index];
  const layout=chapter.spread;
  const singles=new Set([
    ...(Array.isArray(layout?.singlePages)?layout.singlePages:[]),
    ...(Array.isArray(chapter.spreads)?chapter.spreads.flatMap(group=>{
      const pages=Array.isArray(group)?group:group?.pages;
      return Array.isArray(pages)&&pages.length===1?pages:
        group?.single===true&&group.pageId!=null?[group.pageId]:[];
    }):[])
  ]);
  const isSingle=i=>{
    const id=Array.isArray(chapter.pageIds)?chapter.pageIds[i]:null;
    return (i===0&&(mrPrefs.coverAlone||layout?.coverAlone===true))||
      singles.has(i)||(typeof id==='string'&&(singles.has(id)||singles.has('author:'+id)));
  };
  for(let first=0;first<n;){
    const last=first+1<n&&!isSingle(first)&&!isSingle(first+1)?first+1:first;
    if(index<=last)return [first,last];
    first=last+1;
  }
  return [index,index];
}
function foxReaderOrdinal(bounds,direction){
  const [first,last]=bounds, spread=first===last?[first]:[first,last];
  return direction<0?spread.reverse():spread;
}
function foxReaderThumbs(c,strip) {
  if(!MR||!strip)return;
  const n=mrLimit(c), start=Math.max(0,Math.min(MR.index-5,n-11)), end=Math.min(n,start+11);
  const signature=[c.id,start,end,MR.index,access(c)].join(':');
  if(strip.dataset.window===signature)return;
  const previous=strip.querySelector(':focus')?.getAttribute('data-mr-thumb');
  strip.dataset.window=signature;
  strip.innerHTML=Array.from({length:Math.max(0,end-start)},(_,k)=>{
    const i=start+k;const current=i===MR.index;
    return `<button class="mr-thumb ${current?'on':''}" data-mr-thumb="${i}" aria-label="Страница ${i+1}" ${current?'aria-current="page"':''} onclick="mrJump(${i})"><img loading="lazy" decoding="async" src="${safeimg(c.pages[i])}" alt=""><b>${i+1}</b></button>`;
  }).join('')+(!foxReaderInStudio()&&!access(c)?'<button class="mr-thumb" onclick="mrBuyPrompt()" aria-label="Открыть полную главу">'+I('lock')+'</button>':'');
  if(previous!=null)strip.querySelector(`[data-mr-thumb="${previous}"]`)?.focus({preventScroll:true});
  mrCenter();
}
function foxReaderUpdate(c) {
  if(!MR)return;
  const count=mr.querySelector('#mrCount');
  if(count)count.textContent=MR.end?(access(c)?'Конец':'Граница доступа'):foxReaderCount(c,MR.index);
  const range=mr.querySelector('.mr-progress input');
  if(range){
    range.value=MR.index;
    range.setAttribute('aria-valuetext',foxReaderCount(c,MR.index));
  }
  foxReaderThumbs(c,mr.querySelector('.mr-strip'));
  const panelControl=mr.querySelector('[data-fox-reader-panels]');
  if(panelControl)panelControl.hidden=MR.end||!foxAuthoredPanels(c,MR.index).length;
}
function foxReaderImageMarkup(page,i) {
  return `<img data-fox-page="${i}" decoding="async" src="${safeimg(page)}" alt="Страница ${i+1}" draggable="false">`;
}
function foxReaderWatchImage(im,c,session,stage) {
  const index=Number(im.dataset.foxPage);
  const ready=()=>{
    if(MR!==session||MR.id!==c.id||!stage.isConnected||!im.isConnected||index>=mrLimit(c)||!im.naturalWidth)return;
    const displayed=mrPrefs.mode!=='scroll'||(im.getBoundingClientRect().bottom>stage.getBoundingClientRect().top&&im.getBoundingClientRect().top<stage.getBoundingClientRect().bottom);
    if(!displayed)return;
    if(index===c.pages.length-1){MR.foxLastSeen=true;foxReaderEndSync();}
    if(index===MR.index)mrSaveProgress();
  };
  const failed=()=>{
    if(MR!==session||!im.isConnected)return;
    const parent=im.parentElement;
    if(parent.querySelector('[data-fox-retry="'+index+'"]'))return;
    const retry=document.createElement('button');
    retry.className='mr-icon fox-reader-retry';
    retry.dataset.foxRetry=String(index);
    retry.textContent='Не удалось открыть страницу '+(index+1)+' · Повторить';
    retry.onclick=()=>{retry.remove();const src=safeimg(c.pages[index]);im.removeAttribute('src');im.src=src;};
    parent.append(retry);
  };
  im.addEventListener('load',ready);
  im.addEventListener('error',failed);
  im.foxReaderReady=ready;
  if(im.complete){if(im.naturalWidth)ready();else if(im.getAttribute('src'))failed();}
}
function foxReaderSlotSize(c,index,original=false) {
  const size=c.pageSizes?.[index]??c.pageDimensions?.[index]??(original&&typeof foxRasterDimensions==='function'?foxRasterDimensions(c.pages[index]):null);
  const w=Array.isArray(size)?size[0]:size?.width;
  const h=Array.isArray(size)?size[1]:size?.height;
  const valid=Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0;
  return {ratio:valid?Math.max(.25,Math.min(4,w/h)):2/3,native:valid?Math.min(8192,w):550};
}
function foxReaderScrollPage(c,index,fit){
  const size=foxReaderSlotSize(c,index,fit==='original');
  return `<div class="mr-page" data-mr-page="${index}" style="--fox-page-native:${size.native}px"><div class="fox-reader-slot" style="--fox-page-ratio:${size.ratio}"></div><small>${foxReaderCount(c,index)}</small></div>`;
}
function foxReaderLocateStage(stage,c,index,fraction=0) {
  const slot=stage.querySelector('[data-mr-page="'+index+'"]');
  if(!slot)return;
  const frame=slot.firstElementChild, stageTop=stage.getBoundingClientRect().top;
  const top=frame.getBoundingClientRect().top-stageTop+stage.scrollTop;
  const anchor=fraction>0?Math.min(stage.clientHeight*.35,260):0;
  stage.scrollTop=Math.max(0,top+Math.min(.999,Math.max(0,fraction))*frame.offsetHeight-anchor);
}
function foxReaderScroll(stage,c,session,restoreFraction) {
  const slots=[...stage.querySelectorAll('[data-mr-page]')];
  let pending=0, rendered=new Set(), n=slots.length;
  function inView() {
    if(MR!==session||MR.id!==c.id||!stage.isConnected)return;
    if(foxReaderRefreshRights())return;
    if(!n)return;
    const mark=stage.getBoundingClientRect().top+Math.min(stage.clientHeight*.35,260);
    let lo=0,hi=n-1;
    while(lo<hi){const mid=Math.floor((lo+hi+1)/2);if(slots[mid].getBoundingClientRect().top<=mark)lo=mid;else hi=mid-1;}
    const current=slots[lo].firstElementChild, rect=current.getBoundingClientRect();
    const before=MR.index;
    MR.index=lo;
    MR.foxFraction=Math.max(0,Math.min(1,(mark-rect.top)/Math.max(1,rect.height)));
    const near=new Set();
    for(let i=Math.max(0,lo-3);i<Math.min(n,lo+4);i++)near.add(i);
    for(const i of rendered)if(!near.has(i))slots[i].firstElementChild.replaceChildren();
    for(const i of near)if(!rendered.has(i)){
      const element=slots[i].firstElementChild;
      element.innerHTML=foxReaderImageMarkup(c.pages[i],i);
      foxReaderWatchImage(element.firstElementChild,c,session,stage);
    }
    rendered=near;
    for(const i of near)slots[i].querySelector('img')?.foxReaderReady?.();
    if(before!==MR.index||!mr.querySelector('.mr-strip').dataset.window)foxReaderUpdate(c);
  }
  stage.addEventListener('scroll',()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(inView);},{passive:true});
  stage.foxRestoreReader=function(index,fraction){foxReaderLocateStage(stage,c,index,fraction);inView();};
  stage.foxRestoreReader(MR.index,restoreFraction);
  stage.addEventListener('click',event=>{if(event.target.matches('img'))mrClean();});
}
let foxReaderFlushTimer=0;
function foxReaderFlush(){
  clearTimeout(foxReaderFlushTimer);clearTimeout(mrTimer);
  if(MR)MR.foxDirty=false;
  return foxReaderRepository.flush();
}
mrSaveProgress=function() {
  if(!foxDesktop())return foxReaderLegacyProgress();
  const c=mrChapter(), stage=mr.querySelector('.mr-stage');
  if(!MR||foxReaderInStudio()||!c||MR.end||MR.index>=mrLimit(c)||stage?.dataset.foxChapter!==c.id)return;
  const active=stage.querySelector('[data-fox-page="'+MR.index+'"]');
  if(!active?.naturalWidth)return;
  const fraction=mrPrefs.mode==='scroll'?Math.round(1000*(MR.foxFraction||0))/1000:0;
  const mode=access(c)?'full':'preview', pageId=foxReaderPageIdentity(c,MR.index);
  foxReaderRepository.stage({chapterId:c.id,pageId,index:MR.index,scrollFraction:fraction,mode,updatedAt:Date.now()},
    mode==='preview'?foxReaderHistoricalClubPosition(c):null);
  MR.foxDirty=true;
  clearTimeout(foxReaderFlushTimer);
  foxReaderFlushTimer=setTimeout(foxReaderFlush,250);
};
mrClose=function(back=true) {
  const home=foxDesktop()&&MR?.origin==='home'&&route()==='home';
  const saving=foxDesktop()?foxReaderFlush():null;
  const result=foxReaderLegacyClose(back);
  if(home&&!MR&&typeof foxHomeRefreshResume==='function'){
    foxHomeRefreshResume();
    saving.then(ok=>{if(ok&&!MR&&route()==='home')foxHomeRefreshResume();});
  }
  return result;
};
function foxReaderRefreshRights() {
  if(!foxDesktop()||!MR||foxReaderInStudio())return false;
  const c=mrChapter();
  if(!foxReaderCanOpen(c)){mrClose();toast('Эта глава больше недоступна.');return true;}
  if(MR.foxAccessLimit==null||MR.foxAccessLimit===mrLimit(c)&&MR.foxUnlocked===access(c))return false;
  MR.index=Math.min(MR.index,Math.max(0,mrLimit(c)-1));MR.end=false;
  mrRender();return true;
}
document.addEventListener('visibilitychange',()=>{
  if(!MR||!foxDesktop())return;
  if(document.hidden)foxReaderFlush();else foxReaderRefreshRights();
});
window.addEventListener('focus',foxReaderRefreshRights);
const foxReaderFocusRestore=new WeakMap();
mrDialog=function(html) {
  if(!foxDesktop())return foxReaderLegacyDialog(html);
  if(MR&&mr.querySelector('.mr-dialog')?.hidden){
    const active=document.activeElement;
    if(mr.contains(active))foxReaderFocusRestore.set(MR,{active,key:foxDialogFocusKey(active)});
  }
  foxReaderLegacyDialog(html);
  const layer=mr.querySelector('.mr-dialog');
  if(!layer)return;
  layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');
  layer.setAttribute('aria-label',layer.querySelector('h2')?.textContent||'Читалка');
  layer.onkeydown=e=>{
    if(e.key!=='Tab')return;
    const focusable=[...layer.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')].filter(el=>el.getClientRects().length);
    const edge=e.shiftKey?focusable[0]:focusable.at(-1);
    if(edge===document.activeElement){e.preventDefault();(e.shiftKey?focusable.at(-1):focusable[0])?.focus();}
  };
  for(const area of mr.querySelectorAll('.mr-top,.mr-stage,.mr-bottom'))area.inert=true;
};
mrDismiss=function() {
  const wasOpen=!!mr.querySelector('.mr-dialog:not([hidden])');
  foxReaderLegacyDismiss();
  if(!foxDesktop()||!MR)return;
  for(const area of mr.querySelectorAll('.mr-top,.mr-stage,.mr-bottom'))area.inert=false;
  if(!wasOpen)return;
  const previous=foxReaderFocusRestore.get(MR);
  const target=foxLayerControlLive(previous?.active)?previous.active:foxDialogFindFocus(mr,previous?.key)||mr.querySelector('[data-mr-close]');
  target?.focus({preventScroll:true});
  foxReaderFocusRestore.delete(MR);
};
// A same-route Browser Back dismisses a Reader dialog before leaving Reader.
function foxReaderBackLayer(){
  if(!foxDesktop()||!MR?.back||IV||route()!==MR.origin||!mr.querySelector('.mr-dialog:not([hidden])'))return false;
  try{history.pushState({...history.state,foxReader:true},'',location.href);}catch{return false;}
  mrDismiss();
  return true;
}
mrFinishCard=function(c,locked=false) {
  if(!foxDesktop())return foxReaderLegacyFinish(c,locked);
  if(foxReaderInStudio()){
    const n=mrLimit(c),total=MR.foxStudioPreview.total;
    return `<div class="mr-card reveal"><span class="mr-note">ПРЕДПРОСМОТР STUDIO</span><h2>${n<total?'Граница гостевого фрагмента':'Конец предпросмотра'}</h2><p>${n} из ${total} стр. Ничего не сохраняется и не публикуется.</p>
      ${n?'<button class="mr-icon" onclick="mrJump('+ (n-1) +')">К последней доступной странице</button>':''}
      <button class="mr-cta" onclick="mrClose()">К редактору</button></div>`;
  }
  const next=mrNext(c);
  const title=locked?'Продолжение истории':access(c)?'Конец главы':'Глава пока недоступна';
  const cover=foxMangaChapterCover(c);
  const more=mrLimit(c)<c.pages.length?'Открываемых страниц: '+(c.pages.length-mrLimit(c))+'.':'Публичный фрагмент включает все страницы этой версии.';
  return `<div class="mr-card reveal">${img(cover,c.title)}<span class="mr-note">FOXIE STORIES</span><h2>${title}</h2><p>${esc(c.title)} · ${c.pages.length} стр.</p>
    ${locked?`<p>${esc(c.spoiler?'Описание содержит спойлеры.':c.desc||'')}</p><p>${more} ${foxReaderTierLabel(c)}.</p><button class="mr-cta" onclick="mrBuyPrompt()">${I('lock')} ${c.club||c.access==='club'?'Доступ по тарифу '+tierFor(c):'Открыть · '+money(c.price)}</button>${mrLimit(c)?'<button class="mr-icon" onclick="mrJump(0)">Вернуться к фрагменту</button>':''}<p class="mr-note">Тестовый доступ. Реальных списаний нет.</p>`:
    c.pages.length?`<p data-fox-reader-end-hint ${foxCanUseReaderEnd(c)?'hidden':''}>Откройте последнюю страницу, чтобы завершить главу.</p><div data-fox-reader-end-tools ${foxCanUseReaderEnd(c)?'':'hidden'}><button class="mr-cta" data-reader-mark aria-pressed="${foxReaderRepository.finished(c.id)}" title="${foxReaderRepository.finished(c.id)?'Снять отметку о прочтении':'Отметить прочитанной'}" onclick="mrMark()">${foxReaderRepository.finished(c.id)?'✓ Прочитано':'Отметить прочитанной'}</button>
    ${next?`<button class="mr-icon" onclick="mrOpen('${esc(next.id)}',0)">${access(next)?'Следующая глава':'Следующая глава · '+foxReaderTierLabel(next)} →</button>`:''}
    ${foxReaderEndToolbar(c)}
    ${foxReaderRelatedMarkup(c)}</div>
    <button class="mr-icon" onclick="mrContents()">Все главы произведения</button><button class="mr-icon" onclick="mrJump(${c.pages.length-1})">К последней странице</button>`:'<p>Страницы ещё не загружены.</p>'}
    <button class="mr-icon" onclick="mrClose()">Вернуться</button></div>`;
};
mrMark=async function(){
  if(!foxDesktop())return foxReaderLegacyMark();
  if(!foxCanUseReaderEnd()){toast('Завершить можно только открытую полную главу.');return;}
  const c=mrChapter(),session=MR,button=mr.querySelector('[data-reader-mark]');
  if(!button||button.disabled)return;
  const restoreFocus=document.activeElement===button;
  button.disabled=true;
  try{
    if(await foxReaderRepository.toggleFinished(c.id)&&MR===session&&button.isConnected){
      const read=foxReaderRepository.finished(c.id);
      button.textContent=read?'✓ Прочитано':'Отметить прочитанной';
      button.title=read?'Снять отметку о прочтении':'Отметить прочитанной';
      button.setAttribute('aria-pressed',String(read));
    }
  }finally{
    button.disabled=false;
    if(restoreFocus&&button.isConnected&&document.activeElement===document.body)button.focus({preventScroll:true});
  }
};
mrJump=function(target) {
  if(!foxDesktop())return foxReaderLegacyJump(target);
  const c=mrChapter();
  if(!MR||!c||!mrLimit(c)||!Number.isFinite(Number(target)))return;
  if(foxReaderRefreshRights())return;
  const next=Math.max(0,Math.min(mrLimit(c)-1,Math.trunc(Number(target))));
  MR.index=next;MR.end=false;MR.zoom=1;MR.x=MR.y=0;MR.foxFraction=0;
  const stage=mr.querySelector('.mr-stage');
  if(mrPrefs.mode==='scroll'&&stage?.foxRestoreReader){mrDismiss();stage.foxRestoreReader(next,0);foxReaderUpdate(c);}
  else{
    const active=document.activeElement, focus=mr.contains(active)?foxDialogFocusKey(active):null;
    const wasPicker=!!active?.closest('.mr-dialog');
    mrRender();
    if(focus){
      const target=foxDialogFindFocus(mr,focus)||mr.querySelector(wasPicker?'[data-mr-thumb="'+next+'"]':'[data-mr-close]');
      target?.focus({preventScroll:true});
    }
  }
};
mrStep=function(direction) {
  if(!foxDesktop())return foxReaderLegacyStep(direction);
  const c=mrChapter();
  if(!MR||!c||!mrLimit(c)||foxReaderRefreshRights())return;
  const n=mrLimit(c), dbl=mrPrefs.mode==='double', previous=MR.index;
  if(MR.end){if(direction<0)mrJump(n-1);return;}
  if(MR.zoom>1)return;
  const [first,last]=foxReaderSpread(c,previous);
  let index=direction>0?last+1:first-1;
  if(dbl&&direction<0&&index>=0)index=foxReaderSpread(c,index)[0];
  MR.dir=direction;
  if(index>=n){
    const focus=mr.contains(document.activeElement);
    MR.end=true;MR.clean=false;mrRender();
    if(focus){const title=mr.querySelector('.mr-stage h2');if(title){title.tabIndex=-1;title.focus({preventScroll:true});}}
  }
  else if(index>=0)mrJump(index);
};
mrRender=function() {
  if(!foxDesktop())return foxReaderBaseRender();
  const c=mrChapter(),session=MR;
  if(!c||!session)return;
  const n=mrLimit(c), studio=MR.foxStudioPreview, lock=studio?n<studio.total:!access(c), mode=['double','scroll'].includes(mrPrefs.mode)?mrPrefs.mode:'page';
  const direction=mrPrefs.direction==='rtl'?-1:1, end=MR.end||!n;
  const context=foxReaderOpenIntent?.id===c.id?foxReaderOpenIntent:null;
  if(context){MR.foxContext=context.context;MR.foxFraction=context.fraction;MR.foxLastSeen=false;}
  MR.foxAccessLimit=n;MR.foxUnlocked=!lock;MR.index=Math.max(0,Math.min(Math.max(0,n-1),MR.index));
  const book=(S.mrBookmarks||{})[c.id], count=end?(lock?'Граница доступа':'Конец'):foxReaderCount(c,MR.index);
  const fit=['height','width','original'].includes(mrPrefs.fit)?mrPrefs.fit:'height';
  const motion=['fade','paper','none'].includes(mrPrefs.motion)?mrPrefs.motion:'slide';
  const bounds=foxReaderSpread(c,MR.index),indices=foxReaderOrdinal(bounds,direction);
  mrState();
  const rights=foxEntitlement(c);
  mr.dataset.accessState=studio?'studio-'+studio.mode:rights.state;mr.dataset.accessOpen=String(studio?!lock:rights.unlocked);mr.dataset.accessArchived=String(rights.archived);
  mr.innerHTML=`<div class="mr-top"><button class="mr-icon" data-mr-close onclick="mrClose()" aria-label="Закрыть читалку">${I('back')}</button><span class="mr-brand">FOXIE</span><div class="mr-title">${esc(c.title)}<small>${esc(c.series||'FOXIE STORIES')} · ${studio?'Предпросмотр Studio · '+(studio.mode==='guest'?'Вид гостя':'Вид редактора'):esc(rights.label)}</small></div>
    ${studio?'':mrIcon('book','Содержание','mrContents()')+(n?mrIcon('star',book===MR.index?'Закладка сохранена':'Закладка','mrBookmark()'):'<button class="mr-icon" aria-label="Закладка" title="Нет доступных страниц" disabled>'+I('star')+'</button>')}${mrIcon('more','Настройки','mrSettings()')}${mrIcon('full','Полный экран','mrFull()')}
    <button class="mr-icon" data-fox-reader-panels aria-label="Кадры на этой странице" onclick="foxReaderPanel(0)" ${end||!foxAuthoredPanels(c,MR.index).length?'hidden':''}>${I('image')}</button></div>
    <div class="mr-stage ${mode==='scroll'&&!end?'scroll fox-virtual-reader':'paged'}" data-fox-chapter="${esc(c.id)}">
    ${end?mrFinishCard(c,lock&&!!c.pages.length):mode==='scroll'?`<div class="mr-scrollbody" data-fit="${fit}">
      ${Array.from({length:n},(_,i)=>foxReaderScrollPage(c,i,fit)).join('')}${mrFinishCard(c,lock)}</div>`:
      `<div class="mr-spread ${indices.length>1?'double':'page'} motion-${motion}" data-fit="${fit}" style="--mr-dir:${MR.dir*direction*35}px">${indices.map(i=>foxReaderImageMarkup(c.pages[i],i)).join('')}</div>
      <button class="mr-nav mr-prev" onclick="mrStep(${-direction})" aria-label="${direction===1?'Предыдущая':'Следующая'} страница" ${direction===1&&bounds[0]===0?'disabled':''}>‹</button>
      <button class="mr-nav mr-next" onclick="mrStep(${direction})" aria-label="${direction===1?'Следующая':'Предыдущая'} страница" ${direction===-1&&bounds[0]===0?'disabled':''}>›</button>`}</div>
    <div class="mr-bottom"><div class="mr-progress"><span id="mrCount" ${mrPrefs.pageNumbers===false?'hidden':''}>${count}</span><input aria-label="Страница" aria-valuetext="${esc(count)}" type="range" min="0" max="${Math.max(0,n-1)}" value="${MR.index}" ${n?'':'disabled'} onchange="mrJump(+this.value)">${n?mrIcon('grid','Страницы','mrPagePicker()'):'<button class="mr-icon" aria-label="Страницы" title="Нет доступных страниц" disabled>'+I('grid')+'</button>'}</div><div class="mr-strip"></div></div><div class="mr-dialog" hidden></div>`;
  mrState();
  mr.classList.toggle('fox-hide-numbers',mrPrefs.pageNumbers===false);
  const stage=mr.querySelector('.mr-stage');
  foxReaderThumbs(c,mr.querySelector('.mr-strip'));
  if(mode==='scroll'&&!end)foxReaderScroll(stage,c,session,MR.foxFraction||0);
  else if(!end){
    for(const im of stage.querySelectorAll('[data-fox-page]'))foxReaderWatchImage(im,c,session,stage);
    mrGestures(stage);
    if(n>1){
      // A single adjacent image is prepared; neither this nor thumbnails can load beyond n.
      const adjacent=bounds[1]+1;
      if(adjacent<n){const preload=new Image();preload.decoding='async';preload.src=safeimg(c.pages[adjacent]);}
    }
  }
  mrScheduleHide();
};
/* Keep the saved preference separate from the current chapter default. The
   legacy arrow/swipe handlers also read mrPrefs.direction, so they share the
   effective value without changing their mobile behavior or saving authors'
   directions as if the reader chose them. Old files lacked an explicit flag:
   conservatively honor either valid saved direction as a reader preference. */
let foxReaderStoredDirection=mrPrefs.direction==='rtl'?'rtl':'ltr',foxReaderExplicitDirection=false;
try{
  const saved=foxSettingsRead('foxie-reader-prefs');
  foxReaderExplicitDirection=typeof saved?.directionExplicit==='boolean'?saved.directionExplicit:
    ['ltr','rtl'].includes(saved?.direction);
}catch{}
const foxReaderLegacyPrefsSet=mrPrefsSet;
Object.defineProperties(mrPrefs,{
  direction:{enumerable:true,configurable:true,get(){
    if(!MR||!foxDesktop()||foxReaderExplicitDirection)return foxReaderStoredDirection;
    return mrChapter()?.direction==='rtl'?'rtl':'ltr';
  },set(value){
    if(['ltr','rtl'].includes(value))foxReaderStoredDirection=value;
  }},
  toJSON:{configurable:true,value(){
    return {...this,direction:foxReaderStoredDirection,directionExplicit:foxReaderExplicitDirection};
  }}
});
mrPrefsSet=function(key,value){
  const prefix="mrPrefsSet('"+key+"',";
  const shouldFocus=foxDesktop()&&!![...mr.querySelectorAll('.mr-dialog:not([hidden]) [onchange]')].find(el=>el.getAttribute('onchange').startsWith(prefix));
  const result=(()=>{
    if(foxReaderInStudio()){
      if(key==='direction'&&value==='chapter')value=MR.foxStudioPreview.chapter.direction==='rtl'?'rtl':'ltr';
      mrPrefs[key]=value;
      MR.zoom=1;MR.x=MR.y=0;mrRender();mrSettings();
      return;
    }
    if(key!=='direction')return foxReaderLegacyPrefsSet(key,value);
    if(value==='chapter'&&foxDesktop())foxReaderExplicitDirection=false;
    else if(['ltr','rtl'].includes(value)){foxReaderExplicitDirection=true;foxReaderStoredDirection=value;}
    else return;
    return foxReaderLegacyPrefsSet(key,foxReaderStoredDirection);
  })();
  if(shouldFocus)[...mr.querySelectorAll('.mr-dialog:not([hidden]) [onchange]')].find(el=>el.getAttribute('onchange').startsWith(prefix))?.focus({preventScroll:true});
  return result;
};
const foxReaderSettingsDesktop=mrSettings;
mrSettings=function(){
  foxReaderSettingsDesktop();
  if(!foxDesktop())return;
  const card=mr.querySelector('.mr-dialog .mr-card');
  if(!card)return;
  const direction=card.querySelector('select[onchange^="mrPrefsSet(\'direction\'"]');
  if(direction){
    const defaultDirection=mrChapter()?.direction==='rtl'?'справа налево':'слева направо';
    direction.prepend(new Option('Как в главе · '+defaultDirection,'chapter'));
    if(!foxReaderInStudio()&&!foxReaderExplicitDirection)direction.value='chapter';
  }
  card.insertAdjacentHTML('beforeend',`<label><span><input type="checkbox" ${mrPrefs.coverAlone?'checked':''} onchange="mrPrefsSet('coverAlone',this.checked)"> Отдельная обложка в развороте</span></label>
    <label><span><input type="checkbox" ${mrPrefs.pageNumbers===false?'':'checked'} onchange="mrPrefsSet('pageNumbers',this.checked)"> Показывать номера страниц</span></label>`);
  if(!foxReaderInStudio())foxSettingsNotice(card,true);
};

const foxCharactersBase=charactersPageV2, foxHeroBase=heroPageV2;
charactersPageV2=function(){return foxDesktop()?foxCharactersPage():foxCharactersBase();};
heroPageV2=function(hero){return foxDesktop()?foxHeroPage(hero):foxHeroBase(hero);};
const foxHeroTraits=[
  ['Мия любит оставлять маленькие сюрпризы и делать вид, что ни при чём.','У неё всегда есть запасной план, особенно если первый слишком скучный. А если другу плохо, даже самый хитрый план у неё заканчивается чаем на двоих.',['Хитринка','Находчивость','Забота'],[5,5,5,3,4,4]],
  ['Эми собранная и не любит лишнего шума.','После долгого дня ей нужно побыть одной. Зато когда всё идёт не по плану, она первой замечает, что можно спасти, и спокойно берётся за дело.',['Самообладание','Наблюдательность','Надёжность'],[3,5,4,4,5,4]],
  ['Энергия и мечты.','Открытая и любопытная, всегда готова к приключению.',['Энергия','Оптимизм','Любопытство'],[4,4,3,4,4,5]],
  ['Независимый дух.','Смелая и стильная. Близким открывается постепенно.',['Независимость','Стиль','Смелость'],[3,4,3,5,5,4]],
  ['Милая загадка.','Искренняя и любопытная, замечает радость в мелочах.',['Милота','Искренность','Любопытство'],[5,3,4,3,4,4]],
  ['Аяме говорит мягко, но редко отступает.','Она завязывает красную ленту перед каждым важным делом. Если кто-то уверяет, что дальше дороги нет, Аяме улыбается и первой идёт посмотреть, что за поворотом.',['Выдержка','Смелость','Упрямство'],[3,5,3,5,4,3]],
  ['Элис умеет разговорить даже того, кто пришёл просто посидеть в углу.','Она вплетает в косы ленты на память о хороших днях. Не всегда замечает, когда берёт на себя слишком много, зато помнит, кому нужен второй кусок пирога, а кому просто компания.',['Тепло','Общительность','Чуткость'],[5,3,5,2,4,5]],
  ['Сион замечает детали, мимо которых остальные проходят дважды.','За серебряной чёлкой и очками прячется сухое чувство юмора: она может минуту молчать, а потом одной фразой рассмешить всю комнату. Любит чинить вещи и терпеть не может, когда загадку бросают на полпути.',['Точность','Любопытство','Ирония'],[3,4,3,5,3,3]]
];
const foxDefaultTraits=foxHeroTraits.map(t=>t.slice());
function foxSyncTraits(){
 foxHeroTraits.splice(0,foxHeroTraits.length,...foxDefaultTraits.map(t=>t.slice()));
 FoxRoster.rows.forEach((row,i)=>{
  if(i>=8)foxHeroTraits[i]=[row.bio||row.name,'',row.subtitle?[row.subtitle]:[],[3,3,3,3,3,3]];
  else if(row.bio){foxHeroTraits[i][0]=row.bio;foxHeroTraits[i][1]='';}
 });
}
foxSyncTraits();
addEventListener('foxie:roster-updated',foxSyncTraits);
const foxCharacterAxes = ['Доброта','Решительность','Забота','Независимость','Харизма','Энергия'];
const foxHeroTabs=['Арты','Манга','Публикации','Эксклюзивы'];
const foxLiveHeroSlot=(key,h)=>window.foxieHeroContent?.slot(key,h)||'<p role="status">Загружаем публикации…</p>';
const foxLiveHeroCount=(key,h)=>window.foxieHeroContent?.count(key,h)||'…';
const foxLiveHeroTraits=hs=>hs.length?'<div class="fox-character-traits" style="display:grid;gap:12px">'+hs.map(h=>'<div><strong>'+esc(h[0])+'</strong><p>'+esc(foxHeroTraits[heroes.indexOf(h)][2].join(' · '))+'</p></div>').join('')+'</div>':'<p>Выберите хотя бы одну героиню.</p>';
let foxHeroFavoritesOnly=false, foxHeroNextProfile=null, foxHeroCompare=new Set([0,1,2,3,4]), foxHeroRecommendationOffset=0;
function foxHeroLinked(record,h,legacy=record.hero) {
  const identities=h.slice(0,3).map(value=>value.toLowerCase());
  return [legacy,...[record.characterIds,record.heroes].flatMap(list=>Array.isArray(list)?list:[])].some(value=>typeof value==='string'&&identities.includes(value.toLowerCase()));
}
const foxHeroArt = h => S.arts.filter(a=>foxPublic(a)&&foxHeroLinked(a,h));
const foxHeroPosts = h => orderedPosts().filter(a=>foxPublic(a)&&foxHeroLinked(a,h,a.hero||postHero(a)));
const foxHeroChapters = h => foxMangaChapters().filter(c=>foxHeroLinked(c,h)||(!c.hero&&!c.heroes?.length&&!c.characterIds?.length&&c.id==='m1'&&['Мия','Акане'].includes(h[0])));
const foxHeroViewerQueue=ivQueue;
ivQueue=function(record,context) {
  const hero=foxDesktop()&&typeof context==='string'&&context.startsWith('fox-hero:')&&heroes.find(h=>context.slice(9)===h[1]);
  return hero?foxHeroArt(hero).filter(a=>ivRecord(a.id)):foxHeroViewerQueue(record,context);
};
function foxHeroCard(h) {
  const index=heroes.indexOf(h), [intro,desc,traits]=foxHeroTraits[index], favor=(S.favoriteHeroes||[]).includes(h[1]);
  return `<article class="fxheroCard fox-character-card" style="--hc:${heroColors[index]}"><button class="fxportrait" aria-label="Профиль: ${h[0]}" onclick="foxHeroNavigate(${index},'Арты')">${img(V3['char'+index],h[0])}</button>
    ${index===0?'<span class="tag">★ Главная героиня</span>':''}<button class="fox-shop-wish" aria-pressed="${favor}" aria-label="Фаворит: ${h[0]}" data-hero-favorite="${index}" onclick="foxHeroFavorite(${index})">${I('heart')}</button>
    <div class="fxcharcopy"><h2><button class="fox-hero-name" onclick="foxHeroNavigate(${index},'Арты')">${h[0].toUpperCase()}</button></h2><h3>${intro}</h3><p>${desc}</p><div class="fox-character-traits">${traits.map(label=>`<span>${label}</span>`).join('')}</div>
    <div class="fox-character-count"><span>${I('book')} ${foxLiveHeroCount('chapters',h)} глав</span><span>${I('image')} ${foxLiveHeroCount('arts',h)} работ</span></div>
    <button class="btn small" onclick="foxHeroNavigate(${index},'Эксклюзивы')">Премиум-контент ✦</button><div class="fox-character-links">
    <button class="filter" onclick="openHeroGallery('${h[0]}')">Галерея</button><button class="filter" onclick="foxHeroNavigate(${index},'Манга')">Манга</button><button class="filter" onclick="foxHeroNavigate(${index},'Публикации')">Истории</button></div></div></article>`;
}
function foxHeroRenderKeepingFocus(source, selector, fallback) {
  const restore=source===document.activeElement;
  render(false);
  if(restore) (document.querySelector(selector)||document.querySelector(fallback||'#fox-hero-catalog'))?.focus({preventScroll:true});
}
function foxHeroToggleFavorites(source) {
  foxHeroFavoritesOnly=!foxHeroFavoritesOnly;
  foxHeroRenderKeepingFocus(source,'[data-hero-favorites-filter]');
}
const foxHeroPendingFavorites=new Set();
async function foxHeroFavorite(index) {
  const id=heroes[index]?.[1], source=document.activeElement, from=route();
  if(!id||foxHeroPendingFavorites.has(id))return;
  foxHeroPendingFavorites.add(id);
  try {
    if(await foxUserRepository.toggle('heroFavorite',id)&&route()===from){
      const on=foxUserRepository.has('heroFavorite',id);
      if(foxHeroFavoritesOnly&&from==='characters'&&!on)
        foxHeroRenderKeepingFocus(source,'[data-hero-favorite="'+index+'"]','[data-hero-favorites-filter]');
      else for(const button of document.querySelectorAll('[data-hero-favorite="'+index+'"]')){
        button.setAttribute('aria-pressed',String(on));
        if(!button.querySelector('svg'))button.textContent=on?'♥ В фаворитах':'♡ Фаворит';
      }
    }
  } finally {foxHeroPendingFavorites.delete(id);}
}
function foxHeroRotate(source, kind, shift) {
  if(kind!=='recs')return;
  foxHeroRecommendationOffset+=shift;
  foxHeroRenderKeepingFocus(source,'[data-hero-carousel-control="'+source.dataset.heroCarouselControl+'"]');
}
async function foxHeroFollowProfile(source,index) {
  if(source.getAttribute('aria-busy')==='true')return;
  source.setAttribute('aria-busy','true');
  const from=route();
  try {
    await followHero(heroes[index][0]);
    if(route()===from&&document.activeElement===document.body)
      document.querySelector('[data-hero-profile-follow]')?.focus({preventScroll:true});
  } finally {source.removeAttribute('aria-busy');}
}
function foxHeroNavigate(index,tab='Арты') {
  const id=heroes[index][1], target='hero-'+id;
  if(route()===target){foxHeroSelectTab(id,tab);return;}
  foxHeroNextProfile={id,tab};
  go(target);
}
function foxHeroSelectTab(id,tab) {
  history.replaceState({...history.state,foxHeroProfile:{id,tab}},'');
  render(false);
  document.querySelector('.fox-hero-profile [aria-pressed="true"][data-hero-tab]')?.focus({preventScroll:true});
}
function foxHeroCurrentTab(hero) {
  const id=hero[1];
  if(foxHeroNextProfile?.id===id){
    history.replaceState({...history.state,foxHeroProfile:foxHeroNextProfile},'');
    foxHeroNextProfile=null;
  }
  const saved=history.state?.foxHeroProfile;
  return saved?.id===id&&foxHeroTabs.includes(saved.tab)?saved.tab:foxHeroTabs[0];
}
function foxHeroRadar(){return foxLiveHeroTraits([...foxHeroCompare].map(i=>heroes[i]));}
function foxHeroCompareSet(index, on) {
  if(on) foxHeroCompare.add(index); else foxHeroCompare.delete(index);
  document.getElementById('fox-hero-radar').innerHTML=foxHeroRadar();
}
function foxHeroCompareTable(){modal('<h2>Сравнение героинь</h2>'+foxLiveHeroTraits([...foxHeroCompare].map(i=>heroes[i])),true);}
const foxHeroQuiz = [
  ['Что ты ценишь в друзьях?',['Заботу','Надёжность','Оптимизм','Свободу','Искренность','Прямоту','Тепло','Остроумие']],
  ['Какой вечер тебе ближе?',['Встреча за чаем','Прогулка по городу','Концерт друзей','Наушники и ночной город','Уютная книга','Пешком туда, где ещё не была','Большой ужин с друзьями','Довести до ума старую вещь']],
  ['Чем займёшься в новом проекте?',['Помогу всем освоиться','Организую команду','Предложу смелую идею','Сделаю всё по-своему','Соберу красивые детали','Возьму на себя самое трудное','Познакомлю всех друг с другом','Проверю, где слабое место']],
  ['Как реагируешь на перемены?',['Поддерживаю близких','Составляю новый план','Ищу приключение','Сохраняю свой темп','Нахожу хорошее в мелочах','Посмотрю, чего все избегают','Соберу друзей вместе','Разберусь, что на самом деле изменилось']],
  ['Какой подарок выберешь?',['Письмо от руки','Стильный аксессуар','Билеты на выступление','Новый плейлист','Маленький талисман','Красную ленту из поездки','Что-то, чем можно поделиться','Вещь с секретом']],
  ['Что для тебя важно в истории?',['Дружба','Выбор и ответственность','Неожиданное открытие','Свобода героя','Тихие добрые моменты','Тихая храбрость','Встреча людей, которые не знали друг друга','Разгадка, которую можно было заметить раньше']],
  ['Какой талант хотел бы развить?',['Понимать других','Вести команду','Создавать новое','Выражать себя','Замечать красивое','Не теряться в трудную минуту','Устраивать тёплые встречи','Разбираться в сложных вещах']],
  ['Какой девиз тебе ближе?',['Идём вместе','Я разберусь','Давай попробуем','У меня свой путь','Радость рядом','Пойду и проверю','Места хватит всем','А если посмотреть внимательнее?']]
];
let foxHeroAnswers=[],foxHeroQuizIndex=0;
function foxHeroQuizStart(){foxHeroAnswers=[];foxHeroQuizIndex=0;foxHeroQuizStep();}
function foxHeroQuizAnswer(index){
  if(foxHeroQuizIndex>=foxHeroQuiz.length||index<0||index>=heroes.length)return;
  foxHeroAnswers[foxHeroQuizIndex]=index;
  const next=document.getElementById('fox-hero-quiz-next');
  if(next)next.disabled=false;
}
function foxHeroQuizMove(direction) {
  if(direction>0&&!Number.isInteger(foxHeroAnswers[foxHeroQuizIndex]))return;
  const target=foxHeroQuizIndex+direction;
  if(target<0||target>foxHeroQuiz.length)return;
  foxHeroQuizIndex=target;foxHeroQuizStep();
}
function foxHeroQuizResult(answers) {
  const score=heroes.map((_,i)=>answers.filter(value=>value===i).length);
  return {score, winners:score.flatMap((points,i)=>points===Math.max(...score)?[i]:[])};
}
function foxHeroQuizStep() {
  const q=foxHeroQuiz[foxHeroQuizIndex];
  if (q) {
    const [question,options]=q, answer=foxHeroAnswers[foxHeroQuizIndex];
    modal(`<h2 id="fox-hero-quiz-title" tabindex="-1">Вопрос ${foxHeroQuizIndex+1} из ${foxHeroQuiz.length}</h2><progress aria-label="Прогресс теста" value="${foxHeroQuizIndex+1}" max="${foxHeroQuiz.length}"></progress>
      <fieldset class="fox-quiz-options"><legend>${question}</legend>${options.map((option,i)=>`<label class="btn outline"><input type="radio" name="fox-hero-answer" value="${i}" ${answer===i?'checked':''} onchange="foxHeroQuizAnswer(${i})">${option}</label>`).join('')}</fieldset>
      <div class="actions">${foxHeroQuizIndex?'<button class="link" onclick="foxHeroQuizMove(-1)">← Предыдущий вопрос</button>':''}<button class="btn" id="fox-hero-quiz-next" ${Number.isInteger(answer)?'':'disabled'} onclick="foxHeroQuizMove(1)">${foxHeroQuizIndex===foxHeroQuiz.length-1?'Показать результат':'Далее'} →</button></div>`);
  } else {
    const {score,winners}=foxHeroQuizResult(foxHeroAnswers);
    modal(`<h2 id="fox-hero-quiz-title" tabindex="-1">${winners.length>1?'Совпадение с несколькими героинями':'Тебе ближе '+heroes[winners[0]][0]}</h2><p>Каждый ответ даёт один балл одной героине. Итог зависит только от твоих ответов.</p>
      <ul>${score.map((n,i)=>`<li>${heroes[i][0]} — ${n} из 8</li>`).join('')}</ul><div class="actions">
      ${winners.map(i=>`<button class="btn" onclick="foxHeroNavigate(${i},'Арты')">Профиль: ${heroes[i][0]}</button>`).join('')}<button class="btn outline" onclick="foxHeroQuizStart()">Пройти заново</button></div>`);
  }
  document.getElementById('fox-hero-quiz-title')?.focus({preventScroll:true});
}
function foxHeroWatch() {
  modal(`<h2>Подписки на героинь</h2><div class="fox-quiz-options">${foxListMap((h,i)=>`<button class="btn outline" data-hero-watch="${i}" aria-pressed="${followed(h[0])}" onclick="foxHeroWatchToggle(this,${i})">${followed(h[0])?'✓ ':''}${h[0]}</button>`).join('')}</div>`);
}
async function foxHeroWatchToggle(button,index) {
  const name=heroes[index]?.[0];
  if (!name || button.getAttribute('aria-busy')==='true') return;
  button.setAttribute('aria-busy','true');
  try {
    await followHero(name);
    if (!button.isConnected || document.getElementById('modal').hidden) return;
    button.setAttribute('aria-pressed',String(followed(name)));
    button.textContent=(followed(name)?'✓ ':'')+name;
    foxBadge();
  } finally { button.removeAttribute('aria-busy'); }
}
async function foxHeroNotice(index,control) {
  const on=control.checked;
  control.disabled=true;
  try {
    if (await foxUserRepository.setHeroNotice(index,on)) {
      foxBadge();
      toast('Настройка сохранена');
    } else {control.checked=Boolean((S.heroNoticeCategories||[true,true,true,true])[index]);}
  } finally {control.disabled=false;}
}
function foxHeroChooseFavorite() {
  if (foxHeroFavoritesOnly) {foxHeroFavoritesOnly=false;render(false);}
  foxClubJump('fox-hero-catalog');
}
function foxHeroOpenBundles() {
  Object.assign(foxShopFilters,{category:'Коллекции',query:'',hero:'Все',price:'Любая',access:'Все'});
  go('shop');
}
function foxHeroOpenNews(id) {
  const post=byId(id), target=post&&byId(post.target);
  if(!post||recordKind(post)!=='posts'||!foxPublic(post))return;
  if(target&&foxPublic(target)){
    if(recordKind(target)==='arts'){ivOpen(target.id,'fox-hero-news');return;}
    if(recordKind(target)==='chapters'){openChapter(target.id);return;}
  }
  showPost(id);
}
function foxHeroPostCard(post) {
  const id=esc(post.id), name=esc(post.title);
  return `<article class="card"><button class="cover" aria-label="Открыть: ${name}" data-post-id="${id}" onclick="foxHeroOpenNews(this.dataset.postId)">${img(post.image,post.title)}</button><div class="card-body"><h3>${name}</h3><small>${esc(post.type||'Публикация')}</small><button class="link" data-post-id="${id}" onclick="showPost(this.dataset.postId)">Обсуждение</button></div></article>`;
}

// These small prompts are editorial proposals, never presented as confirmed canon.
const foxHeroDraftFacts=[
  ['Внимательная к друзьям','Клубничные моти','Пишет друзьям после трудного дня'],
  ['Собранная и уверенная','Тёмный шоколад','Заранее продумывает важные встречи'],
  ['Открытая и энергичная','Лимонные леденцы','Записывает идеи в блокнот'],
  ['Сдержанная, ценит личное пространство','Черничный чизкейк','Собирает плейлисты под настроение'],
  ['Искренняя и любопытная','Ванильные макароны','Замечает маленькие детали в городе']
];
const foxHeroChosenArtwork=new Map();
function foxHeroSpotlightCandidates(hero,index,arts=foxHeroArt(hero)) {
  const canon={id:'canon',src:V3['char'+index],title:'Канонический портрет: '+hero[0]};
  const choices=new Map([[canon.id,canon]]);
  for(const a of arts) {
    // Paid/club media must not enter this public showcase even for its current owner.
    if(a.access!=='free'||a.club||!access(a)||!ivRecord(a.id)||typeof a.image!=='string'||
      !/^data:image\/(?:png|jpe?g|webp|avif);/i.test(a.image)||choices.has(a.id))continue;
    choices.set(a.id,{id:a.id,src:a.image,title:a.title||'Иллюстрация: '+hero[0]});
  }
  return choices;
}
function foxHeroPortraitChoices(hero,index,arts=foxHeroArt(hero)) {
  const eligible=foxHeroSpotlightCandidates(hero,index,arts);
  const configured=S.heroSpotlightArt?.[hero[1]];
  const valid=Array.isArray(configured)?[...new Set(configured)].slice(0,5).map(id=>eligible.get(id)).filter(Boolean):[];
  if(valid.length)return valid;
  const canon=eligible.get('canon'), seen=new Set([canon.src]), fallback=[];
  for(const item of eligible.values()){
    if(seen.has(item.src))continue;
    seen.add(item.src);fallback.push(item);
    if(fallback.length===4)break;
  }
  return [canon,...fallback];
}
function foxHeroSpotlightStudio() {
  if(typeof foxStudioArtAllowed!=='function'||!foxStudioArtAllowed())return '';
  return `<section class="panel fox-hero-spotlight-studio" aria-labelledby="fox-hero-spotlight-heading">
    <h2 id="fox-hero-spotlight-heading">Витрины героинь</h2>
    <p>До пяти опубликованных бесплатных иллюстраций в порядке показа. Сначала опубликуйте арт и привяжите его к нужной героине. Пустой список включает автоматическую подборку.</p>
    ${foxListMap((hero,index)=>{
      const eligible=[...foxHeroSpotlightCandidates(hero,index).values()];
      const options=new Map(eligible.map(item=>[item.id,item.title]));
      const configured=Array.isArray(S.heroSpotlightArt?.[hero[1]])?S.heroSpotlightArt[hero[1]]:[];
      return `<details><summary>${hero[0]}</summary><form data-fox-hero-spotlight="${hero[1]}" onchange="this.dataset.dirty='true'" onsubmit="foxHeroSpotlightSave(event)">
        ${Array.from({length:5},(_,i)=>{
          const selected=configured[i]||'';
          return `<label class="field">Иллюстрация ${i+1}<select name="slot">
            <option value="">Не выбрана</option>
            ${selected&&!options.has(selected)?'<option value="" selected>Работа больше недоступна</option>':''}
            ${eligible.map(({id,title})=>`<option value="${esc(id)}"${id===selected?' selected':''}>${esc(title)}</option>`).join('')}
          </select></label>`;
        }).join('')}
        <div class="actions"><button type="submit" class="btn">Сохранить витрину</button><button type="button" class="btn outline" onclick="foxHeroSpotlightReset(this.form)">Автоподбор</button></div>
        <p role="status" data-hero-spotlight-status>${configured.length?'Настроена вручную':'Автоматическая подборка'}</p>
      </form></details>`;
    }).join('')}
  </section>`;
}
function foxHeroSpotlightReset(form) {
  if(!foxStudioArtAllowed()||!form?.isConnected||form.getAttribute('aria-busy')==='true')return;
  for(const select of form.querySelectorAll('select[name="slot"]'))select.selectedIndex=0;
  form.requestSubmit();
}
async function foxHeroSpotlightSave(event) {
  event.preventDefault();
  const form=event.currentTarget;
  if(!foxStudioArtAllowed()||!form.isConnected||form.getAttribute('aria-busy')==='true')return;
  const index=heroes.findIndex(hero=>hero[1]===form.dataset.foxHeroSpotlight), hero=heroes[index];
  if(!hero)return;
  const status=form.querySelector('[data-hero-spotlight-status]');
  const ordered=new FormData(form).getAll('slot').filter(Boolean);
  if(new Set(ordered).size!==ordered.length){status.textContent='Уберите повтор: одну работу можно выбрать только один раз.';return;}
  if(ordered.length>5||ordered.some(id=>!foxHeroSpotlightCandidates(hero,index).has(id))){status.textContent='Одна из работ недоступна. Выберите опубликованные бесплатные иллюстрации.';return;}
  form.setAttribute('aria-busy','true');
  const controls=[...form.querySelectorAll('select[name="slot"]')];
  for(const control of controls)control.disabled=true;
  try {
    const saved=await commitV4(()=>{
      if(ordered.some(id=>!foxHeroSpotlightCandidates(hero,index).has(id)))throw Error('Работа больше недоступна.');
      const next={...(S.heroSpotlightArt||{})};
      if(ordered.length)next[hero[1]]=ordered;else delete next[hero[1]];
      S.heroSpotlightArt=next;
    });
    if(saved){foxHeroChosenArtwork.delete(hero[1]);delete form.dataset.dirty;}
    if(form.isConnected)status.textContent=saved?(ordered.length?'Витрина сохранена.':'Автоматическая подборка включена.'):'Витрина не сохранена. Повторите попытку.';
  } finally {
    form.removeAttribute('aria-busy');
    for(const control of controls)control.disabled=false;
  }
}
function foxHeroPickPortrait(source,index) {
  const hero=heroes[index];
  if(!hero||route()!=='hero-'+hero[1])return;
  const item=foxHeroPortraitChoices(hero,index).find(a=>a.id===source.dataset.portraitId);
  const region=source.closest('.fox-hero-profile-art');
  const stage=region?.querySelector('[data-hero-stage]');
  if(!item||!stage)return;
  foxHeroChosenArtwork.set(hero[1],item.id);
  stage.src=item.src;
  stage.alt=item.title;
  for(const button of region.querySelectorAll('[data-portrait-id]'))
    button.setAttribute('aria-pressed',String(button===source));
}


const foxSearchKinds = ['Все','Героини','Иллюстрации','Манга','Публикации','Товары','Коллекции'];
let foxSearchKind = 'Все', foxSearchQuery='', foxSearchCount=40, foxSearchSignature='', foxNoticeUnread = false, foxStudioTab = 'Обзор';
const foxNormalize = value => String(value??'').toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const foxRetiredMangaDemo = item => location.origin==='https://miafan.ru' && (item?.id==='m1'||item?.id==='m2');
const foxPublic = item => !!item && !foxRetiredMangaDemo(item) && !item.archived && !item.draft && !['draft','review','archived'].includes(item.status) && (item.status!=='scheduled'||typeof item.releaseAt==='string'&&Number.isFinite(Date.parse(item.releaseAt))) && foxClubPublished(item);
function foxSearchIndex() {
  return [
    ...foxListMap((h,i)=>({name:h[0],text:foxHeroTraits[i][0],image:A[h[3]],kind:'Героини',open:`go('hero-${h[1]}')`})),
    ...foxContentRepository.published(['arts','chapters','posts','products']).map(item=>{
      const kind=({arts:'Иллюстрации',chapters:'Манга',posts:'Публикации',products:'Товары'})[recordKind(item)];
      return {name:item.title,text:[item.desc,item.hero,item.series,item.type,...(Array.isArray(item.tags)?item.tags:[])].filter(Boolean).join(' · '),
        image:access(item)?item.image:item.preview||null,kind,open:openRecord(item)};
    }),
    ...foxMangaSeries().flatMap(g=>g.chapters.length?[{name:g.name,text:'Произведение',image:foxMangaCover(g),kind:'Манга',open:`go('series-${g.chapters[0].id}')`}]:[]),
    ...foxClubCollections.map(([name,text,image],index)=>({name,text,image,kind:'Коллекции',open:`foxClubCollection(${index})`}))
  ];
}

const foxSearchHistoryKey='foxie-desktop-search-recent';
function foxSearchHistory(){
  try{
    const value=JSON.parse(localStorage.getItem(foxSearchHistoryKey)||'[]');
    return Array.isArray(value)?value.filter(x=>typeof x==='string'&&x.length<=100).slice(0,8):[];
  }catch{return [];}
}
function foxSearchRemember(text){
  const value=String(text||'').trim().slice(0,100);
  if(!value)return;
  try {localStorage.setItem(foxSearchHistoryKey,JSON.stringify([value,...foxSearchHistory().filter(x=>foxNormalize(x)!==foxNormalize(value))].slice(0,8)));}catch{}
}
function foxSearchClearHistory(){
  try{localStorage.removeItem(foxSearchHistoryKey)}catch{}
  const box=document.getElementById('fox-search');
  if(box){box.value='';box.focus({preventScroll:true});}
  foxSearchResults('');
}
function foxSearchMore(){
  const old=foxSearchCount;
  foxSearchCount+=40;
  foxSearchResults(foxSearchQuery);
  document.querySelectorAll('#fox-search-results .fox-search-hit')[old]?.focus({preventScroll:true});
}
function foxSearchSubmit(event) {
  event.preventDefault();
  const text=new FormData(event.target).get('query');
  foxSearchRemember(text);
  foxSearchResults(text);
}
const foxLegacySearch=searchItems;
searchItems=function(query){
  if((foxDesktop()||location.origin==='https://miafan.ru')&&route()==='search')return foxSearchResults(query);
  return foxLegacySearch(query);
};
function foxSearchDistance(a,b) {
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const row=[i];
    for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=row;
  }
  return prev[b.length];
}
function foxSearchSuggestion(term) {
  if(term.length<3||term.length>48)return null;
  const candidates=foxSearchIndex().filter(item=>foxSearchKind==='Все'||item.kind===foxSearchKind).map(item=>item.name)
    .filter(x=>typeof x==='string'&&Math.abs(foxNormalize(x).length-term.length)<=2);
  let nearest=null,best=term.length<=3?2:3;
  for(const entry of new Set(candidates)){
    const score=foxSearchDistance(term,foxNormalize(entry));
    if(score>0&&score<best){nearest=entry;best=score;}
  }
  return nearest;
}
function foxSearchUseSuggestion(text) {
  const box=document.getElementById('fox-search');
  if(!box)return;
  box.value=text;foxSearchRemember(text);foxSearchResults(text);box.focus();
}
function foxSearchResults(query) {
  const panel=document.getElementById('fox-search-results');
  if(!panel)return;
  foxSearchQuery=String(query??'').slice(0,100);
  const term=foxNormalize(foxSearchQuery), signature=JSON.stringify([term,foxSearchKind]);
  if(signature!==foxSearchSignature){foxSearchSignature=signature;foxSearchCount=40;}
  if (!term) {
    const history=foxSearchHistory();
    panel.innerHTML=`<p class="empty">Введите название, имя героини или тег.</p>${history.length?`<section class="panel"><h2>Недавние запросы</h2><p>Хранятся только в этом браузере.</p><div class="actions">${history.map(value=>`<button class="filter" data-recent-query="${esc(value)}" onclick="foxSearchUseSuggestion(this.dataset.recentQuery)">${esc(value)}</button>`).join('')}<button class="link" onclick="foxSearchClearHistory()">Очистить запросы</button></div></section>`:''}`;
    return;
  }
  const matches=foxSearchIndex().map(item=>{
    const title=foxNormalize(item.name);
    const rank=title===term?3:title.includes(term)?2:foxNormalize(item.text).includes(term)?1:0;
    return {item,rank};
  }).filter(({item,rank})=>rank && (foxSearchKind==='Все'||item.kind===foxSearchKind))
    .sort((a,b)=>b.rank-a.rank||a.item.name.localeCompare(b.item.name,'ru'));
  const suggestion=matches.length?null:foxSearchSuggestion(term);
  panel.innerHTML=matches.length?`<p>Результатов: ${matches.length}</p><div class="fox-search-rows">${matches.slice(0,foxSearchCount).map(({item})=>`<button class="fxpanel fox-search-hit" onclick="foxSearchRemember(foxSearchQuery);${item.open}">${item.image?img(item.image):I('lock')}<span><b>${esc(item.name)}</b><small>${item.kind}</small></span>${I('arrow')}</button>`).join('')}</div>${matches.length>foxSearchCount?'<button type="button" class="btn outline" onclick="foxSearchMore()">Показать ещё результаты</button>':''}`:`<p class="empty">По этому запросу ничего не найдено.</p>${suggestion?`<p>Возможно, вы имели в виду <button class="link" data-suggestion="${esc(suggestion)}" onclick="foxSearchUseSuggestion(this.dataset.suggestion)">${esc(suggestion)}</button>.</p>`:''}`;
}
function foxHeroNotificationAllowed(name){
  const hero=heroes.find(entry=>entry[0]===name);
  if(!hero)return false;
  const override=S.foxNoticeHeroPrefs?.[hero[1]];
  return typeof override==='boolean'?override:(followed(name)||(S.followNotices||[]).includes(name));
}
async function foxToggleHeroNotification(name,button){
  const hero=heroes.find(entry=>entry[0]===name);
  if(!hero||!button||button.disabled)return;
  const on=!foxHeroNotificationAllowed(name);
  button.disabled=true;
  const ok=await commitV4(()=>{
    S.foxNoticeHeroPrefs??={};S.foxNoticeHeroPrefs[hero[1]]=on;
  });
  if(!button.isConnected)return;
  button.disabled=false;
  if(!ok){toast('Не удалось изменить уведомления.');return;}
  foxBadge();render(false);
  document.querySelector('.fx44-bell[data-hero-notice="'+CSS.escape(hero[1])+'"]')?.focus({preventScroll:true});
  toast(on?'Уведомления включены':'Уведомления выключены');
}
function foxNoticeEntries() {
  const categoryPrefs=S.heroNoticeCategories||[true,true,true,true];
  const posts=orderedPosts().filter(item=>{
    const selected=[item.hero,postHero(item),...(Array.isArray(item.heroes)?item.heroes:[])].some(foxHeroNotificationAllowed);
    const type=foxNormalize(item.type);
    const category=item.access==='club'?2:type.includes('набор')||type.includes('акция')?3:type.includes('арт')||type.includes('глав')?1:0;
    return foxPublic(item)&&selected&&categoryPrefs[category];
  });
  const releases=foxClubReleases().filter(item=>S.clubReminders?.includes(item.id)&&foxClubPublished(item)&&foxCanOpenDesktop(item));
  const purchases=(S.orders||[]).map(order=>({id:'order-'+order.id,recordId:order.id,kind:'order',title:'Тестовый заказ '+order.id,date:Date.parse(order.date),desc:'Магазин'}));
  const memberships=(S.clubHistory||[]).map(entry=>({id:'club-'+entry.id,kind:'club',title:(entry.action==='cancel'?'Тариф отключён · ':entry.action==='renew'?'Продлён тариф ':'Активирован тариф ')+entry.plan,date:entry.at,desc:'FOXIE CLUB'}));
  return [...posts.map(item=>({id:'post-'+item.id,recordId:item.id,kind:'post',title:item.title,date:fx43Date(item),desc:item.type})),
    ...releases.map(item=>({id:'release-'+item.id,recordId:item.id,kind:'release',title:item.title,date:Date.parse(item.releaseAt),desc:'Релиз FOXIE CLUB'})),
    ...purchases,...memberships].sort((a,b)=>(b.date||0)-(a.date||0)||a.id.localeCompare(b.id));
}
let foxNoticeCount=40;
const foxNotificationsBase=notifications;
notifications=function(){
  if(foxPublicServerOnly&&window.foxieLivingFeed&&!foxNoticeEntries().length){
    const names=foxShownHeroes.filter(h=>followed(h[0])).map(h=>h[0]);
    modal('<div class="fox-notices"><h2>Обновления FOXIE</h2><p>'+ (names.length?'Твои подписки: '+esc(names.join(', ')):'Подпишись на героинь, чтобы следить за их публикациями в ленте.')+'</p><div class="actions">'+
      (names.length?'<button class="btn" onclick="window.foxieLivingFeed.subscriptions()">Публикации по подпискам</button>':'')+
      '<button class="btn outline" onclick="go(\'characters\')">Героини</button><button class="btn outline" onclick="go(\'home\')">Новости</button></div></div>');
    return;
  }
  if(!foxDesktop())return foxNotificationsBase();
  const read=S.noticeRead||[], items=foxNoticeEntries().filter(x=>!foxNoticeUnread||!read.includes(x.id));
  modal(`<div class="fox-notices"><h2>Уведомления FOXIE</h2><div class="actions"><button type="button" class="filter" aria-pressed="${foxNoticeUnread}" onclick="foxNoticeUnread=!foxNoticeUnread;foxNoticeCount=40;notifications()">Только непрочитанные</button><button type="button" class="btn outline" onclick="foxNoticeReadAll(this)">Отметить все прочитанными</button></div>
    ${items.length?items.slice(0,foxNoticeCount).map(item=>`<div class="rowline"><div><strong>${read.includes(item.id)?'':'● '}${esc(item.title)}</strong><small> · ${esc(item.desc)} ${item.date?foxClubDate(item.date):''}</small></div><button type="button" class="link" data-notice-id="${esc(item.id)}" onclick="foxNoticeOpen(this)">Открыть →</button></div>`).join(''):'<p>Уведомлений пока нет.</p>'}
    ${items.length>foxNoticeCount?'<button class="btn outline" onclick="foxNoticeMore()">Показать ещё уведомления</button>':''}
    <p role="status" data-fox-notice-status></p><p>События формируются локально при открытии сайта.</p></div>`);
};
function foxNoticeMore(){
  const position=foxNoticeCount;foxNoticeCount+=40;
  notifications();
  document.querySelectorAll('#modal [data-notice-id]')[position]?.focus({preventScroll:true});
}
async function foxNoticeReadAll(button){
  if(!button||button.disabled)return;
  const keys=foxNoticeEntries().map(item=>item.id);
  if(!keys.length)return;
  button.disabled=true;
  const ok=await commitV4(()=>{S.noticeRead=[...new Set([...(S.noticeRead||[]),...keys])];});
  if(ok)foxBadge();
  if(!foxLayerControlLive(button))return;
  button.disabled=false;
  if(ok)notifications();
  else button.closest('.fox-notices').querySelector('[role=status]').textContent='Не удалось сохранить статус уведомлений.';
}
async function foxNoticeOpen(button) {
  const entry=foxNoticeEntries().find(item=>item.id===button?.dataset.noticeId);
  if(!entry||button.disabled)return;
  button.disabled=true;
  const status=button.closest('.fox-notices')?.querySelector('[role=status]');
  const ok=await commitV4(()=>{S.noticeRead=[...new Set([...(S.noticeRead||[]),entry.id])];});
  if(ok)foxBadge();
  if(!foxLayerControlLive(button))return;
  button.disabled=false;
  if(!ok){if(status)status.textContent='Не удалось открыть уведомление. Попробуйте ещё раз.';return;}
  closeModal();
  if(entry.kind==='order'){foxProfileOpenOrder(entry.recordId);return;}
  if(entry.kind==='club'){go('club-member');return;}
  const source=byId(entry.recordId);
  if(!foxCanOpenDesktop(source)){toast('Материал больше недоступен.');return;}
  if(recordKind(source)==='arts')showArt(source.id);
  else if(recordKind(source)==='chapters')openChapter(source.id);
  else if(recordKind(source)==='products')showProduct(source.id);
  else showPost(source.id);
}
function foxBadge() {
  const button=document.querySelector('body > header [data-icon="bell"]');
  if (!button) return;
  const n=foxNoticeEntries().filter(item=>!(S.noticeRead||[]).includes(item.id)).length;
  button.dataset.unread=n?String(n):'';
  button.setAttribute('aria-label',n?'Уведомления, непрочитанных: '+n:'Уведомления');
}
const foxInfoPages={
  about:['О проекте','FOXIE Studio × Midnight создаёт оригинальную вселенную Мии, Эми, Акане, Рин и Юны. Здесь собраны иллюстрации, манга и клубные подборки.'],
  support:['Поддержка','В этой сборке обращение сохраняется локально в FOXIE Studio.'],
  rules:['Правила','Это локальный демонстрационный проект. Тестовые заказы моделируют доступ к цифровым материалам.'],
  privacy:['Конфиденциальность','Локальный профиль, прогресс и покупки хранятся в этом браузере. Резервную копию можно экспортировать.'],
  license:['Лицензии','Условия коммерческой лицензии подлежат утверждению владельцем FOXIE.'],
  terms:['Покупки и подписка','Заказы и клубные тарифы симулируются. Отключение тестового тарифа завершает доступ клуба и сохраняет отдельные покупки.']
};

async function foxSupportSend(event){
  event.preventDefault();
  const form=event.currentTarget,button=form.querySelector('button'),status=form.querySelector('[data-support-status]');
  if(button.disabled)return;
  const message=String(new FormData(form).get('message')||'').trim();
  if(!message){status.textContent='Введите текст обращения.';form.querySelector('textarea').focus();return;}
  if(message.length>800){status.textContent='Укоротите сообщение до 800 символов.';return;}
  button.disabled=true;
  const ok=await commitV4(()=>{S.supportCases=[{id:uid(),message,at:Date.now()},...(S.supportCases||[])];});
  if(!form.isConnected)return;
  button.disabled=false;
  if(ok){form.reset();status.textContent='Сохранено в этом браузере. Никому не отправлено.';toast('Обращение сохранено локально');}
  else status.textContent='Не удалось сохранить обращение. Введённый текст остался в форме.';
}
function foxStudioMetadata() {
  const chapters=S.chapters.filter(chapter=>!chapter.archived);
  return `<section class="panel"><h2>Подарочные наборы</h2><p>Показываются в категории «Подарочные» при опубликованном доступном товаре.</p>
    ${S.products.filter(item=>!item.archived&&!item.club).map(item=>`<label class="rowline"><span>${esc(item.title)}</span><input type="checkbox" data-product="${esc(item.id)}" ${item.gift===true?'checked':''} onchange="foxStudioGift(this.dataset.product,this.checked)"></label>`).join('')||'<p>Товаров пока нет.</p>'}</section>
  <section class="panel"><h2>Авторская разметка манги</h2><p>В каждой строке: номер страницы с 1, x, y, ширина, высота. Координаты от 0 до 1. Порядок строк задаёт порядок кадров. Пустое поле убирает разметку главы.</p>
    ${chapters.map(chapter=>`<form class="rowline" data-chapter="${esc(chapter.id)}" onsubmit="foxStudioSavePanels(event,this.dataset.chapter)"><label class="field">${esc(chapter.title)}
      <textarea name="panels" rows="3" maxlength="16000" placeholder="1 0 0 0.5 0.5">${esc(Object.entries(chapter.panels||{}).flatMap(([index,panels])=>Array.isArray(panels)?panels.map(panel=>[Number(index)+1,panel.x,panel.y,panel.w,panel.h].join(' ')):[]).join('\n'))}</textarea></label><button class="btn small">Сохранить кадры</button></form>`).join('')||'<p>Глав пока нет.</p>'}</section>`;
}
async function foxStudioGift(id,on){
  const item=S.products.find(entry=>entry.id===id&&!entry.archived&&!entry.club);
  if(item&&await commitV4(()=>{item.gift=on;}))toast(on?'Добавлено в подарочные наборы':'Убрано из подарочных наборов');
}
async function foxStudioSavePanels(event,id) {
  event.preventDefault();
  const chapter=S.chapters.find(entry=>entry.id===id&&!entry.archived);
  if(!chapter)return;
  const rows=String(new FormData(event.currentTarget).get('panels')||'').trim().split(/\n/).map(x=>x.trim()).filter(Boolean);
  const panels={};
  if(rows.length>500){toast('Укажите не более 500 кадров.');return;}
  for (const [i,row] of rows.entries()){
    const values=row.split(/\s+/).map(Number),[page,x,y,w,h]=values;
    if(values.length!==5||!values.every(Number.isFinite)||!Number.isInteger(page)||page<1||page>chapter.pages.length||
      x<0||y<0||w<.02||h<.02||x+w>1.0001||y+h>1.0001||(panels[page-1]?.length||0)>=45) {
      toast('Проверьте координаты в строке '+(i+1));return;
    }
    (panels[page-1]??=[]).push({x,y,w,h});
  }
  if(await commitV4(()=>{chapter.panels=panels;}))toast('Разметка кадров сохранена');
}
function foxFooterLinks() {
  const footer = document.querySelector('body > footer');
  const existing = footer?.querySelector('[data-fox-shop-license]');
  if(foxDesktop()&&route()==='shop'&&!existing) {
    const target=[...document.querySelectorAll('body > footer button')].find(button=>button.textContent.trim()==='Правила');
    if(target) target.insertAdjacentHTML('beforebegin','<button data-fox-shop-license onclick="go(\'info-license\')">Лицензия</button>');
  } else if((!foxDesktop()||route()!=='shop')&&existing) existing.remove();

  for(const button of footer?.querySelectorAll('.fx44-socials button')||[]){
    if(foxDesktop()){
      if(!button.dataset.foxSocialPlaceholder)button.dataset.foxSocialPlaceholder=button.getAttribute('onclick')||'';
      button.removeAttribute('onclick');
      button.disabled=true;
      button.title='Официальная ссылка пока не настроена';
      button.setAttribute('aria-description',button.title);
    }else if(button.hasAttribute('data-fox-social-placeholder')){
      if(button.dataset.foxSocialPlaceholder)button.setAttribute('onclick',button.dataset.foxSocialPlaceholder);
      delete button.dataset.foxSocialPlaceholder;
      button.disabled=false;button.removeAttribute('title');button.removeAttribute('aria-description');
    }
  }
  const texts={'О проекте':'about','Поддержка':'support','Правила':'rules','Конфиденциальность':'privacy'};
  for (const button of document.querySelectorAll('body > footer button')) {
    if (!button.dataset.foxOriginal) button.dataset.foxOriginal=button.getAttribute('onclick')||'';
    const target=texts[button.textContent.trim()];
    if (target&&(foxPublicServerOnly||foxDesktop())) button.setAttribute('onclick',`go('info-${target}')`);
    else if (target&&button.dataset.foxOriginal) button.setAttribute('onclick',button.dataset.foxOriginal);
  }
}
const foxProfileOriginal=profilePage;
profilePage=function(){
  const original=foxProfileOriginal();
  if (!foxDesktop()) return original;
  return original.replace("onclick=\"go('club')\">Управление клубом","onclick=\"foxClubSettings()\">Управление клубом")
    .replace('</h1>','</h1><div class="actions"><button class="link" onclick="foxProfileWishlist()">Список желаний</button><button class="link" onclick="go(\'info-privacy\')">Данные и настройки</button></div>');
};
function foxProfileWishlist(){
  const items=(S.wishlist||[]).map(byId).filter(item=>item&&foxPublic(item));
  modal(`<h2>Список желаний</h2>${items.length?items.map(item=>`<div class="rowline"><strong>${esc(item.title)}</strong><button class="link" onclick="closeModal();${openRecord(item)}">Открыть →</button></div>`).join(''):'<p>Список пока пуст.</p>'}`);
}
const foxStudioBase=adminPage;
adminPage=function(){
  const original=foxStudioBase();
  if(!foxDesktop())return original;
  const tabs=foxStudioSections[foxStudioRole];
  if(!tabs.includes(foxStudioTab))foxStudioTab='Обзор';
  const bar=`${foxStudioSafetyHeader()}<div class="fxbar">${tabs.map(tab=>`<button class="filter ${tab===foxStudioTab?'active':''}" aria-pressed="${tab===foxStudioTab}" onclick="foxStudioTab='${tab}';render(false)">${tab}</button>`).join('')}</div>`;
  if(foxStudioTab==='Публикации и файлы'){
    const view=original.replace('</h1>','</h1>'+bar);
    return foxStudioRole==='owner'?view:view.replace(/<button[^>]+onclick="(?:deleteItem|restoreV4)\([^"]*\)"[^>]*>[^<]*<\/button>/g,'');
  }
  const counts=[['Арты',S.arts.length],['Публикации',S.posts.length],['Главы',S.chapters.length],['Товары',S.products.length],['В архиве',(S.archive||[]).length]];
  const summaries={
    'Обзор': `<div class="fxfeatureline">${counts.map(([name,n])=>`<div class="fxpanel"><strong>${n}</strong> ${name}</div>`).join('')}</div><p>Проверка данных: ${S.posts.filter(post=>post.target&&!byId(post.target)&&!nav.some(([key])=>key===post.target)).length} неразрешённых ссылок публикаций.</p>`,
    'Календарь': foxStudioCalendarPanel(),
    'Медиатека': foxStudioTab==='Медиатека'?foxStudioMediaLibraryPanel():'',
    'FOXIE CLUB': foxStudioClubPanel(),
    'Заказы': `<div class="panel">${(S.orders||[]).map(order=>`<div class="rowline"><span>${esc(order.id)} · ${foxClubDate(order.date)}</span><strong>${money(order.total)}</strong></div>`).join('')||'<p>Тестовых заказов пока нет.</p>'}</div>`,
    'Карточки и кадры': foxStudioMetadata(),
    'Модерация': foxStudioModeration(),
    'Журнал': foxStudioAuditPage(),
    'Резервная копия': `<section class="panel"><h2>Локальные данные FOXIE</h2><p>Сохраните копию или выберите JSON-файл. Сайт покажет предварительный отчёт и не изменит базу без подтверждения.</p><div class="actions"><button class="btn" onclick="exportData()">Экспорт JSON</button></div><label class="field">Выбрать резервную копию JSON<input type="file" accept=".json,application/json" onchange="importData(this)"></label></section>`
  };
  return page('FOXIE Studio','Локальная панель · '+foxBuildId,bar+summaries[foxStudioTab]);
};

/* Desktop backup import. Validate before preview; mutate only after explicit consent. */
const foxBackupBaseImport=importData;
const foxBackupKinds=['arts','posts','chapters','products','archive'];
const foxBackupSets=['cart','owned','likes','favorites','followed','finished','seenPosts','favoriteHeroes','wishlist','noticeRead','seriesFollows','clubReminders','fgHistory','bookmarks','followNotices','feedBookmarks','postBookmarks','subscriptions'];
const foxBackupEvents=['orders','clubHistory','foxOrderAttempts','clubPolls','reports','supportCases','galleryPresets','studioAudit'];
const foxBackupMaps=['comments','progress','mrBookmarks','foxBookmarks','clubVotes','readingState','readingTracks','foxNoticeHeroPrefs','studioBundleEdits'];
const foxBackupStudioDrafts=['studioChapterDrafts','studioArtDrafts'];
const foxBackupDraftFields={
  studioChapterDrafts:new Set('id kind title desc series volume chapterNumber direction hero heroes access tier club price previewPages coverPublic image studioCoverName spoiler relatedIds pages pageIds pageSizes studioPageNames studioPageBytes createdAt updatedAt status draft releaseAt'.split(' ')),
  studioArtDrafts:new Set('studioArtSource id title desc hero characterIds tags collectionId access price club tier original preview image width height draft status createdAt updatedAt releaseAt'.split(' '))
};
const foxBackupKeys=new Set([...foxBackupKinds,...foxBackupSets,...foxBackupEvents,...foxBackupMaps,...foxBackupStudioDrafts,
  'name','club','clubUntil','clubTier','clubEndedAt','clubPending','designV3Seeded','schemaVersion','heroNoticeCategories','studioProfile','homeFeaturedChapter','profileAvatar','heroSpotlightArt','studioDesignSlots']);
const foxBackupId=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(value);
const foxBackupObject=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const foxBackupEq=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
let foxBackupPending=null, foxBackupLoad=0;

function foxBackupValidate(raw) {
  function inspect(value,depth=0) {
    if(depth>32)throw Error('Слишком глубокая структура');
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)&&value.length>50000)throw Error('Слишком много записей');
    for(const key of Object.keys(value)){
      if(['__proto__','constructor','prototype'].includes(key))throw Error('Недопустимый ключ');
      inspect(value[key],depth+1);
    }
  }
  inspect(raw);
  if(!foxBackupObject(raw))throw Error('Некорректная копия');
  if(raw.backupVersion!=null&&![4,42,43,44].includes(raw.backupVersion))throw Error('Версия копии не поддерживается');
  if(raw.backupVersion==null&&![4,43,44].includes(raw.schemaVersion))throw Error('Версия копии не распознана');
  if(raw.exportedAt!=null&&(typeof raw.exportedAt!=='string'||!Number.isFinite(Date.parse(raw.exportedAt))))throw Error('Некорректная дата копии');
  fx43ValidState(raw);
  const known=new Set(), files=new Map();
  const file=(data,label)=>{
    if(typeof data!=='string'||data.length>70*1024*1024||!fx43Media.test(data))throw Error('Некорректный медиафайл');
    const mime=foxIdentifyMedia(data);
    if(!mime)throw Error('Содержимое файла не соответствует его формату');
    if(!files.has(data))files.set(data,{mime,label});
  };
  const assets=list=>{
    if(!Array.isArray(list)||list.length>200)throw Error('Некорректный список файлов');
    for(const x of list){if(!foxBackupObject(x)||typeof x.name!=='string'||x.name.length>240)throw Error('Некорректное имя файла');file(x.data,x.name);}
  };
  for(const kind of foxBackupKinds) for(const entry of raw[kind]||[]) {
    if(!foxBackupId(entry.id)||known.has(entry.id))throw Error('Неверные или повторяющиеся ID записей');
    known.add(entry.id);
    file(entry.image,entry.title+' · обложка');
    if(kind==='archive'&&(!entry.archived||!foxBackupKinds.slice(0,4).includes(entry.kind)))throw Error('Некорректная запись архива');
    for(const key of ['original','preview','media','poster']) if(entry[key]!=null)file(entry[key],entry.title+' · '+key);
    if(entry.target!=null&&entry.target!==''&&!foxBackupId(entry.target))throw Error('Некорректная ссылка публикации');
    if(entry.pages!=null){if(!Array.isArray(entry.pages)||!entry.pages.every(safeimg))throw Error('Некорректные страницы манги');entry.pages.forEach((value,i)=>file(value,entry.title+' · страница '+(i+1)));}
    if(entry.assets!=null)assets(entry.assets);
    if(Object.hasOwn(entry,'entitlementIds')&&(!(kind==='products'||kind==='archive'&&entry.kind==='products')||
      !foxBundleIds(entry.entitlementIds)||entry.entitlementIds.includes(entry.id)))throw Error('Некорректные ссылки комплекта');
    if(Object.hasOwn(entry,'bundleTerms')&&(typeof entry.bundleTerms!=='string'||entry.bundleTerms.length>1200))throw Error('Некорректные условия комплекта');
    if(Object.hasOwn(entry,'bundleRevision')&&!foxBackupId(entry.bundleRevision))throw Error('Некорректная версия комплекта');
    if(entry.hero!=null&&entry.hero!==''&&!heroes.some(h=>h[0]===entry.hero))throw Error('Неизвестная героиня');
    if(kind==='posts'&&entry.authorHero!=null&&entry.authorHero!==''&&!heroes.some(h=>h[1]===entry.authorHero))throw Error('Неизвестный автор публикации');
    if(entry.heroes!=null&&(!Array.isArray(entry.heroes)||!entry.heroes.every(n=>heroes.some(h=>h[0]===n))))throw Error('Некорректный список героинь');
    if(entry.collections!=null&&(!Array.isArray(entry.collections)||!entry.collections.every(n=>typeof n==='string'&&n.length<=120)))throw Error('Некорректные подборки');
    if(entry.tags!=null&&(!Array.isArray(entry.tags)||!entry.tags.every(n=>typeof n==='string'&&n.length<=120)))throw Error('Некорректные теги');
    if(entry.releaseAt!=null&&entry.releaseAt!==''&&(typeof entry.releaseAt!=='string'||!Number.isFinite(Date.parse(entry.releaseAt))))throw Error('Некорректная дата релиза');
  }
  const draftIds=new Set(known);
  const bounded=(value,max)=>typeof value==='string'&&value.length<=max;
  const natural=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
  const mimeImage=(value,label,ext='png|jpeg|webp',max=10*1024*1024)=>{
    if(typeof value!=='string'||!new RegExp('^data:image/(?:'+ext+');base64,').test(value))throw Error('Некорректное изображение черновика');
    const bytes=(value.length-value.indexOf(',')-1)*3/4-(value.endsWith('==')?2:value.endsWith('=')?1:0);
    if(!Number.isInteger(bytes)||bytes<1||bytes>max)throw Error('Объём изображения черновика превышает лимит');
    file(value,label);
    return bytes;
  };
  const draftAccess=entry=>['free','paid','club'].includes(entry.access)&&Number.isFinite(entry.price)&&entry.price>=0&&entry.price<=999999&&
    (entry.access==='paid'||entry.price===0)&&(entry.access!=='club'||['BASIC','PREMIUM','VIP'].includes(entry.tier));
  for(const key of foxBackupStudioDrafts)if(raw[key]!=null){
    const records=raw[key];
    if(!Array.isArray(records)||records.length>250)throw Error('Слишком много черновиков Studio');
    for(const entry of records){
      if(!foxBackupObject(entry)||Object.keys(entry).some(field=>!foxBackupDraftFields[key].has(field))||
         !foxBackupId(entry.id)||draftIds.has(entry.id)||entry.draft!==true||!(entry.status==='draft'&&entry.releaseAt==null||entry.status==='scheduled'&&typeof entry.releaseAt==='string'&&Number.isFinite(Date.parse(entry.releaseAt))&&(key==='studioChapterDrafts'?entry.pages?.length>0:!!entry.original&&(entry.access==='free'||!!entry.preview&&entry.preview!==entry.original)))||
         !bounded(entry.title,120)||!Number.isFinite(entry.createdAt)||!Number.isFinite(entry.updatedAt)||
         !draftAccess(entry)||!bounded(entry.hero||'',80)||(entry.hero&&!heroes.some(h=>h[0]===entry.hero)))throw Error('Некорректный черновик Studio');
      draftIds.add(entry.id);
      if(key==='studioChapterDrafts'){
        const count=entry.pages?.length;
        if(entry.kind!=='chapters'||!Array.isArray(entry.pages)||count>100||!bounded(entry.desc,4000)||!bounded(entry.series,120)||
          !natural(entry.volume,1,999)||!natural(entry.chapterNumber,1,9999)||!['ltr','rtl'].includes(entry.direction)||
          !natural(entry.previewPages,0,count)||typeof entry.coverPublic!=='boolean'||!Array.isArray(entry.heroes)||
          entry.heroes.some(name=>!heroes.some(h=>h[0]===name))||typeof entry.club!=='boolean'||
          !['pageIds','pageSizes','studioPageNames','studioPageBytes'].every(field=>Array.isArray(entry[field])&&entry[field].length===count)||
          entry.pageIds.some(id=>!foxBackupId(id))||new Set(entry.pageIds).size!==count||entry.studioPageNames.some(name=>!bounded(name,200))||
          entry.studioPageBytes.some(size=>!natural(size,1,10485760))||entry.studioPageBytes.reduce((a,b)=>a+b,0)>41943040||
          entry.pageSizes.some(size=>!foxBackupObject(size)||!natural(size.width,1,8192)||!natural(size.height,1,8192)||size.width*size.height>24*1024*1024))
          throw Error('Некорректные страницы черновика');
        if(entry.spoiler!=null&&typeof entry.spoiler!=='boolean'||entry.relatedIds!=null&&
          (!Array.isArray(entry.relatedIds)||entry.relatedIds.length>12||
             !entry.relatedIds.every(foxBackupId)||new Set(entry.relatedIds).size!==entry.relatedIds.length))
          throw Error('Некорректные данные обложки, спойлера или связанных артов');
        if(entry.studioCoverName!=null){
          if(!bounded(entry.studioCoverName,200)||!entry.studioCoverName||!entry.coverPublic||
             foxStudioCoverUsesClosedPage(entry.image,entry.pages,entry.previewPages))
            throw Error('Закрытую страницу нельзя использовать как публичную обложку');
          mimeImage(entry.image,entry.title+' · публичная обложка');
        }else mimeImage(entry.image,entry.title+' · обложка','png|jpeg|webp|gif');
        entry.pages.forEach((value,i)=>{
          if(mimeImage(value,entry.title+' · страница '+(i+1))!==entry.studioPageBytes[i])throw Error('Размер страницы черновика не совпадает');
        });
      }else{
        if(entry.studioArtSource!=='foxie-art-workbench-1'||!bounded(entry.desc,2400)||!bounded(entry.collectionId,80)||
          !Array.isArray(entry.characterIds)||entry.characterIds.length>1||entry.characterIds.some(id=>!foxBackupId(id))||
          !Array.isArray(entry.tags)||entry.tags.length>16||entry.tags.some(tag=>!bounded(tag,48))||
          !natural(entry.width,0,8192)||!natural(entry.height,0,8192)||
          !['original','preview','image'].every(field=>bounded(entry[field],15*1024*1024)))throw Error('Некорректный черновик арта');
        if(entry.original)mimeImage(entry.original,entry.title+' · оригинал','png|jpeg|webp|gif');
        if(entry.preview)mimeImage(entry.preview,entry.title+' · превью','png|jpeg|webp',4*1024*1024);
        if(entry.image)mimeImage(entry.image,entry.title+' · обложка','png|jpeg|webp|gif');
      }
    }
  }
  for(const key of foxBackupSets) if(raw[key]!=null&&(!Array.isArray(raw[key])||
    !raw[key].every(v=>typeof v==='string'&&/^[a-zA-Z0-9_А-Яа-яЁё-]{1,160}$/.test(v))))throw Error('Некорректный список '+key);
  for(const key of foxBackupEvents) if(raw[key]!=null){
    if(!Array.isArray(raw[key])||!raw[key].every(x=>foxBackupObject(x)&&(foxBackupId(x.id)||key==='reports'&&x.id==null)))throw Error('Некорректная история '+key);
    if(key==='orders')for(const o of raw.orders){
      if(!Array.isArray(o.items)||!Number.isFinite(o.total)||o.total<0)throw Error('Некорректный заказ');
      const grants=new Set(), hasBundles=o.items.some(item=>item&&Object.hasOwn(item,'included'));
      const validateItem=(row,included=false)=>{
        if(!foxBackupObject(row)||!foxBackupId(row.id)||typeof row.title!=='string'||!Number.isFinite(row.price)||row.price<0)throw Error('Некорректная позиция заказа');
        if(hasBundles&&grants.has(row.id))throw Error('Повтор права в одном заказе');
        grants.add(row.id);
        if(included&&(!row.edition||Object.hasOwn(row,'included')||Object.hasOwn(row,'assets')))throw Error('Некорректная работа комплекта');
        if(row.assets!=null)assets(row.assets);
        if(row.edition!=null){
          const version=row.edition, fields=foxLicensedFields[version?.kind];
          if(!foxBackupObject(version)||version.version!==1||!Object.hasOwn(foxLicensedFields,version.kind)||
              Object.keys(version).some(k=>!['version','kind',...fields].includes(k)))throw Error('Некорректная версия покупки');
          for(const k of foxLicensedMedia)if(version[k]!=null)file(version[k],row.title+' · '+k);
          if(version.kind==='chapters'){
            if(!Array.isArray(version.pages)||!version.pages.every(safeimg))throw Error('Некорректные страницы покупки');
            version.pages.forEach((value,i)=>file(value,row.title+' · страница '+(i+1)));
            if(version.pageIds!=null&&(!Array.isArray(version.pageIds)||version.pageIds.some(id=>id!=null&&typeof id!=='string')))
              throw Error('Некорректные ID страниц покупки');
          }
        }
        if(Object.hasOwn(row,'terms')&&(typeof row.terms!=='string'||row.terms.length>1200))throw Error('Некорректные условия заказа');
        if(Object.hasOwn(row,'included')){
          if(!Array.isArray(row.assets)||!Array.isArray(row.included)||row.included.length<1||row.included.length>50)
            throw Error('Некорректный снимок комплекта');
          row.included.forEach(entry=>validateItem(entry,true));
        }
      };
      o.items.forEach(row=>validateItem(row));
    }
    if(key==='clubPolls'&&raw[key].some(p=>typeof p.title!=='string'||!Array.isArray(p.options)||p.options.length<2||p.options.length>5||!p.options.every(x=>typeof x==='string')))throw Error('Некорректное голосование');
  }
  for(const key of foxBackupMaps) if(raw[key]!=null){
    if(!foxBackupObject(raw[key])||!Object.keys(raw[key]).every(foxBackupId))throw Error('Некорректная запись '+key);
    for(const [id,value] of Object.entries(raw[key])){
      if(key==='studioBundleEdits'&&(!foxBackupObject(value)||Object.keys(value).some(k=>!['priceKopecks','terms','ids','base','at'].includes(k))||
          !Number.isSafeInteger(value.priceKopecks)||value.priceKopecks<1||value.priceKopecks>99999900||
          !bounded(value.terms,1200)||!bounded(value.base,12000)||!Number.isFinite(value.at)||
          !Array.isArray(value.ids)||value.ids.length&&!foxBundleIds(value.ids)))throw Error('Некорректный черновик комплекта');
      if(key==='foxNoticeHeroPrefs'&&(typeof value!=='boolean'||!heroes.some(hero=>hero[1]===id)))throw Error('Некорректная настройка уведомлений');
      if(['progress','mrBookmarks','clubVotes'].includes(key)&&(!Number.isInteger(value)||value<0))throw Error('Некорректное значение '+key);
      if(key==='readingState'&&(!foxBackupObject(value)||!Number.isInteger(value.index)||value.index<0||!['full','preview'].includes(value.mode)||!Number.isFinite(value.updatedAt)))throw Error('Некорректная история чтения');
      if(key==='readingTracks'&&(!foxBackupObject(value)||Object.entries(value).some(([mode,track])=>
        !['full','preview'].includes(mode)||!foxBackupObject(track)||track.mode!==mode||track.chapterId!==id||
        !Number.isInteger(track.index)||track.index<0||typeof track.pageId!=='string'||!Number.isFinite(track.updatedAt)||
        !Number.isFinite(track.scrollFraction)||track.scrollFraction<0||track.scrollFraction>1)))throw Error('Некорректная история чтения по доступу');
      if(key==='comments'&&(!Array.isArray(value)||!value.every(c=>foxBackupObject(c)&&typeof c.name==='string'&&typeof c.text==='string')))throw Error('Некорректные комментарии');
      if(key==='foxBookmarks'&&(!Array.isArray(value)||!value.every(c=>foxBackupObject(c)&&foxBackupId(c.id)&&Number.isInteger(c.index)&&c.index>=0&&typeof c.note==='string'&&typeof c.key==='string')))throw Error('Некорректные закладки');
    }
  }
  if(raw.club!=null&&typeof raw.club!=='boolean')throw Error('Некорректное членство');
  for(const key of ['clubUntil','clubEndedAt'])if(raw[key]!=null&&(!Number.isFinite(raw[key])||raw[key]<0))throw Error('Некорректное членство');
  if(raw.clubTier!=null&&!['BASIC','PREMIUM','VIP'].includes(raw.clubTier))throw Error('Неизвестный тариф');
  if(raw.clubPending!=null&&(!foxBackupObject(raw.clubPending)||!['BASIC','PREMIUM','VIP'].includes(raw.clubPending.plan)))throw Error('Некорректное ожидающее членство');
  if(raw.homeFeaturedChapter!=null&&raw.homeFeaturedChapter!==''&&!foxBackupId(raw.homeFeaturedChapter))throw Error('Некорректная рекомендация главной');
  if(Object.hasOwn(raw,'studioDesignSlots')){
    const design=raw.studioDesignSlots;
    if(!foxBackupObject(design)||Object.keys(design).length>12||
      Object.entries(design).some(([slot,value])=>typeof foxStudioDesignValid!=='function'||!foxStudioDesignValid(slot,value)))
      throw Error('Некорректное оформление Studio');
    for(const [slot,value] of Object.entries(design))file(value,'Оформление · '+slot);
  }
  if(Object.hasOwn(raw,'heroSpotlightArt')){
    const configured=raw.heroSpotlightArt;
    if(!foxBackupObject(configured)||Object.entries(configured).some(([id,arts])=>
      !heroes.some(hero=>hero[1]===id)||!Array.isArray(arts)||arts.length>5||new Set(arts).size!==arts.length||
      !arts.every(foxBackupId)))throw Error('Некорректная витрина героини');
  }
  if(Object.hasOwn(raw,'profileAvatar')&&raw.profileAvatar!==null){
    const value=raw.profileAvatar, prefix='data:image/png;base64,';
    if(typeof value!=='string'||value.length>2*1024*1024||!value.startsWith(prefix))
      throw Error('Некорректная аватарка профиля');
    const header=atob(value.slice(prefix.length,prefix.length+32));
    const dim=i=>((((header.charCodeAt(i)*256+header.charCodeAt(i+1))*256)+header.charCodeAt(i+2))*256)+header.charCodeAt(i+3);
    const width=dim(16),height=dim(20);
    if(header.slice(12,16)!=='IHDR'||!Number.isInteger(width)||width<1||width>512||height!==width)
      throw Error('Некорректный размер аватарки профиля');
    file(value,'Аватарка профиля');
  }
  if(raw.studioProfile!=null){
    const profile=raw.studioProfile;
    if(!foxBackupObject(profile)||Object.keys(profile).some(key=>key!=='name'&&key!=='bio')||
      typeof profile.name!=='string'||!profile.name.trim()||profile.name.length>60||
      typeof profile.bio!=='string'||profile.bio.length>240)throw Error('Некорректный профиль Studio');
  }
  const unknown=Object.keys(raw).filter(key=>!foxBackupKeys.has(key)&&!['backupVersion','exportedAt','buildVersion'].includes(key));
  const links=Object.fromEntries(['cart','owned','favorites'].map(key=>[key,(raw[key]||[]).filter(id=>!known.has(id)).length]));
  if(links.cart||links.owned||links.favorites)throw Error('В копии есть ссылки на отсутствующие покупки, товары или избранные материалы');
  return {state:Object.fromEntries(Object.entries(raw).filter(([k])=>foxBackupKeys.has(k))),unknown,files:files.size, inventory:[...files.values()].slice(0,100), date:raw.exportedAt||'', version:raw.backupVersion??raw.schemaVersion};
}

function foxBackupMerge(local, imported) {
  const merged={...local}, conflict=[], stats={records:0, purchases:0, activity:0};
  const existing=new Map(foxBackupKinds.flatMap(kind=>(local[kind]||[]).map(record=>[record.id,{record,kind}])));
  for(const kind of foxBackupKinds){
    const added=[];
    for(const record of imported[kind]||[]){
      const inSite=existing.get(record.id);
      if(!inSite){added.push(record);stats.records++;}
      else if(inSite.kind!==kind||!foxBackupEq(inSite.record,record))conflict.push({id:record.id,title:record.title});
    }
    if(added.length)merged[kind]=[...(local[kind]||[]),...added];
  }
  for(const key of foxBackupSets)if(imported[key]?.length){
    const localSet=new Set(local[key]||[]), added=[...new Set(imported[key])].filter(x=>!localSet.has(x));
    if(added.length){merged[key]=[...(local[key]||[]),...added];stats[key==='owned'?'purchases':'activity']+=added.length;}
  }
  function signature(x){return x.id||JSON.stringify(x);}
  function combine(a,b,key){
    const base=a||[], values=new Map(base.map(v=>[signature(v),v])), additions=[];
    for(const row of b||[]){
      const k=signature(row);
      if(values.has(k)){
        if(!foxBackupEq(values.get(k),row))conflict.push({id:k,title:key});
      }else{values.set(k,row);additions.push(row);}
    }
    stats.activity+=additions.length;
    return additions.length?[...base,...additions]:base;
  }
  for(const key of foxBackupEvents)if(imported[key]?.length)merged[key]=combine(local[key],imported[key],key);
  for(const key of foxBackupMaps)if(imported[key]){
    const map={...local[key]};
    for(const [id,value] of Object.entries(imported[key])){
      if(key==='comments'||key==='foxBookmarks')map[id]=combine(map[id],value,key);
      else if(key==='readingTracks'){
        const current={...map[id]};
        for(const [mode,track] of Object.entries(value)){
          if(!current[mode]){current[mode]=track;stats.activity++;}
          else if(!foxBackupEq(current[mode],track))conflict.push({id,title:key+' · '+mode});
        }
        map[id]=current;
      }
      else if(!Object.hasOwn(map,id)){map[id]=value;stats.activity++;}
      else if(!foxBackupEq(map[id],value))conflict.push({id,title:key});
    }
    merged[key]=map;
  }
  if(!(local.club||local.clubTier||local.clubHistory?.length)&&imported.club===true){
    for(const k of ['club','clubTier','clubUntil','clubEndedAt','clubPending'])if(Object.hasOwn(imported,k)) merged[k]=imported[k];
    stats.activity++;
  }
  const published=new Set(foxBackupKinds.flatMap(kind=>(merged[kind]||[]).map(record=>record.id)));
  const privateDrafts=new Map(foxBackupStudioDrafts.flatMap(key=>(local[key]||[]).map(record=>[record.id,{key,record}])));
  // A newer copy can contain the published edition of a locally saved draft.
  // Keep the older text/media under its own private ID; never overwrite either edition.
  const taken=new Set([...published,...privateDrafts.keys(),...foxBackupStudioDrafts.flatMap(key=>(imported[key]||[]).map(row=>row.id))]);
  for(const key of foxBackupStudioDrafts)if(local[key]?.some(row=>published.has(row.id))){
    merged[key]=local[key].map(record=>{
      if(!published.has(record.id))return record;
      const base=record.id.slice(0,100)+'-draft-copy';
      let id=base,n=1;
      while(taken.has(id))id=base+'-'+n++;
      const saved={...record,id};
      if(saved.status==='scheduled'){saved.status='draft';delete saved.releaseAt;}
      privateDrafts.delete(record.id);
      privateDrafts.set(id,{key,record:saved});
      taken.add(id);
      conflict.push({id,title:(record.title||'Черновик Studio')+' · сохранена отдельная копия'});
      stats.activity++;
      return saved;
    });
  }
  for(const key of foxBackupStudioDrafts)if(imported[key]?.length){
    const additions=[];
    for(const record of imported[key]){
      const old=privateDrafts.get(record.id);
      if(published.has(record.id)||old&&(old.key!==key||!foxBackupEq(old.record,record)))conflict.push({id:record.id,title:record.title||'Черновик Studio'});
      else if(!old){privateDrafts.set(record.id,{key,record});additions.push(record);}
    }
    if(additions.length){merged[key]=[...(merged[key]||[]),...additions];stats.activity+=additions.length;}
  }
  if(Object.hasOwn(imported,'homeFeaturedChapter')){
    if(!Object.hasOwn(local,'homeFeaturedChapter')){merged.homeFeaturedChapter=imported.homeFeaturedChapter;stats.activity++;}
    else if(local.homeFeaturedChapter!==imported.homeFeaturedChapter)conflict.push({id:'home-featured-chapter',title:'Рекомендация главной'});
  }
  if(imported.studioDesignSlots){
    const choices={...(local.studioDesignSlots||{})};
    let added=0;
    for(const [slot,image] of Object.entries(imported.studioDesignSlots)){
      if(!Object.hasOwn(choices,slot)){choices[slot]=image;added++;}
      else if(choices[slot]!==image)conflict.push({id:'studio-design-'+slot,title:'Оформление: '+slot});
    }
    if(added){merged.studioDesignSlots=choices;stats.activity+=added;}
  }
  if(imported.heroSpotlightArt){
    const choices={...(local.heroSpotlightArt||{})};
    let added=0;
    for(const [key,ids] of Object.entries(imported.heroSpotlightArt)){
      if(!ids.length)continue;
      if(!Object.hasOwn(choices,key)){choices[key]=[...ids];added++;}
      else if(!foxBackupEq(choices[key],ids))conflict.push({id:'hero-spotlight-'+key,title:'Витрина: '+(heroes.find(h=>h[1]===key)?.[0]||key)});
    }
    if(added){merged.heroSpotlightArt=choices;stats.activity+=added;}
  }
  if(imported.profileAvatar){
    if(!Object.hasOwn(local,'profileAvatar')){merged.profileAvatar=imported.profileAvatar;stats.activity++;}
    else if(local.profileAvatar!==imported.profileAvatar)conflict.push({id:'profile-avatar',title:'Аватарка профиля'});
  }
  if(imported.studioProfile){
    if(!local.studioProfile){merged.studioProfile=imported.studioProfile;stats.activity++;}
    else if(!foxBackupEq(local.studioProfile,imported.studioProfile))conflict.push({id:'studio-profile',title:'Профиль Studio'});
  }
  return {merged,conflict,stats};
}
function foxBackupPreview(info,filename) {
  const local=JSON.stringify(S);
  const preview=foxBackupMerge(S,info.state);
  foxBackupPending={info,local,preview};
  foxClubDialog(`<div class="fox-backup"><h2>Проверка резервной копии</h2>
    <p>${esc(filename)} · версия ${esc(info.version)}${info.date?' · '+esc(info.date.slice(0,10)):''}</p>
    <p>Проверено файлов: ${info.files}. Пока ничего не записано.</p>
    <details><summary>Посмотреть файлы в копии</summary><ul>${info.inventory.map(item=>`<li>${esc(item.label)} · ${esc(item.mime)}</li>`).join('')}</ul>${info.files>100?'<p>Показаны первые 100 файлов.</p>':''}</details>
    <p>Слияние: новых материалов <b>${preview.stats.records}</b>, прав доступа <b>${preview.stats.purchases}</b>, других записей <b>${preview.stats.activity}</b>.</p>
    <p>Конфликтов: <b>${preview.conflict.length}</b>. При слиянии сохраняется местная версия.</p>
    ${preview.conflict.length?`<details><summary>Посмотреть конфликты</summary><ul>${preview.conflict.slice(0,30).map(c=>`<li>${esc(c.title||c.id)}</li>`).join('')}</ul></details>`:''}
    ${info.unknown.length?`<p>Не импортируются параметры вне поддерживаемой схемы: ${esc(info.unknown.slice(0,10).join(', '))}. Они останутся в выбранном файле.</p>`:''}
    <p id="fox-backup-status" role="status"></p><div class="actions">
    <button class="btn" onclick="foxBackupApply('merge',this)">Дополнить текущие данные</button>
    <button class="btn outline" onclick="foxBackupReplaceConfirm()">Заменить текущие данные</button>
    <button class="btn outline" onclick="foxBackupPending=null;closeModal()">Отмена</button></div></div>`);
}
function foxBackupReplaceConfirm() {
  if(!foxBackupPending||document.getElementById('modal').hidden)return;
  foxClubDialog(`<div class="fox-backup"><h2>Подтвердите замену данных</h2>
    <p>Только записи из выбранной копии останутся в этом браузере. Скачайте текущую копию, прежде чем заменять.</p>
    <button class="link" onclick="exportData()">Скачать текущую копию</button>
    <label class="field"><input type="checkbox" onchange="document.getElementById('fox-backup-replace').disabled=!this.checked"> Я понимаю, что текущие данные будут заменены</label>
    <p id="fox-backup-status" role="status"></p><button id="fox-backup-replace" class="btn" disabled onclick="foxBackupApply('replace',this)">Заменить данные из копии</button>
    <button class="btn outline" onclick="foxBackupPending=null;closeModal()">Отмена</button></div>`);
}
async function foxBackupApply(mode,button) {
  const pending=foxBackupPending;
  if(!pending||button.disabled||document.getElementById('modal').hidden)return;
  const status=document.getElementById('fox-backup-status');
  if(fxStorageMode!=='persistent'){status.textContent='Запись недоступна: сначала восстановите постоянное хранилище.';return;}
  if(JSON.stringify(S)!==pending.local){status.textContent='Данные изменились после предпросмотра. Выберите копию заново.';return;}
  const desired=mode==='merge'?pending.preview.merged:{...structuredClone(initial),...pending.info.state};
  if(mode==='merge'&&foxBackupEq(S,desired)){status.textContent='Новых данных нет. Копия уже учтена.';return;}
  button.disabled=true;
  const saved=await commitV4(()=>{S=structuredClone(desired);migrateV4();});
  if(!saved){status.textContent='Запись отклонена. Данные не изменены.';button.disabled=false;return;}
  foxBackupPending=null;closeModal();render(false);toast('Резервная копия восстановлена');
}
importData=async function(input){
  const mobileBackup=window.fm6Profile?.active()&&route()==='profile-settings';
  if(!foxDesktop()&&!mobileBackup)return foxBackupBaseImport(input);
  const file=input.files?.[0], generation=++foxBackupLoad;
  if(!file)return;
  foxBackupPending=null;
  input.value='';
  try{
    if(!file.size||file.size>128*1024*1024)throw Error('Выберите непустой JSON до 128 МБ');
    let raw;
    try{raw=JSON.parse(await file.text());}catch{throw Error('Файл не является корректным JSON');}
    if(generation!==foxBackupLoad||mobileBackup&&route()!=='profile-settings')return;
    const info=foxBackupValidate(raw);
    foxBackupPreview(info,file.name);
  }catch(error){
    if(generation!==foxBackupLoad||mobileBackup&&route()!=='profile-settings')return;
    foxClubDialog(`<h2>Копия не загружена</h2><p role="alert">${esc(error.message)}. Данные сайта не изменены.</p><button class="btn" onclick="closeModal()">Закрыть</button>`);
  }
};

/* Local downloadable media: validate both allowlisted MIME and byte signature. */
function foxIdentifyMedia(data){
    if(typeof data!=='string'||!fx43Media.test(data))return null;
    const mime=data.slice(5,data.indexOf(';')), start=data.indexOf(',')+1;
    const header=atob(data.slice(start,start+32));
    const valid={
      'image/png':()=>header.startsWith(String.fromCharCode(137)+'PNG'),
      'image/jpeg':()=>header.startsWith(String.fromCharCode(255,216,255)),
      'image/webp':()=>header.startsWith('RIFF')&&header.slice(8,12)==='WEBP',
      'image/gif':()=>header.startsWith('GIF87a')||header.startsWith('GIF89a'),
      'video/mp4':()=>header.slice(4,8)==='ftyp',
      'video/webm':()=>header.startsWith(String.fromCharCode(26,69,223,163)),
      'application/pdf':()=>header.startsWith('%PDF-')
    };
    const zip=['application/zip','application/x-zip-compressed','application/epub+zip'];
    const signature=zip.includes(mime)?/^PK[\x03\x05][\x04\x06]/.test(header):valid[mime]?.();
    return signature ? mime : null;

}
const foxOriginalReadAsset=fx43ReadAsset;
fx43ReadAsset=async function(file){
  const data=await foxOriginalReadAsset(file);
  if(foxDesktop()&&!foxIdentifyMedia(data))throw Error('Содержимое файла не соответствует заявленному формату: '+file.name);
  return data;
};

/* Local-only Studio roles. These are UI/test controls, not server authorization. */
let foxStudioRole='owner';
const foxStudioRoleLabels={owner:'Владелец',editor:'Редактор',moderator:'Модератор'};
const foxStudioSections={
  owner:['Обзор','Публикации и файлы','Медиатека','Календарь','FOXIE CLUB','Заказы','Карточки и кадры','Модерация','Резервная копия','Журнал'],
  editor:['Обзор','Публикации и файлы','Медиатека','Календарь','Карточки и кадры'],
  moderator:['Обзор','Модерация']
};
function foxStudioChangeRole(value) {
  if(!Object.hasOwn(foxStudioRolesGuard,value))return;
  foxStudioRole=value;
  if(!foxStudioSections[value].includes(foxStudioTab))foxStudioTab='Обзор';
  render(false);
  document.getElementById('fox-studio-role')?.focus({preventScroll:true});
}
const foxStudioRolesGuard={owner:true,editor:true,moderator:true};
function foxStudioSafetyHeader(){
  return `<section class="notice"><strong>Локальная Studio — не защищена сервером</strong><p>Роли ниже нужны только для проверки интерфейса. Они не дают доступа к данным других людей.</p><label>Тестовая роль
    <select id="fox-studio-role" onchange="foxStudioChangeRole(this.value)">${Object.entries(foxStudioRoleLabels).map(([id,label])=>`<option value="${id}" ${id===foxStudioRole?'selected':''}>${label}</option>`).join('')}</select>
  </label></section>`;
}
function foxStudioPermissions(roles) {
  const applies=foxDesktop()&&route()==='admin';
  if(!applies||roles.includes(foxStudioRole))return true;
  toast('Это действие недоступно в выбранной тестовой роли.');
  return false;
}
function foxStudioAuditAdd(action,id,detail='') {
  S.studioAudit=[{id:uid(),action,recordId:id,detail,role:foxStudioRole,at:Date.now()},...(S.studioAudit||[])].slice(0,200);
}
function foxStudioAuditPage(){
  const actions=(S.studioAudit||[]);
  return `<section class="panel"><h2>Журнал Studio</h2><p>Здесь записаны подтверждённые операции архивации, восстановления и модерации на этом устройстве.</p>
    ${actions.map(log=>`<div class="rowline"><strong>${esc(log.action)}</strong><span>${esc(log.recordId)} · ${esc(log.detail)} · ${esc(foxStudioRoleLabels[log.role]||'локальная роль')}</span><time>${esc(foxClubDate(log.at))}</time></div>`).join('')||'<p>Подтверждённых операций пока нет.</p>'}</section>`;
}
const foxOriginalDeleteItem=deleteItem, foxOriginalRestoreItem=restoreV4;
deleteItem=async function(id){
  if(!foxDesktop()||route()!=='admin')return foxOriginalDeleteItem(id);
  if(!foxStudioPermissions(['owner']))return;
  const item=byId(id);
  if(!item||item.archived||!confirm('Перенести материал и связанные публикации в архив? Ранее купленное останется в библиотеке.'))return;
  if(await commitV4(()=>{
    const removedIds=new Set();
    for(const kind of ['arts','posts','chapters','products']){
      const removed=S[kind].filter(entry=>entry.id===id||entry.target===id);
      for(const entry of removed){removedIds.add(entry.id);S.archive.push({...entry,archived:true,kind});}
      S[kind]=S[kind].filter(entry=>!removedIds.has(entry.id));
    }
    S.cart=S.cart.filter(key=>!removedIds.has(key));
    foxStudioAuditAdd('Архивация',id,item.title);
  })){render(false);toast('Материал в архиве. Покупки сохранены.');}
};
restoreV4=async function(id){
  if(!foxDesktop()||route()!=='admin')return foxOriginalRestoreItem(id);
  if(!foxStudioPermissions(['owner']))return;
  const archived=S.archive.find(x=>x.id===id);
  if(!archived||!['arts','posts','chapters','products'].includes(archived.kind))return;
  if(byId(id)!==archived){toast('У этого материала уже есть активная запись.');return;}
  if(!confirm('Вернуть этот материал в каталог? Связанные публикации восстанавливаются отдельно.'))return;
  if(await commitV4(()=>{
    const {archived:_,kind,...record}=archived;
    S.archive=S.archive.filter(entry=>entry.id!==id);
    S[kind].unshift(record);
    foxStudioAuditAdd('Восстановление',id,record.title);
  })){render(false);toast('Материал восстановлен');}
};
const foxOriginalEditItem=editItem,foxOriginalApplyEdit=applyEdit,foxOriginalUploadArt=uploadArt;
editItem=function(...args){if(foxStudioPermissions(['owner','editor']))return foxOriginalEditItem(...args);};
applyEdit=function(event,...args){if(foxStudioPermissions(['owner','editor']))return foxOriginalApplyEdit(event,...args);event.preventDefault();};
uploadArt=function(event,...args){if(foxStudioPermissions(['owner','editor']))return foxOriginalUploadArt(event,...args);event.preventDefault();};
const foxStudioQueueLabels={open:'Открыта',review:'В работе',resolved:'Закрыта'};
function foxStudioModeration(){
  const items=[...(S.reports||[]).map(entry=>({entry,kind:'report',label:'Жалоба'})),
               ...(S.supportCases||[]).map(entry=>({entry,kind:'support',label:'Обращение'}))];
  return `<section class="panel"><h2>Локальные жалобы и обращения</h2><p>Статус назначается только в этом браузере. Ответ человеку не отправляется.</p>
    ${items.map(({entry,kind,label},index)=>{
    const state=entry.status==='review'||entry.status==='resolved'?entry.status:'open';
    return `<form class="rowline" onsubmit="foxStudioQueueUpdate(event,${index})"><div><strong>${label}: ${esc(entry.reason||'Служба поддержки')}</strong><p>${esc(entry.note||entry.message||'')}</p><small>Статус: ${foxStudioQueueLabels[state]}</small></div>
      <label>Новый статус <select name="state">${Object.entries(foxStudioQueueLabels).map(([id,t])=>`<option value="${id}" ${state===id?'selected':''}>${t}</option>`).join('')}</select></label>
      <label>Причина изменения <input name="reason" maxlength="160" required></label><button class="btn small">Сохранить</button></form>`;
  }).join('')||'<p>Очередь пуста.</p>'}</section>`;
}
async function foxStudioQueueUpdate(event,index){
  event.preventDefault();
  if(!foxStudioPermissions(['owner','moderator']))return;
  const record=[...(S.reports||[]),...(S.supportCases||[])][index];
  if(!record)return;
  const data=new FormData(event.currentTarget), status=data.get('state'),reason=String(data.get('reason')||'').trim();
  if(!Object.hasOwn(foxStudioQueueLabels,status)||!reason||reason.length>160)return;
  if(await commitV4(()=>{
    record.status=status;
    record.reviewedAt=Date.now();
    foxStudioAuditAdd('Модерация: '+foxStudioQueueLabels[status],record.id||record.postId||'локальная очередь',reason);
  })){render(false);toast('Статус сохранён локально');}
}

/* A single desktop dialog lifecycle. Viewer and Reader retain their own overlays. */
const foxModalBase=modal,foxCloseModalBase=closeModal;
let foxDesktopDialog=null;
function foxDialogFocusKey(el){
  if(!el||el===document.body)return null;
  const attr=['data-hero-tab','data-ref','aria-label','onclick','name','href'];
  const values=attr.map(k=>[k,el.getAttribute(k)]).filter(([,v])=>v);
  return {tag:el.tagName,values,text:el.textContent?.trim().slice(0,120),route:route()};
}
function foxDialogFindFocus(root,key){
  if(!key||key.route!==route())return null;
  const candidates=[...root.querySelectorAll(key.tag)].filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!el.closest('[inert],[hidden]'));
  return candidates.find(el=>key.values.length&&key.values.every(([k,v])=>el.getAttribute(k)===v))||
    candidates.find(el=>key.text&&el.textContent?.trim()===key.text)||null;
}
function foxDialogRelease(returnFocus){
  const active=foxDesktopDialog;
  if(!active)return;
  foxDesktopDialog=null;
  active.dialog.removeEventListener('keydown',active.trap);
  active.dialog.removeAttribute('aria-labelledby');
  active.dialog.removeAttribute('aria-label');
  for(const [element,before] of active.background)element.inert=before;
  document.body.style.overflow=active.bodyOverflow;
  if(returnFocus){
    const original=active.trigger?.isConnected&&!active.trigger.closest('[inert],[hidden]')?active.trigger:null;
    const target=original||foxDialogFindFocus(document,active.focusKey);
    target?.focus({preventScroll:true});
  }
}
modal=function(html,wide=false){
  if(!foxDesktop())return foxModalBase(html,wide);
  const overlay=document.getElementById('modal'),dialog=document.getElementById('dialog');
  // If app/test host lacks actual elements, preserve its original render behavior.
  if(!overlay||!dialog||!document.body.children)return foxModalBase(html,wide);
  const first=overlay.hidden||!foxDesktopDialog;
  const trigger=first?document.activeElement:null;
  const oldKey=!first&&dialog.contains(document.activeElement)?foxDialogFocusKey(document.activeElement):null;
  const bodyOverflow=document.body.style.overflow;
  foxModalBase(html,wide);
  const heading=document.getElementById('modalContent')?.querySelector('h1,h2,h3');
  if(heading){
    if(!heading.id)heading.id='fox-dialog-heading';
    dialog.setAttribute('aria-labelledby',heading.id);
    dialog.removeAttribute('aria-label');
  }else{
    dialog.removeAttribute('aria-labelledby');
    dialog.setAttribute('aria-label','Окно FOXIE');
  }
  if(!first){foxDialogFindFocus(dialog,oldKey)?.focus({preventScroll:true});return;}
  const background=[];
  for(const sub of document.body.children)
    if(sub!==overlay&&(['HEADER','MAIN','FOOTER'].includes(sub.tagName)||sub===iv||sub===mr||sub.id==='v4Mobile')){
      background.push([sub,sub.inert]);
      sub.inert=true;
    }
  const trap=event=>{
    if(event.key!=='Tab')return;
    const all=[...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')]
      .filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!el.closest('[inert]'));
    if(!all.length)return;
    const edge=event.shiftKey?all[0]:all.at(-1);
    if(document.activeElement!==edge&&dialog.contains(document.activeElement))return;
    event.preventDefault();
    (event.shiftKey?all.at(-1):all[0]).focus();
  };
  dialog.addEventListener('keydown',trap);
  foxDesktopDialog={dialog,background,trigger,focusKey:foxDialogFocusKey(trigger),trap,bodyOverflow};
};
closeModal=function(){
  const result=foxCloseModalBase();
  foxDialogRelease(true);
  return result;
};
window.addEventListener('hashchange',()=>{
  if(foxDesktopDialog)closeModal();
});

/* A desktop visibility gate shared by direct routes, search, and media viewers.
 * Local access is only a simulation. The standalone file is not a DRM boundary.
 */
const foxContentAccessBase=access,foxViewerRecordBase=ivRecord,foxDetailRouteBase=detailPage;
const foxShowPostBase=showPost,foxShowProductBase=showProduct,foxAddToCartBase=add;
const foxTierRank=['BASIC','PREMIUM','VIP'];
function foxEntitlement(record,now=Date.now()){
  if(record?.studioPublicArt&&record.serverLocked){
    const club=record.access==='club',mode=club?'club':'paid';
    const tier=club?['','Basic','Premium','VIP'][record.clubTier]:'';
    return {listed:true,owned:false,unlocked:false,canOpen:true,pageLimit:0,basis:mode,state:mode,label:club?'FOXIE CLUB · '+(tier||'Тариф'):'Платный арт'};
  }
  const listed=foxPublic(record), archived=!!record&&(record.archived===true||record.status==='archived');
  const owned=!!record&&isOwned(record.id);
  const count=Array.isArray(record?.pages)?record.pages.length:0;
  const candidate=Math.floor(Number(record?.previewPages));
  const fragment=Number.isFinite(candidate)?Math.max(0,Math.min(count,candidate)):0;
  const minTier=record&&(record.club||record.access==='club')?tierFor(record):null;
  const until=Number(S.clubUntil);
  const membership=S.club&&(!S.clubUntil||until>now)?foxTierRank.indexOf(S.clubTier||'BASIC'):-1;
  const basis=minTier?'club':record?.access==='free'||(!record?.price&&record?.access!=='paid')?'free':'paid';
  const unlocked=!!record&&(owned||listed&&(basis==='free'||basis==='club'&&membership>=foxTierRank.indexOf(minTier)));
  const canOpen=!!record&&(listed||owned);
  const pageLimit=unlocked?count:canOpen?fragment:0;
  const state=owned?'owned':archived?'archived':!listed?'unavailable':unlocked?basis:fragment?'preview':basis;
  const label=state==='owned'?'Куплено':state==='archived'?'В архиве':state==='unavailable'?'Недоступно':
    state==='free'?'Бесплатно':state==='preview'?'Фрагмент':basis==='club'?(unlocked?'Клубный доступ':'Доступ по тарифу '+minTier):'Премиум';
  return {state,basis,label,minTier,unlocked,canOpen,listed,archived,pageLimit};
}
const foxCanOpenDesktop=record=>foxEntitlement(record).canOpen;
function foxAccessAttrs(record,state=foxEntitlement(record)){
  return `data-access-state="${state.state}" data-access-open="${state.unlocked}" data-access-archived="${state.archived}"`;
}
function foxAccessBadge(record,cls='fox-access-status'){
  const rights=foxEntitlement(record);
  return `<span class="${cls}" ${foxAccessAttrs(record,rights)}>${esc(rights.label)}</span>`;
}
access=function(record){
  return foxDesktop()?foxEntitlement(record).unlocked:foxContentAccessBase(record);
};
ivRecord=function(id){
  if(!foxDesktop())return foxViewerRecordBase(id);
  const record=foxContentRepository.reader('arts',id);
  return record?foxLicensedRecord(id,record):null;
};
// Every legacy art trigger (including feeds, companion cards and detail links)
// comes through the same resolver without changing the frozen handset handler.
const foxViewerOpenLegacy=ivOpen,foxViewerBadgeLegacy=ivBadge;
function openMedia(id,context){
  if(!foxDesktop())return foxViewerOpenLegacy(id,context);
  if(MR)return; // The Reader uses its explicit covered handoff.
  const item=ivRecord(id);
  if(!item)return;
  return foxViewerOpenLegacy(id,context||route());
}
ivOpen=function(id,context){return openMedia(id,context);};
ivBadge=record=>foxDesktop()?foxEntitlement(record).label:foxViewerBadgeLegacy(record);
const foxViewerRenderBase=ivRender,foxViewerPreviewBase=ivPreview,foxViewerAnimateBase=ivAnimateMedia;
function foxArtPublicPoster(record){
  if(!record)return '';
  const unlocked=access(record);
  const acceptable=source=>source&&safeimg(source)&&!/^data:image\/gif;/i.test(source)&&
    (unlocked||source!==record.original&&(source!==record.image||record.designDemo||record.original&&record.original!==record.image));
  return [record.preview,record.poster,record.image].find(acceptable)||'';
}
function foxLockedArtImage(record){
  const source=foxArtPublicPoster(record);
  return source?img(source,record.title):'<span class="fox-restricted-placeholder" role="img" aria-label="Превью недоступно">Превью недоступно</span>';
}
ivPreview=function(record){
  if(!foxDesktop())return foxViewerPreviewBase(record);
  const publicImage=foxArtPublicPoster(record);
  return Promise.resolve(publicImage);
};
ivAnimateMedia=function(element,serial,direction){
  if(foxDesktop()&&IV&&element&&!access(ivCurrent())&&!foxArtPublicPoster(ivCurrent())){
    const message=document.createElement('span');
    message.className='iv-media-error';message.setAttribute('role','status');
    message.textContent='Превью недоступно';
    element.closest('.ivstage')?.append(message);
    return;
  }
  return foxViewerAnimateBase(element,serial,direction);
};
ivRender=function(){
  const result=foxViewerRenderBase();
  if(foxDesktop()&&IV&&ivCurrent()){
    const rights=foxEntitlement(ivCurrent());
    iv.dataset.accessState=rights.state;
    iv.dataset.accessOpen=String(rights.unlocked);
    iv.dataset.accessArchived=String(rights.archived);
  }
  return result;
};
let foxRightsTimer=0,foxLastMembership,foxDeferredRightsRefresh=false;
function foxWatchMembership(){
  clearTimeout(foxRightsTimer);
  if(!foxDesktop())return;
  const until=Number(S.clubUntil);
  foxLastMembership=clubActive();
  if(S.club&&Number.isFinite(until)&&until>Date.now()){
    foxRightsTimer=setTimeout(foxMembershipChanged,Math.min(2147483647,until-Date.now()+25));
  }
}
const foxRightsRoute=()=>/^(home|feed|gallery|manga|shop|club|club-member|profile|search|(?:art|chapter|series|hero|product)-.+)$/.test(route());
function foxRefreshRightsSurface(){
  if(!foxDesktop()||!foxRightsRoute()||IV||MR)return;
  const active=document.activeElement,art=active?.closest('[data-fg-id]')?.dataset.fgId;
  render(false);
  if(art)document.querySelector('[data-fg-id="'+CSS.escape(art)+'"] .fxartopen')?.focus({preventScroll:true});
}
function foxAfterRightsOverlay(){
  if(!foxDeferredRightsRefresh)return;
  queueMicrotask(()=>{
    if(!foxDeferredRightsRefresh||IV||MR||(typeof foxReaderMediaResuming!=='undefined'&&foxReaderMediaResuming))return;
    foxDeferredRightsRefresh=false;
    foxRefreshRightsSurface();
  });
}
const foxFinishRightsViewer=ivFinish,foxFinishRightsReader=mrClose;
ivFinish=function(...args){const result=foxFinishRightsViewer(...args);foxAfterRightsOverlay();return result;};
mrClose=function(...args){const result=foxFinishRightsReader(...args);foxAfterRightsOverlay();return result;};
function foxMembershipChanged(){
  if(!foxDesktop())return;
  const changed=foxLastMembership!==clubActive();
  if(IV&&iv.dataset.accessOpen!==String(access(ivCurrent())))ivRender();
  if(MR)foxReaderRefreshRights();
  if(changed&&foxRightsRoute()){
    if(IV||MR){foxDeferredRightsRefresh=true;foxWatchMembership();}
    else foxRefreshRightsSurface();
  }else foxWatchMembership();
}
window.addEventListener('focus',foxMembershipChanged);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)foxMembershipChanged();});
const foxRightsRenderBase=render;
render=function(...args){
  const result=foxRightsRenderBase(...args);
  foxWatchMembership();
  return result;
};
detailPage=function(id,kind){
  const kindOfRoute={art:'arts',product:'products',post:'posts'}[kind];
  if(foxDesktop()&&!foxContentRepository.reader(kindOfRoute,id)){
    const back={art:'gallery',product:'shop',post:'feed'}[kind]||'home';
    return page('Материал недоступен','Публикация ещё не открыта или перенесена в архив.',btn('Вернуться',back));
  }
  return foxDetailRouteBase(id,kind);
};
showPost=function(id){if(!foxDesktop()||foxContentRepository.catalog('posts',id))return foxShowPostBase(id);};
showProduct=function(id){if(!foxDesktop()||foxContentRepository.reader('products',id))return foxShowProductBase(id);};
add=function(id){
  if(foxDesktop())return foxDesktopCartAdd(id);
  if(foxHasBundle(byId(id))){toast('Этот комплект можно оформить только в версии для компьютера.');return;}
  return foxAddToCartBase(id);
};

function foxRouteMissing(title='Страница не найдена',target='home'){
  return page(title,'Проверьте ссылку или выберите раздел в меню.',btn(target==='characters'?'Все героини':'На главную',target));
}

const foxHomePublicBase=home;
home=function(){
  if(!foxDesktop())return foxHomePublicBase();
  const saved=[S.arts,S.posts,S.products,S.chapters];
  try{
    [S.arts,S.posts,S.products,S.chapters]=saved.map(list=>list.filter(foxPublic));
    return foxHomePublicBase();
  }finally{ [S.arts,S.posts,S.products,S.chapters]=saved; }
};

/* One overlay is interactive at a time. Chapter-related artwork uses the
   ordinary Viewer with a scoped collection and a reversible Reader handoff. */
let foxReaderMediaSession=null,foxReaderMediaResuming=false;
function foxReaderRelatedArts(chapter){
  if(!chapter||!access(chapter))return [];
  const explicitly=Array.isArray(chapter.relatedIds)?chapter.relatedIds:[],
    reverse=S.arts.filter(a=>Array.isArray(a.relatedIds)&&a.relatedIds.includes(chapter.id)).map(a=>a.id);
  return [...new Set([...explicitly,...reverse])]
    .map(id=>typeof id==='string'?byId(id):null)
    .filter(a=>foxPublic(a)&&recordKind(a)==='arts'&&!a.spoiler&&!a.spoilers&&ivRecord(a.id)).slice(0,12);
}
function foxReaderRelatedMarkup(chapter){
  const items=foxReaderRelatedArts(chapter);
  return items.length?`<section class="fox-related-art" aria-label="Арты к главе"><h3>Арты к главе</h3><div>${items.map(a=>
    `<button class="mr-icon" data-reader-art="${esc(a.id)}" onclick="foxReaderOpenArt(this.dataset.readerArt)">${esc(a.title)}</button>`).join('')}</div></section>`:'';
}
function foxReaderRelationField(chapter){
  if(!foxDesktop())return '';
  const set=new Set(Array.isArray(chapter.relatedIds)?chapter.relatedIds:[]),
    items=[...S.arts,...(S.archive||[]).filter(x=>x.kind==='arts'&&set.has(x.id))];
  return `<fieldset class="fox-related-picker"><legend>Связанные арты</legend>
    <input type="hidden" name="foxRelatedArtsForm" value="1"><p>Отметьте работы для финала главы. Черновики, архив и спойлеры не показываются читателю.</p>
    ${items.map(a=>`<label><input type="checkbox" name="foxRelatedArt" value="${esc(a.id)}"${set.has(a.id)?' checked':''}> ${esc(a.title)}</label>`).join('')||'<p>Пока нет работ в каталоге.</p>'}</fieldset>`;
}
function foxReaderSetRelated(chapter,form){
  if(!foxDesktop()||!form.has('foxRelatedArtsForm'))return;
  const chosen=[...new Set(form.getAll('foxRelatedArt'))].filter(id=>{
    const record=byId(id);return record&&recordKind(record)==='arts';
  });
  const other=(Array.isArray(chapter.relatedIds)?chapter.relatedIds:[]).filter(id=>{
    const item=byId(id);return !item||recordKind(item)!=='arts';
  });
  chapter.relatedIds=[...new Set([...other,...chosen])];
}
const foxReaderViewerQueueLegacy=ivQueue;
ivQueue=function(item,context){
  if(foxDesktop()&&typeof context==='string'&&context.startsWith('fox-chapter:'))
    return foxReaderRelatedArts(foxLicensedRecord(context.slice('fox-chapter:'.length)));
  return foxReaderViewerQueueLegacy(item,context);
};
function foxReaderOpenArt(id){
  if(!foxDesktop()||!MR||IV||foxReaderMediaSession||foxReaderRefreshRights())return;
  const chapter=mrChapter();
  if(!foxReaderRelatedArts(chapter).some(a=>a.id===id))return;
  foxReaderFlush();
  const session=MR, active=document.activeElement, stage=mr.querySelector('.mr-stage');
  const hold={session,active,id,route:route(),stage,scroll:stage?.scrollTop||0,viewer:null};
  MR=null;mr.inert=true;mr.hidden=true;
  foxReaderMediaSession=hold;
  // Fullscreen cannot contain a sibling overlay. Keep the Reader position even
  // when a browser forces fullscreen to exit as the Reader is hidden.
  if(document.fullscreenElement===mr)document.exitFullscreen?.().catch(()=>{});
  openMedia(id,'fox-chapter:'+chapter.id);
  if(IV)hold.viewer=IV;
  else{foxReaderMediaSession=null;foxReaderResumeArt(hold);}
}
function foxReaderResumeArt(hold){
  if(MR){mr.inert=false;return;}
  if(IV)return;
  mr.inert=false;
  if(route()!==hold.route||!foxReaderCanOpen(foxLicensedRecord(hold.session.id))){
    mr.hidden=true;mr.replaceChildren();
    return;
  }
  MR=hold.session;mr.hidden=false;
  document.documentElement.classList.add('fox-viewing');
  for(const el of document.body.children)if(['HEADER','MAIN','FOOTER'].includes(el.tagName)||el.id==='v4Mobile')el.inert=true;
  if(!foxReaderRefreshRights()){
    if(hold.stage?.isConnected)hold.stage.scrollTop=hold.scroll;
    mrScheduleHide();
  }
  const target=hold.active?.isConnected?hold.active:mr.querySelector('[data-mr-close]');
  target?.focus({preventScroll:true});
}
const foxReaderMediaFinishLegacy=ivFinish;
ivFinish=function(...args){
  const hold=foxReaderMediaSession, shouldReturn=hold&&hold.viewer===IV;
  if(shouldReturn)foxReaderMediaResuming=true;
  const result=foxReaderMediaFinishLegacy(...args);
  if(shouldReturn){
    foxReaderMediaSession=null;
    // Keep MR suspended until the current Escape / popstate event has finished.
    queueMicrotask(()=>{foxReaderResumeArt(hold);foxReaderMediaResuming=false;foxAfterRightsOverlay();});
  }
  return result;
};
const foxReaderCrumbRenderLegacy=ivRender;
ivRender=function(...args){
  const result=foxReaderCrumbRenderLegacy(...args), hold=foxReaderMediaSession;
  if(foxDesktop()&&hold&&IV?.context==='fox-chapter:'+hold.session.id){
    const label=foxLicensedRecord(hold.session.id)?.title;
    const crumb=iv.querySelector('.ivcrumb');
    if(crumb)crumb.textContent='Манга'+(label?' / '+label:'');
    iv.querySelector('[data-iv-close]')?.setAttribute('aria-label','Вернуться к главе');
  }
  return result;
};

/* Local chapter-end actions. A successful paint of the final accessible page
   unlocks these controls only for a full chapter, not for a preview. */
function foxCanUseReaderEnd(c=mrChapter()){
  return foxDesktop()&&!!MR&&!foxReaderInStudio()&&!!c&&access(c)&&!!MR.foxLastSeen&&
    (MR.end||mrPrefs.mode==='scroll');
}
function foxReaderEndSync(){
  if(!MR||!foxDesktop())return;
  const tools=mr.querySelector('[data-fox-reader-end-tools]');
  if(tools)tools.hidden=!foxCanUseReaderEnd();
  const hint=mr.querySelector('[data-fox-reader-end-hint]');
  if(hint)hint.hidden=foxCanUseReaderEnd();
}
function foxReaderEndToolbar(c){
  const liked=S.likes.includes(c.id);
  return `<div class="fox-reader-end-actions"><button class="mr-icon" data-fox-reader-reaction aria-pressed="${liked}" onclick="foxReaderLike()">${I('heart')} ${liked?'Нравится · 1':'Нравится · 0'}</button><button class="mr-icon" onclick="foxReaderDiscuss()">Обсудить главу</button>${foxPublic(c)?'<button class="mr-icon" onclick="foxReaderShare()">Поделиться главой</button>':''}<p class="mr-note" role="status" data-reader-end-status></p></div>`;
}
async function foxReaderLike(){
  const c=mrChapter(), session=MR;
  if(!foxCanUseReaderEnd(c))return;
  const button=mr.querySelector('[data-fox-reader-reaction]');
  if(!button||button.disabled)return;
  const restoreFocus=document.activeElement===button;
  button.disabled=true;
  try{
    if(await commitV4(()=>{S.likes=S.likes.includes(c.id)?S.likes.filter(id=>id!==c.id):[...S.likes,c.id];})&&MR===session){
      const liked=S.likes.includes(c.id);button.setAttribute('aria-pressed',liked);
      button.innerHTML=I('heart')+(liked?' Нравится · 1':' Нравится · 0');
    }
  }finally{
    button.disabled=false;
    if(restoreFocus&&button.isConnected&&document.activeElement===document.body)button.focus({preventScroll:true});
  }
}
function foxReaderDiscuss(restore=false){
  const c=mrChapter();
  if(!foxCanUseReaderEnd(c))return;
  const rows=(S.comments?.[c.id]||[]).slice(-50);
  const caption='Обсуждение главы';
  mrDialog(`<h2>${caption}</h2><p>Обсуждение сохраняется только в этом браузере.</p><div class="fox-reader-thread" aria-label="Комментарии">${rows.length?rows.map(row=>`<article><b>${esc(row.name)}</b><p>${esc(row.text)}</p></article>`).join(''):'<p>Комментариев пока нет.</p>'}</div>
    <form onsubmit="foxReaderAddComment(event)"><label class="field">Комментарий<textarea name="comment" required maxlength="500"></textarea></label><button class="mr-cta" type="submit">Сохранить комментарий</button><p role="status" data-reader-comment-status></p></form>`);
  if(restore)mr.querySelector('.mr-dialog textarea')?.focus({preventScroll:true});
}
async function foxReaderAddComment(event){
  event.preventDefault();
  const c=mrChapter(),session=MR;
  if(!foxCanUseReaderEnd(c))return;
  const form=event.currentTarget, body=String(new FormData(form).get('comment')||'').trim(),button=form.querySelector('button[type="submit"]');
  if(!body||body.length>500||button?.disabled){
    if(!body)form.querySelector('[data-reader-comment-status]').textContent='Введите текст комментария.';
    return;
  }
  button.disabled=true;
  try{
    if(await commitV4(()=>{
      S.comments??={};
      (S.comments[c.id]??=[]).push({id:uid(),name:String(S.name||'Гость').slice(0,60),text:body,createdAt:Date.now()});
    })&&MR===session&&form.isConnected)foxReaderDiscuss(true);
    else if(form.isConnected)form.querySelector('[data-reader-comment-status]').textContent='Не удалось сохранить комментарий.';
  }finally{button.disabled=false;}
}
async function foxReaderShare(){
  const c=mrChapter(),session=MR;
  if(!foxCanUseReaderEnd(c)||!foxPublic(c))return;
  const current=()=>MR===session&&mrChapter()?.id===c.id&&foxCanUseReaderEnd(c)&&!!mr.querySelector('.mr-dialog')?.hidden;
  const url=new URL(location.href);
  url.username='';url.password='';url.search='';
  url.hash='chapter-'+encodeURIComponent(c.id);
  const web=url.protocol==='https:'||url.protocol==='http:';
  const value=web?url.href:url.hash;
  if(web){
    try{await navigator.clipboard.writeText(value);
      const status=mr.querySelector('[data-reader-end-status]');
      if(current()&&status)status.textContent='Ссылка на главу скопирована.';
      return;
    }catch{}
  }
  if(!current())return;
  mrDialog(`<h2>Ссылка на главу</h2><p>Ссылка не содержит сохранённое место чтения и не передаёт права доступа. Самостоятельный HTML использует только внутреннюю ссылку, без локального пути.</p>
    <label class="field">Адрес главы<input data-reader-share readonly value="${esc(value)}"></label>`);
  mr.querySelector('[data-reader-share]')?.select();
}

/* Desktop Home reading path. Keep both canonical Hero actions and use real
 * chapter/access data for the guest, return and Studio recommendation cards. */
const foxHomePublishedChapter=chapter=>!!chapter&&recordKind(chapter)==='chapters'&&foxPublic(chapter)&&
  Array.isArray(chapter.pages)&&chapter.pages.length>0;
const foxHomeFeaturedId=()=>typeof S.homeFeaturedChapter==='string'?S.homeFeaturedChapter:'';
function foxHomeRecommendation(fallback){
  if(foxPublicServerOnly)return null;
  const chosen=byId(foxHomeFeaturedId());
  return foxHomePublishedChapter(chosen)?chosen:foxHomePublishedChapter(fallback)?fallback:null;
}
function foxHomeGuestChapter(){
  if(foxPublicServerOnly)return null;
  const published=S.chapters.filter(foxHomePublishedChapter);
  const free=c=>foxEntitlement(c).basis==='free';
  const featured=byId(foxHomeFeaturedId());
  if(foxHomePublishedChapter(featured)&&free(featured))return featured;
  return published.find(free)||published.find(c=>foxEntitlement(c).pageLimit>0&&!foxEntitlement(c).unlocked)||null;
}
function foxHomeReadAction(id,start=false){
  const live=byId(id), saved=foxLicensedRecord(id,live);
  if(!foxDesktop()||!foxReaderCanOpen(saved)||(!foxHomePublishedChapter(live)&&!isOwned(id))||
      !Array.isArray(saved.pages)||!saved.pages.length){go('manga');return;}
  if(start){openReader(id,0,'home');return;}
  openReader(id,undefined,'home');
}
function foxHomeResumeCard(){
  const rows=foxMangaReadingRows().filter(row=>!row.finished);
  // Legacy entries can have a timestamp before the split-track mode existed.
  const lastSeen=row=>Math.max(Number(row.at)||0,Number(foxReaderRepository.last(row.chapter.id)?.updatedAt)||0);
  const current=rows.sort((a,b)=>lastSeen(b)-lastSeen(a))[0];
  const c=current?.chapter, rights=c&&foxEntitlement(c);
  if(c&&rights&&Array.isArray(c.pages)&&c.pages.length){
    const canResume=rights.pageLimit>0;
    const preview=!rights.unlocked;
    const id=esc(c.id), title=esc(c.title), modes=preview?'preview':'full';
    const track=foxReaderProgressAt(c.id,modes), old=foxReaderRepository.index(c.id);
    const ix=track?.pageId?foxReaderFindPage(c,track.pageId,track.index):-1;
    const raw=ix>=0?ix:track?.index??(!preview||!foxReaderHistoricalClubPosition(c)&&foxReaderRepository.last(c.id)?.mode!=='full'?old:0)??0;
    const page=Math.min(Math.max(raw+1,1),rights.pageLimit);
    const pct=Math.round(page/Math.max(1,rights.pageLimit)*100), bookmarked=foxReaderRepository.legacyBookmark(c.id)!=null;
    return `<div class="fx44-personal-card"><div class="fx44-personal-cover">${img(foxMangaChapterCover(c),c.title)}</div>
      <div class="fx44-personal-copy"><span class="kicker">ВАША БИБЛИОТЕКА</span><h3>${title}</h3>
      ${canResume?`<p>Продолжить со страницы ${page}</p><div class="fx44-progress"><span style="width:${pct}%"></span></div><small>${page} / ${rights.pageLimit} страниц · ${pct}%${preview?' фрагмента':''}</small>`:`<p>${esc(foxMangaAccessLabel(c))}</p>`}</div>
      <div class="fx44-personal-actions"><button class="fx44-bookmark ${bookmarked?'on':''}" onclick="fx44BookmarkChapter('${id}')" aria-label="Закладка" aria-pressed="${bookmarked}">${I('bookmark')}</button>
      <button class="btn" data-home-chapter="${id}" onclick="foxHomeReadAction(this.dataset.homeChapter)">${I('book')} ${canResume?'Продолжить':'Открыть главу'} →</button></div></div>`;
  }
  const start=foxHomeGuestChapter();
  const label=start?(foxEntitlement(start).basis==='free'?'Читать бесплатно':'Читать фрагмент'):'Открыть мангу';
  return `<div class="fx44-personal-card fx44-personal-empty"><div class="fx44-personal-cover">${start?img(foxMangaChapterCover(start),start.title):img(A.manga,'Мир лисичек').replace('<img ','<img data-fui-image="home.library" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}</div>
    <div class="fx44-personal-copy"><span class="kicker">ВАША БИБЛИОТЕКА</span><h3>${esc(start?.title||'Начните свою первую историю')}</h3>
    <p>${start?'Позиция сохранится в этом браузере, если хранилище доступно.':'Опубликованные истории доступны в каталоге манги.'}</p></div>
    <div class="fx44-personal-actions"><button class="btn" data-home-chapter="${esc(start?.id||'')}" onclick="foxHomeReadAction(this.dataset.homeChapter,true)">${I('book')} ${label} →</button></div></div>`;
}
function foxHomeFeaturedDescription(chapter){
  const fallback='Маленькие истории и приключения любимых героинь.';
  if(!chapter)return fallback;
  const rights=foxEntitlement(chapter);
  const description=esc(chapter.spoiler?'Описание содержит спойлеры.':chapter.desc||fallback);
  if(rights.unlocked)return description;
  const limit=rights.pageLimit>0?'Доступен бесплатный фрагмент. ':'';
  const access=rights.basis==='club'?'Доступ по тарифу '+rights.minTier+'.':foxKopecks(chapter.price)>0?'Полная глава: '+money(chapter.price)+'.':'Полная глава пока недоступна.';
  return description+' <small>'+esc(limit+access)+'</small>';
}
function foxHomeFeaturedStudio(){
  const selected=foxHomeFeaturedId(), candidates=S.chapters.filter(foxHomePublishedChapter);
  const valid=candidates.some(c=>c.id===selected);
  return `<section class="panel"><h2>Манга на главной</h2>
    <form onsubmit="foxHomeSaveFeatured(event)"><label class="field">Рекомендация на главной <select name="chapter">
      <option value="">Автоматический выбор</option>${candidates.map(c=>`<option value="${esc(c.id)}" ${c.id===selected?'selected':''}>${esc(c.title)}</option>`).join('')}</select></label>
      <button class="btn" type="submit">Сохранить рекомендацию на главной</button>
      <p role="status">${selected&&!valid?'Выбранная глава недоступна. На главной работает автоматический выбор.':''}</p>
    </form></section>`;
}
async function foxHomeSaveFeatured(event){
  event.preventDefault();
  if(!foxStudioCanEdit()||foxStudioTab!=='Обзор')return;
  const form=event.currentTarget, id=String(new FormData(form).get('chapter')||'');
  const status=form.querySelector('[role=status]');
  if(id&&!foxHomePublishedChapter(byId(id))){status.textContent='Глава больше недоступна.';return;}
  const ok=await commitV4(()=>{
    if(id&&!foxHomePublishedChapter(byId(id)))throw Error('Глава больше недоступна');
    S.homeFeaturedChapter=id;
    foxStudioAuditAdd('Рекомендация на главной',id||'home',id?(byId(id)?.title||id):'Автоматический выбор');
  });
  if(status.isConnected)status.textContent=ok?'Рекомендация сохранена.':'Рекомендация не сохранена.';
}

/* Home is a four-card preview, distinct from the natural-ratio Feed stream. */
function foxHomeArtPost(p, category, dateLabel) {
  const id=esc(p.id), title=esc(p.title), raw=p.publishedAt||p.releaseAt||p.createdAt;
  // Do not display invented midnight for old records that only have a date.
  const realTime=(typeof raw==='number'&&raw>=100000000000)||(typeof raw==='string'&&/T\d\d:\d\d/.test(raw));
  const when=realTime?new Date(raw):null;
  const time=when&&Number.isFinite(when.getTime())?when.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'';
  const date=time?`<time datetime="${when.toISOString()}">${dateLabel} · ${time}</time>`:`<span>${dateLabel}</span>`;
  const liked=S.likes.includes(p.id);
  return `<article class="card fx44-home-post fox-home-post-art">
    <button class="cover" onclick="fx44PostOpen('${id}')" aria-label="Открыть материал: ${title}">${img(p.image,p.title)}<span class="tag">${esc(p.type||category)}</span></button>
    <div class="card-body fox-home-post-strip">
      <h3><button data-home-post="${id}" onclick="showPost(this.dataset.homePost)">${title}</button></h3>
      <div class="meta"><span class="fox-home-post-time">${I('calendar')} ${date}</span><button data-home-like data-like="${id}" onclick="like('${id}')" aria-label="Нравится" aria-pressed="${liked}">${I('heart')} ${liked?1:0}</button></div>
    </div>
  </article>`;
}

/* Desktop-only Home entrance. The page is fully painted and interactive even
 * with no animation support. No preload, hidden-first CSS or layout changes. */
const foxHomeIntro=(()=>{
  let active=false, played=false, observer=null;
  const seen=new Set(), running=new Map();
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const key='foxie-home-intro-v1';
  const options={easing:'cubic-bezier(.22,.74,.28,1)',fill:'both'};

  function stop(){
    observer?.disconnect();observer=null;
    for(const animation of running.values())animation.cancel();
    running.clear();
  }
  function settle(event){
    for(const [node,animation] of running){
      if(node.contains(event.target)){animation.cancel();running.delete(node);}
    }
  }
  document.addEventListener('focusin',settle,true);
  document.addEventListener('pointerdown',settle,true);
  calm.addEventListener?.('change',()=>{if(calm.matches){stop();active=false;}});
  function play(node,id,delay,duration,isHero=false){
    if(calm.matches||!node.isConnected||typeof node.animate!=='function')return;
    seen.add(id);
    if(node.contains(document.activeElement))return;
    const animation=node.animate([
      {opacity:isHero ? 0.88 : 0.52,translate:isHero?'0 0':'0 10px'},
      {opacity:1,translate:'0 0'}
    ],{...options,delay,duration});
    running.set(node,animation);
    animation.onfinish=()=>{
      animation.cancel(); // Revert to authored styles, not a lingering layer.
      if(running.get(node)===animation)running.delete(node);
    };
  }
  return function sync(){
    stop(); // render() replaces Home nodes; never observe detached elements.
    const home=foxDesktop()&&route()==='home'&&document.querySelector('#app .fx44-home');
    if(!home){active=false;return;}
    if(!active){
      if(played)return;
      played=true;
      try{
        if(sessionStorage.getItem(key))return;
        sessionStorage.setItem(key,'1');
      }catch{} // file/private mode still allows a one-time per-document entry.
      if(calm.matches)return;
      active=true;
    }
    const items=[
      [home.querySelector('.hero > .hero-copy'),'hero',0],
      [home.querySelector('.fx44-personal-row'),'resume',70],
      ...[...home.querySelectorAll('.fx44-home-wrap > .section, .fx44-home-wrap > .fx44-manga-feature, :scope > .fox-shared-club')].flatMap((node,i)=>{
        const feed=node.querySelector('.feed-grid');
        if(!feed)return [[node,'section-'+i,100]];
        return [[node.firstElementChild,'feed-head',105],...[...feed.children].map((card,j)=>[card,'feed-'+j,[150,180,210,270][j]??270])];
      })
    ].filter(([node,id])=>node&&!seen.has(id));
    const pending=new Map();
    if('IntersectionObserver' in window)observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting||!entry.target.isConnected)continue;
        const item=pending.get(entry.target);
        if(!item)continue;
        observer?.unobserve(entry.target);pending.delete(entry.target);
        play(entry.target,item[0],item[1],480);
      }
    });
    for(const [node,id,delay] of items){
      const rect=node.getBoundingClientRect();
      if(rect.top<innerHeight&&rect.bottom>0){
        play(node,id,delay,1000-delay,id==='hero');
      }else if(observer){
        pending.set(node,[id,id.startsWith('feed-')&&id!=='feed-head'?delay-150:0]);
        observer.observe(node);
      }
    }
  };
})();

/* Desktop Studio appearance. Fixed slots map to actual public page heroes. */
const foxStudioDesignDefinitions=Object.freeze({
  'home.hero':['Главная',()=>A.hero],
  'feed.hero':['Лента',()=>V3.banner1],
  'gallery.hero':['Галерея',()=>A.hero],
  'manga.hero':['Манга',()=>A.hero],
  'characters.hero':['Героини',()=>A.hero],
  'shop.hero':['Магазин',()=>V3.banner5],
  'club.hero':['FOXIE CLUB',()=>A.hero],
  'shop.collection':['Магазин · витрина коллекции',()=>V3.collection],
  'shop.upsell':['Магазин · дополнение коллекции',()=>A.group],
  'profile.hero':['Профиль · баннер',()=>A.hero],
  'profile.backdrop':['Профиль · фон',()=>foxStudioDesignRootImage('--fx-profile-backdrop')],
  'club.cabinet':['Клуб · фон кабинета',()=>foxStudioDesignRootImage('--fx-club-cabinet-backdrop')]
});
const foxStudioDesignMaxBytes=512*1024;
const foxStudioDesignInputMax=8*1024*1024;
let foxStudioDesignSelection='home.hero';
const foxStudioDesignDrafts=new Map();
const foxStudioDesignJobs=new Map();
let foxStudioDesignSaving=false;
function foxStudioDesignHas(slot){return typeof slot==='string'&&Object.hasOwn(foxStudioDesignDefinitions,slot);}
function foxStudioDesignSignature(type,byte){
  if(type==='png')return [137,80,78,71,13,10,26,10].every((n,i)=>byte(i)===n);
  if(type==='jpeg')return byte(0)===255&&byte(1)===216&&byte(2)===255;
  if(type==='webp')return [82,73,70,70].every((n,i)=>byte(i)===n)&&[87,69,66,80].every((n,i)=>byte(i+8)===n);
  return false;
}
function foxStudioDesignValid(slot,value){
  if(!foxStudioDesignHas(slot)||typeof value!=='string'||value.length>Math.ceil(foxStudioDesignMaxBytes/3)*4+24)return false;
  const match=value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!match||match[2].length%4!==0||match[2].length*3/4-(match[2].endsWith('==')?2:match[2].endsWith('=')?1:0)>foxStudioDesignMaxBytes)return false;
  try {const head=atob(match[2].slice(0,20));return foxStudioDesignSignature(match[1],i=>head.charCodeAt(i));}
  catch {return false;}
}
function foxStudioDesignAsset(slot,defaultSource){
  if(!foxStudioDesignHas(slot)||typeof foxDesktop!=='function'||!foxDesktop())return defaultSource;
  const source=S.studioDesignSlots?.[slot];
  return foxStudioDesignValid(slot,source)?source:defaultSource;
}
function foxStudioDesignRootImage(key) {
  const value=getComputedStyle(document.documentElement).getPropertyValue(key).trim();
  if(value==='url(./foxie-media-placeholder.svg?v=1)')return './foxie-media-placeholder.svg?v=1';
  return value.match(/^url\((["']?)(data:image\/webp;base64,[A-Za-z0-9+/=]+)\1\)$/)?.[2]||A.hero;
}
function foxStudioDesignStyle(slot,property){
  const asset=foxStudioDesignAsset(slot,'');
  return asset?property+':url('+asset+');':'';
}
function foxStudioCanDesign(){
  return foxDesktop()&&route()==='admin'&&['owner','editor'].includes(foxStudioRole);
}
function foxStudioDesignPanelLive(){
  return foxStudioCanDesign()&&foxStudioMediaPane==='design'&&foxStudioTab==='Публикации и файлы'&&!!document.getElementById('fox-design-slot');
}
function foxStudioDesignPage(){
  if(!foxStudioCanDesign())return '';
  if(location.origin==='https://miafan.ru'&&window.foxieInterfaceConfig?.enabled===true){
    return '<div data-foxie-interface-pilot></div>';
  }
  const slot=foxStudioDesignSelection;
  const [label,defaultSource]=foxStudioDesignDefinitions[slot];
  const saved=foxStudioDesignAsset(slot,defaultSource());
  const overridden=foxStudioDesignValid(slot,S.studioDesignSlots?.[slot]);
  const draft=foxStudioDesignDrafts.get(slot);
  const preview=draft?.restore?defaultSource():draft?.source||saved;
  const state=draft?(draft.restore?'Предпросмотр исходного оформления':'Предпросмотр нового изображения'):(overridden?'Сохранено в этой копии FOXIE':'Исходное оформление');
  return `<section class="fox-studio-design panel" id="fox-design-slot" data-slot="${slot}" aria-labelledby="fox-design-title">
    <h2 tabindex="-1" id="fox-design-title">Оформление сайта</h2>
    <p>Меняются только баннеры и фоны десктопной версии в этом браузере. До сохранения посетитель видит прежнее оформление. Публикации нет.</p>
    <div class="fox-studio-design-tabs" role="group" aria-label="Изображения оформления">${Object.entries(foxStudioDesignDefinitions).map(([id,[title]])=>`<button type="button" class="filter" data-design-target="${id}" aria-pressed="${id===slot}" onclick="foxStudioDesignSelect(this.dataset.designTarget)">${esc(title)}</button>`).join('')}</div>
    <div class="fox-studio-design-editor">
      <figure><img class="fox-studio-design-preview" src="${esc(safeimg(preview))}" alt="Баннер: ${esc(label)}"><figcaption>${state}</figcaption></figure>
      <div><h3>${esc(label)}</h3><p>Загрузите PNG, JPEG или WebP до 8 МБ. Для сайта файл будет уменьшен до 1920 × 1080 пикселей без обрезки; сохранённое изображение не превысит 512 КиБ. Кадрирование на разных ширинах зависит от макета страницы.</p>
      <label class="field">Новое изображение<input type="file" accept="image/png,image/jpeg,image/webp" data-design-file onchange="foxStudioDesignFile(this)"></label>
      <div class="actions"><button type="button" class="btn" data-design-save ${draft?'':'disabled'} onclick="foxStudioDesignSave(this)">Сохранить</button>
      <button type="button" class="btn outline" data-design-default ${overridden||draft?.source?'':'disabled'} onclick="foxStudioDesignRestore()">Восстановить исходное</button>
      <button type="button" class="link" data-design-cancel ${draft?'':'disabled'} onclick="foxStudioDesignCancel()">Отменить предпросмотр</button></div>
      <p role="status" tabindex="-1" data-design-status></p></div>
    </div></section>`;
}
function foxStudioDesignSelect(slot){
  if(!foxStudioDesignPanelLive()||foxStudioDesignSaving||!foxStudioDesignHas(slot)||slot===foxStudioDesignSelection)return;
  foxStudioDesignSelection=slot;render(false);
  document.querySelector('[data-design-target="'+slot+'"]')?.focus({preventScroll:true});
}
function foxStudioDesignRedraw(message,focus){
  if(!foxStudioDesignPanelLive())return;
  render(false);
  const status=document.querySelector('[data-design-status]');
  if(status)status.textContent=message;
  if(focus)document.querySelector(focus)?.focus({preventScroll:true});
}
function foxStudioDesignRestore(){
  if(!foxStudioDesignPanelLive()||foxStudioDesignSaving)return;
  const slot=foxStudioDesignSelection;
  foxStudioDesignJobs.delete(slot);
  foxStudioDesignDrafts.set(slot,{restore:true});
  foxStudioDesignRedraw('Исходное оформление показано в предпросмотре. Нажмите «Сохранить», чтобы применить.','[data-design-save]');
}
function foxStudioDesignCancel(){
  if(!foxStudioDesignPanelLive()||foxStudioDesignSaving)return;
  foxStudioDesignJobs.delete(foxStudioDesignSelection);
  foxStudioDesignDrafts.delete(foxStudioDesignSelection);
  foxStudioDesignRedraw('Возвращено сохранённое оформление.','[data-design-file]');
}
function foxStudioDesignDimensions(type,bytes){
  const u16=(i,little=false)=>little?bytes[i]|bytes[i+1]<<8:bytes[i]<<8|bytes[i+1];
  const u24=i=>bytes[i]|bytes[i+1]<<8|bytes[i+2]<<16;
  const u32=i=>((bytes[i]<<24)>>>0)+(bytes[i+1]<<16)+(bytes[i+2]<<8)+bytes[i+3];
  if(type==='png'&&bytes.length>=24&&String.fromCharCode(...bytes.slice(12,16))==='IHDR')return [u32(16),u32(20)];
  if(type==='webp'&&bytes.length>=30){
    const tag=String.fromCharCode(...bytes.slice(12,16));
    if(tag==='VP8X')return [u24(24)+1,u24(27)+1];
    if(tag==='VP8L'&&bytes[20]===47)return [(u16(21,true)&16383)+1,((bytes[22]>>6)|bytes[23]<<2|(bytes[24]&15)<<10)+1];
    if(tag==='VP8 '&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42)return [u16(26,true)&16383,u16(28,true)&16383];
  }
  if(type==='jpeg'){
    for(let i=2;i+4<bytes.length;){
      if(bytes[i++]!==255)break;
      while(bytes[i]===255)i++;
      const marker=bytes[i++];
      if(marker===217||marker===218)break;
      if(marker===1||marker>=208&&marker<=215)continue;
      const length=u16(i);
      if(length<2||i+length>bytes.length)break;
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&length>=7)return [u16(i+5),u16(i+3)];
      i+=length;
    }
  }
  return [];
}
function foxStudioDesignSizeAllowed(width,height){
  return width>0&&height>0&&width<=8192&&height<=8192&&width*height<=24*1024*1024;
}
async function foxStudioDesignNormalize(file,slot){
  const type=file?.type?.match(/^image\/(png|jpeg|webp)$/)?.[1];
  if(!type||!file.size||file.size>foxStudioDesignInputMax)throw Error('Выберите PNG, JPEG или WebP до 8 МБ.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(!foxStudioDesignSignature(type,i=>bytes[i]))throw Error('Содержимое файла не совпадает с форматом изображения.');
  const size=foxStudioDesignDimensions(type,bytes);
  if(!size.length)throw Error('Не удалось определить размеры изображения.');
  if(!foxStudioDesignSizeAllowed(...size))throw Error('Размер изображения превышает 8192 пикселей по стороне или 24 мегапикселя.');
  let bitmap;
  try {
    bitmap=await createImageBitmap(file);
    if(!foxStudioDesignSizeAllowed(bitmap.width,bitmap.height))
      throw Error('Размер изображения превышает 8192 пикселей по стороне или 24 мегапикселя.');
    const ratio=Math.min(1,1920/bitmap.width,1080/bitmap.height);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
    canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    if(!ctx)throw Error('Браузер не смог открыть изображение.');
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [.84,.72,.56,.42]){
      const source=canvas.toDataURL('image/webp',quality);
      if(foxStudioDesignValid(slot,source))return source;
    }
    throw Error('Не удалось уменьшить изображение до 512 КиБ. Выберите более компактный файл.');
  }finally{bitmap?.close();}
}
async function foxStudioDesignFile(input){
  if(!foxStudioDesignPanelLive()||!input?.isConnected||foxStudioDesignSaving)return;
  const slot=foxStudioDesignSelection,file=input.files?.[0],ticket={};
  if(!file)return;
  foxStudioDesignJobs.set(slot,ticket);
  const status=document.querySelector('[data-design-status]');
  if(status)status.textContent='Подготавливаем предпросмотр…';
  try {
    const source=await foxStudioDesignNormalize(file,slot);
    if(foxStudioDesignJobs.get(slot)!==ticket||!foxStudioCanDesign())return;
    foxStudioDesignDrafts.set(slot,{source});
    if(slot===foxStudioDesignSelection)foxStudioDesignRedraw('Предпросмотр готов. Нажмите «Сохранить», чтобы применить.','[data-design-save]');
  }catch(error){
    if(foxStudioDesignJobs.get(slot)===ticket&&slot===foxStudioDesignSelection&&input.isConnected){
      input.value='';
      if(status)status.textContent=error instanceof Error?error.message:'Не удалось обработать изображение.';
    }
  }finally{if(foxStudioDesignJobs.get(slot)===ticket)foxStudioDesignJobs.delete(slot);}
}
async function foxStudioDesignSave(button){
  if(!foxStudioDesignPanelLive()||!button?.isConnected||foxStudioDesignSaving)return;
  const slot=foxStudioDesignSelection,draft=foxStudioDesignDrafts.get(slot);
  if(foxStudioDesignJobs.has(slot)||!draft||(!draft.restore&&!foxStudioDesignValid(slot,draft.source)))return;
  foxStudioDesignSaving=true;
  button.disabled=true;
  try {
    const ok=await commitV4(()=>{
      const slots={...(S.studioDesignSlots||{})};
      if(draft.restore)delete slots[slot];else slots[slot]=draft.source;
      S.studioDesignSlots=slots;
      if(typeof foxStudioAuditAdd==='function')foxStudioAuditAdd(draft.restore?'Восстановлен исходный баннер':'Обновлён баннер',slot,foxStudioDesignDefinitions[slot][0]);
    });
    if(ok){
      if(foxStudioDesignDrafts.get(slot)===draft)foxStudioDesignDrafts.delete(slot);
      foxStudioDesignRedraw(draft.restore?'Исходное оформление восстановлено.':'Баннер сохранён в этой копии FOXIE.','[data-design-status]');
    }else if(button.isConnected){
      button.disabled=false;
      const status=document.querySelector('[data-design-status]');
      if(status)status.textContent='Не удалось сохранить. Предпросмотр остался открыт.';
    }
  }finally{foxStudioDesignSaving=false;if(button.isConnected)button.disabled=false;}
}

const foxBuildId='V4.9.13 Brand Identity';
const foxDesktopClubBase = clubPageV2;
clubPageV2 = function() {
  if (!foxDesktop()) return foxDesktopClubBase();
  if (route() === 'club-member') return foxClubMemberPage();
  return foxClubPage();
};
function foxClubMemberPage() {
  if(!clubActive())return royalePage(false);
  return `<div class="fc fc-member-page"${(()=>{const art=typeof foxStudioDesignStyle==='function'?foxStudioDesignStyle('club.cabinet','--fx-club-cabinet-backdrop'):'';return art?` style="${art}"`:''})()}><button class="link" onclick="go('club')">← FOXIE CLUB</button><h1>Управление FOXIE CLUB</h1>${clubActive()?`<button class="btn" onclick="foxOpenPersonalCabinet()">Перейти в личный кабинет →</button>`:``}${foxClubMember()}</div>`;
}
const foxDesktopRenderBase = render;
render = function(...args) {
  const result = foxDesktopRenderBase(...args);
  foxFooterLinks();
  if (!foxDesktop()) {
    const bell=document.querySelector('body > header [data-icon=bell]');
    if(bell){delete bell.dataset.unread;bell.setAttribute('aria-label','Уведомления');}
    return result;
  }
  foxBadge();
  if (route()==='search') foxSearchResults(foxSearchQuery);
  if (route()==='home') foxHomeActionKeys();
  foxHomeIntro();
  const clubRoute = route() === 'club' || route() === 'club-member';
  document.querySelector('body > header').dataset.ref = clubRoute ? 'V7-01' : '';
  document.querySelector('body > footer').dataset.ref = clubRoute ? 'V7-14' : '';
  if (route() === 'club-member') {
    const link = document.querySelector('#navlinks a[href="#club"]');
    link?.classList.add('active');
    link?.setAttribute('aria-current','page');
  }
  return result;
};
const foxHomeLegacyCartBadge=updateCart;
updateCart=function(){
  const result=foxHomeLegacyCartBadge();
  if(foxDesktop()){
    const count=document.getElementById('cartCount');
    if(count){
      const digits=foxShopQuote().items.length;
      count.textContent=digits;
      count.classList.toggle('hidden',!digits);
    }
    if(route()==='home')foxHomeActionKeys();
  }
  return result;
};
function foxHomeActionKeys(){
  const cover=document.querySelector('#app [data-fox-featured-cover]');
  const id=cover?.dataset.foxFeaturedCover;
  const chapter=id&&byId(id);
  if(chapter&&!cover.dataset.homeKey){
    cover.dataset.homeKey='true';cover.tabIndex=0;
    cover.setAttribute('role','button');cover.setAttribute('aria-label','Обложка главы: '+chapter.title);
    cover.addEventListener('click',()=>foxHomeReadAction(id));
    cover.addEventListener('keydown',event=>{
      if(event.repeat||!['Enter',' '].includes(event.key))return;
      event.preventDefault();cover.click();
    });
  }
  document.querySelectorAll('#app .characters-grid article[onclick],#app .cover[onclick^="showProduct"],#app .home-gallery .cover[onclick^="showArt"]').forEach(node=>{
    if(node.hasAttribute('data-home-key'))return;
    if(node.querySelector('button,a[href],input,select,[tabindex="0"]'))return;
    const target=node.getAttribute('onclick')?.match(/^show(Product|Art)\('([^']+)'\)/);
    const title=target?byId(target[2])?.title:node.querySelector('h2,h3,b,strong')?.textContent?.trim();
    node.dataset.homeKey='true';node.tabIndex=0;
    node.setAttribute('role','button');
    if(title)node.setAttribute('aria-label',(target?.[1]==='Product'?'Открыть товар: ':target?.[1]==='Art'?'Открыть арт: ':'Открыть героиню: ')+title);
    node.addEventListener('keydown',event=>{
      if(event.target!==node||event.repeat||![' ', 'Enter'].includes(event.key))return;
      event.preventDefault();node.click();
    });
  });
  document.querySelectorAll('#app .fx44-home-shop button[onclick],#app .fx44-personal-actions .fx44-bookmark').forEach(button=>{
    const action=button.getAttribute('onclick');
    const bookmark=action?.match(/^fx44BookmarkChapter\('([^']+)'\)$/);
    if(bookmark){button.setAttribute('aria-pressed',String(S.mrBookmarks?.[bookmark[1]]!=null));return;}
    const product=button.closest('article')?.querySelector('.cover')?.getAttribute('onclick')?.match(/^showProduct\('([^']+)'\)$/);
    if(!product)return;
    const id=product[1];
    if(isOwned(id)){
      if(action!=="go('profile')")return;
      button.removeAttribute('onclick');
      button.addEventListener('click',()=>{foxProfileSetPane('library');go('profile');});
    }else if(S.cart.includes(id)&&action?.startsWith('add(')){
      button.removeAttribute('onclick');
      button.innerHTML=I('bag')+' В корзине';
      button.setAttribute('aria-label','В корзине: '+(byId(id)?.title||'товар'));
      button.addEventListener('click',()=>go('cart'));
    }
  });
}
function foxGroupHero(ref,kicker,top,bottom,caption,actions,stats=[]) {
  const slot=({'V3-02':'gallery.hero','V4-02':'manga.hero','V5-02':'characters.hero'})[ref];
  const art=slot&&typeof foxStudioDesignAsset==='function'?foxStudioDesignAsset(slot,A.hero):A.hero;
  return `<section class="fox-group-hero" data-ref="${ref}" style="--fox-group-image:url(${art})"><div class="fox-group-copy"><span class="kicker">${kicker}</span><h1>${top}<em>${bottom}</em></h1><p>${caption}</p><div class="actions">${actions}</div></div>
    ${stats.length?`<div class="fox-group-stats">${stats.map(([icon,label])=>`<span>${I(icon)} ${label}</span>`).join('')}</div>`:''}</section>`;
}
function foxClubPromoCopy(){return {
 home:'Открой больше мира FOXIE','home-mobile':'Открой больше мира FOXIE',
 gallery:'Больше образов. Больше любимых героинь.',
 manga:'Продолжение любимых историй ждёт тебя в FOXIE CLUB',
 feed:'Открой эксклюзивные публикации клуба',
 shop:'Познакомься с особенной стороной FOXIE',
 characters:'Ближе к любимым героиням'
};}
function foxSharedClub(ref){return foxClubPremiumCard(ref||'home');}
function foxClubPremiumCard(context='home'){
 const copy=foxClubPromoCopy();const key=Object.hasOwn(copy,context)?context:'home';
 const image=foxStudioDesignValid('club.hero',S.studioDesignSlots?.['club.hero'])?S.studioDesignSlots['club.hero']:(A.group||A.hero);
 return `<section class="bd-club-ref bd-club-illustrated fox-club3-promo" data-club-promo="${esc(key)}"><img class="bd-club-art" data-fui-image="club.promo" src="${foxieAppearanceBlank}" alt="" loading="lazy"><div class="bd-club-copy"><small>${I('crown')} FOXIE CLUB</small><h2>${esc(copy[key])}</h2><p class="fx5-club-context">${key==='shop'?'Подписка на клубные материалы оформляется отдельно от наборов магазина.':'Эксклюзивные иллюстрации, манга и комиксы с любимыми героинями.'}</p><a href="#club" class="bd-gold">Открыть FOXIE CLUB →</a></div></section>`;
}
if (fxStorageMode !== 'starting') render(false);

/* Desktop catalogue derivatives are transient. They neither replace art files
   nor get persisted in the library, backup or paid edition. */
const foxGalleryPosterLimit=960;
const foxPosterHeaderCache=new Map(),foxPosterCache=new Map();
function foxRememberPoster(map,key,value,max){
  if(map.has(key))map.delete(key);
  map.set(key,value);
  while(map.size>max)map.delete(map.keys().next().value);
  return value;
}
function foxRasterDimensions(source){
  if(!source||typeof source!=='string')return null;
  if(foxPosterHeaderCache.has(source))return foxPosterHeaderCache.get(source);
  let found=null;
  try{
    const start=source.indexOf(',')+1;
    if(start<2)return null;
    const jpeg=source.startsWith('data:image/jpeg;');
    const b=atob(source.slice(start,start+(jpeg?131072:48))), n=i=>b.charCodeAt(i);
    const le=(i,k=2)=>Array.from({length:k},(_,j)=>n(i+j)*256**j).reduce((a,v)=>a+v,0);
    const be=(i,k=2)=>Array.from({length:k},(_,j)=>n(i+j)*256**(k-1-j)).reduce((a,v)=>a+v,0);
    if(b.startsWith('\x89PNG'))found=[be(16,4),be(20,4)];
    else if(b.startsWith('GIF8'))found=[le(6),le(8)];
    else if(b.startsWith('RIFF')&&b.slice(8,12)==='WEBP'){
      if(b.slice(12,16)==='VP8X')found=[1+le(24,3),1+le(27,3)];
      else if(b.slice(12,16)==='VP8 '&&n(23)===157&&n(24)===1&&n(25)===42)found=[le(26)&16383,le(28)&16383];
      else if(b.slice(12,16)==='VP8L'&&n(20)===47){
        const bits=le(21,4);found=[1+(bits&16383),1+((bits>>>14)&16383)];
      }
    } else if(jpeg&&n(0)===255&&n(1)===216){
      let i=2;
      while(i+8<b.length&&n(i)===255){
        while(n(i)===255)i++;
        const kind=n(i++);
        if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(kind)){
          found=[be(i+5),be(i+3)];break;
        }
        const size=be(i);
        if(size<2||kind===218||kind===217)break;
        i+=size;
      }
    }
  }catch{}
  return foxRememberPoster(foxPosterHeaderCache,source,found?.every(x=>Number.isInteger(x)&&x>0)?found:null,96);
}
function foxGalleryPosterPlan(a){
  const unlocked=access(a);
  const publicSource=foxArtPublicPoster(a);
  const source=publicSource||((unlocked&&/^data:image\/gif;/i.test(a.original||a.image||''))?(a.original||a.image):'');
  const sourceDimensions=foxRasterDimensions(source), originalDimensions=foxRasterDimensions(a.original||a.image);
  const dimensions=originalDimensions||sourceDimensions;
  const needs=!!source&&(/^data:image\/gif;/i.test(source)||(!sourceDimensions||Math.max(...sourceDimensions)>foxGalleryPosterLimit));
  return {source,sourceDimensions,dimensions,needs,ready:needs?(foxPosterCache.get(source)||''):source};
}
let foxPosterObserver=null,foxPosterQueue=[],foxPosterWorking=0;
const foxPosterPending=new Map();
function foxPosterDrain(){
  while(foxPosterWorking<2&&foxPosterQueue.length){
    const el=foxPosterQueue.shift();
    if(!el.isConnected)continue;
    const record=byId(el.dataset.foxPoster),p=record&&foxPublic(record)?foxGalleryPosterPlan(record):null;
    if(!p?.source)continue;
    if(p.ready){el.src=p.ready;continue;}
    let work=foxPosterPending.get(p.source);
    if(!work){
      foxPosterWorking++;
      work=(async()=>{
        const blob=fx43Blob(p.source),opts={};
        if(p.sourceDimensions){
          const [w,h]=p.sourceDimensions,k=Math.min(1,foxGalleryPosterLimit/Math.max(w,h));
          opts.resizeWidth=Math.max(1,Math.round(w*k));opts.resizeHeight=Math.max(1,Math.round(h*k));opts.resizeQuality='high';
        }
        const bitmap=await createImageBitmap(blob,opts),scale=Math.min(1,foxGalleryPosterLimit/Math.max(bitmap.width,bitmap.height));
        try{
          const canvas=document.createElement('canvas');
          canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
          canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
          return foxRememberPoster(foxPosterCache,p.source,canvas.toDataURL('image/webp',.82),32);
        }finally{bitmap.close();}
      })().catch(()=>null).finally(()=>{foxPosterWorking--;foxPosterPending.delete(p.source);foxPosterDrain();});
      foxPosterPending.set(p.source,work);
    }
    work.then(src=>{
      const current=byId(el.dataset.foxPoster);
      if(!el.isConnected||!foxDesktop()||route()!=='gallery'||!current||!foxPublic(current)||foxGalleryPosterPlan(current).source!==p.source)return;
      if(src)el.src=src;
      else el.alt='Превью недоступно: '+current.title;
    });
  }
}
function foxGalleryObservePosters(){
  foxPosterObserver?.disconnect();foxPosterObserver=null;
  foxPosterQueue=foxPosterQueue.filter(x=>x.isConnected);
  const images=[...document.querySelectorAll('[data-fox-poster]:not([src]):not([data-fox-poster-queued])')];
  if(!images.length)return;
  try{
    const local=new IntersectionObserver(entries=>{
      if(foxPosterObserver!==local)return;
      for(const {target,isIntersecting} of entries)if(isIntersecting){
        local.unobserve(target);target.dataset.foxPosterQueued='';foxPosterQueue.push(target);
      }
      foxPosterDrain();
    },{rootMargin:'250px'});
    foxPosterObserver=local;for(const image of images)local.observe(image);
  }catch{
    for(const image of images){image.dataset.foxPosterQueued='';foxPosterQueue.push(image);}
    foxPosterDrain();
  }
}

/* Desktop selectors shared with the gallery stream and the existing Viewer queue. */
(() => {
  const applies = () => foxDesktop() && route() === 'gallery';
  const galleryViewMoreBase=ivMore,galleryFinishBase=ivFinish,gallerySaveBase=v2ArtSave;
  v2ArtSave=function(id){
    if(!applies())return gallerySaveBase(id);
    return foxGalleryCardFavorite(id);
  };
  const savingCards=new Set();
  async function foxGalleryCardFavorite(id){
    if(!foxContentRepository.catalog('arts',id)||savingCards.has(id))return;
    savingCards.add(id);
    const source=document.activeElement, before=foxUserRepository.has('artFavorite',id);
    try{
      if(!await foxUserRepository.toggle('artFavorite',id))return;
      if(!applies()||IV)return;
      const on=foxUserRepository.has('artFavorite',id);
      if(galleryAccess==='Избранное'||foxGalleryActive('access','Избранное')){
        const restore=document.activeElement===source;
        galleryResults();
        if(restore)document.querySelector('#app input[aria-label="Поиск иллюстраций"]')?.focus({preventScroll:true});
      }else for(const button of document.querySelectorAll('[data-fg-id="'+CSS.escape(id)+'"] .fxheart')){
        button.classList.toggle('on',on);
        button.setAttribute('aria-pressed',String(on));
        button.setAttribute('aria-label',(on?'Убрать из избранного':'В избранное')+': '+byId(id).title);
      }
      toast(before?'Удалено из избранного':'Добавлено в избранное');
    }finally{savingCards.delete(id);}
  }
  let closingGallery=false;
  ivMore=function(...args){
    const value=galleryViewMoreBase(...args);
    const art=ivCurrent(), menu=iv.querySelector('.ivpopup .iv2menu');
    if(!applies()||!art||!menu||!foxPublic(art))return value;
    const saved=()=>foxUserRepository.has('artLater',art.id);
    const button=document.createElement('button');
    const sync=()=>{
      button.setAttribute('aria-pressed',String(saved()));
      button.innerHTML=I('bookmark')+(saved()?' Убрать из «На потом»':' Сохранить на потом');
    };
    sync();
    button.addEventListener('click',async()=>{
      if(button.disabled||ivCurrent()?.id!==art.id)return;
      button.disabled=true;
      const ok=await foxUserRepository.toggle('artLater',art.id);
      if(ok&&applies()&&FG.personal==='На потом'){
        if(!IV){
          const snapshot=capturePosition();
          refreshPosition(snapshot);
          restorePosition(snapshot,true);
        }
      }
      if(!button.isConnected)return;
      button.disabled=false;
      if(ok){sync();button.focus({preventScroll:true});}
    });
    menu.append(button);
    return value;
  };
  ivFinish=function(...args){
    const snapshot=applies()?IV?.galleryPosition:null;
    if(!snapshot)return galleryFinishBase(...args);
    let result;
    closingGallery=true;
    try { result=galleryFinishBase(...args); } finally { closingGallery=false; }
    if(!IV&&applies()){
      refreshPosition(snapshot);
      restorePosition(snapshot,true);
      if(!history.state?.foxViewer){
        // Browser Back may restore its saved scroll after the popstate handler.
        const observed=document.querySelector('#fgStream');
        requestAnimationFrame(()=>{
          if(applies()&&!IV&&observed===document.querySelector('#fgStream'))restorePosition(snapshot,false);
        });
      }
    }
    return result;
  };
  const baseItems = galleryItems;
  const baseOrder = fxGalleryOrder;
  const baseKey = fgKey;
  const basePage = galleryPageV2;
  const baseBatch = fgBatch;
  const baseConnect = fgConnect;
  const baseCard = fxGalleryCard;
  const baseView = changeGalleryView;
  const baseAll = window.fx44GalleryAll;
  const initial = () => ({hero:[], access:[], media:[], tag:[], collection:[], format:'', quality:'', curated:'all'});
  let extra = initial();
  const values = v => (Array.isArray(v) ? v : v == null ? [] : [v]).map(String);
  const norm = v => String(v ?? '').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
  const tags = a => values(a.tags);
  const collections = a => [...values(a.collectionId),...values(a.collectionIds),...values(a.collection),...values(a.collections),...values(a.series)];
  const search = a => norm([a.title,a.hero,a.desc,...values(a.heroes),...tags(a),...collections(a)].join(' '));
  const canonicalHero = h => heroes.find(x=>norm(x[0])===norm(h)||norm(x[1])===norm(h))?.[0]||h;
  const listOf = (group,fallback) => extra[group].length?extra[group]:fallback&&fallback!=='Все'?[fallback]:[];
  const matchAccess = (a,mode) => ({
    'Бесплатно':a.access==='free','Премиум':a.access==='paid',
    'Клуб':a.access==='club','Эксклюзивы':a.access==='paid'||a.access==='club',
    'Купленные':isOwned(a.id),'Избранное':S.favorites.includes(a.id)
  })[mode]===true;
  const matchPersonal=(a,mode)=>({
    'Все':true,'Приобретённые':isOwned(a.id),'Недавние':(S.fgHistory||[]).includes(a.id),
    'Непросмотренные':!(S.fgHistory||[]).includes(a.id),'На потом':(S.wishlist||[]).includes(a.id)
  })[mode]===true;
  const curated = {
    mia:a=>foxHeroLinked(a,heroes[0]),
    night:a=>/город|ночь|неон|night|midnight/.test(search(a)),
    five:a=>/пять|лиси[чц]|five/.test(search(a)),
    sakura:a=>/сакур|sakura/.test(search(a)),
  };
  const matches = (chosen,check) => !chosen.length || chosen.some(check);
  const includesFacet = (values,needle) => values.some(value=>norm(needle)===norm(value));
  const editorialTopic = {'сакура':/сакур|sakura/,'город':/город|city/,'ночь':/ночь|ночн|night/};
  const matchTag=(a,t)=>includesFacet(tags(a),t)||(
    Object.hasOwn(editorialTopic,norm(t))&&editorialTopic[norm(t)].test(norm([a.title,...collections(a)].join(' ')))
  );
  const dimensions = a => {
    const w=Number(a.width??a.resolution?.width), h=Number(a.height??a.resolution?.height);
    return w>0&&h>0&&Number.isFinite(w)&&Number.isFinite(h)?[w,h]:null;
  };
  const published = a => foxPublic(a);

  fxGalleryCard = function(a,i,editorial){
    if(!applies())return baseCard(a,i,editorial);
    const html=baseCard(a,i,editorial), plan=foxGalleryPosterPlan(a);
    const d=dimensions(a)||plan.dimensions;
    const ratio=galleryView==='original'&&d?' style="--fg-meta-ar:'+d.join('/')+'"':'';
    const alt=esc(a.title), rights=foxEntitlement(a);
    const media=plan.ready||plan.needs?`<img ${plan.ready?'src="'+safeimg(plan.ready)+'"':'data-fox-poster="'+esc(a.id)+'"'} alt="${alt}" loading="lazy" decoding="async"${ratio}>`:`<span class="fg-poster-fallback"${ratio}>Превью недоступно</span>`;
    return html.replace('<article class="fxgalitem"','<article '+foxAccessAttrs(a,rights)+' class="fxgalitem"').replace(/(<span class="tag[^"]*">)[^<]*(<\/span>)/,'$1'+esc(rights.label)+'$2').replace(/<img [^>]+>/,()=>media);
  };
  // The desktop stream, result count and Immersive Viewer all call this query.
  // Every category intersects; multiple values inside one category form a union.
  galleryItems = function() {
    if (!applies()) return baseItems();
    const tokens=norm(galleryQuery).split(/\s+/).filter(Boolean), ids=new Set();
    const hero=listOf('hero',currentFilter), mode=listOf('access',galleryAccess), media=listOf('media',FG.type);
    return S.arts.filter(a => {
      if (!published(a) || ids.has(a.id) || !matchPersonal(a,FG.personal)) return false;
      if (!matches(hero,h=>h==='Премиум'?a.access!=='free':heroes.some(entry=>entry[0]===canonicalHero(h)&&foxHeroLinked(a,entry))))return false;
      if (!matches(mode,t=>matchAccess(a,t))||!matches(media,t=>ivType(a)===t))return false;
      if (!matches(extra.tag,t=>matchTag(a,t))||!matches(extra.collection,c=>includesFacet(collections(a),c)))return false;
      if (curated[extra.curated]&&!curated[extra.curated](a))return false;
      if(tokens.length){const searchable=search(a);if(!tokens.every(token=>searchable.includes(token)))return false;}
      const d=dimensions(a);
      if (extra.format && (!d || (d[0]===d[1]?'square':d[0]>d[1]?'landscape':'portrait')!==extra.format)) return false;
      if (extra.quality && (!d || Math.max(...d)<Number(extra.quality))) return false;
      ids.add(a.id);
      return true;
    });
  };
  const stableHash = s => {
    let n=2166136261;
    for (let i=0;i<s.length;i++) n=Math.imul(n^s.charCodeAt(i),16777619);
    n^=n>>>16;n=Math.imul(n,0x21f0aaad);n^=n>>>15;n=Math.imul(n,0x735a2d97);
    return (n^(n>>>15))>>>0;
  };
  fgKey = function(){return applies()?JSON.stringify([baseKey(),extra]):baseKey()};
  fxGalleryOrder = function(a){
    if (!applies()) return baseOrder(a);
    const publication=x=>{
      const date=x.publishedAt??x.releaseAt??x.createdAt??0;
      return Number.isFinite(Number(date))?Number(date):Date.parse(date)||0;
    };
    const stableId=(x,y)=>String(x.id).localeCompare(String(y.id));
    const tie=(x,y)=>publication(y)-publication(x)||(publication(x)?stableId(x,y):fx43Tie(x,y));
    if(gallerySort==='Новые')return [...a].sort(tie);
    if(gallerySort==='Популярные'){
      const likes=new Set(S.likes);
      return [...a].sort((x,y)=>Number(likes.has(y.id))-Number(likes.has(x.id))||tie(x,y));
    }
    if(gallerySort==='Название') return [...a].sort((x,y)=>String(x.title).localeCompare(String(y.title),'ru')||tie(x,y));
    if(gallerySort==='Случайный'){
      const seed=JSON.stringify([currentFilter,galleryAccess,FG.type,FG.personal,norm(galleryQuery),extra]);
      return a.map(x=>[stableHash(seed+'|'+x.id),x]).sort(([u,x],[v,y])=>u-v||tie(x,y)).map(x=>x[1]);
    }
    return baseOrder(a);
  };
  const options = (items,selected) => items.map(([id,label])=>`<option value="${id}"${selected===id?' selected':''}>${label}</option>`).join('');
  const groups=['hero','access','media','tag','collection'];
  const mediaList=['Иллюстрация','GIF','Видео'];
  const accessList=['Бесплатно','Премиум','Клуб','Эксклюзивы','Купленные','Избранное'];
  const displayFacet = group => {
    const read=group==='tag'?tags:collections;
    return [...new Set([...S.arts.filter(published).flatMap(read),...extra[group]])]
      .filter(Boolean).sort((a,b)=>a.localeCompare(b,'ru'));
  };
  const chips=(group,list,chosen)=>list.length?`<div class="fg-facet-options">${list.map(t=>`<button class="filter${includesFacet(chosen,t)?' active':''}" data-facet="${group}" data-value="${esc(t)}" aria-pressed="${includesFacet(chosen,t)}" onclick="foxGalleryToggle(this.dataset.facet,this.dataset.value,true)">${esc(t)}</button>`).join('')}</div>`:'<small>Нет значений в опубликованном каталоге</small>';
  const controls = () => `<details class="fg-advanced"><summary>Формат и качество${extra.format||extra.quality||['tag','collection','media'].some(g=>extra[g].length)?' •':''}</summary><div class="fg-advanced-panel"><label>Формат <select aria-label="Формат" onchange="foxGalleryFacet('format',this.value)">${options([['','Все'],['portrait','Вертикальный'],['landscape','Горизонтальный'],['square','Квадратный']],extra.format)}</select></label><label>Размер от <select aria-label="Минимальный размер" onchange="foxGalleryFacet('quality',this.value)">${options([['','Любой'],['1920','1920 px'],['2560','2560 px'],['3840','3840 px']],extra.quality)}</select></label><fieldset><legend>Типы медиа (можно несколько)</legend>${chips('media',mediaList,listOf('media',FG.type))}</fieldset><fieldset><legend>Теги (можно несколько)</legend>${chips('tag',displayFacet('tag'),extra.tag)}</fieldset><fieldset><legend>Коллекции (можно несколько)</legend>${chips('collection',displayFacet('collection'),extra.collection)}</fieldset><button class="btn outline small" onclick="foxGalleryReset()">Сбросить фильтры</button></div></details>`;
  function focusGalleryControl(section,attribute,action){
    if(!action)return;
    const candidate=[...document.querySelectorAll(section+' ['+attribute+']')].find(e=>e.getAttribute(attribute)===action);
    candidate?.focus({preventScroll:true});
  }
  window.foxGalleryFacet = (k,v) => {
    if(!applies()||!['format','quality'].includes(k))return;
    const action="foxGalleryFacet('"+k+"',this.value)";
    extra[k]=v;render(false);
    const menu=document.querySelector('.fg-advanced');
    if(menu){menu.open=true;focusGalleryControl('.fg-advanced','onchange',action);}
  };
  const baseHero=fxGalleryHero,baseAccess=window.fx44GalleryAccess,baseChange=fgChange,baseCollection=window.fx44GalleryCollection;
  const getFallback = group => group==='hero'?currentFilter:group==='access'?galleryAccess:group==='media'?FG.type:'';
  window.foxGalleryActive=(group,value)=>{
    const current=listOf(group,getFallback(group));
    return value==='Все'?!current.length:includesFacet(current,value);
  };
  window.foxGalleryToggle=(group,value,keepAdvanced=false)=>{
    if(!applies()||!groups.includes(group))return;
    const trigger=document.activeElement, action=trigger?.getAttribute('onclick');
    const scope=trigger?.closest('.fx44-topic-tags')?'.fx44-topic-tags':trigger?.closest('.fx44-gallery-side')?'.fx44-gallery-side':'#app';
    const before=listOf(group,getFallback(group));
    extra[group]=value==='Все'?[]:includesFacet(before,value)?before.filter(t=>norm(t)!==norm(value)):[...before,value];
    const representative=extra[group].at(-1)||'Все';
    if(group==='hero')currentFilter=representative;
    if(group==='access')galleryAccess=representative;
    if(group==='media')FG.type=representative;
    render(false);
    if(keepAdvanced) {
      const menu=document.querySelector('.fg-advanced');
      if(menu){
        menu.open=true;
        [...menu.querySelectorAll('[data-facet]')].find(b=>b.dataset.facet===group&&b.dataset.value===value)?.focus({preventScroll:true});
      }
    }else focusGalleryControl(scope,'onclick',action);
  };
  fxGalleryHero=t=>applies()?window.foxGalleryToggle('hero',t):baseHero(t);
  window.fx44GalleryAccess=t=>applies()?window.foxGalleryToggle('access',t):baseAccess(t);
  fgChange=function(group,value){
    if(applies()&&group==='type')extra.media=[];
    return baseChange(group,value);
  };
  window.foxGalleryClearExtra=()=>{extra=initial();};
  window.foxGalleryClearHeroRoute=()=>{if(foxDesktop()){extra=initial();FG.type='Все';FG.personal='Все';}};
  window.fx44GalleryCollection=key=>{
    if(!applies())return baseCollection(key);
    extra=initial();
    extra.curated=Object.hasOwn(curated,key)?key:'all';
    // Legacy collection action updates its active tab; the real predicate is above.
    return baseCollection(key);
  };
  window.foxGalleryPresetExtra=()=>structuredClone(extra);
  window.foxGalleryApplyPreset=stored=>{
    extra=initial();
    if(!stored||typeof stored!=='object')return;
    for(const g of groups)if(Array.isArray(stored[g]))extra[g]=stored[g].filter(v=>typeof v==='string').slice(0,100);
    if(['portrait','landscape','square'].includes(stored.format))extra.format=stored.format;
    if(['1920','2560','3840'].includes(stored.quality))extra.quality=stored.quality;
    if(Object.hasOwn(curated,stored.curated))extra.curated=stored.curated;
  };
  window.foxGalleryReset = () => {
    if(!applies())return;
    const fromAdvanced=!!document.activeElement?.closest('.fg-advanced');
    currentFilter='Все';gallerySort='Новые';galleryQuery='';extra=initial();window.fx44GalleryCollection('all');
    if(fromAdvanced){
      const menu=document.querySelector('.fg-advanced');
      if(menu){menu.open=true;menu.querySelector('summary')?.focus({preventScroll:true});}
    }else document.querySelector('#app input[aria-label="Поиск иллюстраций"]')?.focus({preventScroll:true});
  };
  window.fx44GalleryAll = (...args) => applies()?window.foxGalleryReset():baseAll(...args);
  function syncPromo(){
    const section=document.querySelector('.fx44-viewer-promo');
    if(!applies()||!section)return;
    const item=FG.items[0]||null, id=item?.id||'';
    if(section.dataset.promoId===id)return;
    section.dataset.promoId=id;
    const plan=item?foxGalleryPosterPlan(item):null;
    const createMedia=()=>{
      if(!plan?.ready&&!plan?.needs){
        const placeholder=document.createElement('span');
        placeholder.className='fg-poster-fallback';
        placeholder.textContent=item?'Превью недоступно':'Нет работ в подборке';
        return placeholder;
      }
      const media=document.createElement('img');
      media.alt=item.title;
      media.loading='lazy';
      if(plan.ready)media.src=safeimg(plan.ready);
      else media.dataset.foxPoster=item.id;
      return media;
    };
    for(const node of section.querySelectorAll('img,.fg-poster-fallback'))node.replaceWith(createMedia());
    const art=section.querySelector('.fx44-viewer-promo-art > button');
    const mini=section.querySelector('.fx44-viewer-mini button');
    const cta=section.querySelector('.fx44-viewer-promo-copy .btn');
    for(const button of [art,mini,cta].filter(Boolean)){
      button.removeAttribute('onclick');
      button.disabled=!item&&button!==cta;
      button.onclick=item?()=>showArt(id):button===cta?()=>window.foxGalleryReset():null;
    }
    if(cta)cta.textContent=item?'Попробовать просмотр →':'Сбросить фильтры';
    foxGalleryObservePosters();
  }
  galleryPageV2 = function() {
    if(!applies())return basePage();
    const original=S.arts;
    let html,counts={};
    try {
      S.arts=original.filter(published);
      counts=Object.fromEntries([['all',S.arts.length],...Object.entries(curated).map(([k,check])=>[k,S.arts.filter(check).length])]);
      html=basePage();
    } finally { S.arts=original; }
    return html
      .replace(/(<select aria-label="Сортировка"[^>]*>)(.*?)(<\/select>)/,(_,begin,items,end)=>begin+items.replace('>Популярные</option>', ' title="По вашим лайкам; при равенстве сначала новые">Популярные</option>')+options([['Случайный','Случайный']],gallerySort)+end)
      .replace(/(<label>Сортировка <select[^>]*>.*?<\/select><\/label>)/,'$1'+controls())
      .replace(/<button class="fx44-collection ?(?:active)?" onclick="fx44GalleryCollection\('([a-z]+)'\)">([\s\S]*?)<small>[^<]*<\/small>/g,(_,key,body)=>{
        const on=key===extra.curated;
        return '<button class="fx44-collection'+(on?' active':'')+'" aria-pressed="'+on+'" onclick="fx44GalleryCollection(\''+key+'\')">'+body+'<small>'+counts[key]+' работ</small>';
      })
      .replace(/(<section class="fx44-viewer-promo">.*?<\/section>)(\s*)<\/main><\/div>/s,(_,section,space)=>'</main></div>'+space+section.replace(/<img [^>]+>/g,'<span class="fg-poster-fallback">Превью недоступно</span>'));
  };
  const promoResults=galleryResults;
  galleryResults=function(...args){
    if(closingGallery&&applies())return;
    const value=promoResults(...args);
    syncPromo();
    return value;
  };
  const promoRender=render;
  render=function(...args){
    const value=promoRender(...args);
    syncPromo();
    return value;
  };
  const baseList=galleryList;
  galleryList=function(){
    const html=baseList();
    return applies()?html.replace('Попробуйте изменить подборку.</div>','<button class="btn outline small" onclick="foxGalleryReset()">Сбросить фильтры</button></div>'):html;
  };
  fgBatch = function(a,start) {
    const html=baseBatch(a,start);
    return applies()&&start>14?html.replace(/^<div class="fx44-more-label">.*?<\/div>/s,''):html;
  };
  const galleryCard=id=>id&&document.querySelector('#fgStream [data-fg-id="'+CSS.escape(id)+'"]');
  function capturePosition(){
    const focus=document.activeElement;
    const chrome=document.querySelector('body > header')?.getBoundingClientRect().bottom||0;
    const visible=[...document.querySelectorAll('#fgStream [data-fg-id]')]
      .map(el=>[el,el.getBoundingClientRect()])
      .filter(([,box])=>box.bottom>chrome&&box.top<innerHeight)
      .sort(([,a],[,b])=>a.top-b.top);
    const [anchor,box]=visible[0]||[];
    return {key:fgKey(),count:FG.count,order:FG.items.map(a=>a.id),id:anchor?.dataset.fgId,
      offset:box?.top,scroll:scrollY,focus,source:focus?.closest('#fgStream [data-fg-id]')?.dataset.fgId,
      selection:[currentFilter,galleryAccess,gallerySort,galleryQuery,galleryView,FG.type,FG.personal,structuredClone(extra)]};
  }
  function nearestPosition(snapshot,ids){
    if(!snapshot.id)return null;
    const allowed=new Set(ids), at=snapshot.order.indexOf(snapshot.id);
    if(allowed.has(snapshot.id))return snapshot.id;
    for(let distance=1;distance<snapshot.order.length;distance++){
      for(const index of [at+distance,at-distance]){
        const candidate=snapshot.order[index];
        if(allowed.has(candidate))return candidate;
      }
    }
    return null;
  }
  function refreshPosition(snapshot){
    const filtersChanged=fgKey()!==snapshot.key;
    if(filtersChanged){
      [currentFilter,galleryAccess,gallerySort,galleryQuery,galleryView,FG.type,FG.personal,extra]=snapshot.selection;
    }
    const next=fxGalleryOrder(galleryItems()).map(a=>a.id);
    const count=Math.min(snapshot.count,next.length);
    const anchorIndex=next.indexOf(nearestPosition(snapshot,next));
    const focusIndex=next.indexOf(snapshot.source);
    const needed=Math.max(count,Math.ceil((Math.max(anchorIndex,focusIndex)+1)/14)*14);
    if(!filtersChanged&&FG.count===count&&document.querySelector('#fgStream')&&
        next.length===FG.items.length&&next.every((id,i)=>id===FG.items[i].id)){
      fgRefresh();
      return;
    }
    FG.key=fgKey();
    FG.count=Math.min(next.length,needed);
    if(filtersChanged)render(false);else galleryResults();
  }
  function restorePosition(snapshot,restoreFocus){
    const anchor=nearestPosition(snapshot,FG.items.slice(0,FG.count).map(a=>a.id));
    const target=galleryCard(anchor);
    if(snapshot.scroll>0&&target&&Number.isFinite(snapshot.offset)){
      scrollBy({top:target.getBoundingClientRect().top-snapshot.offset,behavior:'instant'});
    }else scrollTo({top:snapshot.scroll,behavior:'instant'});
    if(!restoreFocus)return;
    const original=snapshot.focus;
    const source=galleryCard(snapshot.source);
    const search=document.querySelector('#app input[aria-label="Поиск иллюстраций"]');
    const focus=source?.querySelector(original?.matches('.fxheart')?'.fxheart':'.fxartopen')||
      (!snapshot.source&&original?.isConnected?original:null)||target?.querySelector('.fxartopen')||search;
    focus?.focus({preventScroll:true});
  }
  const galleryOpenMediaBase=openMedia;
  openMedia=function(id,context){
    if(!applies()||IV||MR||context&&context!=='gallery')return galleryOpenMediaBase(id,context);
    const snapshot=capturePosition();
    const result=galleryOpenMediaBase(id,context);
    if(IV)IV.galleryPosition=snapshot;
    return result;
  };
  changeGalleryView = function(v) {
    if(!applies()||!['mosaic','original','compact'].includes(v)||v===galleryView)return baseView(v);
    const snapshot=capturePosition();
    // Change layout only; keep the mounted prefix and correct the geometry by ID.
    const result=baseView(v);
    restorePosition(snapshot,false);
    return result;
  };
  // Ignore queued callbacks from the old selection or an observer disabled
  // between delivery and dispatch. Browser callbacks do not own mutable FG.
  fgConnect = function() {
    if (!applies()) return baseConnect();
    FG.observer?.disconnect();
    FG.observer=null;
    const stream=FG.root=document.querySelector('#fgStream');
    if(!stream)return;
    fgHydrate();foxGalleryObservePosters();
    const end=document.querySelector('#fgStatus');
    if(!end||FG.count>=FG.items.length)return;
    if(!FG.auto||!('IntersectionObserver' in window)){end.innerHTML=fgStatus();return;}
    try {
      const observer=new IntersectionObserver(entries=>{
        if(applies()&&FG.auto&&FG.observer===observer&&FG.root===stream&&end.isConnected&&
            entries.some(entry=>entry.target===end&&entry.isIntersecting))fgMore();
      },{rootMargin:'0px 0px 280px 0px'});
      FG.observer=observer;
      observer.observe(end);
    } catch(error) {
      FG.observer?.disconnect();FG.observer=null;
      end.innerHTML=`<span>Показано ${FG.count} из ${FG.items.length}</span><button class="btn outline small" onclick="fgMore()">Загрузить ещё ↓</button>`;
    }
  };
})();

/* One keyboard owner at a time for the desktop page and media overlays. */
function foxLayerElements(root){
  return [...root.querySelectorAll('button:not(:disabled),[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"],video[controls]')]
    .filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!el.closest('[inert],[hidden]'));
}
function foxTrapLayer(event,layer){
  const focusable=foxLayerElements(layer),first=focusable[0],last=focusable.at(-1),active=document.activeElement;
  if(!first||(!layer.contains(active))||(event.shiftKey?active===first:active===last)){
    event.preventDefault();(event.shiftKey?last:first)?.focus({preventScroll:true});
  }
}
function foxLayerControlLive(control){
  return !!control?.isConnected&&!control.closest('[hidden],[inert]');
}
const foxViewerPopupLayerBase=ivPopup,foxViewerDismissLayerBase=ivDismiss,foxViewerRedrawLayerBase=ivRender;
let foxViewerPopupLayer=null;
function foxReleaseViewerPopup(restore=false){
  const state=foxViewerPopupLayer;
  foxViewerPopupLayer=null;
  if(!state)return;
  for(const [part,wasInert] of state.background)part.inert=wasInert;
  if(restore&&IV===state.session){
    const focus=foxLayerControlLive(state.trigger)?state.trigger:iv.querySelector('[data-iv-close]');
    focus?.focus({preventScroll:true});
  }
}
ivPopup=function(html){
  if(!foxDesktop()||!IV)return foxViewerPopupLayerBase(html);
  if(!foxViewerPopupLayer){
    const wrapper=iv.querySelector('.ivpopup');
    foxViewerPopupLayer={session:IV,trigger:document.activeElement,background:[...iv.children].filter(e=>e!==wrapper).map(e=>[e,e.inert])};
  }
  foxViewerPopupLayerBase(html);
  const popup=iv.querySelector('.ivpopup [role=dialog]'), heading=popup?.querySelector('h2,h3');
  if(heading){heading.id='fox-viewer-popup-title';popup.setAttribute('aria-labelledby',heading.id);popup.removeAttribute('aria-label');}
  popup?.setAttribute('aria-modal','true');
  for(const [part] of foxViewerPopupLayer.background)part.inert=true;
  const first=popup&&foxLayerElements(popup)[0];
  first?.focus({preventScroll:true});
};
ivDismiss=function(){
  const result=foxViewerDismissLayerBase();
  foxReleaseViewerPopup(true);
  return result;
};
ivRender=function(...args){
  foxReleaseViewerPopup(false);
  return foxViewerRedrawLayerBase(...args);
};
const foxFinishDesktopLayer=ivFinish;
ivFinish=function(...args){foxReleaseViewerPopup(false);return foxFinishDesktopLayer(...args);};
const foxCloseOrdinaryLayer=closeModal;
closeModal=function(){
  if(foxDesktop()&&document.getElementById('modal')?.hidden)return;
  return foxCloseOrdinaryLayer();
};
window.addEventListener('keydown',event=>{
  if(!foxDesktop()||event.defaultPrevented||!['Escape','Tab'].includes(event.key))return;
  const ordinary=document.getElementById('modal'),visibleOrdinary=ordinary&&!ordinary.hidden;
  const viewerDialog=IV&&iv.querySelector('.ivpopup:not([hidden]) [role=dialog]');
  const readerDialog=MR&&mr.querySelector('.mr-dialog:not([hidden])');
  const top=visibleOrdinary?ordinary.querySelector('#dialog'):viewerDialog||readerDialog||IV&&iv||MR&&mr;
  if(!top)return;
  if(event.key==='Tab')foxTrapLayer(event,top);
  else{
    event.preventDefault();
    if(visibleOrdinary)closeModal();
    else if(viewerDialog)ivDismiss();
    else if(readerDialog)mrDismiss();
    else if(IV&&document.fullscreenElement===iv){
      // A Viewer fullscreen session is a layer of its own. Leave it before
      // closing the artwork so Escape cannot discard the Viewer context.
      document.exitFullscreen().catch(()=>{});
    }
    else if(IV)IV.clean?ivClean():ivClose();
    else if(MR)mrClose();
  }
  event.stopImmediatePropagation();
},true);

/* Desktop cabin only; uses the existing local data and access rules. */
const foxProfilePrevious=profilePage;
const foxProfileTabs=[
  ['overview','Обзор','home',0],['library','Моя библиотека','bag',0],
  ['favorites','Избранное','heart',1],['heroes','Мои героини','user',2],
  ['orders','История заказов','bag',4],['settings','Настройки','settings',0]
];
const foxProfilePaneKey='foxie-desktop-profile-pane';
const foxProfileFiltersKey='foxie-desktop-library-filters';
const foxProfileFilterDefaults=Object.freeze({query:'',kind:'all',hero:'all',right:'all'});
const foxProfileLibraryKinds=[['arts','Арт'],['chapters','Манга'],['products','Набор']];
const foxProfileAccessOptions=[['all','Любой доступ'],['owned','Куплено'],['free','Бесплатно'],
  ['club-active','Клубный доступ'],['club-locked','Клуб: доступ закрыт']];
const foxProfileFilterChoices={kind:[['all','Все материалы'],...foxProfileLibraryKinds],right:foxProfileAccessOptions,
  get hero(){return [['all','Все героини'],...foxListMap(h=>[h[2],h[0]])];}};
const foxProfileFilters={...foxProfileFilterDefaults};
function foxProfileValidFilter(key,value){
  return key==='query'?String(value??'').slice(0,120):
    foxProfileFilterChoices[key]?.some(([id])=>id===value)?value:foxProfileFilterDefaults[key];
}
try{
  const stored=JSON.parse(sessionStorage.getItem(foxProfileFiltersKey)||'null');
  if(stored)for(const key of Object.keys(foxProfileFilters))foxProfileFilters[key]=foxProfileValidFilter(key,stored[key]);
}catch(_){}
let foxProfilePane='overview';
try{
  const savedPane=sessionStorage.getItem(foxProfilePaneKey);
  if(foxProfileTabs.some(row=>row[0]===savedPane))foxProfilePane=savedPane;
}catch(_){}
function foxProfileSetPane(pane){
  const next=foxProfileTabs.find(row=>row[0]===pane);
  if(!next)return false;
  foxProfilePane=pane;profileTab=next[3];
  try{sessionStorage.setItem(foxProfilePaneKey,pane);}catch(_){}
  return true;
}
function foxProfileSelect(pane,focus=true){
  if(route()!=='profile'||!foxProfileSetPane(pane))return;
  render(false);
  if(focus)document.getElementById('fox-profile-content')?.focus({preventScroll:true});
}
let foxProfileOrderFocus=null;
function foxProfileOpenOrder(id){
  if(!foxProfileSetPane('orders'))return;
  foxProfileOrderFocus=id;
  if(route()!=='profile')go('profile');
  else render(false);
}
function foxProfileFocusOrder(id,content){
  const target=[...content.querySelectorAll('button[data-order]')].find(button=>button.dataset.order===id);
  (target||content).focus({preventScroll:true});
}
function foxProfileArt(item){
  const kind=recordKind(item),rights=foxEntitlement(item);
  if(kind==='chapters'){
    const cover=foxMangaChapterCover(item);
    if(!rights.unlocked&&!item.coverPublic&&(item.pages||[]).slice(rights.pageLimit).includes(cover))return V3.chapter;
    return cover;
  }
  return kind==='arts'&&!rights.unlocked?foxArtPublicPoster(item):[item.image,item.cover,item.preview,item.poster].find(src=>src&&safeimg(src));
}
function foxProfileImage(item,alternate=A.hero){
  return `<img alt="" src="${esc(safeimg(foxProfileArt(item)||alternate))}">`;
}
function foxProfileButton(label,action,cls='',attrs=''){
  return `<button type="button" class="${cls}" ${attrs} onclick="${action}">${label}</button>`;
}
function foxProfileOpenItem(id){
  const a=foxLicensedRecord(id);
  if(!foxCanOpenDesktop(a))return;
  const kind=recordKind(a);
  if(kind==='chapters')foxMangaOpenLibraryChapter(id);
  else if(kind==='arts')openMedia(id,'profile');
  else if(kind==='products')showProduct(id);
}
function foxProfileTile(a){
  const kind=recordKind(a),type=foxProfileLibraryKinds.find(([id])=>kind===id)?.[1]||'Материал';
  const rights=foxEntitlement(a);
  const label=rights.basis==='club'&&!rights.unlocked?foxMangaAccessLabel(a):rights.label;
  return `<article class="rowline tile"><button type="button" aria-label="Открыть: ${esc(a.title)}" data-item="${esc(a.id)}" onclick="foxProfileOpenItem(this.dataset.item)">${foxProfileImage(a)}<span class="pin">${type}</span><b title="${esc(a.title)}">${esc(a.title)}</b><p><span class="fox-access-status" ${foxAccessAttrs(a,rights)}>${esc(label)}</span>${rights.archived?' · В архиве':''}</p></button></article>`;
}
function foxProfileHistory(){return foxMangaReadingRows();}
function foxLicensedRecordById(id){return foxLicensedRecord(id);}
function foxProfileOpenReading(id,preview=false){
  const c=foxLicensedRecord(id);
  if(c&&(c.club||c.access==='club')&&!access(c)&&!(preview&&mrLimit(c)>0))foxMangaOpenRequiredTier(id);
  else openReader(id,undefined,'profile');
}
function foxProfileResume(rows){
  const row=rows.find(item=>!item.finished);
  const c=row?.chapter||S.chapters.find(chapter=>foxPublic(chapter)&&foxEntitlement(chapter).state==='free'&&mrLimit(chapter)>0)
    ||S.chapters.find(chapter=>foxPublic(chapter)&&access(chapter)&&!chapter.price&&!chapter.club&&mrLimit(chapter)>0);
  const action=c?`data-chapter="${esc(c.id)}"`:'';
  return `<section class="bodybox panel"><div class="sectionhead"><div><h2>Продолжить чтение</h2><p>Возвращайся к своим историям</p></div></div>
    <div class="resume">${c?foxProfileImage(c):`<img alt="" src="${esc(safeimg(A.hero))}">`}
    <div class="resume-copy"><span class="fx-profile-label">${row?.locked&&(c.club||c.access==='club')?esc(foxMangaAccessLabel(c)):row?(row.mode==='preview'?'Пробный фрагмент':'Последнее прочитанное'):'Манга FOXIE'}</span>
    <b>${c?esc(c.title):'Выбери историю'}</b><p>${row?`Страница ${row.position+1} из ${row.limit}`:'Начни с доступных историй FOXIE.'}</p>
    <div class="resume-foot">${row?`<progress class="bar" aria-label="Прогресс чтения" value="${row.position+1}" max="${row.limit}"></progress>`:''}
    ${foxProfileButton(row?.locked&&(c.club||c.access==='club')?'Доступ по тарифу '+esc(tierFor(c)):row?'Продолжить':c?'Начать читать':'Открыть каталог',c?'foxProfileOpenReading(this.dataset.chapter)':"go('manga')",'main-action',action)}${row?.locked&&(c.club||c.access==='club')&&mrLimit(c)>0?foxProfileButton('Читать фрагмент','foxProfileOpenReading(this.dataset.chapter,true)','',action):''}</div></div></div></section>`;
}
// One read-only projection. A listed record is never a licence by itself;
// owned editions are resolved before filtering, and an ID belongs to one group.
function foxProfileLibraryData(){
  const allowed=item=>item&&foxProfileLibraryKinds.some(([kind])=>kind===recordKind(item));
  const owned=foxCommerceRepository.ownedIds().reverse().map(foxLicensedRecordById).filter(item=>allowed(item)&&foxCanOpenDesktop(item));
  const remembered=new Set([...(S.favorites||[]),...(S.wishlist||[])]);
  const seenArts=new Set(S.fgHistory||[]);
  const used=new Set(owned.map(item=>item.id)),saved=[],club=[];
  for(const item of [...S.arts,...S.chapters,...S.products]){
    if(!allowed(item)||used.has(item.id))continue;
    const rights=foxEntitlement(item);
    if(!rights.listed)continue;
    const kind=recordKind(item);
    const known=remembered.has(item.id)||kind==='chapters'&&foxMangaKnown(item);
    if(rights.basis==='free'&&known)saved.push(item);
    else if(rights.basis==='club'&&(rights.unlocked||known||kind==='arts'&&seenArts.has(item.id)))club.push(item);
    else continue;
    used.add(item.id);
  }
  return {owned,saved,club};
}
function foxProfileLibraryResults(data){
  const f=foxProfileFilters,hero=heroes.find(h=>h[2]===f.hero);
  const normalize=value=>String(value).normalize('NFC').toLocaleLowerCase('ru').replace(/ё/g,'е');
  const words=normalize(f.query).trim().split(/\s+/).filter(Boolean);
  const pick=(items,right)=>items.filter(item=>{
    const rights=right==='club'?(foxEntitlement(item).unlocked?'club-active':'club-locked'):right;
    if(f.kind!=='all'&&recordKind(item)!==f.kind||f.right!=='all'&&rights!==f.right||hero&&!foxHeroLinked(item,hero))return false;
    if(!words.length)return true;
    const text=normalize([item.title,item.series,item.hero,item.tags,item.heroes,item.characterIds]
      .flat().filter(x=>typeof x==='string').join(' '));
    return words.every(word=>text.includes(word));
  });
  const buckets=[
    ['Приобретённые материалы',pick(data.owned,'owned')],
    ['Сохранённые бесплатные',pick(data.saved,'free')],
    ['Клубные материалы',pick(data.club,'club')]
  ];
  const count=buckets.reduce((n,[,items])=>n+items.length,0);
  const any=data.owned.length+data.saved.length+data.club.length;
  const filtered=Object.keys(f).some(key=>f[key]!==foxProfileFilterDefaults[key]);
  return {count,html:count?buckets.map(([heading,items])=>items.length?
    `<h3>${heading}</h3><div class="tiles">${items.map(foxProfileTile).join('')}</div>`:'').join(''):
    `<div class="empty"><p>${filtered?'По этим фильтрам ничего не найдено.':'В библиотеке пока нет материалов.'}</p>${any||filtered?'':foxProfileButton('Перейти в магазин',"go('shop')")}</div>`};
}
function foxProfileLibraryApply(control){
  if(route()!=='profile'||foxProfilePane!=='library')return;
  if(control?.name&&Object.hasOwn(foxProfileFilters,control.name))foxProfileFilters[control.name]=foxProfileValidFilter(control.name,control.value);
  if(!control){
    Object.assign(foxProfileFilters,foxProfileFilterDefaults);
    for(const input of document.querySelectorAll('.fox-profile-library-controls [name]'))input.value=foxProfileFilters[input.name];
  }
  try{sessionStorage.setItem(foxProfileFiltersKey,JSON.stringify(foxProfileFilters));}catch(_){}
  const results=document.getElementById('fox-library-results'),count=document.getElementById('fox-library-count');
  if(!results||!count)return;
  const next=foxProfileLibraryResults(foxProfileLibraryData());
  results.innerHTML=next.html;
  count.textContent='Материалов: '+next.count;
  if(!control)document.getElementById('fox-library-search')?.focus({preventScroll:true});
}
function foxProfileLibrary(data,all=false){
  const owned=data.owned;
  const title=`<div class="sectionhead"><div><h2>Моя библиотека</h2><p>${all?'Покупки, сохранённые бесплатные и клубные материалы':'Купленные материалы в этом браузере'}</p></div>
    ${!all&&owned.length?foxProfileButton('Смотреть всё',"foxProfileSelect('library')"):''}</div>`;
  if(!all)return `<section class="bodybox panel">${title}${owned.length?`<div class="tiles">${owned.slice(0,3).map(foxProfileTile).join('')}</div>`:
    `<div class="empty"><p>Покупок пока нет.</p>${foxProfileButton('Перейти в магазин',"go('shop')")}</div>`}</section>`;
  const next=foxProfileLibraryResults(data);
  const select=(key,label)=>`<label>${label}<select name="${key}" onchange="foxProfileLibraryApply(this)">${foxProfileFilterChoices[key]
    .map(([value,text])=>`<option value="${esc(value)}"${foxProfileFilters[key]===value?' selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
  return `<section class="bodybox panel fox-profile-library">${title}
    <div class="fox-profile-library-controls" role="group" aria-label="Фильтры библиотеки">
      <label class="library-search">Поиск в библиотеке<input id="fox-library-search" type="search" name="query" maxlength="120" value="${esc(foxProfileFilters.query)}" oninput="foxProfileLibraryApply(this)"></label>
      ${select('kind','Тип материала')}${select('hero','Героиня')}${select('right','Доступ')}
      ${foxProfileButton('Сбросить фильтры','foxProfileLibraryApply()')}
    </div>
    <p id="fox-library-count" role="status">Материалов: ${next.count}</p><div id="fox-library-results">${next.html}</div></section>`;
}
const foxProfileAvatarFallback=()=>safeimg(A.charMia||A.mia);
function foxProfileAvatarValid(value){
  if(typeof value!=='string'||value.length>2*1024*1024||!value.startsWith('data:image/png;base64,'))return false;
  try{return foxIdentifyMedia(value)==='image/png';}catch{return false;}
}
const foxProfileAvatarSource=()=>foxProfileAvatarValid(S.profileAvatar)?S.profileAvatar:foxProfileAvatarFallback();
const foxProfileForms=new WeakMap();
function foxProfileEdit(){
  if(!(window.fm6Profile?.active()&&window.fm6Profile.isRoute(route()))&&(!foxDesktop()||route()!=='profile'))return;
  const fromSettings=!!document.activeElement?.closest?.('#fp-body')||!!document.activeElement?.closest?.('#fox-profile-content');
  foxClubDialog(`<h2>Редактировать профиль</h2><form class="fox-profile-edit" onsubmit="foxProfileSave(event,this)">
    <label class="field">Имя <input name="name" maxlength="60" value="${esc(foxUserRepository.name())}" autocomplete="nickname" required></label>
    <div class="fox-profile-edit-avatar"><img src="${esc(foxProfileAvatarSource())}" alt="Предпросмотр аватара">
    <div><label class="field">Новый аватар <input name="avatar" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpeg,.jpg,.webp" onchange="foxProfileChooseAvatar(this)"></label>
    <p>PNG, JPEG или WebP до 8 МБ. Фото останется в этом браузере; сохраняется уменьшенная центральная часть изображения.</p>
    <button type="button" class="link" data-avatar-reset onclick="foxProfileResetAvatar(this)" ${foxProfileAvatarValid(S.profileAvatar)?'':'hidden'}>Вернуть стандартный аватар</button></div></div>
    <p role="status" aria-live="polite"></p><div class="actions"><button class="btn" type="submit">Сохранить</button><button type="button" class="link" onclick="closeModal()">Отмена</button></div></form>`);
  const form=document.querySelector('#modal .fox-profile-edit');
  if(form)foxProfileForms.set(form,{name:S.name,shownName:foxUserRepository.name(),avatar:S.profileAvatar,change:undefined,ticket:0,busy:false,fromSettings});
}
async function foxProfilePrepareAvatar(file){
  if(!file?.size||file.size>8*1024*1024)throw Error('Выберите PNG, JPEG или WebP размером до 8 МБ.');
  const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const mime=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?'image/png':
    bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'image/jpeg':
    String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'image/webp':'';
  if(!mime||(file.type&&file.type!==mime))throw Error('Содержимое файла не соответствует PNG, JPEG или WebP.');
  const picture=new Image(), url=URL.createObjectURL(new Blob([file],{type:mime}));
  try{
    picture.src=url;
    await picture.decode();
    const {naturalWidth:w,naturalHeight:h}=picture;
    if(!w||!h||w>8192||h>8192||w*h>24*1024*1024)throw Error('Изображение слишком большое. Выберите более компактное фото.');
    const side=Math.min(w,h),target=Math.min(512,side),canvas=document.createElement('canvas');
    canvas.width=canvas.height=target;
    const context=canvas.getContext('2d');
    if(!context)throw Error('Предпросмотр изображения недоступен.');
    context.drawImage(picture,(w-side)/2,(h-side)/2,side,side,0,0,target,target);
    const raster=canvas.toDataURL('image/png');
    if(!foxProfileAvatarValid(raster))throw Error('Не удалось подготовить безопасную копию аватара.');
    return raster;
  }finally{picture.src='';URL.revokeObjectURL(url);}
}
function foxProfileAvatarAction(form,session,status){
  form.querySelector('[role=status]').textContent=status;
  form.querySelector('img').src=session.change===null?foxProfileAvatarFallback():(session.change||foxProfileAvatarSource());
  form.querySelector('[data-avatar-reset]').hidden=session.change===null||!(session.change||foxProfileAvatarValid(session.avatar));
}
async function foxProfileChooseAvatar(input){
  const form=input.form, session=foxProfileForms.get(form), file=input.files[0];
  input.value='';
  if(!session||session.busy||!file)return;
  const ticket=++session.ticket, button=form.querySelector('button[type=submit]');
  button.disabled=true;
  foxProfileAvatarAction(form,session,'Проверяю изображение…');
  try{
    const processed=await foxProfilePrepareAvatar(file);
    if(!form.isConnected||ticket!==session.ticket)return;
    session.change=processed;
    foxProfileAvatarAction(form,session,'Аватар готов. Изменения вступят в силу после сохранения.');
  }catch(error){
    if(form.isConnected&&ticket===session.ticket)foxProfileAvatarAction(form,session,'Файл не выбран. '+(error instanceof DOMException?'Не удалось прочитать изображение.':error.message));
  }finally{if(form.isConnected&&ticket===session.ticket)button.disabled=false;}
}
function foxProfileResetAvatar(button){
  const form=button.form,session=foxProfileForms.get(form);
  if(!session||session.busy)return;
  session.ticket++;
  session.change=foxProfileAvatarValid(session.avatar)?null:undefined;
  form.querySelector('button[type=submit]').disabled=false;
  foxProfileAvatarAction(form,session,'Стандартный аватар будет восстановлен после сохранения.');
  form.querySelector('input[type=file]').focus();
}
async function foxProfileSave(event,form){
  event.preventDefault();
  const session=foxProfileForms.get(form),button=form.querySelector('button[type=submit]'),status=form.querySelector('[role=status]');
  if(!session||session.busy||button.disabled||(!(window.fm6Profile?.active()&&window.fm6Profile.isRoute(route()))&&(!foxDesktop()||route()!=='profile')))return;
  const name=String(new FormData(form).get('name')||'').trim();
  if(!name||name.length>60){status.textContent='Укажите имя длиной от 1 до 60 символов.';return;}
  if(S.name!==session.name||S.profileAvatar!==session.avatar||foxStorageConflict){
    status.textContent='Профиль изменён в другой вкладке. Скопируйте имя, обновите страницу и повторите.';return;
  }
  session.busy=true;button.disabled=true;
  const input=form.querySelector('input[type=file]');input.disabled=true;
  let saved=false;
  try{
    saved=(name===session.shownName&&session.change===undefined)||await commitV4(()=>{
      if(name!==session.shownName)S.name=name;
      if(session.change===null)delete S.profileAvatar;
      else if(session.change!==undefined)S.profileAvatar=session.change;
    });
  }finally{session.busy=false;button.disabled=false;input.disabled=false;}
  if(!form.isConnected||(route()!=='profile'&&!(window.fm6Profile?.active()&&route()==='profile-settings')))return;
  if(saved){
    closeModal();render(false);
    if(window.fm6Profile?.active()&&window.fm6Profile.isRoute(route()))window.fm6Profile.focusEdit(session.fromSettings);
    else (session.fromSettings?document.querySelector('#fox-profile-content [data-profile-edit]'):document.querySelector('.fox-profile .cover-right button'))?.focus({preventScroll:true});
  }else status.textContent=foxStorageConflict
    ?'Профиль изменён в другой вкладке. Скопируйте имя, обновите страницу и повторите.'
    :'Не удалось сохранить профиль. Имя и аватар не изменены.';
}
// 4.9.9: one presentation model, existing repositories remain authoritative.
function foxPrivateTier(){return clubActive()&&['BASIC','PREMIUM','VIP'].includes(S.clubTier)?S.clubTier.toLowerCase():clubActive()?'basic':'free';}
// 4.9.10: shared descriptions for the actual profile and club plan previews.
const foxPrivateLooks=Object.freeze({
 free:{name:'Rose Signature',title:'Ваш личный мир.',icon:'user',desc:'Фирменный розовый акцент, лаконичный профиль и личная коллекция.',frame:'Розовый акцент'},
 basic:{name:'Bronze Atelier',title:'Ваше место в мире FOXIE.',icon:'award',desc:'Бронзовое оформление кабинета, медальон аватара и клубный знак BASIC.',frame:'Бронзовый медальон'},
 premium:{name:'Platinum Residence',title:'Искусство становится вашим.',icon:'gem',desc:'Платиновое оформление, гранёная рамка аватара и персональная художественная резиденция.',frame:'Платиновая огранка'},
 vip:{name:'Imperial Noir',title:'Ваш мир без границ.',icon:'crown',desc:'Чёрное золото, императорская композиция профиля, анимированная золотая рамка и статус VIP.',frame:'Золотая корона'}
});
function foxPrivateLook(tier){return foxPrivateLooks[String(tier||'free').toLowerCase()]||foxPrivateLooks.free;}
function foxPrivatePlanPreview(plan){const tier=String(plan).toLowerCase(),look=foxPrivateLook(tier);return `<div class="pw-plan-preview" data-look="${esc(tier)}"><div class="pw-preview-art" aria-hidden="true"><span class="pw-preview-emblem">${I(look.icon)}</span><span class="pw-preview-avatar">${I('user')}</span><span class="pw-preview-lines"><i></i><i></i><i></i></span></div><div class="pw-preview-copy"><small>ОСОБОЕ ОФОРМЛЕНИЕ КАБИНЕТА</small><strong>${esc(look.name)}</strong><p>${esc(look.desc)}</p></div></div>`;}
function foxPrivateIdentity(edit){
 const tier=foxPrivateTier(),active=tier!=='free',vip=tier==='vip',status=active?tier.toUpperCase()+' MEMBER':'FOXIE MEMBER';
 const until=Number(S.clubUntil),expiry=active&&Number.isFinite(until)&&until>0?'Действует до '+foxClubDate(until):active?'Активное членство':'Обычный аккаунт';
 const look=foxPrivateLook(tier),icon=look.icon;
 const custom=S.studioDesignSlots?.['profile.backdrop'];
 const customHero=S.studioDesignSlots?.['profile.hero'];
 const backdrop=foxStudioDesignValid('profile.backdrop',custom)?custom:foxStudioDesignValid('profile.hero',customHero)?customHero:'';
 return `<div class="pw-identity">${backdrop?`<img class="pw-custom-art" src="${esc(backdrop)}" alt="">`:''}<div class="pw-emblem">${I(icon)}<span>FOXIE · ${esc(look.name)}</span></div><div class="pw-orbit"><div class="pw-avatar"><img class="pw-avatar-img" src="${esc(foxProfileAvatarSource())}" alt="Аватар профиля"></div>${active?`<span class="pw-tier-seal" aria-hidden="true">${I(icon)}</span>`:''}</div><div class="pw-identity-text"><h1 tabindex="-1">${esc(look.title)}</h1><p class="pw-name">${esc(foxUserRepository.name())}</p><span class="pw-status">${esc(status)}</span><p class="pw-expiry">${esc(expiry)}</p><p class="pw-look-caption">${esc(look.frame)}</p></div><div class="pw-identity-actions cover-right">${edit}<a class="pw-primary" href="#${active?'club-member':'club'}">${vip?'Мои VIP-привилегии':active?'Мои привилегии':'Открыть FOXIE CLUB'} →</a></div></div>`;
}
function foxPrivateShortcuts(mobile){
 const items=[['library','bag','Моя библиотека','Приобретённые и доступные материалы'],['favorites','heart','Избранное','Любимые арты и закладки'],['heroes','user','Мои героини','Персональные подписки'],['orders','history','Мои заказы','История приобретений'],['settings','settings','Настройки','Профиль и резервные копии']];
 return `<section class="pw-discover"><span class="pw-kicker">PERSONAL SPACE</span><h2>Всё, что вам дорого.</h2><div class="pw-shortcuts">${items.map(([id,icon,label,desc])=>{const content=`${I(icon)}<span><b>${label}</b><small>${desc}</small></span><i aria-hidden="true">›</i>`;return mobile?`<a href="#profile-${id}">${content}</a>`:foxProfileButton(content,`foxProfileSelect('${id}')`);}).join('')}</div></section>`;
}
function foxPrivateClubOpen(index){if(!clubActive()){go('club');return;}if(window.fm5Club?.active())window.fm5Club.openMember(index);else foxClubOpenMember(index);}
function foxPrivateClub(){
 const tier=foxPrivateTier(),active=tier!=='free',vip=tier==='vip';
 const total=active?foxClubActiveRecords().filter(i=>foxEntitlement(i).unlocked).length:0;
 return `<section class="pw-club"><span class="pw-kicker">${I('crown')} FOXIE CLUB · ${active?'MEMBERSHIP':'PRIVATE WORLD'}</span><h2>${vip?'За пределами обычного.':active?'Ваш закрытый мир искусства.':'Ближе к любимым героиням.'}</h2><p>${active?'Ваш тариф: '+tier.toUpperCase()+' · Доступных клубных материалов: '+total:'Твой мир FOXIE может стать ещё больше.'}</p>${active?`<div class="pw-club-links"><a href="#club-member" onclick="event.preventDefault();foxPrivateClubOpen(0)">${I('gem')} ${vip?'VIP-привилегии':'Привилегии клуба'} <span>›</span></a><a href="#club-member" onclick="event.preventDefault();foxPrivateClubOpen(1)">${I('image')} Клубные материалы <span>›</span></a></div>`:''}<a class="pw-primary" href="#${active?'club-member':'club'}" ${active?'onclick="event.preventDefault();foxPrivateClubOpen(5)"':''}>${active?'Управление подпиской':'Открыть FOXIE CLUB'} →</a></section>`;
}

profilePage=function(){
  if(foxDesktop())return foxProfileDesktopPage();
  if(window.fm6Profile?.active())return window.fm6Profile.render('profile');
  return '<section class="wrap subpage" role="status"><h1>Личный кабинет</h1><p>Загрузка личного кабинета…</p></section>';
};

// Restore only an explicit pending handoff or a focused order replaced by render.
const foxProfileRenderWithOrderFocus=render;
render=function(...args){
  const previous=document.activeElement?.closest?.('#fox-profile-content button[data-order]');
  const result=foxProfileRenderWithOrderFocus(...args);
  const valid=foxDesktop()&&route()==='profile'&&foxProfilePane==='orders';
  if(!valid){foxProfileOrderFocus=null;return result;}
  const content=document.getElementById('fox-profile-content');
  if(!content||!document.getElementById('modal')?.hidden)return result;
  const requested=foxProfileOrderFocus;
  foxProfileOrderFocus=null;
  if(requested!==null||previous&&!previous.isConnected
      &&document.activeElement===document.body){
    foxProfileFocusOrder(requested??previous.dataset.order,content);
  }
  return result;
};

/* Desktop-only local Studio. Uses the existing state/repository and publication index. */
const foxStudioWorkspaceBase=adminPage;
let foxStudioEditing='', foxStudioProfileOpen=false, foxStudioWorking=false;
const foxStudioCanEdit=()=>foxDesktop()&&route()==='admin'&&['owner','editor'].includes(foxStudioRole);
const foxStudioPostTypes=['Новость','Новый арт','Новая глава','Анонс','Обновление'];
const foxStudioLocalProfile=()=>S.studioProfile||{name:'FOXIE Studio',bio:''};
const foxStudioDraft=post=>post?.draft===true||post?.status==='draft';
const foxStudioScheduled=post=>post?.status==='scheduled'&&!foxStudioDraft(post)&&Number.isFinite(Date.parse(post.releaseAt))&&Date.parse(post.releaseAt)>Date.now();
function foxStudioLocalDate(value){
  const time=new Date(value);
  if(!Number.isFinite(time.getTime()))return '';
  return new Date(time.getTime()-time.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
const foxStudioActivePost=()=>S.posts.find(post=>post.id===foxStudioEditing&&!post.archived);
const foxStudioStatus=(post)=>foxStudioDraft(post)?'Черновик':!foxClubPublished(post)?'Запланировано':'Опубликовано локально';
const foxStudioMediaWorkbenches={
  arts:{label:'Редактор артов',group:'Галерея',hint:'Загрузить, найти, отредактировать',icon:'image',heading:'Галерея · арты и обложки',available:()=>typeof foxStudioArtWorkbench==='function',render:()=>foxStudioArtWorkbench()},
  chapters:{label:'Редактор глав',group:'Манга',hint:'Найти серию и собрать главу',icon:'book',heading:'Манга · главы и серии',available:()=>typeof foxStudioChapterWorkbench==='function',render:()=>foxStudioChapterWorkbench()},
  bundles:{label:'Редактор комплектов',group:'Наборы магазина',hint:'Состав, цены и редакции',icon:'bag',heading:'Магазин · цифровые наборы',available:()=>typeof foxStudioBundleWorkbench==='function',render:()=>foxStudioBundleWorkbench()},
  design:{label:'Оформление сайта',group:'Интерфейс сайта',hint:'Баннеры, предпросмотр и сброс',icon:'image',heading:'Интерфейс · оформление сайта',available:()=>typeof foxStudioDesignPage==='function',render:()=>foxStudioDesignPage()},
  heroines:{label:'Витрины героинь',group:'Героини',hint:'Порядок работ на странице',icon:'heart',heading:'Героини · витрины',available:()=>typeof foxHeroSpotlightStudio==='function',render:()=>foxHeroSpotlightStudio()}
};
let foxStudioMediaPane='';
function foxStudioHasUnsaved(){
  return route()==='admin'&&!!document.querySelector('#app .fox-studio-workspace form[data-dirty=true]');
}
function foxStudioMayLeaveEditor(){
  if(!foxStudioHasUnsaved())return true;
  if(!confirm('Оставить несохранённые изменения редактора?'))return false;
  if(foxStudioMediaPane==='chapters'&&typeof foxStudioChapterReset==='function')foxStudioChapterReset();
  return true;
}
window.addEventListener('beforeunload',event=>{
  if(foxDesktop()&&foxStudioHasUnsaved()){event.preventDefault();event.returnValue='';}
});
function foxStudioMediaOpen(key=''){
  if(!foxStudioCanEdit())return;
  if(key&&!foxStudioMediaWorkbenches[key]?.available())return;
  if(key===foxStudioMediaPane&&foxStudioTab==='Публикации и файлы')return;
  if(!foxStudioMayLeaveEditor())return;
  foxStudioMediaPane=key;foxStudioProfileOpen=false;foxStudioTab='Публикации и файлы';
  render(false);
  document.getElementById(key?'fox-studio-media-heading':'fox-studio-editor')?.focus({preventScroll:true});
}
function foxStudioWorkspaceJump(){
  if(!foxStudioCanEdit()||!foxStudioMayLeaveEditor())return;
  foxStudioMediaPane='';foxStudioProfileOpen=false;foxStudioTab='Публикации и файлы';
  render(false);document.getElementById('fox-studio-editor')?.focus({preventScroll:true});
}


const foxStudioCalendarKinds={posts:'Пост',chapters:'Глава',arts:'Арт',products:'Товар'};
const foxStudioCalendarFilters={upcoming:'В расписании',published:'Вышли',all:'Все релизы'};
let foxStudioCalendarFilter='upcoming';



function foxStudioCalendarRefresh(){
  if(!foxStudioCanEdit()||foxStudioTab!=='Календарь')return;
  const panel=document.querySelector('.fox-studio-calendar');
  if(!panel)return;
  const active=document.activeElement, focus=panel.contains(active), filter=active?.dataset.studioCalendarFilter;
  const old=active?.closest('[data-studio-release-id]')?.dataset;
  panel.outerHTML=foxStudioCalendarPanel();
  if(!focus)return;
  const next=document.querySelector('.fox-studio-calendar');
  const target=filter?[...next.querySelectorAll('[data-studio-calendar-filter]')].find(x=>x.dataset.studioCalendarFilter===filter):
    old?[...next.querySelectorAll('[data-studio-release-id]')].find(x=>x.dataset.studioReleaseId===old.studioReleaseId&&x.dataset.studioReleaseKind===old.studioReleaseKind)?.querySelector('button'):null;
  (target||next.querySelector('#fox-studio-calendar-heading'))?.focus({preventScroll:true});
}



adminPage=function(){
  let view=foxStudioWorkspaceBase();
  if(!foxDesktop())return page('FOXIE Studio','Серверная публикация в Галерею и Ленту.',
    `<section class="fsap-entry" aria-label="Галерея"><button type="button" class="btn" data-studio-module="arts" aria-label="Редактор артов" aria-haspopup="dialog">Публикация арта</button></section>
     <details class="fsap-local-tools"><summary>Локальные инструменты этого браузера</summary>${view}</details>`);
  view=view.replaceAll('onclick="foxStudioTab=', 'onclick="if(!foxStudioMayLeaveEditor())return;foxStudioTab=');
  const opener=`<div class="fox-studio-workspace-nav actions"><button class="btn outline" id="fox-studio-profile-toggle" aria-expanded="${foxStudioProfileOpen}" onclick="foxStudioWorkspaceProfile()">Профиль администратора Studio</button>${foxStudioCanEdit()&&foxStudioTab!=='Публикации и файлы'?'<button class="btn" onclick="foxStudioWorkspaceJump()">Создать локальный пост</button>':''}</div>`;
  const media=foxStudioCanEdit()?Object.entries(foxStudioMediaWorkbenches).filter(([,entry])=>entry.available()):[];
  const available=media.map(([key,entry])=>`<button class="fox-studio-module" type="button" aria-label="${entry.label}" data-studio-module="${key}" aria-pressed="${foxStudioTab==='Публикации и файлы'&&foxStudioMediaPane===key}" ${key==='arts'?'aria-haspopup="dialog"':`onclick="foxStudioMediaOpen('${key}')"`}><span class="fox-studio-module-icon">${I(entry.icon)}</span><span><strong>${entry.group}</strong><small>${entry.hint}</small></span></button>`).join('');
  const back=foxStudioMediaPane&&foxStudioTab==='Публикации и файлы'&&media.some(([key])=>key===foxStudioMediaPane)?'<button class="btn outline" type="button" onclick="foxStudioMediaOpen()">Редактор постов</button>':'';
  const navigation=available?`<section class="fox-studio-dashboard" aria-labelledby="fox-studio-sections"><header><h2 id="fox-studio-sections">Рабочие разделы</h2><p>Галерея публикует арты на сайт. Остальные редакторы работают с данными этого браузера.</p></header><nav class="fox-studio-modules" aria-label="Редакторы Studio">${available}</nav>${back?'<div class="actions fox-studio-editor-return">'+back+'</div>':''}</section>`:'';
  view=view.replace('</h1>','</h1>'+opener+navigation+(foxStudioProfileOpen?foxStudioWorkspaceProfilePanel():''));
  const current=foxStudioTab==='Публикации и файлы'&&media.find(([key])=>key===foxStudioMediaPane)?.[1];
  if(current){
    const legacy=view.indexOf('<div class="notice">Добавленные материалы');
    if(legacy!==-1){
      // page() wraps this in one outer div; the marker starts the entire legacy editor body.
      return view.slice(0,legacy)+`<section class="fox-studio-workspace"><h2 id="fox-studio-media-heading" tabindex="-1">${current.heading}</h2>${current.render()}</section></div>`;
    }
    return view.replace(navigation,navigation+`<div class="fox-studio-workspace"><h2 id="fox-studio-media-heading" tabindex="-1">${current.heading}</h2>${current.render()}</div>`);
  }
  if(foxStudioCanEdit()&&foxStudioTab==='Обзор')view=view.replace(opener,opener+foxHomeFeaturedStudio());
  if(foxStudioCanEdit()&&foxStudioTab==='Публикации и файлы'){
    const marker='<div class="notice">Добавленные материалы';
    if(view.includes(marker))return view.replace(marker,foxStudioWorkspaceForm()+marker);
    return view.replace(opener,opener+foxStudioWorkspaceForm());
  }
  return view;
};



if(fxStorageMode!=='starting')render(false);

/* Local Studio: edit a previously created SKU without copying its files or
 * making an unfinished edit visible in the catalogue. */
let foxStudioBundleId='',foxStudioBundleBusy=false;
const foxStudioBundleProduct=id=>S.products.find(product=>product.id===id&&foxStudioBundleTarget(product));
function foxStudioBundleTarget(product){
  return foxPublic(product)&&foxEntitlement(product).basis==='paid'&&foxKopecks(product.price)>0;
}



function foxStudioBundleStage(product){
  const saved=S.studioBundleEdits?.[product.id];
  if(saved&&saved.base!==foxStudioBundleVersion(product))return 'stale';
  if(saved)return 'draft';
  return product.entitlementIds?.length?'published':'standalone';
}
const foxStudioBundleStages={standalone:'Отдельный товар',draft:'Есть черновик',stale:'Устаревший черновик',published:'Состав опубликован'};
const foxStudioBundleNormalize=value=>String(value??'').normalize('NFC').toLocaleLowerCase('ru').replace(/ё/g,'е');















/* Desktop-only chapter composition. Unpublished drafts are kept off the public
   chapter collection so legacy routes never accidentally list their pages. */
const foxStudioChapterLimits={count:100,bytes:40*1024*1024,file:10*1024*1024,pixels:24*1024*1024};
const foxStudioChapterFormats={'image/png':'.png','image/jpeg':'.jpeg','image/webp':'.webp'};
let foxStudioChapter={id:'',pages:[],cover:null},foxStudioChapterBusy=false,foxStudioChapterPreview=null,foxStudioChapterDragState=null;
const foxStudioChapterAllowed=()=>foxDesktop()&&route()==='admin'&&['owner','editor'].includes(foxStudioRole);
const foxStudioChapterStatus=(form,message)=>{const status=form?.querySelector('[data-studio-chapter-status]');if(status)status.textContent=message;};
const foxStudioChapterDraft=id=>foxContentRepository.studioDraft('chapters',id);
const foxStudioChapterPrivate=()=>foxStudioChapterAllowed()&&(!foxStudioChapter.id||
  (!!foxStudioChapterDraft(foxStudioChapter.id)&&!byId(foxStudioChapter.id)&&!isOwned(foxStudioChapter.id)));
const foxStudioChapterText=(data,key)=>String(data.get(key)||'').trim();



// Only open one editor thumbnail at a time; no extra persistent media copies.





// Don't let the same protected page be published a second time as a cover.
function foxStudioCoverUsesClosedPage(src,pages,previewPages){
  const key=foxCanonicalMediaKey(src);
  return pages.slice(previewPages).some(page=>foxCanonicalMediaKey(page)===key);
}
// Catalogue filters do not rerender the manuscript form or persist user data.
const foxStudioChapterCatalogueState={query:'',state:'all',limit:18};
const foxStudioChapterStatusText={draft:'Черновик',scheduled:'Запланирована',published:'Опубликована',archived:'В архиве'};
const foxStudioChapterNormalize=value=>String(value||'').normalize('NFC').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');









function foxStudioChapterReset(id=foxStudioChapter.id){
  const c=foxStudioChapterDraft(id);
  foxStudioChapter={id:c?.id||'',cover:c?.studioCoverName?{name:c.studioCoverName,src:c.image}:null,pages:(c?.pages||[]).map((src,i)=>({
    src,id:c.pageIds[i],name:c.studioPageNames[i],...c.pageSizes[i],bytes:c.studioPageBytes[i]
  }))};
  foxStudioChapterPreview=null;foxStudioChapterDragClear();
}
















// A scheduled manuscript stays private until a local transaction promotes it.
// No wall-clock changes, backend, or process running while the browser is closed.
function foxChapterReleaseConflict(chapter, includeQueued=false){
  const series=item=>(item.series||'Мир лисичек').normalize('NFC').trim().toLowerCase();
  const same=item=>item.id!==chapter.id&&series(item)===series(chapter)&&
    Number(item.volume||1)===chapter.volume&&Number(item.chapterNumber||1)===chapter.chapterNumber;
  return S.chapters.some(same)||includeQueued&&(S.studioChapterDrafts||[]).some(item=>item.status==='scheduled'&&same(item));
}

/* Desktop artwork workbench. No route changes and no access to legacy editing. */
const foxStudioArtMarker='foxie-art-workbench-1';
const foxStudioArtTiers=['BASIC','PREMIUM','VIP'];
const foxStudioArtModes=[['free','Бесплатно'],['paid','Премиум'],['club','Клуб']];
let foxStudioArtEditing='', foxStudioArtBusy=false;

function foxStudioArtAllowed(){
  return foxDesktop()&&route()==='admin'&&['owner','editor'].includes(foxStudioRole);
}


function foxStudioArtEdit(id=''){
  if(!foxStudioArtAllowed()||foxStudioArtBusy||id&&!foxStudioArtDraft(id))return;
  const form=document.getElementById('fox-studio-art-form');
  if(form?.dataset.dirty==='true'&&!confirm('Оставить несохранённые изменения формы арта?'))return;
  foxStudioArtEditing=id;render(false);
  document.getElementById('fox-studio-art-title')?.focus({preventScroll:true});
}





/* Metadata editing intentionally leaves files, rights and issued purchases alone. */
const foxStudioArtShelfStates=[['all','Все статусы'],['published','В галерее'],['draft','Черновики'],['scheduled','По расписанию'],['hidden','Скрытые'],['archive','Архив']];
const foxStudioArtShelfFilter={q:'',status:'all',access:'all',offset:0};
const foxStudioArtStatus=a=>a.archived||a.status==='archived'?'archive':a.status==='scheduled'&&!foxPublic(a)?'scheduled':a.draft||a.status==='draft'?'draft':foxPublic(a)?'published':'hidden';
const foxStudioArtShelfValues=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):typeof v==='string'?[v]:[];










/* Single private desktop release queue. Commit once when the app is open. */
function foxStudioReleaseRows(){
  const descriptors=[
    ['studioChapterDrafts','chapters',c=>c.kind==='chapters'&&c.pages?.length>0],
    ['studioArtDrafts','arts',a=>a.studioArtSource==='foxie-art-workbench-1'&&!!a.original&&
      (a.access==='free'||!!a.preview&&a.preview!==a.original)]
  ];
  return descriptors.flatMap(([queue,section,complete])=>(S[queue]||[])
    .filter(record=>record.draft===true&&record.status==='scheduled'&&!record.archived&&
      typeof record.releaseAt==='string'&&Number.isFinite(Date.parse(record.releaseAt))&&complete(record))
    .map(record=>({queue,section,record,at:Date.parse(record.releaseAt)})));
}
function foxStudioReleaseTeasers(){
  return foxStudioReleaseRows().filter(({record,at})=>record.club&&at>Date.now()).map(({record,section})=>({
    id:record.id,kind:section,title:record.title,desc:record.spoiler?'Описание содержит спойлеры.':record.desc,releaseAt:record.releaseAt,club:true,access:'club',tier:record.tier
  }));
}
let foxStudioReleaseTimer,foxStudioReleaseInFlight=false;
const foxStudioCanPromote=({record,section})=>!byId(record.id)&&!isOwned(record.id)&&
  (section!=='chapters'||!foxChapterReleaseConflict(record));
function foxStudioScheduleReleases(minDelay=0){
  clearTimeout(foxStudioReleaseTimer);
  if(!foxDesktop()||fxStorageMode!=='persistent'||foxStudioReleaseInFlight)return;
  const times=foxStudioReleaseRows().filter(foxStudioCanPromote).map(row=>row.at);
  if(route()==='admin'&&foxStudioTab==='Календарь')
    times.push(...S.posts.filter(foxStudioScheduled).map(record=>Date.parse(record.releaseAt)));
  if(!times.length)return;
  foxStudioReleaseTimer=setTimeout(foxStudioReleaseDue,Math.min(2147483000,Math.max(minDelay,Math.min(...times)-Date.now(),10)));
}
async function foxStudioReleaseDue(){
  if(foxStudioReleaseInFlight||!foxDesktop()||fxStorageMode!=='persistent')return;
  const due=row=>row.at<=Date.now()&&foxStudioCanPromote(row);
  if(!foxStudioReleaseRows().some(due)){foxStudioCalendarRefresh();foxStudioScheduleReleases();return;}
  if(fxCommitBusy||foxStudioChapterBusy||foxStudioArtBusy||route()==='admin'&&foxStudioHasUnsaved()){
    foxStudioScheduleReleases(1000);return;
  }
  const committed=[],cleared=[];
  let ok=false;
  foxStudioReleaseInFlight=true;
  try{
    ok=await commitV4(()=>{
      for(const row of foxStudioReleaseRows().sort((a,b)=>a.at-b.at)){
        if(!due(row))continue;
        const {queue,section,record,at}=row;
        const rowForPublic={...record,status:'published',draft:false,publishedAt:at,date:foxClubDate(at)};
        // Imported scheduled art can never substitute its protected original for the public poster.
        if(section==='arts')rowForPublic.image=record.preview||record.original;
        if(section==='chapters'&&record.access!=='free'&&
           foxStudioCoverUsesClosedPage(record.image,record.pages,record.previewPages)){
          rowForPublic.image=A.comic;
          rowForPublic.coverPublic=false;
          delete rowForPublic.studioCoverName;
        }
        S[section].unshift(rowForPublic);
        S[queue]=S[queue].filter(c=>c.id!==record.id);
        const text=section==='chapters'?'Глава вышла по расписанию':'Арт вышел по расписанию';
        foxStudioAuditAdd(text,record.id,record.title);
        committed.push({id:record.id,section,text});
      }
    });
    if(ok&&committed.length){
      for(const entry of committed){
        if(entry.section==='chapters'&&foxStudioChapter.id===entry.id){
          foxStudioChapterReset('');cleared.push(['#fox-studio-chapter-form [data-studio-chapter-status]','#fox-studio-chapter-heading',entry.text]);
        }
        if(entry.section==='arts'&&foxStudioArtEditing===entry.id){
          foxStudioArtEditing='';cleared.push(['#fox-studio-art-form [data-art-status]','#fox-studio-art-title',entry.text]);
        }
      }
      foxBadge();
      const unobstructed=!IV&&!MR&&document.getElementById('modal')?.hidden;
      if(unobstructed&&route()!=='admin')render(false);
      if(unobstructed&&route()==='admin'&&foxStudioTab==='Календарь')foxStudioCalendarRefresh();
      if(unobstructed&&route()==='admin'&&!foxStudioHasUnsaved()&&cleared.some(([status])=>document.querySelector(status))){
        render(false);
        for(const [selector,heading,text] of cleared){
          const status=document.querySelector(selector);
          if(status){status.textContent=text+'.';document.querySelector(heading)?.focus({preventScroll:true});}
        }
      }
    }
  }finally{foxStudioReleaseInFlight=false;foxStudioScheduleReleases(ok?0:15000);}
}
const foxStudioReleaseRender=render;
render=function(...args){
  const result=foxStudioReleaseRender(...args);
  foxStudioScheduleReleases();
  return result;
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)foxStudioScheduleReleases();});

/* Owner/editor-only, read-only view of references, not an unrestricted file browser.
 * No embedding of media in the list. A protected use always wins over a preview use. */
const foxStudioMediaStates={all:'Все статусы',public:'Опубликовано',draft:'Черновики',planned:'Запланировано',archive:'В архиве'};
const foxStudioMediaKinds={all:'Все источники',arts:'Арты',chapters:'Главы',posts:'Посты'};
const foxStudioMediaLabels={public:'Опубликовано',draft:'Черновик',planned:'Запланировано',archive:'В архиве'};
let foxStudioMediaFilters={query:'',state:'all',kind:'all'},foxStudioMediaLimit=40,foxStudioMediaVisible=[];










/* A draft lives in a Reader session, never in the catalogue nor the reader's saved data. */
const foxStudioReaderLiveChapter=mrChapter,foxStudioReaderLiveClose=mrClose;
mrChapter=function(){return MR?.foxStudioPreview?.chapter||foxStudioReaderLiveChapter();};
function foxStudioOpenReaderPreview(mode){
  if(!foxStudioChapterAllowed()||!foxStudioChapterPreview||MR||IV||!['guest','editor'].includes(mode))return;
  const source=foxStudioChapterPreview, total=source.pages.length;
  const n=mode==='guest'&&source.access!=='free'?source.previewPages:total;
  // No restricted images are even carried into the guest reader.
  const chapter={...source,id:'studio-preview-'+uid(),status:'published',draft:false,access:'free',club:false,price:0,releaseAt:'',
    pages:source.pages.slice(0,n),pageIds:source.pageIds.slice(0,n),pageSizes:source.pageSizes.slice(0,n),
    image:source.studioCoverName&&source.coverPublic?source.image:n?source.pages[0]:A.comic};
  closeModal();
  const focus=document.querySelector('#fox-studio-chapter-form [value=preview]')||document.activeElement;
  const surfaces=[...document.body.children].filter(element=>element!==mr&&(['HEADER','MAIN','FOOTER'].includes(element.tagName)||element.id==='v4Mobile'));
  MR={id:chapter.id,index:0,origin:route(),scroll:scrollY,focus,overflow:document.body.style.overflow,
    clean:false,zoom:1,x:0,y:0,dir:1,back:false,foxContext:'studio-preview',
    foxStudioPreview:{chapter,total,mode,originalPrefs:mrPrefs,surfaces:surfaces.map(node=>[node,node.inert])}};
  mrPrefs={...mrPrefs,direction:source.direction==='rtl'?'rtl':'ltr'};
  try{history.pushState({...history.state,foxReader:true},'',location.href);MR.back=true;}catch{}
  mr.hidden=false;
  document.documentElement.classList.add('fox-viewing');
  for(const node of surfaces)node.inert=true;
  mrRender();
  mr.querySelector('[data-mr-close]')?.focus({preventScroll:true});
}
mrClose=function(back=true){
  if(!foxReaderInStudio())return foxStudioReaderLiveClose(back);
  const old=MR,preview=old.foxStudioPreview;
  MR=null;mrPrefs=preview.originalPrefs;
  clearTimeout(mrTimer);clearTimeout(foxReaderFlushTimer);clearTimeout(mrHideTimer);
  if(document.fullscreenElement===mr)document.exitFullscreen?.().catch(()=>{});
  mr.hidden=true;mr.innerHTML='';
  document.documentElement.classList.remove('fox-viewing');
  document.body.style.overflow=old.overflow;
  for(const [node,inert] of preview.surfaces)if(node.isConnected)node.inert=inert;
  if(route()===old.origin){window.scrollTo(0,old.scroll);old.focus?.isConnected&&old.focus.focus({preventScroll:true});}
  if(back&&old.back&&history.state?.foxReader)history.back();
  foxAfterRightsOverlay();
};
