// Модуль работы с localStorage (тема, пользователи, профиль, избранное, оценки, рецензии, пользовательский API-ключ)

// Словарь изолированных ключей хранилища браузера (предотвращает конфликты с другими сайтами на домене)
const KEYS = {
  // Ключ выбранной цветовой темы ('dark' или 'light')
  THEME: 'kinolenta_theme',
  // Ключ массива всех зарегистрированных пользователей
  USERS: 'kinolenta_users',
  // Ключ текущей активной сессии авторизованного пользователя
  CURRENT_USER: 'kinolenta_current_user',
  // Ключ словаря избранного (формат: { userId: ['mov-1', 'series-2'] })
  FAVORITES: 'kinolenta_favorites',
  // Ключ кэша полных объектов карточек, добавленных в избранное (чтобы не пропадали после F5)
  FAVORITE_ITEMS: 'kinolenta_favorite_items',
  // Ключ словаря рецензий (формат: { itemId: [объектОтзыва1, объектОтзыва2] })
  REVIEWS: 'kinolenta_reviews',
  // Ключ пользовательского токена OMDb / ПоискКино API
  KP_API_KEY: 'kinolenta_kp_api_key',
  // Ключ кэша загруженных ссылок на обложки фильмов
  KP_POSTER_CACHE: 'kinolenta_kp_poster_cache'
};

// Безопасное чтение и разбор JSON из localStorage с защитой от повреждённых данных
function safeReadJSON(key, fallback) {
  // Оборачиваем чтение в try...catch, чтобы битый JSON не сломал всё приложение
  try {
    // Получаем сырую строку из localStorage по переданному ключу
    const raw = localStorage.getItem(key);
    // Если по ключу ничего не сохранено, возвращаем значение по умолчанию (fallback)
    if (!raw) return fallback;
    // Преобразуем JSON-строку обратно в JavaScript-объект или массив
    return JSON.parse(raw);
  } catch (err) {
    // Выводим предупреждение в консоль разработчика при ошибке парсинга
    console.warn(`Повреждённые данные в localStorage по ключу "${key}", сброс к значениям по умолчанию.`);
    // Удаляем повреждённую запись из хранилища
    localStorage.removeItem(key);
    // Возвращаем безопасное значение по умолчанию
    return fallback;
  }
}

// Безопасная сериализация и запись данных в localStorage
function safeWriteJSON(key, value) {
  // Оборачиваем запись в try...catch (например, на случай переполнения квоты памяти браузера)
  try {
    // Преобразуем объект/массив в JSON-строку и сохраняем под указанным ключом
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // Логируем ошибку записи в консоль без падения интерфейса
    console.error('Ошибка записи в localStorage:', err);
  }
}

// Тема оформления
// Экспортируемая функция чтения сохранённой темы оформления при загрузке страницы
export function getSavedTheme() {
  // Читаем строку темы из localStorage
  const theme = localStorage.getItem(KEYS.THEME);
  // Возвращаем 'light', если выбрана светлая тема, иначе по умолчанию 'dark'
  return theme === 'light' ? 'light' : 'dark';
}

// Экспортируемая функция сохранения выбранной пользователем темы в localStorage
export function saveTheme(theme) {
  // Записываем значение 'dark' или 'light' в хранилище
  localStorage.setItem(KEYS.THEME, theme);
}

// Пользовательский ключ API (не хранится в коде!)
// Экспортируемая функция получения ключа OMDb API из localStorage
export function getKpApiKey() {
  // Возвращаем очищенную от пробелов строку ключа или пустую строку, если ключ не задан
  return (localStorage.getItem(KEYS.KP_API_KEY) || '').trim();
}

// Экспортируемая функция сохранения или удаления пользовательского ключа OMDb API
export function saveKpApiKey(apiKey) {
  // Убираем случайные пробелы по краям введённого ключа
  const clean = (apiKey || '').trim();
  // Если ключ не пустой — сохраняем его в localStorage
  if (clean) {
    // Записываем ключ в браузер пользователя
    localStorage.setItem(KEYS.KP_API_KEY, clean);
  } else {
    // Если передана пустая строка — удаляем ключ из хранилища
    localStorage.removeItem(KEYS.KP_API_KEY);
  }
}

// Кэш уже загруженных постеров
// Экспортируемая функция получения словаря закэшированных обложек фильмов
export function getPosterCache() {
  // Читаем объект кэша или возвращаем пустой объект {}
  return safeReadJSON(KEYS.KP_POSTER_CACHE, {});
}

