// Главный модуль приложения: инициализация, события, debounce поиска, фильтры, API-ключ, личный кабинет и навигация

// Импортируем функции загрузки данных и актёров из сетевого модуля api.js
import {
  // Загрузка списка фильмов из локального JSON и догрузка постеров по API-ключу
  fetchMovies,
  // Загрузка сериалов из TVMaze API
  fetchSeries,
  // Загрузка мультфильмов из TVMaze API
  fetchCartoons,
  // Загрузка аниме из TVMaze API
  fetchAnime,
  // Загрузка актёрского состава шоу из TVMaze Cast API
  fetchSeriesCast,
  // Каскадное обогащение актёров фильма фотографиями из TVMaze и Википедии
  enrichActorsWithPhotos
} from './api.js';

// Импортируем функции работы с постоянным хранилищем браузера из модуля storage.js
import {
  // Чтение сохранённой темы оформления
  getSavedTheme,
  // Сохранение выбранной темы оформления
  saveTheme,
  // Получение текущей активной сессии пользователя
  getCurrentUser,
  // Регистрация нового аккаунта
  registerUser,
  // Авторизация по email и паролю
  loginUser,
  // Обновление данных профиля в личном кабинете
  updateUserProfile,
  // Выход из аккаунта
  logoutUser,
  // Получение массива ID избранного конкретного пользователя
  getUserFavorites,
  // Получение закэшированных объектов карточек избранного
  getSavedFavoriteItems,
  // Сохранение карточек избранного в localStorage
  cacheFavoriteItems,
  // Добавление или удаление карточки из избранного
  toggleUserFavorite,
  // Получение рецензий конкретного произведения
  getItemReviews,
  // Добавление новой оценки и рецензии
  addItemReview,
  // Сбор всех рецензий пользователя для личного кабинета
  getUserAllReviews,
  // Чтение пользовательского API-ключа
  getKpApiKey,
  // Сохранение пользовательского API-ключа
  saveKpApiKey
} from './storage.js';

// Импортируем функции отрисовки интерфейса из модуля ui.js
import {
  // Отрисовка сетки карточек каталога
  renderCatalogGrid,
  // Отрисовка модального окна быстрого просмотра
  renderQuickModal,
  // Отрисовка полноценной страницы произведения
  renderFilmPage,
  // Отрисовка страницы личного кабинета пользователя
  renderProfilePage,
  // Отрисовка модального окна входа и регистрации
  renderAuthModal,
  // Обновление имени пользователя и счётчика избранного в шапке
  updateHeaderUserUI
} from './ui.js';

// Импортируем функции проверки пользовательского ввода из модуля validation.js
import { validateSearchQuery, validateAuthForm, validateReviewForm } from './validation.js';

// Словарь заголовков главной страницы для каждой из 5 вкладок каталога
const CATEGORY_TITLES = {
  movies: 'Фильмы смотреть в каталоге',
  series: 'Сериалы смотреть в каталоге',
  cartoons: 'Мультфильмы смотреть в каталоге',
  anime: 'Аниме смотреть в каталоге',
  favorites: 'Моё избранное'
};

// SVG-контуры иконки солнца (для переключателя светлой темы)
const SUN_SVG = `
  <circle cx="12" cy="12" r="5"></circle>
  <line x1="12" y1="1" x2="12" y2="3"></line>
  <line x1="12" y1="21" x2="12" y2="23"></line>
  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
  <line x1="1" y1="12" x2="3" y2="12"></line>
  <line x1="21" y1="12" x2="23" y2="12"></line>
  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
`;

// SVG-контуры иконки луны со звёздочкой (для переключателя тёмной темы)
const MOON_SVG = `
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
  <path d="M19 3v2M18 4h2" stroke-width="1.8"></path>
`;

// Централизованный объект состояния всего SPA-приложения (Single Source of Truth)
const state = {
  // Текущая выбранная вкладка каталога (по умолчанию 'movies')
  category: 'movies',
  // Оперативный кэш уже загруженных разделов в памяти, чтобы не делать повторные запросы при переключении вкладок
  cache: {
    movies: null,
    series: null,
    cartoons: null,
    anime: null
  },
  // Объединённый массив всех загруженных карточек (изначально наполняется из кэша избранного в localStorage)
  allLoadedItems: getSavedFavoriteItems(),
  // Текущий очищенный поисковый запрос
  searchQuery: '',
  // Текущий режим сортировки ('default', 'rating-desc', 'rating-asc', 'year-desc', 'year-asc')
  sortBy: 'default',
  // Черновые фильтры (выбираются пользователем в панели до нажатия кнопки «Применить»)
  draftFilters: { genre: 'all', country: 'all', year: 'all' },
  // Активные применённые фильтры (по которым реально фильтруется сетка карточек)
  appliedFilters: { genre: 'all', country: 'all', year: 'all' },
  // Объект текущего авторизованного пользователя (или null для гостя)
  currentUser: null,
  // Массив идентификаторов произведений в «Избранном» текущего пользователя
  favorites: [],
  // Объект произведения, открытого в данный момент на полной странице (#filmPageView)
  activeItem: null
};

