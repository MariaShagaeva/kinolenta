// Модуль валидации пользовательского ввода (поиск, регистрация, вход, рецензии)

// Проверка поискового запроса
export function validateSearchQuery(rawQuery) {
  const query = rawQuery.trim();
  if (query.length === 0) {
    return { valid: true, value: '' };
  }
  if (query.length < 2) {
    return { valid: false, error: 'Введите минимум 2 символа для поиска.' };
  }
  if (query.length > 60) {
    return { valid: false, error: 'Поисковый запрос не должен превышать 60 символов.' };
  }
  const forbiddenPattern = /[<>{}$^=;]/;
  if (forbiddenPattern.test(query)) {
    return { valid: false, error: 'Запрос содержит недопустимые спецсимволы (<, >, {, }, $, =).' };
  }
  return { valid: true, value: query };
}

// Единая проверка формы входа и регистрации
export function validateAuthForm({ name = '', email = '', password = '' }, isRegister = false) {
  const cleanEmail = email.trim();
  if (isRegister) {
    const cleanName = name.trim();
    if (cleanName.length < 2 || cleanName.length > 30) {
      return { valid: false, error: 'Имя должно содержать от 2 до 30 символов.' };
    }
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    return { valid: false, error: 'Введите корректный адрес электронной почты.' };
  }
  if (!password || password.length < 4) {
    return { valid: false, error: 'Пароль должен содержать минимум 4 символа.' };
  }
  return { valid: true };
}

// Проверка текста рецензии
export function validateReviewForm(text = '') {
  const cleanText = text.trim();
  if (cleanText.length < 5) {
    return { valid: false, error: 'Текст рецензии должен содержать минимум 5 символов.' };
  }
  if (cleanText.length > 600) {
    return { valid: false, error: 'Текст рецензии не должен превышать 600 символов.' };
  }
  return { valid: true };
}