// Экспортируемая функция сохранения ссылки на найденный постер в кэш по ID фильма
export function savePosterToCache(movieId, posterUrl) {
  // Прерываем выполнение, если не передан ID фильма или ссылка на картинку
  if (!movieId || !posterUrl) return;
  // Загружаем текущий объект кэша постеров
  const cache = getPosterCache();
  // Записываем ссылку на обложку под ключом movieId
  cache[movieId] = posterUrl;
  // Сохраняем обновлённый кэш обратно в localStorage
  safeWriteJSON(KEYS.KP_POSTER_CACHE, cache);
}

// Пользователи и сессия
// Экспортируемая функция получения данных текущего авторизованного пользователя (или null для гостя)
export function getCurrentUser() {
  // Читаем объект текущей сессии из localStorage
  return safeReadJSON(KEYS.CURRENT_USER, null);
}

// Экспортируемая функция регистрации нового пользователя и автоматического входа в аккаунт
export function registerUser({ name, email, password }) {
  // Загружаем список всех зарегистрированных аккаунтов
  const users = safeReadJSON(KEYS.USERS, []);
  // Проверяем, не занят ли указанный email другим пользователем (без учёта регистра)
  const exists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
  // Если почта уже зарегистрирована — возвращаем ошибку
  if (exists) {
    // Сообщаем об ошибке дубликата email
    return { ok: false, error: 'Пользователь с таким email уже зарегистрирован.' };
  }
  // Формируем объект новой учётной записи с уникальным ID на основе текущей метки времени
  const newUser = {
    // Генерируем уникальный идентификатор пользователя
    id: 'user-' + Date.now(),
    // Сохраняем очищенное имя
    name: name.trim(),
    // Приводим email к нижнему регистру и убираем пробелы
    email: email.trim().toLowerCase(),
    // Сохраняем пароль учётной записи
    password,
    // Инициализируем пустое поле биографии для профиля
    bio: '',
    // Инициализируем пустое поле любимых киновселенных для профиля
    favoriteMoviesNote: ''
  };
  // Добавляем нового пользователя в общий массив
  users.push(newUser);
  // Сохраняем обновлённый список пользователей в localStorage
  safeWriteJSON(KEYS.USERS, users);
  // Создаём публичный объект сессии без пароля (безопасная практика)
  const publicUser = {
    // Переносим ID пользователя
    id: newUser.id,
    // Переносим имя
    name: newUser.name,
    // Переносим email
    email: newUser.email,
    // Переносим биографию
    bio: newUser.bio,
    // Переносим заметку о любимых фильмах
    favoriteMoviesNote: newUser.favoriteMoviesNote
  };
  // Записываем активную сессию в localStorage
  safeWriteJSON(KEYS.CURRENT_USER, publicUser);
  // Возвращаем успешный результат и объект пользователя
  return { ok: true, user: publicUser };
}

// Вход в существующий аккаунт по email и паролю
export function loginUser({ email, password }) {
  // Загружаем список всех зарегистрированных пользователей
  const users = safeReadJSON(KEYS.USERS, []);
  // Ищем пользователя с совпадающим email (без учёта регистра) и паролем
  const found = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
  );
  // Если совпадений нет — возвращаем ошибку авторизации
  if (!found) {
    // Сообщаем о неверных учётных данных
    return { ok: false, error: 'Неверный email или пароль.' };
  }
  // Формируем публичный объект сессии без поля password
  const publicUser = {
    // Идентификатор найденного пользователя
    id: found.id,
    // Имя пользователя
    name: found.name,
    // Email пользователя
    email: found.email,
    // Биография пользователя (или пустая строка)
    bio: found.bio || '',
    // Любимые киновселенные (или пустая строка)
    favoriteMoviesNote: found.favoriteMoviesNote || ''
  };
  // Сохраняем активную сессию в localStorage
  safeWriteJSON(KEYS.CURRENT_USER, publicUser);
  // Возвращаем успешный результат и данные пользователя
  return { ok: true, user: publicUser };
}