// Кэширование ссылок на ключевые DOM-элементы страницы для быстрого доступа без повторного поиска по документу
// Экран 1: основной каталог
const catalogView = document.getElementById('catalogView');
// Экран 2: полноценная страница произведения
const filmPageView = document.getElementById('filmPageView');
// Экран 3: страница личного кабинета пользователя
const profilePageView = document.getElementById('profilePageView');
// Контейнер сетки карточек каталога
const moviesGrid = document.getElementById('moviesGrid');
// Блок индикатора загрузки (спиннера)
const loaderBox = document.getElementById('loaderBox');
// Блок отображения сетевой ошибки с кнопкой «Повторить запрос»
const errorBox = document.getElementById('errorBox');
// Текст сообщения внутри блока ошибки
const errorText = document.getElementById('errorText');
// Блок пустого результата поиска или пустого списка избранного
const emptyBox = document.getElementById('emptyBox');
// Главный заголовок раздела над панелью поиска
const sectionTitle = document.getElementById('sectionTitle');
// Поле ввода поискового запроса
const searchInput = document.getElementById('searchInput');
// Кнопка очистки поисковой строки («✕»)
const clearSearchBtn = document.getElementById('clearSearchBtn');
// Сообщение об ошибке валидации поискового запроса
const searchErrorMsg = document.getElementById('searchErrorMsg');
// Выпадающий список сортировки (<select>)
const sortSelect = document.getElementById('sortSelect');
// Выпадающая панель фильтров (жанры, страны, киноплёнка годов)
const filterPanel = document.getElementById('filterPanel');
// Цветной индикатор-точка на кнопке «Фильтры»
const activeFilterDot = document.getElementById('activeFilterDot');
// Модальное окно быстрого просмотра карточки
const quickModal = document.getElementById('quickModal');
// Модальное окно входа и регистрации
const authModal = document.getElementById('authModal');
// Модальное окно настройки пользовательского API-ключа
const apiKeyModal = document.getElementById('apiKeyModal');

// Функция-обёртка debounce для отложенного запуска поиска (предотвращает лишние перерисовки DOM при быстром вводе)
function debounce(fn, delay = 350) {
  // Переменная для хранения идентификатора активного таймера в замыкании
  let timerId;
  // Возвращаем новую функцию-обёртку, принимающую любые аргументы вызова
  return (...args) => {
    // Сбрасываем предыдущий таймер, если пользователь нажал следующую клавишу раньше чем через 350 мс
    clearTimeout(timerId);
    // Запускаем новый таймер, который вызовет целевую функцию fn только после паузы в наборе текста
    timerId = setTimeout(() => fn(...args), delay);
  };
}

// Функция применения цветовой темы оформления ('dark' или 'light') ко всему документу
function applyTheme(theme) {
  // Устанавливаем атрибут data-theme на корневой тег <html> (CSS-переменные мгновенно переключают цвета)
  document.documentElement.setAttribute('data-theme', theme);
  // Проверяем, является ли выбранная тема тёмной
  const isDark = theme === 'dark';
  // Находим элемент SVG-иконки переключателя темы (если используется)
  const iconEl = document.getElementById('themeIconSvg');
  // Находим текстовую подпись внутри капсулы переключателя темы в шапке
  const labelEl = document.getElementById('themeLabel');
  // Если элемент иконки найден — подставляем контуры луны или солнца
  if (iconEl) iconEl.innerHTML = isDark ? MOON_SVG : SUN_SVG;
  // Обновляем текст кнопки в шапке в зависимости от активной темы
  if (labelEl) labelEl.textContent = isDark ? 'Тёмная тема' : 'Светлая тема';
  // Сохраняем выбранную тему в localStorage, чтобы она восстановилась после перезагрузки страницы
  saveTheme(theme);
}

// Функция обновления внешнего вида кнопки «API-ключ» в шапке сайта
function updateApiKeyButtonUI() {
  // Проверяем, сохранён ли пользовательский ключ в localStorage
  const hasKey = Boolean(getKpApiKey());
  // Находим текстовую подпись внутри кнопки API-ключа
  const label = document.getElementById('apiKeyBtnLabel');
  // Находим саму кнопку-капсулу API-ключа
  const btn = document.getElementById('apiKeyOpenBtn');
  // Если подпись найдена — меняем её текст на «OMDb: активен» при наличии ключа
  if (label) {
    label.textContent = hasKey ? 'OMDb: активен' : 'API-ключ';
  }
  // Если кнопка найдена — добавляем или убираем класс подсветки .is-active
  if (btn) {
    btn.classList.toggle('is-active', hasKey);
  }
}

