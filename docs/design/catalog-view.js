const catalogHost = document.querySelector("[data-catalog]");
catalogHost.innerHTML = `
<section class="surface" aria-label="Каталог объектов">
        <div class="filters" role="search" aria-label="Поиск по каталогу">
          <label>Поиск по объектам
            <input type="search" id="search" placeholder="Название, адрес или номер объекта" autocomplete="off">
          </label>
          <label>Публикация
            <select id="status-filter">
              <option value="all">Все статусы</option>
              <option value="published">Опубликован</option>
              <option value="review">На проверке</option>
              <option value="draft">Черновик</option>
            </select>
          </label>
        </div>
        <p class="count" id="result-count" aria-live="polite"></p>
        <div class="table-wrap" id="catalog-table">
          <table>
            <thead><tr><th scope="col">Объект</th><th scope="col">Площадь</th><th scope="col">Цена</th><th scope="col">Публикация</th></tr></thead>
            <tbody id="property-rows"></tbody>
          </table>
        </div>
        <div class="empty" id="empty" hidden>
          <h2>Объектов не найдено</h2>
          <p>Попробуйте другой адрес или покажите объекты со всеми статусами.</p>
          <button class="button" id="clear" type="button">Сбросить поиск и фильтр</button>
        </div>
      </section>
<template id="property-row">
    <tr>
      <td><a class="property-name" data-field="name"></a><span class="subline" data-field="address"></span></td>
      <td class="number compact-hide" data-field="area"></td>
      <td class="number" data-field="price"></td>
      <td><span class="status" data-field="publication"></span></td>
    </tr>
  </template>
  <dialog class="drawer" id="property-detail" aria-labelledby="detail-name">
    <header class="drawer-head">
      <span class="spec-label">2.1 Карточка объекта · <span data-field="id"></span></span>
      <button type="button" class="button" id="close-detail" autofocus>Закрыть</button>
    </header>
    <div class="drawer-body">
      <div>
        <span class="status" data-field="publication"></span>
        <h2 data-field="name" id="detail-name"></h2>
        <p class="lead" data-field="address"></p>
      </div>
      <div class="price-box">
        <p class="spec-label">Цена продажи</p>
        <p class="amount number" data-field="price"></p>
      </div>
      <section aria-labelledby="details-heading">
        <h3 id="details-heading">Характеристики</h3>
        <dl class="facts">
          <div><dt>Комнат</dt><dd data-field="rooms"></dd></div>
          <div><dt>Площадь</dt><dd data-field="area"></dd></div>
          <div><dt>Этаж</dt><dd data-field="floor"></dd></div>
          <div><dt>Ответственный</dt><dd data-field="agent"></dd></div>
        </dl>
      </section>
      <nav class="button-row" aria-label="Работа с объектом" id="property-actions" hidden><a class="button" href="2.3-object-edit.html">Редактировать</a><a class="button" href="2.4-media.html">Медиа</a><a class="button" href="2.5-listings.html">Объявления</a><a class="button" href="2.7-price-history.html">История цены</a></nav>
    </div>
  </dialog>
`;