// Обновление данных профиля пользователя из личного кабинета
export function updateUserProfile(userId, { name, email, bio, favoriteMoviesNote }) {
  // Загружаем общий массив пользователей
  const users = safeReadJSON(KEYS.USERS, []);
  // Приводим новый email к нижнему регистру без пробелов
  const normalizedEmail = email.trim().toLowerCase();

  // Проверяем, не занят ли новый email другим аккаунтом (с другим userId)
  const duplicate = users.find((u) => u.email.toLowerCase() === normalizedEmail && u.id !== userId);
  // Если такой email уже есть у другого пользователя — отклоняем сохранение
  if (duplicate) {
    // Возвращаем текст ошибки
    return { ok: false, error: 'Этот email уже используется другим аккаунтом.' };
  }

  // Находим индекс редактируемого пользователя в массиве users
  const idx = users.findIndex((u) => u.id === userId);
  // Собираем объект обновлённых полей профиля
  const updatedFields = {
    // Новое очищенное имя
    name: name.trim(),
    // Новый нормализованный email
    email: normalizedEmail,
    // Обновлённая информация о себе
    bio: (bio || '').trim(),
    // Обновлённый список любимых фильмов/жанров
    favoriteMoviesNote: (favoriteMoviesNote || '').trim()
  };

  // Если пользователь найден в общем списке — обновляем его запись
  if (idx !== -1) {
    // Объединяем старые данные (включая пароль) с новыми полями
    users[idx] = { ...users[idx], ...updatedFields };
    // Сохраняем массив пользователей в localStorage
    safeWriteJSON(KEYS.USERS, users);
  }

  // Получаем текущую активную сессию
  const current = getCurrentUser();
  // Формируем обновлённый публичный объект текущего пользователя
  const publicUser = {
    // Сохраняем идентификатор
    id: userId,
    // Сохраняем остальные поля сессии
    ...(current || {}),
    // Перезаписываем обновлённые поля профиля
    ...updatedFields
  };
  // Обновляем активную сессию в localStorage
  safeWriteJSON(KEYS.CURRENT_USER, publicUser);
  // Возвращаем успешный результат и обновлённый профиль
  return { ok: true, user: publicUser };
}

// Выход пользователя из аккаунта
export function logoutUser() {
  // Удаляем ключ текущей сессии из localStorage (данные аккаунта и избранное при этом сохраняются)
  localStorage.removeItem(KEYS.CURRENT_USER);
}

// Избранное (привязано к конкретному пользователю)
// Получение массива ID избранных произведений конкретного пользователя
export function getUserFavorites(userId) {
  // Для неавторизованного гостя возвращаем пустой массив
  if (!userId) return [];
  // Читаем общий словарь избранного по всем пользователям
  const allFavs = safeReadJSON(KEYS.FAVORITES, {});
  // Возвращаем массив ID для данного userId или пустой массив
  return Array.isArray(allFavs[userId]) ? allFavs[userId] : [];
}

// Получение всех закэшированных объектов карточек избранного из localStorage
export function getSavedFavoriteItems() {
  // Читаем словарь сохранённых карточек { itemId: itemObj }
  const map = safeReadJSON(KEYS.FAVORITE_ITEMS, {});
  // Возвращаем массив самих объектов карточек
  return map && typeof map === 'object' ? Object.values(map) : [];
}

// Сохранение массива карточек в локальный кэш избранного
export function cacheFavoriteItems(items) {
  // Выходим, если передан не массив или он пустой
  if (!Array.isArray(items) || items.length === 0) return;
  // Загружаем текущий словарь закэшированных карточек
  const map = safeReadJSON(KEYS.FAVORITE_ITEMS, {});
  // Проходим по каждой карточке и сохраняем её под своим уникальным id
  items.forEach((item) => {
    // Проверяем корректность объекта карточки
    if (item && item.id) {
      // Записываем или обновляем карточку в словаре
      map[item.id] = item;
    }
  });
  // Сохраняем обновлённый кэш карточек в localStorage
  safeWriteJSON(KEYS.FAVORITE_ITEMS, map);
}

