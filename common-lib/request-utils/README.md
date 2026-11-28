# Request utilities

Модуль `ru.auroraform:request-utils` предоставляет строковые и UUID-провайдеры заголовков, парсеры параметров и контекст
запроса. Реализация перенесена из коммита `8c127293` в пакет `ru.auroraform.common.request`.

В `crm-core` фильтр `RequestHeadersFilter` заполняет контекст входными заголовками и очищает его при выходе. В другом сервисе
вызовите `HttpHeadersContext.init(singleValueMap, multiValueMap)` перед обработкой запроса и `clear()` в `finally`.
Контекст хранит карты по ссылке. Для HTTP используйте карты с регистронезависимым сравнением ключей. Если сервис
использует `setResponseHeader`, перенесите значения из `getResponseHeaders()` в HTTP-ответ до его отправки.

```java
UUID userId = RequestParamUtil.USER_ID_HEADER.getOrThrow();
String requestId = RequestParamUtil.REQUEST_ID_STRING_HEADER.get();
Optional<Surface> surface = RequestParamUtil.getSurfaceValue();
```

## Заголовки и проверка значений

- `REQUEST_ID_HEADER` и `REQUEST_ID_STRING_HEADER` читают один `X-Request-Id` как UUID и строку соответственно.
  Технические заголовки, в том числе `X-Correlation-Id`, `X-Device-Id`, `X-Session-Id` и `X-Forwarded-For`, сохраняют
  исходные имена.
- Идентификатор пользователя читается из `X-User-Id`, профиль из `X-User-Profile`. Методы `featureInHeaders` и
  `getFeaturesInHeaders` используют список значений `X-Features`, строковый провайдер `X_USER_FEATURES_HEADER` читает
  `X-User-Features`.
- Заголовки внешнего ассистента перенесены под именами `X-Bot-Id`, `X-Chat-Id`, `X-External-Scenario-Id`,
  `X-External-Session-Id` и `X-Surface-Name`. Допустимые значения `X-Surface` перечислены в `Surface`. Список сохраняет
  общие каналы, включая `WEB`, `BACKOFFICE` и `TELEGRAM`, и исключает приложения исходного продукта.
- При отсутствии заголовка `find()` возвращает пустой `Optional`, `get()` возвращает `null`, а `getOrThrow()`
  выбрасывает `BadRequestException` с кодом `MISSING_PARAM` и именем заголовка. Вторым аргументом конструктора
  провайдера можно передать свой `CommonErrorCode`. Локальные коды по умолчанию используют имя перечисления.
- Для некорректной строки UUID провайдер сохраняет `IllegalArgumentException` из `UUID.fromString`. Явные парсеры
  `uuidFromStringOrThrow` и `surfaceFromStringOrThrow` выбрасывают `RequestValidationException` с кодом `VALIDATION`,
  вложенным кодом `PARAM_NOT_VALID` и исходным значением. Оба локальных исключения запроса в Spring MVC соответствуют
  HTTP 400.

## Перенос контекста между потоками

Для Micrometer подключите `io.micrometer:context-propagation` и зарегистрируйте `HttpHeadersMicrometerContextAccessor` в
своём `ContextRegistry`. Снимок переносит обе карты входных заголовков. Карта заголовков ответа принадлежит потоку,
который её заполняет. Ключ регистрации — `HttpHeadersMicrometerContext`.
