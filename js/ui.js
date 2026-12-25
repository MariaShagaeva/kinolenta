// Модуль отрисовки интерфейса (карточки, состояния, быстрое модальное окно, полная страница фильма, страница личного кабинета и модалка авторизации)

// Вспомогательная функция создания типографической карточки-заглушки, если обложка фильма отсутствует или не загрузилась
function createPosterFallback(item) {
  // Создаём корневой div-контейнер заглушки постера
  const fallback = document.createElement('div');
  // Присваиваем CSS-класс со стилизованным радиальным градиентом и центрированием текста
  fallback.className = 'movie-card__poster-placeholder';

  // Создаём элемент <span> для названия произведения внутри заглушки
  const titleSpan = document.createElement('span');
  // Назначаем класс крупного жирного шрифта названия
  titleSpan.className = 'poster-fallback__title';
  // Безопасно вставляем название через textContent (защита от XSS)
  titleSpan.textContent = item.title;

  // Создаём элемент <span> для года выпуска и основного жанра
  const yearSpan = document.createElement('span');
  // Назначаем класс акцентной подписи года
  yearSpan.className = 'poster-fallback__year';
  // Безопасно записываем год выпуска и первый жанр из массива (или «Кино» по умолчанию)
  yearSpan.textContent = `${item.year} • ${item.genres[0] || 'Кино'}`;

  // Вкладываем название внутрь контейнера заглушки
  fallback.appendChild(titleSpan);
  // Вкладываем подпись с годом и жанром под названием
  fallback.appendChild(yearSpan);
  // Возвращаем готовый DOM-элемент заглушки для вставки в карточку
  return fallback;
}

// Экспортируемая функция обновления имени пользователя и счётчика «Избранного» в шапке сайта
export function updateHeaderUserUI(currentUser, favCount) {
  // Находим элемент отображения имени профиля (или надписи «Войти») в правом углу шапки
  const nameEl = document.getElementById('userHeaderName');
  // Находим круглый бейдж-счётчик элементов рядом с вкладкой «Избранное»
  const badgeEl = document.getElementById('favCountBadge');
  // Если элемент имени найден — выводим имя авторизованного пользователя или «Войти» для гостя
  if (nameEl) {
    nameEl.textContent = currentUser ? currentUser.name : 'Войти';
  }
  // Если бейдж найден — обновляем цифру количества избранных произведений (0 по умолчанию)
  if (badgeEl) {
    badgeEl.textContent = String(favCount || 0);
  }
}

// Экспортируемая функция отрисовки адаптивной сетки карточек каталога (безопасное создание через DOM API без innerHTML)
export function renderCatalogGrid(gridEl, items, favoritesIds, { onCardClick, onFavClick }) {
  // Очищаем контейнер сетки перед отрисовкой нового списка карточек
  gridEl.innerHTML = '';

  // Перебираем каждый объект произведения в отфильтрованном массиве
  items.forEach((item) => {
    // Проверяем, добавлено ли данное произведение в список «Избранное» текущего пользователя
    const isFav = favoritesIds.includes(item.id);

    // Создаём семантический тег <article> для отдельной карточки произведения
    const card = document.createElement('article');
    // Назначаем основной CSS-класс карточки
    card.className = 'movie-card';
    // Сохраняем уникальный ID произведения в data-атрибут для удобства отладки и делегирования
    card.dataset.id = item.id;

    // Создаём обёртку для постера с соотношением сторон 2:3
    const posterWrap = document.createElement('div');
    posterWrap.className = 'movie-card__poster-wrap';

    // Создаём цветную плашку с рейтингом в левом верхнем углу постера
    const ratingBadge = document.createElement('span');
    ratingBadge.className = 'movie-card__rating';
    // Безопасно записываем рейтинг через textContent
    ratingBadge.textContent = `★ ${item.rating}`;

    // Создаём круглую кнопку сердечка «В избранное» в правом верхнем углу постера
    const favBtn = document.createElement('button');
    // Добавляем модификатор .is-fav, если карточка уже находится в избранном
    favBtn.className = `movie-card__fav ${isFav ? 'is-fav' : ''}`;
    // Задаём всплывающую подсказку при наведении курсора
    favBtn.title = isFav ? 'Убрать из избранного' : 'Добавить в избранное';
    // Отображаем закрашенное сердечко ♥ или контурное ♡
    favBtn.textContent = isFav ? '♥' : '♡';
    // Вешаем обработчик клика по сердечку
    favBtn.addEventListener('click', (e) => {
      // Останавливаем всплытие события (stopPropagation), чтобы клик по сердечку не открыл модальное окно карточки
      e.stopPropagation();
      // Вызываем переданный из main.js колбэк переключения избранного
      onFavClick(item.id);
    });

    // Добавляем плашку рейтинга и кнопку сердечка поверх контейнера постера
    posterWrap.appendChild(ratingBadge);
    posterWrap.appendChild(favBtn);

    // Если у карточки есть ссылка на обложку — создаём тег <img>
    if (item.poster) {
      const img = document.createElement('img');
      img.className = 'movie-card__poster';
      img.src = item.poster;
      img.alt = item.title;
      // Включаем нативную ленивую загрузку (lazy loading) для ускорения рендеринга длинных списков
      img.loading = 'lazy';
      // Если внешняя картинка не загрузилась (ошибка 404 или блокировка сети), удаляем битый <img> и ставим заглушку
      img.onerror = () => {
        img.remove();
        posterWrap.appendChild(createPosterFallback(item));
      };
      posterWrap.appendChild(img);
    } else {
      // Если ссылки на обложку изначально нет — сразу подставляем типографическую заглушку
      posterWrap.appendChild(createPosterFallback(item));
    }

    // Создаём нижний текстовый блок карточки с названием и метаданными
    const info = document.createElement('div');
    info.className = 'movie-card__info';

    // Создаём заголовок карточки <h3> (в CSS обрезается троеточием в одну строку)
    const titleEl = document.createElement('h3');
    titleEl.className = 'movie-card__title';
    titleEl.textContent = item.title;

    // Создаём подпись с годом выпуска и первыми двумя жанрами
    const metaEl = document.createElement('p');
    metaEl.className = 'movie-card__meta';
    metaEl.textContent = `${item.year} • ${item.genres.slice(0, 2).join(', ')}`;

    // Собираем текстовый блок карточки
    info.appendChild(titleEl);
    info.appendChild(metaEl);

    // Собираем карточку целиком (обложка + текстовая часть)
    card.appendChild(posterWrap);
    card.appendChild(info);

    // При клике по самой карточке открываем модальное окно быстрого просмотра
    card.addEventListener('click', () => onCardClick(item));
    // Добавляем готовую карточку в сетку каталога
    gridEl.appendChild(card);
  });
}

