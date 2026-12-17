/* Adapt the existing renderers. No account, payment or content state lives here. */
(() => {
  'use strict';
  const root = document.documentElement;
  const app = document.getElementById('app');
  const nav = document.getElementById('navlinks');
  const brand = document.querySelector('body > header .foxie-brand-link');
  // Preserve the template's #news bookmarks while keeping the server's #home contract.
  function normalizeNews() {
    if (location.hash === '#news' && !location.search) {
      history.replaceState(history.state, '', '#home');
    }
  }
  normalizeNews();
  window.addEventListener('hashchange', normalizeNews, true);
  let active = false;
  let onWorld = false;

  function stage(surface, video, togglePlay) {
    const panel = document.createElement('div');
    panel.className = 'worldCopy';
    panel.innerHTML = `<h1>Мир <span>FOXIE</span></h1>
      <p>Восемь лисичек, их истории и иллюстрации.</p>
      <div class="worldLinks">
        <a href="#home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h15a1 1 0 0 1 1 1v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9h3m0-5v13m4-9h8m-8 4h8m-8 4h4"/></svg>Новости</a>
        <a href="#club"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 16L2 6l5.6 4L12 3l4.4 7 7-4-1.5 10zM5 20h14"/></svg>Foxy Club</a>
      </div>
      <a href="#characters">Все героини　→</a>`;
    const controls = document.createElement('div');
    controls.className = 'movieTools';
    const sound = document.createElement('button');
    const play = document.createElement('button');
    const icon = (button, label, path) => {
      button.type = 'button';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    };
    function update() {
      icon(sound, video.muted ? 'Включить звук' : 'Выключить звук',
        'M3 9h4l5-4v14l-5-4H3z' + (video.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 9q3 3 0 6M19 6q6 6 0 12'));
      icon(play, video.paused ? 'Воспроизвести' : 'Пауза',
        video.paused ? 'M6 4l13 8-13 8z' : 'M8 5v14M16 5v14');
    }
    sound.onclick = () => { video.muted = !video.muted; };
    play.onclick = togglePlay;
    for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, update);
    video.addEventListener('error', () => { controls.hidden = true; });
    update();
    controls.append(sound, play);
    surface.append(panel, controls);
  }

  function decorate() {
    if (!active) return;
    const home = nav.querySelector('[href="#home"]');
    const club = nav.querySelector('[href="#club"]');
    if (home && home.textContent !== 'Новости') home.textContent = 'Новости';
    if (club && club.textContent !== 'Foxy Club') club.textContent = 'Foxy Club';
    if (onWorld) {
      brand.setAttribute('aria-current', 'page');
      home?.removeAttribute('aria-current');
    } else {
      brand.removeAttribute('aria-current');
      if (location.hash === '#home') home?.setAttribute('aria-current', 'page');
    }
    // The commercial profile renderer is restricted to the live origin.
    const profile = app.querySelector('.fx5-profile');
    if (profile && location.origin !== 'https://miafan.ru' && !profile.querySelector('.foxie-profile-gate')) {
      const guest = document.createElement('section');
      guest.className = 'foxie-profile-gate';
      guest.innerHTML = '<h1>Личный кабинет</h1><p>В предварительном просмотре вход доступен на основном сайте.</p><a href="https://miafan.ru/#profile" class="btn">Открыть профиль на miafan.ru</a>';
      profile.prepend(guest);
    }
    if (location.hash !== '#home') return;
    // Keep the original feed slot and its event handlers for server refreshes.
    const news = app.querySelector('.fx44-home .feed-grid,.bd-home [data-bd-section="feed"] .bd-feed')?.closest('section');
    if (!news) return;
    news.classList.add('worldNews');
    const heading = news.querySelector('h2');
    if (heading && heading.textContent !== 'Новости') heading.textContent = 'Новости';
    const link = news.querySelector('.section-heading button');
    if (link && link.textContent !== 'Вся лента →') link.textContent = 'Вся лента →';
    if (news.previousElementSibling) news.parentElement.prepend(news);
  }
  function sync(enabled, world) {
    active = enabled;
    onWorld = world;
    root.toggleAttribute('data-foxie-2026', active);
    if (!enabled) {
      brand.removeAttribute('aria-current');
      return;
    }
    decorate();
  }
  // Both desktop and mobile replace navigation and content on route changes.
  const observer = new MutationObserver(decorate);
  observer.observe(nav, {childList:true});
  observer.observe(app, {childList:true});
  window.FoxieDesign = Object.freeze({stage, sync});
})();
