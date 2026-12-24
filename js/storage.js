// Модуль работы с localStorage (тема, пользователи, профиль, избранное, оценки, рецензии, пользовательский API-ключ)

const KEYS = {
  THEME: 'kinolenta_theme',
  USERS: 'kinolenta_users',
  CURRENT_USER: 'kinolenta_current_user',
  FAVORITES: 'kinolenta_favorites',
  FAVORITE_ITEMS: 'kinolenta_favorite_items',
  REVIEWS: 'kinolenta_reviews',
  KP_API_KEY: 'kinolenta_kp_api_key',
  KP_POSTER_CACHE: 'kinolenta_kp_poster_cache'
};

function safeReadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Повреждённые данные в localStorage по ключу "${key}", сброс к значениям по умолчанию.`);
    localStorage.removeItem(key);
    return fallback;
  }
}

function safeWriteJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Ошибка записи в localStorage:', err);
  }
}

// Тема оформления
export function getSavedTheme() {
  const theme = localStorage.getItem(KEYS.THEME);
  return theme === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme) {
  localStorage.setItem(KEYS.THEME, theme);
}

// Пользовательский ключ API (не хранится в коде!)
export function getKpApiKey() {
  return (localStorage.getItem(KEYS.KP_API_KEY) || '').trim();
}

export function saveKpApiKey(apiKey) {
  const clean = (apiKey || '').trim();
  if (clean) {
    localStorage.setItem(KEYS.KP_API_KEY, clean);
  } else {
    localStorage.removeItem(KEYS.KP_API_KEY);
  }
}

// Кэш уже загруженных постеров
export function getPosterCache() {
  return safeReadJSON(KEYS.KP_POSTER_CACHE, {});
}

export function savePosterToCache(movieId, posterUrl) {
  if (!movieId || !posterUrl) return;
  const cache = getPosterCache();
  cache[movieId] = posterUrl;
  safeWriteJSON(KEYS.KP_POSTER_CACHE, cache);
}

// Пользователи и сессия
export function getCurrentUser() {
  return safeReadJSON(KEYS.CURRENT_USER, null);
}

export function registerUser({ name, email, password }) {
  const users = safeReadJSON(KEYS.USERS, []);
  const exists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return { ok: false, error: 'Пользователь с таким email уже зарегистрирован.' };
  }
  const newUser = {
    id: 'user-' + Date.now(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    bio: '',
    favoriteMoviesNote: ''
  };
  users.push(newUser);
  safeWriteJSON(KEYS.USERS, users);
  const publicUser = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    bio: newUser.bio,
    favoriteMoviesNote: newUser.favoriteMoviesNote
  };
  safeWriteJSON(KEYS.CURRENT_USER, publicUser);
  return { ok: true, user: publicUser };
}

export function loginUser({ email, password }) {
  const users = safeReadJSON(KEYS.USERS, []);
  const found = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
  );
  if (!found) {
    return { ok: false, error: 'Неверный email или пароль.' };
  }
  const publicUser = {
    id: found.id,
    name: found.name,
    email: found.email,
    bio: found.bio || '',
    favoriteMoviesNote: found.favoriteMoviesNote || ''
  };
  safeWriteJSON(KEYS.CURRENT_USER, publicUser);
  return { ok: true, user: publicUser };
}

export function updateUserProfile(userId, { name, email, bio, favoriteMoviesNote }) {
  const users = safeReadJSON(KEYS.USERS, []);
  const normalizedEmail = email.trim().toLowerCase();

  const duplicate = users.find((u) => u.email.toLowerCase() === normalizedEmail && u.id !== userId);
  if (duplicate) {
    return { ok: false, error: 'Этот email уже используется другим аккаунтом.' };
  }

  const idx = users.findIndex((u) => u.id === userId);
  const updatedFields = {
    name: name.trim(),
    email: normalizedEmail,
    bio: (bio || '').trim(),
    favoriteMoviesNote: (favoriteMoviesNote || '').trim()
  };

  if (idx !== -1) {
    users[idx] = { ...users[idx], ...updatedFields };
    safeWriteJSON(KEYS.USERS, users);
  }

  const current = getCurrentUser();
  const publicUser = {
    id: userId,
    ...(current || {}),
    ...updatedFields
  };
  safeWriteJSON(KEYS.CURRENT_USER, publicUser);
  return { ok: true, user: publicUser };
}

export function logoutUser() {
  localStorage.removeItem(KEYS.CURRENT_USER);
}

// Избранное (привязано к конкретному пользователю)
export function getUserFavorites(userId) {
  if (!userId) return [];
  const allFavs = safeReadJSON(KEYS.FAVORITES, {});
  return Array.isArray(allFavs[userId]) ? allFavs[userId] : [];
}

export function getSavedFavoriteItems() {
  const map = safeReadJSON(KEYS.FAVORITE_ITEMS, {});
  return map && typeof map === 'object' ? Object.values(map) : [];
}

export function cacheFavoriteItems(items) {
  if (!Array.isArray(items) || items.length === 0) return;
  const map = safeReadJSON(KEYS.FAVORITE_ITEMS, {});
  items.forEach((item) => {
    if (item && item.id) {
      map[item.id] = item;
    }
  });
  safeWriteJSON(KEYS.FAVORITE_ITEMS, map);
}

export function toggleUserFavorite(userId, itemId, itemObj = null) {
  if (!userId) return [];
  const allFavs = safeReadJSON(KEYS.FAVORITES, {});
  const current = Array.isArray(allFavs[userId]) ? allFavs[userId] : [];
  const index = current.indexOf(itemId);

  if (index === -1) {
    current.push(itemId);
    if (itemObj && itemObj.id) {
      const savedMap = safeReadJSON(KEYS.FAVORITE_ITEMS, {});
      savedMap[itemObj.id] = itemObj;
      safeWriteJSON(KEYS.FAVORITE_ITEMS, savedMap);
    }
  } else {
    current.splice(index, 1);
  }

  allFavs[userId] = current;
  safeWriteJSON(KEYS.FAVORITES, allFavs);
  return current;
}

// Рецензии и оценки
export function getItemReviews(itemId) {
  const allReviews = safeReadJSON(KEYS.REVIEWS, {});
  return Array.isArray(allReviews[itemId]) ? allReviews[itemId] : [];
}

export function addItemReview(itemId, reviewData) {
  const allReviews = safeReadJSON(KEYS.REVIEWS, {});
  const list = Array.isArray(allReviews[itemId]) ? allReviews[itemId] : [];
  list.unshift({
    id: 'rev-' + Date.now(),
    itemId,
    itemTitle: reviewData.itemTitle || 'Тайтл из каталога',
    userId: reviewData.userId,
    authorName: reviewData.authorName,
    rating: Number(reviewData.rating),
    text: reviewData.text,
    date: new Date().toLocaleDateString('ru-RU')
  });
  allReviews[itemId] = list;
  safeWriteJSON(KEYS.REVIEWS, allReviews);
  return list;
}

export function getUserAllReviews(user) {
  if (!user) return [];
  const allReviews = safeReadJSON(KEYS.REVIEWS, {});
  const result = [];

  Object.entries(allReviews).forEach(([itemId, reviewsList]) => {
    if (!Array.isArray(reviewsList)) return;
    reviewsList.forEach((rev) => {
      if ((rev.userId && rev.userId === user.id) || (!rev.userId && rev.authorName === user.name)) {
        result.push({
          ...rev,
          itemId: rev.itemId || itemId
        });
      }
    });
  });

  return result;
}