// Модальное окно быстрого просмотра при клике на карточку
export function renderQuickModal(container, item, isFav, { onToggleFav, onOpenFull }) {
  // Очищаем содержимое модального окна от предыдущей открытой карточки
  container.innerHTML = '';

  // Создаём левую колонку модального окна под постер произведения
  const posterCol = document.createElement('div');
  posterCol.className = 'quick-view__poster';
  // Если есть ссылка на обложку — создаём изображение с резервным обработчиком onerror
  if (item.poster) {
    const img = document.createElement('img');
    img.src = item.poster;
    img.alt = item.title;
    // При ошибке загрузки обложки заменяем её на типографическую карточку-заглушку
    img.onerror = () => {
      img.remove();
      posterCol.appendChild(createPosterFallback(item));
    };
    posterCol.appendChild(img);
  } else {
    posterCol.appendChild(createPosterFallback(item));
  }

  // Создаём правую колонку модального окна с названием, метаданными, кратким описанием и кнопками
  const bodyCol = document.createElement('div');
  bodyCol.className = 'quick-view__body';

  // Крупный заголовок произведения
  const title = document.createElement('h2');
  title.className = 'quick-view__title';
  title.textContent = item.title;

  // Строка метаданных: год выпуска, страна, все жанры и рейтинг
  const sub = document.createElement('p');
  sub.className = 'quick-view__meta';
  sub.textContent = `${item.year} • ${item.country} • ${item.genres.join(', ')} • ★ ${item.rating}`;

  // Краткое описание сюжета (синопсис)
  const desc = document.createElement('p');
  desc.className = 'quick-view__desc';
  desc.textContent = item.shortDesc;

  // Контейнер для кнопок действий внизу модального окна
  const actions = document.createElement('div');
  actions.className = 'quick-view__actions';

  // Главная акцентная кнопка «Перейти →» для перехода на полноценную страницу фильма/сериала
  const goFullBtn = document.createElement('button');
  goFullBtn.className = 'btn btn--primary';
  goFullBtn.textContent = 'Перейти →';
  goFullBtn.addEventListener('click', onOpenFull);

  // Кнопка добавления или удаления произведения из списка «Избранное»
  const favBtn = document.createElement('button');
  favBtn.className = 'btn';
  favBtn.textContent = isFav ? '♥ В избранном' : '♡ В избранное';
  favBtn.addEventListener('click', onToggleFav);

  // Добавляем обе кнопки в блок действий
  actions.appendChild(goFullBtn);
  actions.appendChild(favBtn);

  // Собираем правую колонку модального окна
  bodyCol.appendChild(title);
  bodyCol.appendChild(sub);
  bodyCol.appendChild(desc);
  bodyCol.appendChild(actions);

  // Вставляем левую и правую колонки в контейнер быстрого просмотра
  container.appendChild(posterCol);
  container.appendChild(bodyCol);
}

