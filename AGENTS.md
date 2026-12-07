# Repository Guidelines

- Для работы с бэкендом читай [правила бэкенда](docs/backend-guidelines.md).
- Для работы с фронтендом читай [frontend/AGENTS.md](frontend/AGENTS.md).
- Для макетов в `docs/design/` используй [TypeUI Minimal](docs/design/skills/minimal/SKILL.md) как руководство по иерархии, отступам и состояниям компонентов. Палитру и шрифты Aurora Form бери из [дизайн-кода](docs/design/index.html) и [токенов](docs/design/tokens.css).
- Для ревью макетов используй проектный навык [$design-taste-frontend](docs/design/skills/taste-skill/SKILL.md) из [Taste Skill 2.5.1](https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0). На витрине проверяй предметные фотографии, первый экран и путь до заявки. В CRM и Backoffice оценивай читаемость данных, навигацию, обратную связь и доступность в рабочих сценариях.
- Каждому новому макету нужны [общие правила PWA](docs/design/index.html#pwa), регистрация в каталоге и те же подключения в `head`, что у соседней страницы. После изменения макетов или ресурсов запусти `python3 docs/design/generate-precache.py`, затем `python3 docs/design/check-pwa.py` и `python3 docs/design/generate-precache.py --check`.
- Для работы с тестированием читай [test/AGENTS.md](test/AGENTS.md).