// Функция синхронизации состояния текущего пользователя и его избранного с данными из localStorage
function syncUserState() {
  // Загружаем объект активной сессии пользователя (или null, если пользователь гость)
  state.currentUser = getCurrentUser();
  // Загружаем массив ID избранных произведений пользователя (или пустой массив для гостя)
  state.favorites = state.currentUser ? getUserFavorites(state.currentUser.id) : [];
  // Обновляем имя пользователя и счётчик избранного в шапке интерфейса
  updateHeaderUserUI(state.currentUser, state.favorites.length);
}

// Функция переключения визуального состояния каталога: загрузка ('loader'), ошибка ('error'), пусто ('empty') или сетка ('grid')
function showStatus(type, message = '') {
  // Показывает спиннер загрузки только если type === 'loader', иначе скрывает классом hidden
  loaderBox.classList.toggle('hidden', type !== 'loader');
  // Показывает блок сетевой ошибки только если type === 'error'
  errorBox.classList.toggle('hidden', type !== 'error');
  // Показывает уведомление о пустом списке только если type === 'empty'
  emptyBox.classList.toggle('hidden', type !== 'empty');
  // Показывает сетку карточек каталога только если type === 'grid'
  moviesGrid.classList.toggle('hidden', type !== 'grid');

  // Если передано состояние ошибки — безопасно выводим текст ошибки через textContent (защита от XSS)
  if (type === 'error') errorText.textContent = message;
  // Если список пуст — безопасно выводим поясняющее сообщение пользователю
  if (type === 'empty') document.getElementById('emptyText').textContent = message;
}

// Переключение SPA-интерфейса на Экран 1: основной каталог произведений
function showCatalogView() {
  // Скрываем полную страницу фильма
  filmPageView.classList.add('hidden');
  // Скрываем страницу личного кабинета
  if (profilePageView) profilePageView.classList.add('hidden');
  // Показываем главный каталог
  catalogView.classList.remove('hidden');
}

