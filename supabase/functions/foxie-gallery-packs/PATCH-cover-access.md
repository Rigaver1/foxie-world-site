# Патч `foxie-gallery-packs`: не отдавать чёткий `/cover` закрытого кадра

**Не деплоить из этого PR автоматически.** Исходник живой функции в репозитории отсутствует. Сначала сохраните текущую версию из Supabase Dashboard → Edge Functions → `foxie-gallery-packs`.

Проект: FOXIE `msrbkztfdemgntujpygh`.  
Секреты Яндекса в FOXIE: `FOXIE_YANDEX_KEY_ID` / `FOXIE_YANDEX_KEY_SECRET` (не копировать `YC_KEY_ID` из mia).

## Зачем

Сейчас без авторизации:

- `GET /asset/{packId}/{artId}/image` закрытого кадра → `403 {"error":"access"}` — это правильно.
- `GET /asset/{packId}/{artId}/cover` того же кадра → `200 image/webp` до 1600 px — щель.

Обложка витрины может оставаться публичной **только** как размытый `cover-soft` или `teaser`, если кадр или весь пак закрыты для этого зрителя.

## Правило доступа (как уже у `/image`)

Зритель имеет право на кадр, если выполняется хотя бы одно:

1. кадр в паке с `tier = 0` / `access = free`;
2. у пользователя активная запись `studio_private.club_memberships` с `tier >=` требуемого и `starts_at <= now() < expires_at`;
3. актуальный `studio_private.vk_donut_grants` того же уровня;
4. администратор `public.foxie_studio_admins`.

`studio_private.shop_account_items` сейчас не даёт права на пак: там избранное и корзина. Не открывать `/image` по факту корзины.

Не использовать коды mia и таблицу `pack_unlocks`.

## Что изменить в обработчике `GET asset/:pack/:art/:kind`

Псевдокод для вставки в существующую функцию, рядом с уже работающей проверкой `/image`:

```ts
const entitled = await viewerMaySeeFrame(req, packId, artId); // та же функция, что для kind === "image"

if (kind === "cover" && !entitled) {
  // Не читать clear cover. Отдать уже сохранённый мягкий вариант.
  const soft = await readPackObject(packId, artId, "cover-soft")
    ?? await readPackObject(packId, artId, "teaser");
  if (!soft) return json(403, { error: "access" });
  return webp(soft, { cache: "no-store" });
}

if (kind === "image" && !entitled) {
  return json(403, { error: "access" });
}
```

`cover-soft` и `teaser` уже публичны и крошечные. Их можно оставить как есть.

Для списка и `detail` желательно, чтобы у закрытого пака `covers.*.path` указывал на `…/cover-soft` или `…/teaser`, а `clear` было `false`. Клиент этого PR уже подменяет путь на витрине, но прямой URL должен закрыть сервер.

## Проверка после ручного деплоя

```bash
# закрытый VIP-пак, гость
curl -sI "https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-gallery-packs/asset/PACK/ART/image"
# ожидается 403

curl -sI "https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-gallery-packs/asset/PACK/ART/cover"
# ожидается либо 403, либо крошечный blurred webp, не файл ~200 КБ / 1600 px

# участник нужного тарифа с Bearer
# /image по-прежнему 200
```

Не включайте в ответ подписанный URL оригинала в публичном бакете. Если позже понадобятся ссылки как в mia, подписывайте только приватный бакет, срок ≤ 1 часа, после той же проверки тарифа, без `Access-Control-Allow-Origin: *`.
