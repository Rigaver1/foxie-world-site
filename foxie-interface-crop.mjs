const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const round = n => Number(n.toFixed(8));
const preset = (width, height, shape, focusY = .5) => Object.freeze({ width, height, shape, focusY });

export const slots = Object.freeze({
  'characters.quiz': Object.freeze({label: 'Обложка теста «Какая героиня тебе ближе?»', route:'characters', desktop:preset(800,600,'rect'), mobile:preset(640,480,'rect')}),
  'home.hero': Object.freeze({label: "Главный баннер", route: 'home', desktop: preset(1440,810,'rect'), mobile: preset(720,960,'rect')}),
  'home.library': Object.freeze({label: "Библиотека · запасная иллюстрация", route: 'home', desktop: preset(680,510,'rect'), mobile: preset(640,480,'rect')}),
  'home.story': Object.freeze({label: "Истории · запасная иллюстрация", route: 'home', desktop: preset(800,600,'rect'), mobile: preset(720,480,'rect')}),
  'home.manga': Object.freeze({label: "Манга · запасная иллюстрация", route: 'home', desktop: preset(800,600,'rect'), mobile: preset(720,480,'rect')}),
  'home.collections': Object.freeze({label: "Коллекции · запасная иллюстрация", route: 'home', desktop: preset(640,480,'rect'), mobile: preset(640,480,'rect')}),
  'home.studio': Object.freeze({label: "Промо FOXIE Studio", route: 'home', desktop: preset(960,540,'rect'), mobile: preset(720,480,'rect')}),
  'feed.hero': Object.freeze({label: "Верхняя иллюстрация мобильного шаблона", route: 'feed', desktop: preset(1200,600,'rect'), mobile: preset(720,480,'rect')}),
  'feed.studio': Object.freeze({label: "Портрет автора FOXIE Studio", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'manga.hero': Object.freeze({label: "Верхний баннер", route: 'manga', desktop: preset(1440,660,'rect'), mobile: preset(720,720,'rect')}),
  'manga.collector': Object.freeze({label: "Истории, которые хочется сохранить", route: 'manga', desktop: preset(920,610,'rect'), mobile: preset(720,480,'rect')}),
  'shop.hero': Object.freeze({label: "Верхний баннер магазина", route: 'shop', desktop: preset(1440,720,'rect'), mobile: preset(720,850,'rect')}),
  'home.heroines.mia': Object.freeze({label: "Мия · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.mia': Object.freeze({label: "Мия · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.mia': Object.freeze({label: "Мия · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.mia': Object.freeze({label: "Мия · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.mia': Object.freeze({label: "Мия · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.mia': Object.freeze({label: "Мия · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.mia': Object.freeze({label: "Мия · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'gallery.filter.emi': Object.freeze({label: "Эми · портрет фильтра", route: 'gallery', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'home.heroines.emi': Object.freeze({label: "Эми · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.emi': Object.freeze({label: "Эми · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.emi': Object.freeze({label: "Эми · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.emi': Object.freeze({label: "Эми · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.emi': Object.freeze({label: "Эми · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.emi': Object.freeze({label: "Эми · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.emi': Object.freeze({label: "Эми · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'gallery.filter.akane': Object.freeze({label: "Акане · портрет фильтра", route: 'gallery', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'home.heroines.akane': Object.freeze({label: "Акане · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.akane': Object.freeze({label: "Акане · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.akane': Object.freeze({label: "Акане · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.akane': Object.freeze({label: "Акане · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.akane': Object.freeze({label: "Акане · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.akane': Object.freeze({label: "Акане · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.akane': Object.freeze({label: "Акане · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'gallery.filter.rin': Object.freeze({label: "Рин · портрет фильтра", route: 'gallery', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'home.heroines.rin': Object.freeze({label: "Рин · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.rin': Object.freeze({label: "Рин · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.rin': Object.freeze({label: "Рин · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.rin': Object.freeze({label: "Рин · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.rin': Object.freeze({label: "Рин · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.rin': Object.freeze({label: "Рин · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.rin': Object.freeze({label: "Рин · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'gallery.filter.yuna': Object.freeze({label: "Юна · портрет фильтра", route: 'gallery', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'home.heroines.yuna': Object.freeze({label: "Юна · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.yuna': Object.freeze({label: "Юна · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.yuna': Object.freeze({label: "Юна · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.yuna': Object.freeze({label: "Юна · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.yuna': Object.freeze({label: "Юна · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.yuna': Object.freeze({label: "Юна · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.yuna': Object.freeze({label: "Юна · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'gallery.filter.ayame': Object.freeze({label: "Аяме · портрет фильтра", route: 'gallery', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'home.heroines.ayame': Object.freeze({label: "Аяме · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.ayame': Object.freeze({label: "Аяме · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.ayame': Object.freeze({label: "Аяме · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.ayame': Object.freeze({label: "Аяме · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.ayame': Object.freeze({label: "Аяме · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.ayame': Object.freeze({label: "Аяме · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.ayame': Object.freeze({label: "Аяме · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'gallery.filter.alice': Object.freeze({label: "Элис · портрет фильтра", route: 'gallery', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'home.heroines.alice': Object.freeze({label: "Элис · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.alice': Object.freeze({label: "Элис · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.alice': Object.freeze({label: "Элис · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.alice': Object.freeze({label: "Элис · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.alice': Object.freeze({label: "Элис · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.alice': Object.freeze({label: "Элис · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.alice': Object.freeze({label: "Элис · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'gallery.filter.si': Object.freeze({label: "Сион · портрет фильтра", route: 'gallery', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'home.heroines.si': Object.freeze({label: "Сион · Карточка", route: 'home', desktop: preset(640,960,'rect'), mobile: preset(480,720,'rect')}),
  'characters.stage.si': Object.freeze({label: "Сион · Полный рост на сцене", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.scene.si': Object.freeze({label: "Сион · Размытый фон сцены", route: 'characters', desktop: preset(1152,768,'rect'), mobile: preset(720,960,'rect')}),
  'characters.profile.si': Object.freeze({label: "Сион · Главный портрет профиля", route: 'characters', desktop: preset(720,1080,'rect'), mobile: preset(640,960,'rect')}),
  'characters.roster.si': Object.freeze({label: "Сион · Портрет переключателя", route: 'characters', desktop: preset(360,480,'rect'), mobile: preset(240,320,'rect')}),
  'characters.compare.si': Object.freeze({label: "Сион · Миниатюра сравнения", route: 'characters', desktop: preset(384,512,'rect'), mobile: preset(288,384,'rect')}),
  'feed.author.si': Object.freeze({label: "Сион · Портрет автора", route: 'feed', desktop: preset(256,256,'circle'), mobile: preset(192,192,'circle')}),
  'characters.pick.gallery': Object.freeze({label: "Рекомендация · Галерея героинь", route: 'characters', desktop: preset(420,560,'rect'), mobile: preset(300,400,'rect')}),
  'characters.pick.manga': Object.freeze({label: "Рекомендация · Манга FOXIE", route: 'characters', desktop: preset(420,560,'rect'), mobile: preset(300,400,'rect')}),
  'characters.pick.akane': Object.freeze({label: "Рекомендация · Истории Акане", route: 'characters', desktop: preset(420,560,'rect'), mobile: preset(300,400,'rect')}),
  'characters.pick.feed': Object.freeze({label: "Рекомендация · Публикации FOXIE", route: 'characters', desktop: preset(420,560,'rect'), mobile: preset(300,400,'rect')}),
  'club.hero': Object.freeze({label: 'Верхний баннер', route: 'club', desktop: preset(1440,800,'rect',0.33), mobile: preset(720,960,'rect',0.37)}),
  'club.experience.arts': Object.freeze({label: 'Карточка · Иллюстрации', route: 'club', desktop: preset(540,720,'rect',0.5), mobile: preset(480,640,'rect',0.5)}),
  'club.experience.chapters': Object.freeze({label: 'Карточка · Манга и комиксы', route: 'club', desktop: preset(540,720,'rect',0.5), mobile: preset(480,640,'rect',0.5)}),
  'club.experience.collections': Object.freeze({label: 'Карточка · Коллекции', route: 'club', desktop: preset(540,720,'rect',0.5), mobile: preset(480,640,'rect',0.5)}),
  'club.experience.products': Object.freeze({label: 'Карточка · FOXIE Studio', route: 'club', desktop: preset(540,720,'rect',0.5), mobile: preset(480,640,'rect',0.5)}),
  'club.plan.basic': Object.freeze({label: 'Тариф · Basic', route: 'club', desktop: preset(720,540,'rect',0.5), mobile: preset(720,440,'rect',0.5)}),
  'club.plan.premium': Object.freeze({label: 'Тариф · Premium', route: 'club', desktop: preset(720,540,'rect',0.5), mobile: preset(720,440,'rect',0.5)}),
  'club.plan.vip': Object.freeze({label: 'Тариф · VIP', route: 'club', desktop: preset(720,540,'rect',0.5), mobile: preset(720,440,'rect',0.5)}),
  'club.vault': Object.freeze({label: 'VIP Studio Vault', route: 'club', desktop: preset(880,605,'rect',0.25), mobile: preset(800,450,'rect',0.5)}),
  'club.lounge': Object.freeze({label: 'Ваш мир внутри FOXIE', route: 'club', desktop: preset(800,600,'rect',0.5), mobile: preset(800,450,'rect',0.5)}),
  'club.promo': Object.freeze({label: 'Общий промоблок на других страницах', route: 'club', desktop: preset(960,540,'rect',0.5), mobile: preset(800,450,'rect',0.5)}),
  'gallery.hero': Object.freeze({
    label: 'Верхний баннер', route: 'gallery',
    desktop: preset(1600, 400, 'rect', .42),
    mobile: preset(960, 300, 'rect', .42)
  }),
  'gallery.filter.mia': Object.freeze({
    label: 'Мия · портрет фильтра', route: 'gallery',
    desktop: preset(256, 256, 'circle'), mobile: preset(192, 192, 'circle')
  })
});
const finite = (n, name) => {
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new TypeError(name);
  return n;
};
export function getPreset(slot, device) {
  if (!Object.hasOwn(slots, slot) || !['desktop', 'mobile'].includes(device)) {
    throw new RangeError('Неизвестное место или устройство');
  }
  return slots[slot][device];
}
function size(source) {
  const { width, height } = source;
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      Math.min(width, height) < 1 || Math.max(width, height) > 8192 ||
      width * height > 40_000_000) throw new RangeError('Неподдерживаемый размер изображения');
  return { width, height };
}
export function normalizeView(source, slot, device, value = {}) {
  const { width, height } = size(source);
  const target = getPreset(slot, device);
  const ratio = target.width / target.height;
  const zoom = clamp(finite(value.zoom ?? 1, 'zoom'), 1, 5);
  const cropW = Math.min(width, height * ratio) / zoom / width;
  const cropH = Math.min(height, width / ratio) / zoom / height;
  const x = clamp(finite(value.x ?? .5, 'x'), cropW / 2, 1 - cropW / 2);
  const y = clamp(finite(value.y ?? target.focusY, 'y'), cropH / 2, 1 - cropH / 2);
  return { x, y, zoom, rect: { x: round(x - cropW / 2), y: round(y - cropH / 2),
    width: round(cropW), height: round(cropH) } };
}
export function dragView(source, slot, device, view, dx, dy, frameWidth, frameHeight) {
  if (finite(frameWidth, 'frameWidth') <= 0 || finite(frameHeight, 'frameHeight') <= 0) {
    throw new RangeError('Рамка ещё не видна');
  }
  const v = normalizeView(source, slot, device, view);
  return normalizeView(source, slot, device, {
    x: v.x - finite(dx, 'dx') / frameWidth * v.rect.width,
    y: v.y - finite(dy, 'dy') / frameHeight * v.rect.height, zoom: v.zoom
  });
}
export function zoomView(source, slot, device, view, zoom, anchorX = .5, anchorY = .5) {
  const v = normalizeView(source, slot, device, view);
  const next = normalizeView(source, slot, device, {...v, zoom});
  return normalizeView(source, slot, device, {
    x: v.x + (clamp(finite(anchorX, 'anchorX'), 0, 1) - .5) * (v.rect.width - next.rect.width),
    y: v.y + (clamp(finite(anchorY, 'anchorY'), 0, 1) - .5) * (v.rect.height - next.rect.height),
    zoom: next.zoom
  });
}
export function pixelRect(source, rect) {
  const { width, height } = size(source);
  const out = { x: width * rect.x, y: height * rect.y,
    width: width * rect.width, height: height * rect.height };
  if (Object.values(out).some(n => !Number.isFinite(n)) || out.width <= 0 || out.height <= 0 ||
      out.x < 0 || out.y < 0 || out.x + out.width > width + .0002 ||
      out.y + out.height > height + .0002) throw new RangeError('Некорректный кадр');
  return out;
}