// Переключение SPA-интерфейса на Экран 2: полноценная страница выбранного произведения
function showFilmPageView() {
  // Скрываем основной каталог
  catalogView.classList.add('hidden');
  // Скрываем страницу личного кабинета
  if (profilePageView) profilePageView.classList.add('hidden');
  // Показываем детальную страницу фильма/сериала
  filmPageView.classList.remove('hidden');
  // Плавно прокручиваем страницу в самый верх
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Переключение SPA-интерфейса на Экран 3: страница личного кабинета пользователя
function showProfilePageView() {
  // Скрываем основной каталог
  catalogView.classList.add('hidden');
  // Скрываем детальную страницу фильма
  filmPageView.classList.add('hidden');
  // Показываем экран личного кабинета
  if (profilePageView) profilePageView.classList.remove('hidden');
  // Плавно прокручиваем страницу в самый верх
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Проверка соответствия года выпуска карточки выбранному фильтру на киноплёнке
function matchesYearFilter(itemYear, yearFilter) {
  // Если выбран кадр «Все годы» — подходит любое произведение
  if (yearFilter === 'all') return true;
  // Если выбран кадр «До 1980» ('classic') — проверяем, что год строго меньше 1980
  if (yearFilter === 'classic') return itemYear < 1980;
  // Если выбран диапазон десятилетия (например, '2015-2019') — разбиваем строку по дефису на границы [from, to]
  if (yearFilter.includes('-')) {
    const [from, to] = yearFilter.split('-').map(Number);
    // Проверяем попадание года выпуска внутрь диапазона включительно
    return itemYear >= from && itemYear <= to;
  }
  // Иначе сравниваем точное совпадение с конкретным выбранным годом (например, 2024)
  return itemYear === Number(yearFilter);
}

// Получение исходного массива карточек для текущей открытой категории
function getCurrentSourceList() {
  // Если открыта вкладка «Моё избранное» — собираем объекты карточек по сохранённым ID из state.favorites
  if (state.category === 'favorites') {
    // Создаём Map для быстрого поиска карточки по её ID за O(1)
    const byId = new Map(state.allLoadedItems.map((item) => [item.id, item]));
    // Преобразуем массив ID избранного в массив объектов карточек и отбрасываем ненайденные
    return state.favorites.map((id) => byId.get(id)).filter(Boolean);
  }
  // Для обычных разделов возвращаем закэшированный список из state.cache
  return state.cache[state.category] || [];
}

// Главная функция фильтрации, сортировки и отрисовки карточек каталога
function applyFiltersAndRender() {
  // Получаем исходный список произведений для активной вкладки
  const source = getCurrentSourceList();

  // Если гость открыл вкладку «Избранное» без входа в аккаунт — показываем приглашение авторизоваться
  if (state.category === 'favorites' && !state.currentUser) {
    showStatus('empty', 'Войдите в личный кабинет, чтобы сохранять фильмы, сериалы и мультфильмы в «Избранное».');
    return;
  }

  // Фильтруем массив произведений одновременно по 4 критериям (поиск + жанр + страна + год)
  let filtered = source.filter((item) => {
    // Критерий 1: совпадение поискового запроса с русским или оригинальным названием (без учёта регистра)
    const matchesSearch =
      !state.searchQuery ||
      item.title.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      (item.originalTitle && item.originalTitle.toLowerCase().includes(state.searchQuery.toLowerCase()));

    // Критерий 2: наличие выбранного жанра в массиве жанров карточки
    const matchesGenre =
      state.appliedFilters.genre === 'all' || item.genres.includes(state.appliedFilters.genre);

    // Критерий 3: совпадение страны производства
    const matchesCountry =
      state.appliedFilters.country === 'all' || item.country === state.appliedFilters.country;

    // Критерий 4: попадание года выпуска в выбранный фильтр киноплёнки
    const matchesYear = matchesYearFilter(item.year, state.appliedFilters.year);

    // Карточка попадает в выдачу только при выполнении всех четырёх условий
    return matchesSearch && matchesGenre && matchesCountry && matchesYear;
  });

  // Сортируем отфильтрованный список (создаём копию [...filtered], чтобы не мутировать исходный кэш)
  if (state.sortBy === 'rating-desc') {
    // По рейтингу: от высокого к низкому
    filtered = [...filtered].sort((a, b) => b.rating - a.rating);
  } else if (state.sortBy === 'rating-asc') {
    // По рейтингу: от низкого к высокому
    filtered = [...filtered].sort((a, b) => a.rating - b.rating);
  } else if (state.sortBy === 'year-desc') {
    // По дате выхода: сначала новинки
    filtered = [...filtered].sort((a, b) => b.year - a.year);
  } else if (state.sortBy === 'year-asc') {
    // По дате выхода: сначала старые
    filtered = [...filtered].sort((a, b) => a.year - b.year);
  }

  // Если после фильтрации не осталось ни одной карточки — показываем соответствующее пустое состояние
  if (filtered.length === 0) {
    const msg =
      state.category === 'favorites'
        ? 'В вашем списке «Избранное» пока пусто. Нажмите ♡ на любой карточке, чтобы добавить!'
        : 'По вашему запросу ничего не найдено. Попробуйте изменить фильтры или строку поиска.';
    showStatus('empty', msg);
    return;
  }

  // Переключаем экран в режим отображения сетки карточек
  showStatus('grid');
  // Передаём отфильтрованный массив в ui.js для генерации DOM-карточек и навешивания обработчиков клика
  renderCatalogGrid(moviesGrid, filtered, state.favorites, {
    onCardClick: handleOpenQuickView,
    onFavClick: handleToggleFavorite
  });
}

// Функция объединения вновь загруженных карточек раздела в общий справочник state.allLoadedItems без дубликатов
function mergeIntoAllItems(items) {
  // Создаём коллекцию Map из уже загруженных карточек (ключ — ID произведения, значение — сам объект)
  const map = new Map(state.allLoadedItems.map((i) => [i.id, i]));
  // Добавляем или обновляем каждую новую карточку в Map (гарантирует уникальность по ID)
  items.forEach((item) => map.set(item.id, item));
  // Преобразуем значения Map обратно в единый массив всех известных приложению карточек
  state.allLoadedItems = Array.from(map.values());

  // Если у пользователя есть избранные произведения, синхронизируем их полные объекты с кэшем localStorage
  if (state.favorites.length > 0) {
    // Отбираем только те карточки, ID которых есть в списке избранного текущего пользователя
    const favItemsToCache = state.allLoadedItems.filter((item) => state.favorites.includes(item.id));
    // Сохраняем полные карточки избранного в localStorage, чтобы они мгновенно открывались после F5
    cacheFavoriteItems(favItemsToCache);
  }
}

// Асинхронная функция умной дозагрузки недостающих категорий, если пользователь открыл «Избранное» сразу после F5
async function ensureFavoritesLoaded() {
  // Выходим, если пользователь не вошёл в аккаунт или его список избранного пуст
  if (!state.currentUser || state.favorites.length === 0) return;

  // Собираем множество (Set) всех ID карточек, которые уже есть в оперативной памяти или кэше localStorage
  const loadedIds = new Set(state.allLoadedItems.map((i) => i.id));
  // Находим ID избранных произведений, объекты которых ещё не загружены
  const missingIds = state.favorites.filter((id) => !loadedIds.has(id));
  // Если все избранные карточки уже на месте, сетевые запросы не требуются
  if (missingIds.length === 0) return;

  // Массив промисов для параллельной дозагрузки только тех категорий, откуда добавлены недостающие карточки
  const loaders = [];

  // Если среди недостающих ID есть фильмы (префикс 'mov-') и раздел ещё не загружен — ставим в очередь fetchMovies()
  if (missingIds.some((id) => id.startsWith('mov-')) && !state.cache.movies) {
    loaders.push(
      fetchMovies().then((data) => {
        state.cache.movies = data;
        mergeIntoAllItems(data);
      })
    );
  }
  // Если среди недостающих ID есть сериалы (префикс 'series-') — ставим в очередь загрузку сериалов из TVMaze API
  if (missingIds.some((id) => id.startsWith('series-')) && !state.cache.series) {
    loaders.push(
      fetchSeries().then((data) => {
        state.cache.series = data;
        mergeIntoAllItems(data);
      })
    );
  }
  // Если среди недостающих ID есть мультфильмы (префикс 'cartoons-') — ставим в очередь fetchCartoons()
  if (missingIds.some((id) => id.startsWith('cartoons-')) && !state.cache.cartoons) {
    loaders.push(
      fetchCartoons().then((data) => {
        state.cache.cartoons = data;
        mergeIntoAllItems(data);
      })
    );
  }
  // Если среди недостающих ID есть аниме (префикс 'anime-') — ставим в очередь fetchAnime()
  if (missingIds.some((id) => id.startsWith('anime-')) && !state.cache.anime) {
    loaders.push(
      fetchAnime().then((data) => {
        state.cache.anime = data;
        mergeIntoAllItems(data);
      })
    );
  }

  // Если сформирована хотя бы одна задача дозагрузки — показываем спиннер и ждём завершения всех запросов
  if (loaders.length > 0) {
    showStatus('loader');
    // Promise.allSettled ждёт завершения всех промисов, даже если один из внешних API временно недоступен
    await Promise.allSettled(loaders);
  }
}

// Главная асинхронная функция переключения и загрузки выбранного раздела каталога
async function loadCategoryData(category) {
  // Сохраняем выбранную категорию в глобальное состояние приложения
  state.category = category;
  // Переключаем экран на основной каталог (на случай, если были открыты профиль или страница фильма)
  showCatalogView();
  // Меняем главный заголовок над поиском согласно словарю CATEGORY_TITLES
  sectionTitle.textContent = CATEGORY_TITLES[category] || 'Каталог';

  // Подсвечиваем активную вкладку в шапке и снимаем класс active с остальных
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.category === category);
  });

  // Если выбрана вкладка «Избранное» — дозагружаем недостающие категории и отрисовываем список
  if (category === 'favorites') {
    await ensureFavoritesLoaded();
    applyFiltersAndRender();
    return;
  }

  // Если выбранный раздел уже загружен ранее в оперативный кэш state.cache — рисуем мгновенно без сети
  if (state.cache[category]) {
    applyFiltersAndRender();
    return;
  }

  // Показываем индикатор загрузки (спиннер) перед сетевым запросом
  showStatus('loader');
  // Оборачиваем загрузку в try...catch для перехвата ошибок сети или внешнего API
  try {
    // Временный массив для полученных данных раздела
    let data = [];
    // Вызываем соответствующую функцию загрузки из модуля api.js
    if (category === 'movies') data = await fetchMovies();
    else if (category === 'series') data = await fetchSeries();
    else if (category === 'cartoons') data = await fetchCartoons();
    else if (category === 'anime') data = await fetchAnime();

    // Сохраняем загруженный массив карточек в оперативный кэш памяти
    state.cache[category] = data;
    // Добавляем загруженные карточки в общий справочник state.allLoadedItems
    mergeIntoAllItems(data);
    // Применяем текущие фильтры/сортировку и отрисовываем сетку карточек
    applyFiltersAndRender();
  } catch (err) {
    // При сбое сети или таймауте показываем экран ошибки с кнопкой «Повторить запрос»
    showStatus('error', `Не удалось загрузить раздел: ${err.message}`);
  }
}