// Полноценная страница фильма (во весь экран вместо каталога) + лента актёров с фото и ролями
export function renderFilmPage(container, item, isFav, currentUser, reviews, { onToggleFav, onOpenAuth, onSubmitReview }) {
    // Полностью очищает содержимое контейнера страницы перед отрисовкой нового произведения
  container.innerHTML = '';

  // Создаёт главную карточку-подложку страницы произведения
  const pageCard = document.createElement('article');
  // Назначает CSS-класс с закруглёнными углами, рамкой и тенью карточки
  pageCard.className = 'film-page__card';

  // Создаёт верхнюю шапку страницы (двухколоночная сетка: постер слева, характеристики справа)
  const headerBlock = document.createElement('div');
  headerBlock.className = 'full-view__header';

  // Создаёт левую колонку для крупного постера произведения
  const posterBox = document.createElement('div');
  posterBox.className = 'full-view__poster';
  // Проверяет, задана ли ссылка на изображение обложки
  if (item.poster) {
    // Создаёт HTML-элемент изображения <img>
    const img = document.createElement('img');
    // Подставляет URL обложки
    img.src = item.poster;
    // Задаёт альтернативный текст (название произведения) для доступности
    img.alt = item.title;
    // Вешает обработчик ошибки загрузки: если картинка недоступна, удаляет <img> и ставит заглушку
    img.onerror = () => {
      img.remove();
      posterBox.appendChild(createPosterFallback(item));
    };
    // Вставляет изображение постера внутрь левой колонки
    posterBox.appendChild(img);
  } else {
    // Если ссылки на постер изначально нет — сразу вставляет типографическую карточку-заглушку
    posterBox.appendChild(createPosterFallback(item));
  }

    // Создаёт правую колонку шапки страницы произведения для заголовка, характеристик и кнопки
  const infoBox = document.createElement('div');
  infoBox.className = 'full-view__info';

  // Создаёт главный заголовок страницы <h1> с русским названием произведения
  const title = document.createElement('h1');
  title.className = 'full-view__title';
  // Безопасно записывает название через textContent (защита от XSS)
  title.textContent = item.title;

  // Создаёт подзаголовок с оригинальным (иностранным) названием
  const orig = document.createElement('p');
  orig.className = 'full-view__orig';
  // Выводит оригинальное название только в том случае, если оно есть и отличается от русского
  orig.textContent = item.originalTitle && item.originalTitle !== item.title ? item.originalTitle : '';

  // Создаёт неупорядоченный список <ul> для вывода технических характеристик произведения
  const specs = document.createElement('ul');
  specs.className = 'full-view__specs';
  // Формирует двумерный массив пар [название параметра, значение] для удобного обхода в цикле
  const specRows = [
    ['Рейтинг', `★ ${item.rating}`],
    ['Год выхода', String(item.year)],
    ['Страна', item.country],
    ['Жанры', item.genres.join(', ')],
    ['Длительность', item.duration],
    ['Режиссёр / Студия', item.director]
  ];
  // Проходит по каждой паре характеристик и формирует строку списка <li><strong>Параметр: </strong>Значение</li>
  specRows.forEach(([label, val]) => {
    // Создаёт пункт списка <li>
    const li = document.createElement('li');
    // Создаёт полужирную метку названия характеристики <strong>
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    // Вкладывает полужирную метку в пункт списка
    li.appendChild(strong);
    // Вставляет значение характеристики безопасным текстовым узлом (createTextNode исключает выполнение HTML)
    li.appendChild(document.createTextNode(val));
    // Добавляет готовую строку характеристики в общий список specs
    specs.appendChild(li);
  });

    // Создаёт кнопку добавления или удаления произведения из списка «Избранное»
  const favBtn = document.createElement('button');
  // Применяет стили главной акцентной кнопки интерфейса
  favBtn.className = 'btn btn--primary';
  // Добавляет внешний отступ сверху 16px от списка характеристик
  favBtn.style.marginTop = '16px';
  // Задаёт текст кнопки в зависимости от того, добавлено ли произведение в избранное
  favBtn.textContent = isFav ? '♥ Убрать из избранного' : '♡ Добавить в избранное';
  // Привязывает обработчик клика, переданный из main.js
  favBtn.addEventListener('click', onToggleFav);

  // Вкладывает главный заголовок в правую колонку шапки
  infoBox.appendChild(title);
  // Вкладывает оригинальное название только если оно не пустое
  if (orig.textContent) infoBox.appendChild(orig);
  // Вкладывает список характеристик произведения
  infoBox.appendChild(specs);
  // Вкладывает кнопку «Добавить в избранное» под списком характеристик
  infoBox.appendChild(favBtn);

  // Вкладывает левую колонку с постером в блок шапки страницы
  headerBlock.appendChild(posterBox);
  // Вкладывает правую колонку с информацией в блок шапки страницы
  headerBlock.appendChild(infoBox);

  // Описание сюжета
  // Создаёт подзаголовок секции «Описание сюжета»
  const descTitle = document.createElement('h2');
  descTitle.className = 'full-view__section-title';
  descTitle.textContent = 'Описание сюжета';

  // Создаёт абзац для полного текста синопсиса произведения
  const fullDesc = document.createElement('p');
  fullDesc.className = 'full-view__desc';
  // Безопасно вставляет полный текст описания через textContent (защита от XSS)
  fullDesc.textContent = item.fullDesc;

  // Вкладывает верхнюю шапку в главную карточку страницы
  pageCard.appendChild(headerBlock);
  // Вкладывает заголовок описания сюжета
  pageCard.appendChild(descTitle);
  // Вкладывает сам текст описания сюжета
  pageCard.appendChild(fullDesc);

    // Горизонтальная лента актёров с фотографиями и ролями
  // Проверяет, что у произведения задан непустой массив актёров
  if (Array.isArray(item.actors) && item.actors.length > 0) {
    // Создаёт подзаголовок секции «В главных ролях»
    const castTitle = document.createElement('h2');
    castTitle.className = 'full-view__section-title';
    castTitle.textContent = 'В главных ролях';

    // Создаёт горизонтально прокручиваемую ленту-контейнер для карточек актёров
    const castStrip = document.createElement('div');
    castStrip.className = 'cast-strip';

    // Перебирает каждого актёра в массиве item.actors
    item.actors.forEach((actor) => {
      // Приводит элемент к единому объекту { name, role, photo }, если актёр передан простой строкой
      const actorObj = typeof actor === 'string' ? { name: actor, role: 'Роль', photo: '' } : actor;

      // Создаёт карточку отдельного актёра
      const castCard = document.createElement('div');
      castCard.className = 'cast-card';

      // Создаёт верхнюю обёртку под портрет актёра с портретными пропорциями 3:4
      const photoWrap = document.createElement('div');
      photoWrap.className = 'cast-card__photo-wrap';

      // Внутренняя функция создания текстовой заглушки с первыми буквами имени и фамилии актёра
      const makeInitials = () => {
        const initials = document.createElement('span');
        initials.className = 'cast-card__initials';
        // Берёт первые два слова имени, извлекает их первые буквы и переводит в верхний регистр (например, «РД»)
        initials.textContent = actorObj.name
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0] || '')
          .join('')
          .toUpperCase();
        // Вставляет инициалы внутрь контейнера портрета
        photoWrap.appendChild(initials);
      };

      // Если ссылка на фотографию актёра получена из API — создаёт тег <img>
      if (actorObj.photo) {
        const img = document.createElement('img');
        img.className = 'cast-card__photo';
        img.src = actorObj.photo;
        img.alt = actorObj.name;
        // Включает ленивую загрузку портретов для экономии трафика
        img.loading = 'lazy';
        // При ошибке загрузки портрета удаляет битый <img> и отображает инициалы актёра
        img.onerror = () => {
          img.remove();
          makeInitials();
        };
        photoWrap.appendChild(img);
      } else {
        // Если фотографии нет ни в одном API — сразу рисует инициалы
        makeInitials();
      }

      // Создаёт нижнюю текстовую часть карточки актёра
      const cardBody = document.createElement('div');
      cardBody.className = 'cast-card__body';

      // Создаёт элемент для имени и фамилии актёра
      const nameEl = document.createElement('p');
      nameEl.className = 'cast-card__name';
      nameEl.textContent = actorObj.name;

      // Создаёт элемент для имени персонажа (роли) под именем актёра
      const roleEl = document.createElement('p');
      roleEl.className = 'cast-card__role';
      roleEl.textContent = actorObj.role ? `Роль: ${actorObj.role}` : '';

      // Добавляет имя актёра и роль (если она указана) в текстовый блок карточки
      cardBody.appendChild(nameEl);
      if (roleEl.textContent) cardBody.appendChild(roleEl);

      // Собирает карточку актёра целиком (портрет + подпись) и добавляет в ленту
      castCard.appendChild(photoWrap);
      castCard.appendChild(cardBody);
      castStrip.appendChild(castCard);
    });

    // Вставляет заголовок и готовую ленту актёров на страницу произведения
    pageCard.appendChild(castTitle);
    pageCard.appendChild(castStrip);
  }

  // Секция оценок и рецензий
  // Создаёт корневой контейнер блока пользовательских оценок и рецензий внизу страницы фильма
  const reviewsSection = document.createElement('div');
  reviewsSection.className = 'reviews-section';

  // Создаёт заголовок секции с динамическим счётчиком опубликованных рецензий
  const revHeading = document.createElement('h2');
  revHeading.className = 'full-view__section-title';
  revHeading.textContent = `Оценки и рецензии зрителей (${reviews.length})`;
  reviewsSection.appendChild(revHeading);

  // Ролевое разделение интерфейса: проверяет, авторизован ли пользователь
  if (!currentUser) {
    // Для неавторизованного гостя создаёт информационную плашку с предложением войти
    const guestNote = document.createElement('div');
    guestNote.className = 'guest-banner';
    // Создаёт поясняющий текст о правилах доступа к публикации отзывов
    const noteText = document.createElement('span');
    noteText.textContent = 'Оставлять оценки и писать рецензии могут только зарегистрированные пользователи. ';
    // Создаёт кнопку быстрого перехода к модальному окну авторизации/регистрации
    const loginLink = document.createElement('button');
    loginLink.className = 'btn btn--primary btn--sm';
    loginLink.textContent = 'Войти / Регистрация';
    // Привязывает открытие модального окна входа при клике
    loginLink.addEventListener('click', onOpenAuth);
    // Вкладывает текст и кнопку внутрь гостевого баннера
    guestNote.appendChild(noteText);
    guestNote.appendChild(loginLink);
    // Добавляет баннер в секцию рецензий
    reviewsSection.appendChild(guestNote);
  } else {
    // Для авторизованного пользователя создаёт интерактивную форму добавления оценки и рецензии
    const form = document.createElement('form');
    form.className = 'review-form';

    // Создаёт верхнюю строку формы для выбора числовой оценки
    const formRow = document.createElement('div');
    formRow.className = 'review-form__row';

    // Создаёт подпись <label> для выпадающего списка оценок
    const scoreLabel = document.createElement('label');
    scoreLabel.textContent = 'Ваша оценка: ';

    // Создаёт выпадающий список <select> для выбора оценки от 10 до 1 балла
    const scoreSelect = document.createElement('select');
    scoreSelect.className = 'sort-box__select';
    // Генерирует 10 пунктов выбора оценки в порядке убывания (от 10 до 1)
    for (let s = 10; s >= 1; s--) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = `★ ${s} из 10`;
      scoreSelect.appendChild(opt);
    }
    // Вкладывает селектор оценки внутрь <label> и добавляет в строку формы
    scoreLabel.appendChild(scoreSelect);
    formRow.appendChild(scoreLabel);

    // Создаёт многострочное текстовое поле для ввода текста рецензии
    const textarea = document.createElement('textarea');
    textarea.className = 'review-form__textarea';
    textarea.rows = 3;
    textarea.placeholder = 'Поделитесь впечатлениями о фильме (минимум 5 символов)...';

    // Создаёт скрытый абзац для вывода сообщения об ошибке валидации текста
    const errorEl = document.createElement('p');
    errorEl.className = 'validation-msg hidden';

    // Создаёт кнопку отправки формы публикации отзыва
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn btn--primary';
    submitBtn.textContent = 'Опубликовать рецензию';

    // Обработчик отправки формы рецензии
    form.addEventListener('submit', (e) => {
      // Отменяет стандартную перезагрузку страницы при отправке формы
      e.preventDefault();
      // Передаёт числовую оценку и текст в колбэк валидации и сохранения из main.js
      const result = onSubmitReview({
        rating: Number(scoreSelect.value),
        text: textarea.value
      });
      // Если валидация не пройдена (меньше 5 или больше 600 символов) — показывает ошибку
      if (!result.ok) {
        errorEl.textContent = result.error;
        errorEl.classList.remove('hidden');
      } else {
        // При успешной публикации скрывает ошибку и очищает текстовое поле
        errorEl.classList.add('hidden');
        textarea.value = '';
      }
    });

    // Собирает все элементы формы и добавляет её в секцию рецензий
    form.appendChild(formRow);
    form.appendChild(textarea);
    form.appendChild(errorEl);
    form.appendChild(submitBtn);
    reviewsSection.appendChild(form);
  }


  // Создаёт контейнер <div> для вертикального списка опубликованных рецензий зрителей
  const reviewsList = document.createElement('div');
  // Присваивает CSS-класс списка отзывов
  reviewsList.className = 'reviews-list';

  // Проверяет, есть ли у произведения хотя бы один опубликованный отзыв
  if (reviews.length === 0) {
    // Если отзывов пока нет — создаёт текстовый абзац с приглашением оставить первый отзыв
    const emptyRev = document.createElement('p');
    // Окрашивает текст в приглушённый цвет второстепенного текста
    emptyRev.className = 'text-muted';
    // Безопасно записывает текст заглушки
    emptyRev.textContent = 'Пока нет ни одной рецензии. Станьте первым!';
    // Вставляет сообщение в контейнер списка рецензий
    reviewsList.appendChild(emptyRev);
  } else {
    // Если отзывы есть — перебирает каждый объект рецензии и строит для него карточку
    reviews.forEach((rev) => {
      // Создаёт контейнер карточки отдельного отзыва
      const revCard = document.createElement('div');
      revCard.className = 'review-card';

      // Создаёт верхнюю строку карточки отзыва (имя автора слева, оценка и дата справа)
      const revTop = document.createElement('div');
      revTop.className = 'review-card__top';

      // Создаёт элемент <strong> для вывода имени автора отзыва
      const author = document.createElement('strong');
      // Вставляет имя автора строго через textContent (защита от XSS)
      author.textContent = rev.authorName;

      // Создаёт элемент <span> для акцентного вывода оценки и даты публикации
      const scoreBadge = document.createElement('span');
      scoreBadge.className = 'review-card__score';
      scoreBadge.textContent = `★ ${rev.rating}/10 • ${rev.date}`;

      // Вкладывает имя автора и бейдж оценки в верхнюю строку карточки
      revTop.appendChild(author);
      revTop.appendChild(scoreBadge);

      // Создаёт абзац <p> для основного текста рецензии
      const revBody = document.createElement('p');
      revBody.className = 'review-card__text';
      // Безопасно выводит пользовательский текст рецензии через textContent
      revBody.textContent = rev.text;

      // Собирает карточку отзыва целиком (шапка + текст) и добавляет её в общий список
      revCard.appendChild(revTop);
      revCard.appendChild(revBody);
      reviewsList.appendChild(revCard);
    });
  }

  reviewsSection.appendChild(reviewsList);
  pageCard.appendChild(reviewsSection);
  container.appendChild(pageCard);
}

