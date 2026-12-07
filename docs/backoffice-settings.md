# Настройки Backoffice

Администратор платформы управляет настройками в PostgreSQL. Для доступа к Backoffice передавай
`Authorization: Bearer <access_token>`.

1. В админ-консоли Keycloak выбери realm `aurora`, создай пользователя и задай ему пароль. На вкладке **Role mapping**
   назначь клиентскую роль `PLATFORM_ADMIN` клиента `aurora-backoffice`.
2. Для локального входа используй OIDC-клиент `aurora-backoffice-web`, Authorization Code с PKCE S256 и callback
   `http://localhost:3000/auth/callback`. Локальный issuer — `http://localhost:8180/realms/aurora`. Параметры сервера
   опубликованы в [OIDC discovery](http://localhost:8180/realms/aurora/.well-known/openid-configuration).
3. Бэкенд получает и кеширует публичные ключи realm через JWKS. При каждом запросе он локально проверяет подпись, `iss`,
   срок действия и наличие `aurora-backoffice` в `aud`. Затем проверяет роль в
   `resource_access.aurora-backoffice.roles`. Отсутствующий или невалидный токен даёт HTTP 401. Валидный access token
   без нужной роли даёт HTTP 403.

Учётная запись первого администратора в realm `master` служит для управления Keycloak. Доступ к API Aurora выдаётся
отдельно в realm `aurora`.

Настройки перечислены в `SettingsType`. Первоначальное значение `CORE` — `{"pageSize":20}`, версия 1. Поле `pageSize`
задаёт размер страницы по умолчанию и принимает целые числа от 1.

| Метод и путь                                              | Результат                                                 |
|-----------------------------------------------------------|-----------------------------------------------------------|
| `GET /api/v0/back-office/settings`                        | Список активных настроек с метаданными                    |
| `GET /api/v0/back-office/settings/CORE`                   | Текущее значение, версия и заголовок `ETag`               |
| `GET /api/v0/back-office/settings/CORE/schema`            | JSON Schema. По умолчанию используется Draft 2020-12      |
| `PUT /api/v1/back-office/settings/CORE`                   | Обновление по телу `{"pageSize":30}`                      |
| `POST /api/v0/back-office/settings/CORE/revert?version=2` | Восстановление значения версии 2 с созданием новой версии |

При обновлении передай в `If-Match` значение `ETag` последнего чтения. Отсутствующий заголовок для существующей
настройки даёт 400, устаревшая версия — 409. Перед сохранением сервер проверяет структуру и значения полей. Запись
значения и снимка версии выполняется в одной транзакции.

Восстановление без параметра `version` берёт предпоследнюю версию. Восстановить можно версию начиная со второй. Если
снимка нет, сервер возвращает 404. При включённом аудите изменения и восстановления записываются в `audit_event`.