// Обработчик добавления или удаления произведения из списка «Избранное»
function handleToggleFavorite(itemId) {
  // Если пользователь не авторизован (гость) — открываем модальное окно входа с подсказкой
  if (!state.currentUser) {
    openAuthModal('login', 'Войдите или зарегистрируйтесь, чтобы добавлять в «Избранное».');
    return;
  }
  // Находим полный объект карточки по ID, чтобы закэшировать его в localStorage
  const itemObj = state.allLoadedItems.find((i) => i.id === itemId) || null;
  // Обновляем список избранного в хранилище и сохраняем актуальный массив ID в state.favorites
  state.favorites = toggleUserFavorite(state.currentUser.id, itemId, itemObj);
  // Обновляем счётчик избранного в шапке сайта
  updateHeaderUserUI(state.currentUser, state.favorites.length);

  // Если сейчас открыт экран каталога — перерисовываем сетку, чтобы обновились иконки сердечек
  if (!catalogView.classList.contains('hidden')) {
    applyFiltersAndRender();
  }
}

// Обработчик клика по карточке в каталоге: открытие модального окна быстрого просмотра
function handleOpenQuickView(item) {
  // Запоминаем выбранное произведение как активное
  state.activeItem = item;
  // Проверяем, находится ли это произведение в списке избранного пользователя
  const isFav = state.favorites.includes(item.id);
  // Отрисовываем содержимое модального окна быстрого просмотра и передаём колбэки кнопок
  renderQuickModal(document.getElementById('quickViewContent'), item, isFav, {
    // Колбэк нажатия на кнопку «В избранное» внутри модального окна
    onToggleFav: () => {
      handleToggleFavorite(item.id);
      // Перерисовываем модальное окно, чтобы текст кнопки сменился на «В избранном ♥»
      handleOpenQuickView(item);
    },
    // Колбэк нажатия на кнопку «Перейти →» для открытия полноценной страницы фильма
    onOpenFull: () => {
      quickModal.classList.add('hidden');
      handleOpenFilmPage(item);
    }
  });
  // Делаем модальное окно быстрого просмотра видимым
  quickModal.classList.remove('hidden');
}

