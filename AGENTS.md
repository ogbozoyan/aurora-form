# Repository Guidelines

- Для работы с бэкендом читай [правила бэкенда](docs/backend-guidelines.md).
- Для работы с фронтендом читай [frontend/AGENTS.md](frontend/AGENTS.md).
- Для макетов в `docs/design/` используй [TypeUI Minimal](.agents/skills/minimal/SKILL.md) как руководство по иерархии, отступам и состояниям компонентов. Палитру и шрифты Aurora Form бери из [дизайн-кода](docs/design/index.html) и [токенов](docs/design/tokens.css).
- Для ревью макетов используй проектный навык [$design-taste-frontend](.agents/skills/design-taste-frontend/SKILL.md) из [Taste Skill 2.5.1](https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0). На витрине проверяй предметные фотографии, первый экран и путь до заявки. В CRM и Backoffice оценивай читаемость данных, навигацию, обратную связь и доступность в рабочих сценариях.
- В `docs/design/crm/`, `platform/` и `site/` размещай только HTML-страницы. Нумерация в каждом продукте начинается с `01`. В папке `01-…` основной экран имеет префикс `01-`, его сценарии — `01.01-`, `01.02-` и далее. Общий дизайн-код и стили лежат в корне `docs/design/`, изображения и иконки — в `docs/design/assets/`.
- Храни подписи интерфейса, ошибки, подсказки и доступные названия в [русском](docs/design/ru.js) и [английском](docs/design/en.js) словарях под одинаковыми ключами. В HTML используй `data-i18n` и `data-i18n-*`, в сценариях — `i18n.t()`. Пользовательский ввод сохраняй в исходном виде.
- Каждому новому макету нужны [общие правила PWA](docs/design/index.html#pwa), регистрация в [каталоге маршрутов](docs/design/routes.js) и те же подключения в `head`, что у соседней страницы. Служебные скрипты PWA находятся в `scripts/`. После изменения макетов или ресурсов запусти `python3 scripts/generate-precache.py`, затем `python3 scripts/check-pwa.py` и `python3 scripts/generate-precache.py --check`.
- Для работы с тестированием читай [test/AGENTS.md](test/AGENTS.md).
