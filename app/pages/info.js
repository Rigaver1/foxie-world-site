function foxInfoPage(id) {
  if(foxPublicServerOnly&&Object.hasOwn(foxInfoPages,id)){
    const copy={
      about:'FOXIE Studio × Midnight создаёт мир восьми героинь. Это '+foxListMap(h=>h[0]).join(', ')+'. В новостях собраны свежие публикации, а в галерее — иллюстрации и коллекции.',
      support:'Форма сохраняет заметку только в этом браузере. Команда FOXIE её не получит. Не указывайте пароли и платёжные данные.',
      rules:'Открытые материалы доступны гостям. Для просмотра закрытых работ нужен аккаунт с подходящим уровнем Foxy Club. Уровень доступа указан на карточке.',
      privacy:'Профиль, избранное и корзина аккаунта сохраняются на сервере. Настройки этого устройства и история поиска хранятся в браузере. Экспорт охватывает только локальные данные.',
      license:foxInfoPages.license[1],
      terms:'Оплата наборов в магазине пока недоступна. Подписка Foxy Club оформляется отдельно через VK Donut.'
    };
    const controls=id==='support'?'<form class="panel" onsubmit="foxSupportSend(event)"><label class="field">Личная заметка<textarea name="message" maxlength="800" required></textarea></label><button class="btn">Сохранить на устройстве</button><p role="status" data-support-status></p></form>':id==='privacy'?'<button class="btn" onclick="exportData()">Экспорт локальных данных</button>':'';
    return page(foxInfoPages[id][0],copy[id],controls+btn('Мир FOXIE','world','outline'));
  }
  const [title,desc]=foxInfoPages[id]||['Страница не найдена','Используйте меню FOXIE, чтобы открыть раздел.'];
  const form=id==='support'?'<form class="panel" onsubmit="foxSupportSend(event)"><label class="field">Сообщение<textarea name="message" maxlength="800" required></textarea></label><button class="btn">Сохранить обращение</button><p role="status" data-support-status></p></form>':id==='privacy'?'<button class="btn" onclick="exportData()">Экспорт копии</button>':'';
  return page(title,desc,form+btn('На главную','home','outline'));
}
;