// Асинхронный обработчик открытия полноценной страницы произведения с подгрузкой актёров и отзывов
async function handleOpenFilmPage(item) {
  // Запоминаем открытое произведение в state.activeItem (защита от гонки запросов при быстром переключении)
  state.activeItem = item;
  // Проверяем, добавлено ли произведение в «Избранное»
  const isFav = state.favorites.includes(item.id);
  // Загружаем список опубликованных рецензий для этого произведения из localStorage
  const reviews = getItemReviews(item.id);

  // Внутренняя функция отрисовки полной страницы с текущими имеющимися данными
  const openPageWithCurrentData = () => {
    renderFilmPage(
      document.getElementById('filmPageContent'),
      item,
      isFav,
      state.currentUser,
      reviews,
      {
        // Колбэк кнопки «В избранное» на странице фильма
        onToggleFav: () => {
          handleToggleFavorite(item.id);
          handleOpenFilmPage(item);
        },
        // Колбэк кнопки «Войти» на гостевом баннере блока рецензий
        onOpenAuth: () => openAuthModal('login'),
        // Колбэк отправки новой рецензии с валидацией текста и сохранением в localStorage
        onSubmitReview: ({ rating, text }) => {
          const check = validateReviewForm(text);
          if (!check.valid) return { ok: false, error: check.error };
          addItemReview(item.id, {
            itemTitle: item.title,
            userId: state.currentUser.id,
            authorName: state.currentUser.name,
            rating,
            text: text.trim()
          });
          // Перерисовываем страницу, чтобы новый отзыв сразу появился в списке
          handleOpenFilmPage(item);
          return { ok: true };
        }
      }
    );
  };

  // Сразу рисуем страницу с базовой информацией (без ожидания загрузки фото актёров)
  openPageWithCurrentData();
  // Переключаем экран на полную страницу произведения
  showFilmPageView();

  // Если это шоу из TVMaze API и актёры ещё не загружены — подгружаем каст из TVMaze Cast API
  if (item.tvmazeId && (!item.actors || item.actors.length === 0)) {
    const cast = await fetchSeriesCast(item.tvmazeId);
    // Проверяем, что пользователь всё ещё находится на этой же странице, и обновляем галерею актёров
    if (cast.length > 0 && state.activeItem?.id === item.id) {
      item.actors = cast;
      openPageWithCurrentData();
    }
  } else if (item.category === 'movies' && item.actors?.some((a) => !a.photo)) {
    // Если это фильм из локального JSON и у актёров нет фото — ищем их портреты в TVMaze и Википедии
    const withPhotos = await enrichActorsWithPhotos(item.actors);
    // Обновляем страницу фильма, если пользователь не ушёл с неё во время загрузки
    if (state.activeItem?.id === item.id) {
      item.actors = withPhotos;
      openPageWithCurrentData();
    }
  }
}