// Полноценная страница Личного кабинета (профиль, редактирование, статистика и история оценок)
export function renderProfilePage(container, currentUser, favoritesCount, userReviews, { onSaveProfile, onOpenItemById, onOpenFavoritesTab, onLogout }) {
    // Полностью очищает контейнер страницы личного кабинета перед повторной отрисовкой
  container.innerHTML = '';

  // Создаёт главный двухколоночный макет личного кабинета (слева карточка профиля, справа статистика и отзывы)
  const layout = document.createElement('div');
  layout.className = 'profile-layout';

  // Создаёт боковую карточку <aside> для отображения аватара и формы редактирования данных пользователя
  const leftCard = document.createElement('aside');
  leftCard.className = 'profile-card';

  // Создаёт верхнюю шапку карточки профиля (круглый аватар слева, имя и почта справа)
  const head = document.createElement('div');
  head.className = 'profile-card__head';

  // Создаёт круглый аватар с первой заглавной буквой имени пользователя
  const avatar = document.createElement('div');
  avatar.className = 'profile-card__avatar';
  // Берёт первый символ имени (или 'U' по умолчанию) и переводит в верхний регистр
  avatar.textContent = (currentUser.name || 'U').slice(0, 1).toUpperCase();

  // Создаёт контейнер для текстовых данных пользователя в шапке профиля
  const headInfo = document.createElement('div');
  // Создаёт главный заголовок <h1> с именем текущего пользователя
  const titleEl = document.createElement('h1');
  titleEl.className = 'profile-card__name';
  // Безопасно выводит имя через textContent (защита от XSS)
  titleEl.textContent = currentUser.name;

  // Создаёт подпись <p> с адресом электронной почты пользователя
  const emailEl = document.createElement('p');
  emailEl.className = 'profile-card__email';
  // Безопасно выводит email через textContent
  emailEl.textContent = currentUser.email;

  // Вкладывает имя и email в текстовый блок шапки
  headInfo.appendChild(titleEl);
  headInfo.appendChild(emailEl);
  // Вкладывает аватар и текстовый блок в верхнюю шапку карточки
  head.appendChild(avatar);
  head.appendChild(headInfo);
  // Добавляет готовую шапку в левую карточку профиля
  leftCard.appendChild(head);

  // Создаёт форму редактирования личных данных профиля
  const form = document.createElement('form');
  form.className = 'profile-form';

  // Создаёт группу «подпись + поле ввода» для редактирования имени пользователя
  const nameGroup = document.createElement('div');
  nameGroup.className = 'auth-field';
  // Создаёт текстовую метку <label> над полем имени
  const nameLabel = document.createElement('label');
  nameLabel.className = 'auth-field__label';
  nameLabel.textContent = 'Имя пользователя';
  // Создаёт текстовое поле ввода имени
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'auth-field__input';
  // Подставляет текущее имя пользователя в поле для редактирования
  nameInput.value = currentUser.name || '';
  // Вкладывает подпись и поле ввода внутрь группы nameGroup
  nameGroup.appendChild(nameLabel);
  nameGroup.appendChild(nameInput);

    // Создаёт группу «подпись + поле ввода» для редактирования электронной почты
  const emailGroup = document.createElement('div');
  emailGroup.className = 'auth-field';
  // Создаёт текстовую метку <label> над полем почты
  const emailLabel = document.createElement('label');
  emailLabel.className = 'auth-field__label';
  emailLabel.textContent = 'Электронная почта';
  // Создаёт поле ввода email
  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.className = 'auth-field__input';
  // Подставляет текущий сохранённый email пользователя (безопасно через .value)
  emailInput.value = currentUser.email || '';
  // Вкладывает метку и поле ввода внутрь группы emailGroup
  emailGroup.appendChild(emailLabel);
  emailGroup.appendChild(emailInput);

  // Создаёт группу «подпись + текстовая область» для раздела «О себе»
  const bioGroup = document.createElement('div');
  bioGroup.className = 'auth-field';
  // Создаёт текстовую метку <label> над полем биографии
  const bioLabel = document.createElement('label');
  bioLabel.className = 'auth-field__label';
  bioLabel.textContent = 'О себе';
  // Создаёт многострочное текстовое поле <textarea> для информации о пользователе
  const bioInput = document.createElement('textarea');
  bioInput.className = 'profile-form__textarea';
  bioInput.rows = 3;
  bioInput.placeholder = 'Расскажите о себе и какие жанры кино вам ближе...';
  // Подставляет ранее сохранённую биографию пользователя из localStorage
  bioInput.value = currentUser.bio || '';
  // Вкладывает метку и текстовое поле внутрь группы bioGroup
  bioGroup.appendChild(bioLabel);
  bioGroup.appendChild(bioInput);

  // Создаёт группу «подпись + текстовая область» для заметки о любимых фильмах и вселенных
  const favMoviesGroup = document.createElement('div');
  favMoviesGroup.className = 'auth-field';
  // Создаёт текстовую метку <label> над полем любимых фильмов
  const favMoviesLabel = document.createElement('label');
  favMoviesLabel.className = 'auth-field__label';
  favMoviesLabel.textContent = 'Любимые фильмы и вселенные';
  // Создаёт многострочное текстовое поле <textarea> в 2 строки
  const favMoviesInput = document.createElement('textarea');
  favMoviesInput.className = 'profile-form__textarea';
  favMoviesInput.rows = 2;
  favMoviesInput.placeholder = 'Например: Киновселенная Marvel, Гарри Поттер, Интерстеллар...';
  // Подставляет сохранённую заметку о любимых фильмах пользователя
  favMoviesInput.value = currentUser.favoriteMoviesNote || '';
  // Вкладывает метку и текстовое поле внутрь группы favMoviesGroup
  favMoviesGroup.appendChild(favMoviesLabel);
  favMoviesGroup.appendChild(favMoviesInput);

  // Создаёт скрытый абзац <p> для вывода ошибки валидации (например, при некорректном имени или занятом email)
  const errMsg = document.createElement('p');
  errMsg.className = 'validation-msg hidden';

  // Создаёт скрытый абзац <p> для зелёного уведомления об успешном сохранении профиля
  const successMsg = document.createElement('p');
  successMsg.className = 'profile-success-msg hidden';

  // Создаёт горизонтальный контейнер для кнопок действий внизу формы профиля
  const actionsRow = document.createElement('div');
  actionsRow.className = 'profile-actions-row';

  // Создаёт главную акцентную кнопку сохранения изменений профиля
  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn btn--primary';
  saveBtn.textContent = 'Сохранить изменения';

  // Создаёт контурную красную кнопку выхода из аккаунта
  const logoutBtn = document.createElement('button');
  // Задаёт type="button", чтобы кнопка не отправляла форму при клике
  logoutBtn.type = 'button';
  logoutBtn.className = 'btn btn--danger-outline';
  logoutBtn.textContent = 'Выйти из аккаунта';
  // Привязывает колбэк завершения сессии пользователя из main.js
  logoutBtn.addEventListener('click', onLogout);

  // Вкладывает обе кнопки в строку действий формы
  actionsRow.appendChild(saveBtn);
  actionsRow.appendChild(logoutBtn);

  // Вешает обработчик отправки формы редактирования данных профиля
  form.addEventListener('submit', (e) => {
    // Отменяет стандартную перезагрузку страницы
    e.preventDefault();
    // Скрывает старые сообщения об ошибке и успехе перед новой проверкой
    errMsg.classList.add('hidden');
    successMsg.classList.add('hidden');

    // Передаёт обновлённые значения всех четырёх полей в колбэк валидации и сохранения из main.js
    const res = onSaveProfile({
      name: nameInput.value,
      email: emailInput.value,
      bio: bioInput.value,
      favoriteMoviesNote: favMoviesInput.value
    });

    // Если проверка не пройдена — отображает текст ошибки под полями формы
    if (!res.ok) {
      errMsg.textContent = res.error;
      errMsg.classList.remove('hidden');
    } else {
      // При успешном сохранении показывает зелёное уведомление и мгновенно обновляет шапку карточки профиля
      successMsg.textContent = 'Данные профиля успешно сохранены!';
      successMsg.classList.remove('hidden');
      titleEl.textContent = res.user.name;
      emailEl.textContent = res.user.email;
      avatar.textContent = (res.user.name || 'U').slice(0, 1).toUpperCase();
    }
  });

  // Собирает все поля, уведомления и кнопки внутри формы редактирования профиля
  form.appendChild(nameGroup);
  form.appendChild(emailGroup);
  form.appendChild(bioGroup);
  form.appendChild(favMoviesGroup);
  form.appendChild(errMsg);
  form.appendChild(successMsg);
  form.appendChild(actionsRow);

  // Вкладывает готовую форму в левую карточку личного кабинета
  leftCard.appendChild(form);

  // Создаёт правую основную колонку личного кабинета (для статистики и списка отзывов)
  const rightCol = document.createElement('div');
  rightCol.className = 'profile-main-col';

  // Вычисляет среднюю оценку пользователя по всем его рецензиям с точностью до 1 знака (или ставит прочерк '—')
  const avgScore = userReviews.length > 0
    ? (userReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / userReviews.length).toFixed(1)
    : '—';

  // Создаёт трёхколоночную сетку для карточек-плиток статистики пользователя
  const statsGrid = document.createElement('div');
  statsGrid.className = 'stats-grid';

  // Формирует массив данных для трёх показателей: количество избранного, количество отзывов и средний балл
  const statItems = [
    { value: String(favoritesCount), label: 'Тайтлов в избранном' },
    { value: String(userReviews.length), label: 'Оставлено оценок и отзывов' },
    { value: avgScore === '—' ? '—' : `★ ${avgScore}`, label: 'Ваша средняя оценка' }
  ];

  // Проходит по каждому показателю и создаёт для него отдельную визуальную плитку статистики
  statItems.forEach((st) => {
    const tile = document.createElement('div');
    tile.className = 'stat-tile';

    // Создаёт блок с крупным акцентным значением показателя
    const valEl = document.createElement('div');
    valEl.className = 'stat-tile__value';
    valEl.textContent = st.value;

    // Создаёт блок с текстовой подписью под цифрой
    const lblEl = document.createElement('div');
    lblEl.className = 'stat-tile__label';
    lblEl.textContent = st.label;

    // Вкладывает значение и подпись в плитку и добавляет её в сетку статистики
    tile.appendChild(valEl);
    tile.appendChild(lblEl);
    statsGrid.appendChild(tile);
  });

  // Вкладывает сетку из трёх статистических плиток в верхнюю часть правой колонки личного кабинета
  rightCol.appendChild(statsGrid);

  // Создаёт карточку-секцию <section> для истории оценок и рецензий пользователя
  const historyCard = document.createElement('section');
  // Применяет базовый стиль карточки личного кабинета (фон, скругление, рамка и тень)
  historyCard.className = 'profile-card';

  // Создаёт верхнюю полосу-шапку внутри карточки истории рецензий
  const historyHeader = document.createElement('div');
  // Включает горизонтальный Flexbox для выравнивания заголовка и кнопки избранного
  historyHeader.style.display = 'flex';
  // Разносит заголовок влево, а кнопку перехода в избранное — вправо
  historyHeader.style.justifyContent = 'space-between';
  // Центрирует заголовок и кнопку по вертикали
  historyHeader.style.alignItems = 'center';
  // Задаёт минимальный зазор 12px между заголовком и кнопкой
  historyHeader.style.gap = '12px';
  // Разрешает перенос кнопки на новую строку на узких мобильных экранах
  historyHeader.style.flexWrap = 'wrap';
  // Добавляет внешний отступ снизу перед списком рецензий (16px)
  historyHeader.style.marginBottom = '16px';

  // Создаёт заголовок раздела <h2> с общим количеством написанных пользователем рецензий
  const historyTitle = document.createElement('h2');
  historyTitle.style.fontSize = '1.25rem';
  historyTitle.textContent = `Мои оценки и рецензии (${userReviews.length})`;

  // Создаёт компактную кнопку быстрого перехода на вкладку «Моё избранное» со счётчиком
  const favLinkBtn = document.createElement('button');
  favLinkBtn.type = 'button';
  favLinkBtn.className = 'btn btn--sm';
  favLinkBtn.textContent = `♥ Открыть избранное (${favoritesCount})`;
  // Привязывает колбэк переключения каталога во вкладку «Избранное»
  favLinkBtn.addEventListener('click', onOpenFavoritesTab);

  // Вкладывает заголовок и кнопку перехода в шапку карточки истории
  historyHeader.appendChild(historyTitle);
  historyHeader.appendChild(favLinkBtn);
  // Добавляет собранную шапку в карточку истории рецензий
  historyCard.appendChild(historyHeader);

  // Создаёт контейнер <div> для вертикального списка всех карточек рецензий пользователя
  const list = document.createElement('div');
  // Присваивает класс списка отзывов личного кабинета
  list.className = 'user-reviews-list';

  // Проверяет, оставлял ли текущий пользователь хотя бы одну оценку или рецензию
  if (userReviews.length === 0) {
    // Если рецензий ещё нет — создаёт текстовый абзац с подсказкой для пользователя
    const emptyText = document.createElement('p');
    // Применяет приглушённый цвет второстепенного текста
    emptyText.className = 'text-muted';
    // Безопасно записывает текст приглашения написать первый отзыв
    emptyText.textContent = 'Вы ещё не оставили ни одной оценки. Откройте любой фильм, сериал или аниме и напишите свою первую рецензию!';
    // Вставляет заглушку в контейнер списка отзывов
    list.appendChild(emptyText);
  } else {
    // Если у пользователя есть рецензии — перебирает каждую и создаёт для неё отдельную карточку
    userReviews.forEach((rev) => {
      // Создаёт семантический элемент <article> для карточки одной рецензии в личном кабинете
      const row = document.createElement('article');
      row.className = 'user-review-item';

      // Создаёт верхнюю строку карточки (название произведения слева и бейдж оценки справа)
      const top = document.createElement('div');
      top.className = 'user-review-item__top';

      // Создаёт элемент <span> с названием фильма или сериала, к которому написан отзыв
      const itemTitle = document.createElement('span');
      itemTitle.className = 'user-review-item__title';
      itemTitle.textContent = rev.itemTitle || 'Тайтл из каталога';

      // Создаёт цветную плашку-бейдж с числовой оценкой пользователя
      const badge = document.createElement('span');
      badge.className = 'user-review-item__badge';
      badge.textContent = `Ваша оценка: ★ ${rev.rating} / 10`;

      // Вкладывает название произведения и бейдж оценки в верхнюю строку карточки
      top.appendChild(itemTitle);
      top.appendChild(badge);

      // Создаёт абзац <p> для основного текста рецензии
      const textEl = document.createElement('p');
      textEl.className = 'user-review-item__text';
      // Выводит текст отзыва строго через textContent (защита от XSS-инъекций)
      textEl.textContent = rev.text;

      // Создаёт нижнюю полосу карточки (дата публикации слева и кнопка перехода к фильму справа)
      const footer = document.createElement('div');
      footer.className = 'user-review-item__footer';

      // Создаёт подпись с датой публикации рецензии
      const dateSpan = document.createElement('span');
      dateSpan.textContent = `Дата публикации: ${rev.date}`;

      // Создаёт компактную кнопку быстрого перехода на страницу произведения
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn--sm';
      openBtn.textContent = 'Перейти к тайтлу →';
      // При клике вызывает колбэк из main.js, который при необходимости догрузит категорию и откроет страницу тайтла
      openBtn.addEventListener('click', () => onOpenItemById(rev.itemId));

      // Вкладывает дату и кнопку перехода в подвал карточки рецензии
      footer.appendChild(dateSpan);
      footer.appendChild(openBtn);

      // Собирает карточку отзыва целиком (шапка + текст + подвал) и добавляет её в список
      row.appendChild(top);
      row.appendChild(textEl);
      row.appendChild(footer);
      list.appendChild(row);
    });
  }


  // Вкладывает готовый список карточек рецензий пользователя внутрь карточки истории отзывов
  historyCard.appendChild(list);
  // Добавляет карточку с историей рецензий в правую колонку личного кабинета (под сеткой статистики)
  rightCol.appendChild(historyCard);

  // Вкладывает левую карточку (аватар и форма редактирования профиля) в двухколоночную сетку личного кабинета
  layout.appendChild(leftCard);
  // Вкладывает правую колонку (статистика и история рецензий) в двухколоночную сетку личного кабинета
  layout.appendChild(rightCol);
  // Вставляет собранную страницу личного кабинета в корневой контейнер #profilePageContent
  container.appendChild(layout);

}