// Добавление или удаление произведения из списка «Избранное» пользователя
export function toggleUserFavorite(userId, itemId, itemObj = null) {
  // Если пользователь не авторизован — возвращаем пустой список
  if (!userId) return [];
  // Загружаем общий словарь избранного
  const allFavs = safeReadJSON(KEYS.FAVORITES, {});
  // Получаем текущий список ID избранного для данного пользователя
  const current = Array.isArray(allFavs[userId]) ? allFavs[userId] : [];
  // Ищем индекс произведения в списке избранного
  const index = current.indexOf(itemId);

  // Если произведения ещё нет в избранном (index === -1) — добавляем его
  if (index === -1) {
    // Добавляем ID в список избранного пользователя
    current.push(itemId);
    // Если передан полный объект карточки — кэшируем его в localStorage (для мгновенной загрузки после F5)
    if (itemObj && itemObj.id) {
      // Читаем текущий кэш карточек
      const savedMap = safeReadJSON(KEYS.FAVORITE_ITEMS, {});
      // Сохраняем объект карточки по её ID
      savedMap[itemObj.id] = itemObj;
      // Записываем обновлённый кэш в хранилище
      safeWriteJSON(KEYS.FAVORITE_ITEMS, savedMap);
    }
  } else {
    // Если произведение уже было в избранном — удаляем его по найденному индексу
    current.splice(index, 1);
  }

  // Обновляем список избранного для данного пользователя в общем словаре
  allFavs[userId] = current;
  // Сохраняем словарь избранного в localStorage
  safeWriteJSON(KEYS.FAVORITES, allFavs);
  // Возвращаем актуальный массив ID избранного
  return current;
}

// Рецензии и оценки
// Получение списка всех рецензий для конкретного фильма/сериала по его ID
export function getItemReviews(itemId) {
  // Читаем общий словарь рецензий из localStorage
  const allReviews = safeReadJSON(KEYS.REVIEWS, {});
  // Возвращаем массив отзывов для данного itemId или пустой массив
  return Array.isArray(allReviews[itemId]) ? allReviews[itemId] : [];
}

// Добавление новой рецензии и оценки к произведению
export function addItemReview(itemId, reviewData) {
  // Читаем общий словарь рецензий
  const allReviews = safeReadJSON(KEYS.REVIEWS, {});
  // Получаем текущий список отзывов этого произведения
  const list = Array.isArray(allReviews[itemId]) ? allReviews[itemId] : [];
  // Добавляем новый отзыв в начало списка (unshift), чтобы свежие отзывы были сверху
  list.unshift({
    // Генерируем уникальный идентификатор рецензии
    id: 'rev-' + Date.now(),
    // Сохраняем ID произведения (для перехода из личного кабинета)
    itemId,
    // Сохраняем название произведения (для отображения в личном кабинете)
    itemTitle: reviewData.itemTitle || 'Тайтл из каталога',
    // Сохраняем ID автора рецензии
    userId: reviewData.userId,
    // Сохраняем имя автора рецензии
    authorName: reviewData.authorName,
    // Приводим оценку к числовому типу (от 1 до 10)
    rating: Number(reviewData.rating),
    // Сохраняем текст самой рецензии
    text: reviewData.text,
    // Форматируем текущую дату публикации в российском формате (ДД.ММ.ГГГГ)
    date: new Date().toLocaleDateString('ru-RU')
  });
  // Записываем обновлённый список отзывов обратно в словарь по ключу itemId
  allReviews[itemId] = list;
  // Сохраняем словарь всех рецензий в localStorage
  safeWriteJSON(KEYS.REVIEWS, allReviews);
  // Возвращаем обновлённый список рецензий произведения
  return list;
}

// Сбор всех рецензий, оставленных конкретным пользователем по всем произведениям (для личного кабинета)
export function getUserAllReviews(user) {
  // Если пользователь не передан — возвращаем пустой массив
  if (!user) return [];
  // Читаем общий словарь рецензий по всем произведениям
  const allReviews = safeReadJSON(KEYS.REVIEWS, {});
  // Создаём результирующий массив отзывов пользователя
  const result = [];

  // Перебираем все пары [itemId, массивОтзывов] в словаре
  Object.entries(allReviews).forEach(([itemId, reviewsList]) => {
    // Пропускаем некорректные записи
    if (!Array.isArray(reviewsList)) return;
    // Перебираем каждый отзыв конкретного произведения
    reviewsList.forEach((rev) => {
      // Проверяем принадлежность отзыва текущему пользователю по userId (или по имени для совместимости)
      if ((rev.userId && rev.userId === user.id) || (!rev.userId && rev.authorName === user.name)) {
        // Добавляем отзыв в итоговый список личного кабинета
        result.push({
          // Копируем все поля рецензии
          ...rev,
          // Гарантируем наличие поля itemId для кнопки перехода на страницу фильма
          itemId: rev.itemId || itemId
        });
      }
    });
  });

  // Возвращаем список всех рецензий пользователя
  return result;
}