// Функция открытия полноценной страницы личного кабинета пользователя
function handleOpenProfilePage() {
  // Если пользователь не авторизован (гость) — вместо профиля открываем модальное окно входа
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }

  // Находим корневой контейнер внутри экрана личного кабинета (#profilePageView)
  const container = document.getElementById('profilePageContent');
  if (!container) return;

  // Собираем все рецензии, оставленные текущим пользователем по всем произведениям из localStorage
  const userReviews = getUserAllReviews(state.currentUser);

  // Отрисовываем интерфейс личного кабинета в ui.js и передаём все обработчики действий пользователя
  renderProfilePage(
    container,
    state.currentUser,
    state.favorites.length,
    userReviews,
    {
      // Колбэк сохранения изменений профиля (имя, email, биография, любимые фильмы)
      onSaveProfile: ({ name, email, bio, favoriteMoviesNote }) => {
        // Проверяем корректность имени и email (передаём фиктивный валидный пароль, так как он здесь не меняется)
        const check = validateAuthForm({ name, email, password: 'valid_password' }, true);
        if (!check.valid) return { ok: false, error: check.error };

        // Обновляем профиль в localStorage с проверкой уникальности нового email
        const res = updateUserProfile(state.currentUser.id, {
          name,
          email,
          bio,
          favoriteMoviesNote
        });
        // Если сохранение прошло успешно — обновляем состояние state.currentUser и имя в шапке
        if (res.ok) {
          syncUserState();
        }
        return res;
      },
      // Колбэк перехода к странице фильма при клике на отзыв в истории рецензий личного кабинета
      onOpenItemById: async (targetId) => {
        // Определяем нужную категорию по префиксу ID ('mov-', 'series-', 'cartoons-', 'anime-') и догружаем её при необходимости
        if (targetId.startsWith('mov-') && !state.cache.movies) {
          const m = await fetchMovies();
          state.cache.movies = m;
          mergeIntoAllItems(m);
        } else if (targetId.startsWith('series-') && !state.cache.series) {
          const s = await fetchSeries();
          state.cache.series = s;
          mergeIntoAllItems(s);
        } else if (targetId.startsWith('cartoons-') && !state.cache.cartoons) {
          const c = await fetchCartoons();
          state.cache.cartoons = c;
          mergeIntoAllItems(c);
        } else if (targetId.startsWith('anime-') && !state.cache.anime) {
          const a = await fetchAnime();
          state.cache.anime = a;
          mergeIntoAllItems(a);
        }

        // Ищем загруженный объект произведения в общем справочнике и открываем его страницу
        const found = state.allLoadedItems.find((it) => it.id === targetId);
        if (found) {
          handleOpenFilmPage(found);
        } else {
          // Если произведение не найдено, возвращаем пользователя в каталог
          showCatalogView();
          applyFiltersAndRender();
        }
      },
      // Колбэк кнопки перехода во вкладку «Моё избранное» из карточки статистики профиля
      onOpenFavoritesTab: () => {
        loadCategoryData('favorites');
      },
      // Колбэк кнопки «Выйти из аккаунта» в личном кабинете
      onLogout: () => {
        logoutUser();
        syncUserState();
        showCatalogView();
        applyFiltersAndRender();
      }
    }
  );

  // Переключаем видимый экран SPA на личный кабинет
  showProfilePageView();
}

// Функция открытия модального окна авторизации и регистрации (initialMode: 'login' или 'register')
function openAuthModal(initialMode = 'login', notice = '') {
  // Отрисовываем форму входа/регистрации в модальном окне и передаём обработчики отправки
  renderAuthModal(document.getElementById('authModalContent'), state.currentUser, initialMode, notice, {
    // Колбэк отправки формы входа в существующий аккаунт
    onLogin: (formData) => {
      // Проверяем формат email и минимальную длину пароля (флаг isRegister = false)
      const check = validateAuthForm(formData, false);
      if (!check.valid) return { ok: false, error: check.error };
      // Выполняем вход через storage.js
      const res = loginUser(formData);
      if (!res.ok) return res;
      // Синхронизируем шапку и список избранного вошедшего пользователя
      syncUserState();
      // Закрываем модальное окно авторизации
      authModal.classList.add('hidden');
      // Обновляем текущую категорию (чтобы подсветились избранные карточки пользователя)
      loadCategoryData(state.category);
      return { ok: true };
    },
    // Колбэк отправки формы регистрации нового пользователя
    onRegister: (formData) => {
      // Проверяем имя, email и пароль (флаг isRegister = true)
      const check = validateAuthForm(formData, true);
      if (!check.valid) return { ok: false, error: check.error };
      // Создаём нового пользователя и автоматически начинаем сессию
      const res = registerUser(formData);
      if (!res.ok) return res;
      // Обновляем состояние пользователя и счётчик в шапке
      syncUserState();
      // Закрываем модальное окно
      authModal.classList.add('hidden');
      // Обновляем каталог
      loadCategoryData(state.category);
      return { ok: true };
    },
    // Колбэк выхода из аккаунта из мини-карточки модального окна
    onLogout: () => {
      logoutUser();
      syncUserState();
      authModal.classList.add('hidden');
      showCatalogView();
      applyFiltersAndRender();
    }
  });
  // Показываем модальное окно авторизации поверх страницы
  authModal.classList.remove('hidden');
}