// Красивое модальное окно входа / регистрации
export function renderAuthModal(container, currentUser, initialMode, notice, { onLogin, onRegister, onLogout }) {
  // Полностью очищает содержимое DOM-контейнера перед отрисовкой нового интерфейса (предотвращает дублирование элементов)
  container.innerHTML = '';


  // Проверяет, авторизован ли пользователь в данный момент (если да — показываем мини-карточку профиля вместо формы входа)
  if (currentUser) {
    // Создаёт корневой контейнер карточки внутри модального окна
    const card = document.createElement('div');
    card.className = 'auth-card';

    // Создаёт шапку карточки с отступом справа от кнопки закрытия
    const header = document.createElement('div');
    header.className = 'auth-card__header';

    // Создаёт заголовок окна «Личный кабинет»
    const title = document.createElement('h2');
    title.className = 'auth-card__title';
    title.textContent = 'Личный кабинет';

    // Создаёт подпись-подтверждение активной сессии
    const subtitle = document.createElement('p');
    subtitle.className = 'auth-card__subtitle';
    subtitle.textContent = 'Вы успешно авторизованы в каталоге КиноЛента';

    // Вкладывает заголовок и подзаголовок в шапку карточки
    header.appendChild(title);
    header.appendChild(subtitle);

    // Создаёт выделенную плашку с информацией о текущем пользователе
    const profileBox = document.createElement('div');
    profileBox.className = 'auth-profile-box';

    // Создаёт круглый аватар с первой заглавной буквой имени пользователя
    const avatar = document.createElement('div');
    avatar.className = 'auth-profile-avatar';
    // Берёт первый символ имени (или 'U' по умолчанию) и переводит его в верхний регистр
    avatar.textContent = (currentUser.name || 'U').slice(0, 1).toUpperCase();

    // Создаёт текстовый блок для имени и почты правее аватара
    const details = document.createElement('div');
    details.className = 'auth-profile-details';

    // Выводит имя пользователя полужирным шрифтом через textContent (защита от XSS)
    const nameRow = document.createElement('strong');
    nameRow.textContent = currentUser.name;

    // Выводит электронную почту пользователя приглушённым шрифтом
    const emailRow = document.createElement('span');
    emailRow.textContent = currentUser.email;

    // Собирает текстовые данные и объединяет их с аватаром внутри profileBox
    details.appendChild(nameRow);
    details.appendChild(emailRow);
    profileBox.appendChild(avatar);
    profileBox.appendChild(details);

    // Создаёт кнопку выхода из текущей учётной записи на всю ширину карточки
    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'btn btn--primary auth-submit-btn';
    logoutBtn.textContent = 'Выйти из аккаунта';
    // Привязывает колбэк выхода из системы при клике по кнопке
    logoutBtn.addEventListener('click', onLogout);

    // Собирает карточку целиком и вставляет её в модальное окно
    card.appendChild(header);
    card.appendChild(profileBox);
    card.appendChild(logoutBtn);
    container.appendChild(card);
    // Прерывает дальнейшее выполнение функции, чтобы не рисовать форму входа/регистрации
    return;
  }

  // Определяет стартовый режим окна ('register' или 'login' по умолчанию) на основе переданного параметра initialMode
  let mode = initialMode === 'register' ? 'register' : 'login';

  // Создаёт главный контейнер карточки авторизации внутри модального окна
  const card = document.createElement('div');
  // Присваивает CSS-класс вертикальной раскладки карточки с отступами между секциями
  card.className = 'auth-card';

  // Создаёт блок шапки карточки (с отступом справа от крестика закрытия)
  const header = document.createElement('div');
  header.className = 'auth-card__header';

  // Создаёт главный заголовок окна <h2>
  const title = document.createElement('h2');
  title.className = 'auth-card__title';
  // Устанавливает текст заголовка в зависимости от выбранного режима («Вход в аккаунт» или «Регистрация»)
  title.textContent = mode === 'login' ? 'Вход в аккаунт' : 'Регистрация';

  // Создаёт поясняющий подзаголовок <p> под названием окна
  const subtitle = document.createElement('p');
  subtitle.className = 'auth-card__subtitle';
  // Устанавливает текст подсказки в зависимости от режима формы
  subtitle.textContent = mode === 'login'
    ? 'Заполните поля ниже, чтобы войти в личный кабинет'
    : 'Создайте аккаунт, чтобы сохранять избранное и писать рецензии';

  // Вкладывает заголовок и подзаголовок внутрь блока шапки
  header.appendChild(title);
  header.appendChild(subtitle);

  // Создаёт сегментированный переключатель вкладок «Вход» / «Регистрация»
  const tabs = document.createElement('div');
  tabs.className = 'auth-switcher';

  // Создаёт кнопку вкладки «Вход»
  const loginTab = document.createElement('button');
  // Задаёт type="button", чтобы клик по вкладке случайно не отправлял форму
  loginTab.type = 'button';
  // Добавляет класс .active, если стартовый режим — вход
  loginTab.className = `auth-switcher__btn ${mode === 'login' ? 'active' : ''}`;
  loginTab.textContent = 'Вход';

  // Создаёт кнопку вкладки «Регистрация»
  const regTab = document.createElement('button');
  // Задаёт type="button", чтобы кнопка работала только как переключатель вкладки
  regTab.type = 'button';
  // Добавляет класс .active, если стартовый режим — регистрация
  regTab.className = `auth-switcher__btn ${mode === 'register' ? 'active' : ''}`;
  regTab.textContent = 'Регистрация';

  // Вкладывает обе кнопки-вкладки в контейнер переключателя
  tabs.appendChild(loginTab);
  tabs.appendChild(regTab);

  // Добавляет шапку и переключатель вкладок внутрь карточки авторизации
  card.appendChild(header);
  card.appendChild(tabs);

  // Проверяет, передано ли контекстное уведомление (например, при попытке гостя нажать на сердечко избранного)
  if (notice) {
    // Создаёт абзац <p> для вывода поясняющего сообщения пользователю
    const noticeEl = document.createElement('p');
    // Окрашивает текст уведомления в главный акцентный цвет текущей темы
    noticeEl.style.color = 'var(--accent-primary)';
    // Устанавливает компактный размер шрифта уведомления
    noticeEl.style.fontSize = '0.9rem';
    // Убирает стандартные внешние отступы браузера у абзаца
    noticeEl.style.margin = '0';
    // Безопасно записывает текст уведомления через textContent (защита от XSS)
    noticeEl.textContent = notice;
    // Вставляет плашку с уведомлением внутрь карточки авторизации перед формой
    card.appendChild(noticeEl);
  }

  // Создаёт HTML-элемент <form> для полей входа и регистрации
  const form = document.createElement('form');
  // Присваивает форме CSS-класс с вертикальной раскладкой и отступами между полями
  form.className = 'auth-form';



    // Создаёт контейнер группы поля «Имя» (отображается только в режиме регистрации)
  const nameGroup = document.createElement('div');
  // Присваивает класс поля формы и скрывает группу, если активен режим входа ('login')
  nameGroup.className = `auth-field ${mode === 'login' ? 'hidden' : ''}`;
  // Создаёт текстовую подпись <label> для поля имени
  const nameLabel = document.createElement('label');
  nameLabel.className = 'auth-field__label';
  nameLabel.textContent = 'Имя';
  // Создаёт текстовое поле ввода имени пользователя
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'auth-field__input';
  nameInput.placeholder = 'Например: Мария';
  // Вкладывает подпись и поле ввода внутрь контейнера nameGroup
  nameGroup.appendChild(nameLabel);
  nameGroup.appendChild(nameInput);

  // Создаёт контейнер группы поля «Электронная почта» (виден и при входе, и при регистрации)
  const emailGroup = document.createElement('div');
  emailGroup.className = 'auth-field';
  // Создаёт текстовую подпись <label> для поля email
  const emailLabel = document.createElement('label');
  emailLabel.className = 'auth-field__label';
  emailLabel.textContent = 'Электронная почта';
  // Создаёт поле ввода email с нативной браузерной проверкой формата почты
  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.className = 'auth-field__input';
  emailInput.placeholder = 'user@example.ru';
  // Вкладывает подпись и поле ввода внутрь контейнера emailGroup
  emailGroup.appendChild(emailLabel);
  emailGroup.appendChild(emailInput);

  // Создаёт контейнер группы поля «Пароль»
  const passGroup = document.createElement('div');
  passGroup.className = 'auth-field';
  // Создаёт текстовую подпись <label> для поля пароля
  const passLabel = document.createElement('label');
  passLabel.className = 'auth-field__label';
  passLabel.textContent = 'Пароль';
  // Создаёт поле ввода пароля (символы автоматически скрываются точками/звёздочками)
  const passInput = document.createElement('input');
  passInput.type = 'password';
  passInput.className = 'auth-field__input';
  passInput.placeholder = 'Минимум 4 символа';
  // Вкладывает подпись и поле ввода внутрь контейнера passGroup
  passGroup.appendChild(passLabel);
  passGroup.appendChild(passInput);

  // Создаёт кликабельную строку-метку <label> для чекбокса согласия с правилами
  const termsGroup = document.createElement('label');
  // Присваивает класс оформления и скрывает строку в режиме входа (mode === 'login')
  termsGroup.className = `auth-terms ${mode === 'login' ? 'hidden' : ''}`;
  // Создаёт элемент флажка (<input type="checkbox">)
  const termsCheckbox = document.createElement('input');
  // Указывает тип поля ввода — чекбокс
  termsCheckbox.type = 'checkbox';
  // Устанавливает флажок отмеченным по умолчанию для удобства пользователя
  termsCheckbox.checked = true;
  // Создаёт текстовый элемент <span> рядом с чекбоксом
  const termsText = document.createElement('span');
  // Безопасно записывает текст согласия с правилами
  termsText.textContent = 'Я принимаю правила пользования каталогом';
  // Вкладывает сам чекбокс внутрь строки <label>
  termsGroup.appendChild(termsCheckbox);
  // Вкладывает текст согласия правее чекбокса
  termsGroup.appendChild(termsText);

  // Создаёт абзац <p> для вывода сообщений об ошибках валидации или входа
  const errorEl = document.createElement('p');
  // Назначает красный стиль ошибки и скрывает блок до возникновения ошибки
  errorEl.className = 'validation-msg hidden';

  // Создаёт главную кнопку отправки формы авторизации/регистрации
  const submitBtn = document.createElement('button');
  // Указывает тип submit, чтобы форма отправлялась и по клику, и по нажатию клавиши Enter
  submitBtn.type = 'submit';
  // Назначает акцентный стиль кнопки и растягивает её на всю ширину формы
  submitBtn.className = 'btn btn--primary auth-submit-btn';
  // Задаёт надпись на кнопке в зависимости от активного режима («Войти» или «Зарегистрироваться»)
  submitBtn.textContent = mode === 'login' ? 'Войти' : 'Зарегистрироваться';

  // Внутренняя функция переключения модального окна между режимами «Вход» ('login') и «Регистрация» ('register')
  function switchMode(newMode) {
    // Обновляем текущее состояние режима формы на переданное значение
    mode = newMode;
    // Скрываем сообщение о предыдущей ошибке валидации при смене вкладки
    errorEl.classList.add('hidden');
    // Если выбран режим входа в существующий аккаунт
    if (mode === 'login') {
      // Подсвечиваем кнопку-вкладку «Вход» как активную
      loginTab.classList.add('active');
      // Снимаем активную подсветку с кнопки-вкладки «Регистрация»
      regTab.classList.remove('active');
      // Скрываем поле ввода имени (при входе нужны только email и пароль)
      nameGroup.classList.add('hidden');
      // Скрываем чекбокс согласия с правилами пользования
      termsGroup.classList.add('hidden');
      // Меняем главный заголовок карточки на «Вход в аккаунт»
      title.textContent = 'Вход в аккаунт';
      // Меняем поясняющий подзаголовок для режима входа
      subtitle.textContent = 'Заполните поля ниже, чтобы войти в личный кабинет';
      // Меняем текст главной кнопки отправки формы на «Войти»
      submitBtn.textContent = 'Войти';
    } else {
      // Иначе (режим регистрации нового пользователя): подсвечиваем вкладку «Регистрация»
      regTab.classList.add('active');
      // Снимаем активную подсветку с вкладки «Вход»
      loginTab.classList.remove('active');
      // Показываем поле ввода имени пользователя
      nameGroup.classList.remove('hidden');
      // Показываем обязательный чекбокс согласия с правилами
      termsGroup.classList.remove('hidden');
      // Меняем главный заголовок карточки на «Регистрация»
      title.textContent = 'Регистрация';
      // Меняем поясняющий подзаголовок для режима создания аккаунта
      subtitle.textContent = 'Создайте аккаунт, чтобы сохранять избранное и писать рецензии';
      // Меняем текст главной кнопки отправки формы на «Зарегистрироваться»
      submitBtn.textContent = 'Зарегистрироваться';
    }
  }

  // Вешает обработчик клика на вкладку «Вход» для переключения формы в режим авторизации
  loginTab.addEventListener('click', () => switchMode('login'));
  // Вешает обработчик клика на вкладку «Регистрация» для переключения формы в режим создания аккаунта
  regTab.addEventListener('click', () => switchMode('register'));

  // Вешает обработчик отправки формы входа или регистрации
  form.addEventListener('submit', (e) => {
    // Отменяет стандартное поведение браузера (перезагрузку страницы при отправке формы)
    e.preventDefault();
    // В режиме регистрации проверяет, что пользователь поставил галочку согласия с правилами
    if (mode === 'register' && !termsCheckbox.checked) {
      // Записывает текст предупреждения в блок ошибки
      errorEl.textContent = 'Необходимо принять правила пользования каталогом.';
      // Делает сообщение об ошибке видимым на экране
      errorEl.classList.remove('hidden');
      // Прерывает дальнейшую отправку формы
      return;
    }
    // Собирает введённые значения из полей формы в единый объект данных
    const payload = {
      name: nameInput.value,
      email: emailInput.value,
      password: passInput.value
    };
    // В зависимости от текущего режима вызывает колбэк входа (onLogin) или регистрации (onRegister)
    const res = mode === 'login' ? onLogin(payload) : onRegister(payload);
    // Если валидация или проверка учётных данных вернула ошибку — выводит её пользователю
    if (!res.ok) {
      errorEl.textContent = res.error;
      errorEl.classList.remove('hidden');
    }
  });


    // Добавляет группу поля ввода имени (показывается в режиме регистрации) внутрь формы
  form.appendChild(nameGroup);
  // Добавляет группу поля ввода адреса электронной почты внутрь формы
  form.appendChild(emailGroup);
  // Добавляет группу поля ввода пароля внутрь формы
  form.appendChild(passGroup);
  // Добавляет строку с чекбоксом запоминания сессии / согласия внутрь формы
  form.appendChild(termsGroup);
  // Добавляет скрытый блок для вывода сообщений об ошибках валидации
  form.appendChild(errorEl);
  // Добавляет главную кнопку отправки формы («Войти» или «Создать аккаунт»)
  form.appendChild(submitBtn);

  // Вкладывает собранную форму внутрь карточки авторизации
  card.appendChild(form);
  // Вставляет готовую карточку авторизации в контейнер модального окна на странице
  container.appendChild(card);

}
