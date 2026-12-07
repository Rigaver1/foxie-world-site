(() => {
  'use strict';
  if (location.origin !== 'https://miafan.ru') return;

  const root = document.getElementById('app');
  const account = () => window.foxieAccount;
  const studio = () => window.foxieStudioPublic;
  const available = () => location.hash === '#admin' && account()?.isAdmin() && studio()?.mediaLibraryActive();
  const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  const states = {
    draft: 'В черновике',
    published: 'В опубликованном арте',
    archived: 'В архиве',
    revision: 'В истории публикации',
    unused: 'Без активной привязки',
  };

  const dialog = document.createElement('dialog');
  dialog.id = 'foxie-studio-media';
  dialog.className = 'foxie-publisher';
  dialog.setAttribute('aria-labelledby', 'foxie-media-title');
  dialog.innerHTML = `
    <div class="foxie-publisher-heading">
      <h2 id="foxie-media-title">Медиатека</h2>
      <button class="btn outline" type="button" aria-label="Закрыть медиатеку">×</button>
    </div>
    <div class="foxie-publisher-body">
      <form>
        <label>Название арта<input name="title" type="search" maxlength="60"></label>
        <button class="btn" type="submit">Найти</button>
      </form>
      <p role="status" aria-live="polite"></p>
      <ul class="foxie-media-grid" aria-label="Загруженные арты"></ul>
    </div>
    <div class="foxie-publisher-actions">
      <button class="btn outline" type="button" data-more hidden>Показать ещё</button>
    </div>`;
  document.body.append(dialog);

  const close = dialog.querySelector('[aria-label="Закрыть медиатеку"]');
  const form = dialog.querySelector('form');
  const search = form.elements.title;
  const status = dialog.querySelector('[role=status]');
  const list = dialog.querySelector('ul');
  const more = dialog.querySelector('[data-more]');
  let opener, cursor, query = '', busy = false, generation = 0;
  const shown = new Set();

  function tile(row) {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    const state = document.createElement('p');
    const dimensions = document.createElement('p');
    const preview = document.createElement('p');
    const button = document.createElement('button');
    title.textContent = row.title;
    state.textContent = states[row.state];
    dimensions.textContent = `${row.width} × ${row.height} px · ${row.mime.split('/')[1].toUpperCase()} · ${Math.ceil(row.bytes / 1024)} КиБ`;
    preview.textContent = `Превью ${row.previewWidth} × ${row.previewHeight} px`;
    button.type = 'button';
    button.className = 'btn outline';
    button.textContent = 'Открыть связанный арт';
    button.addEventListener('click', () => {
      if (!available() || !opener?.isConnected) return;
      dialog.close();
      studio().openLibraryDraft(opener, row.draftId);
    });
    item.append(title, state, dimensions, preview, button);
    return item;
  }

  async function load(append) {
    if (busy || !available()) return;
    if (!append) {
      query = search.value.trim();
      cursor = null;
      list.replaceChildren();
      shown.clear();
    }
    const ticket = generation;
    busy = true;
    form.querySelector('button').disabled = true;
    more.disabled = true;
    status.textContent = 'Загружаю каталог…';
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (cursor) params.set('after', cursor);
    try {
      const result = await account().studioRequest('/api/v1/studio/media' + (params.size ? '?' + params : ''));
      if (!result.ok) throw Error('Media list unavailable');
      const data = await result.json();
      if (ticket !== generation || !dialog.open || !available()) return;
      if (!Array.isArray(data?.items) || !(data.nextCursor === null || id.test(data.nextCursor))) throw Error('Invalid catalog');
      for (const row of data.items) {
        if (!id.test(row?.id) || !id.test(row.draftId) || typeof row.title !== 'string' ||
            !Object.hasOwn(states, row.state) || !/^image\/(png|jpeg|webp)$/.test(row.mime) ||
            ![row.width, row.height, row.bytes, row.previewWidth, row.previewHeight].every(Number.isSafeInteger) ||
            shown.has(row.id)) continue;
        shown.add(row.id);
        list.append(tile(row));
      }
      cursor = data.nextCursor;
      more.hidden = !cursor;
      status.textContent = shown.size ? '' : query ? 'По этому названию ничего не найдено.' : 'Загруженных артов пока нет.';
    } catch {
      if (ticket === generation && dialog.open) {
        more.hidden = !cursor;
        status.textContent = 'Каталог не загрузился. Повторите запрос.';
      }
    } finally {
      if (ticket === generation) {
        busy = false;
        form.querySelector('button').disabled = false;
        more.disabled = false;
      }
    }
  }

  form.addEventListener('submit', event => { event.preventDefault(); void load(false); });
  more.addEventListener('click', () => void load(true));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    generation++;
    busy = false;
    list.replaceChildren();
    close.blur();
    if (opener?.isConnected && !document.getElementById('fsap-art-dialog')?.open) opener.focus();
  });

  function mount() {
    const host = root?.querySelector('#foxie-account-studio-note');
    const marker = root?.querySelector('[data-media-coming]');
    const entry = host?.querySelector('[data-studio-media-entry]');
    const active = available();
    if (marker) marker.hidden = !!active;
    if (!active) {
      entry?.remove();
      if (dialog.open) dialog.close();
      return;
    }
    if (!host || entry) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn outline';
    button.dataset.studioMediaEntry = '1';
    button.setAttribute('aria-haspopup', 'dialog');
    button.textContent = 'Медиатека';
    button.addEventListener('click', () => {
      if (!available() || dialog.open || busy) return;
      opener = button;
      form.reset();
      more.hidden = true;
      dialog.showModal();
      void load(false);
    });
    host.append(button);
  }

  if (root) new MutationObserver(mount).observe(root, {childList:true, subtree:true});
  window.addEventListener('hashchange', mount);
  window.addEventListener('foxie:studio-ready', mount);
  mount();
})();