// Функция открытия модального окна настройки пользовательского API-ключа (OMDb / ПоискКино)
function openApiKeyModal() {
  // Находим внутренний контейнер модального окна настройки ключа
  const container = document.getElementById('apiKeyModalContent');
  // Считываем ранее сохранённый ключ из localStorage (если он уже задан)
  const currentKey = getKpApiKey();

  // Формируем HTML-разметку формы ввода и очистки ключа (кнопка «Очистить ключ» видна, только если ключ уже сохранён)
  container.innerHTML = `
    <h2 style="margin-bottom:8px;">Автозагрузка обложек (OMDb API)</h2>
    <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:14px;">
      Вставьте бесплатный 8-значный ключ от <strong>OMDb API</strong> (активированный по ссылке из письма), чтобы автоматически загрузить обложки фильмов. Ключ хранится только в <code>localStorage</code> вашего браузера и отсутствует в коде проекта.
    </p>
    <form class="auth-form" id="kpKeyForm">
      <div class="form-group">
        <label for="kpKeyInput">Ключ OMDb API (apikey)</label>
        <input type="text" id="kpKeyInput" class="form-input" placeholder="Например: f6c13c32" />
      </div>
      <p class="validation-msg hidden" id="kpKeyStatus"></p>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button type="submit" class="btn btn--primary" style="flex:1; justify-content:center;">Сохранить и загрузить обложки</button>
        ${currentKey ? '<button type="button" class="btn btn--ghost" id="kpKeyClearBtn">Очистить ключ</button>' : ''}
      </div>
    </form>
  `;

  // Находим элементы формы внутри созданного модального окна
  const form = container.querySelector('#kpKeyForm');
  const input = container.querySelector('#kpKeyInput');
  const statusEl = container.querySelector('#kpKeyStatus');
  const clearBtn = container.querySelector('#kpKeyClearBtn');

  // Подставляем текущий сохранённый ключ в поле ввода (безопасно через свойство .value)
  input.value = currentKey;

  // Обработчик сохранения нового API-ключа при отправке формы
  form.addEventListener('submit', async (e) => {
    // Отменяем стандартную перезагрузку страницы при отправке формы
    e.preventDefault();
    const val = input.value.trim();
    // Если поле пустое — показываем предупреждение и не закрываем окно
    if (!val) {
      statusEl.textContent = 'Введите ключ OMDb API или нажмите «Очистить ключ».';
      statusEl.classList.remove('hidden');
      return;
    }
    // Сохраняем ключ в localStorage и обновляем статус кнопки в шапке
    saveKpApiKey(val);
    updateApiKeyButtonUI();
    apiKeyModal.classList.add('hidden');
    // Сбрасываем кэш фильмов и перезагружаем каталог, чтобы подтянуть обложки по новому ключу
    state.cache.movies = null;
    await loadCategoryData('movies');
  });

  // Если на экране есть кнопка «Очистить ключ» — вешаем на неё обработчик удаления ключа
  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      // Удаляем ключ из localStorage и возвращаем исходный вид кнопки в шапке
      saveKpApiKey('');
      updateApiKeyButtonUI();
      apiKeyModal.classList.add('hidden');
      state.cache.movies = null;
      await loadCategoryData('movies');
    });
  }

  // Показываем модальное окно настройки API-ключа
  apiKeyModal.classList.remove('hidden');
}

// Функция управления цветным индикатором-точкой на кнопке «Фильтры»
function updateFilterDot() {
  const { genre, country, year } = state.appliedFilters;
  // Проверяем, отличается ли хотя бы один применённый фильтр от значения по умолчанию ('all')
  const hasActive = genre !== 'all' || country !== 'all' || year !== 'all';
  // Показываем точку, если активен хотя бы один фильтр, иначе скрываем
  activeFilterDot.classList.toggle('hidden', !hasActive);
}


// 1. Считывает сохранённую тему из localStorage ('dark' или 'light') и применяет её ко всему документу
applyTheme(getSavedTheme());
// 2. Проверяет наличие пользовательского ключа API в localStorage и обновляет текст/подсветку кнопки в шапке
updateApiKeyButtonUI();
// 3. Восстанавливает сессию авторизованного пользователя, его список избранного и обновляет счётчик в шапке
syncUserState();
// 4. Подключает все обработчики событий (клики по вкладкам, поиск с debounce, фильтры, сортировка, модальные окна)
initEvents();
// 5. Запускает стартовую загрузку и отрисовку каталога фильмов при открытии страницы
loadCategoryData('movies');

