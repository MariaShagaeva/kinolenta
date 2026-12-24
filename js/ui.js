// Модуль отрисовки интерфейса (карточки, состояния, быстрое модальное окно, полная страница фильма, страница личного кабинета и модалка авторизации)

function createPosterFallback(item) {
  const fallback = document.createElement('div');
  fallback.className = 'movie-card__poster-placeholder';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'poster-fallback__title';
  titleSpan.textContent = item.title;

  const yearSpan = document.createElement('span');
  yearSpan.className = 'poster-fallback__year';
  yearSpan.textContent = `${item.year} • ${item.genres[0] || 'Кино'}`;

  fallback.appendChild(titleSpan);
  fallback.appendChild(yearSpan);
  return fallback;
}

export function updateHeaderUserUI(currentUser, favCount) {
  const nameEl = document.getElementById('userHeaderName');
  const badgeEl = document.getElementById('favCountBadge');
  if (nameEl) {
    nameEl.textContent = currentUser ? currentUser.name : 'Войти';
  }
  if (badgeEl) {
    badgeEl.textContent = String(favCount || 0);
  }
}

export function renderCatalogGrid(gridEl, items, favoritesIds, { onCardClick, onFavClick }) {
  gridEl.innerHTML = '';

  items.forEach((item) => {
    const isFav = favoritesIds.includes(item.id);

    const card = document.createElement('article');
    card.className = 'movie-card';
    card.dataset.id = item.id;

    const posterWrap = document.createElement('div');
    posterWrap.className = 'movie-card__poster-wrap';

    const ratingBadge = document.createElement('span');
    ratingBadge.className = 'movie-card__rating';
    ratingBadge.textContent = `★ ${item.rating}`;

    const favBtn = document.createElement('button');
    favBtn.className = `movie-card__fav ${isFav ? 'is-fav' : ''}`;
    favBtn.title = isFav ? 'Убрать из избранного' : 'Добавить в избранное';
    favBtn.textContent = isFav ? '♥' : '♡';
    favBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onFavClick(item.id);
    });

    posterWrap.appendChild(ratingBadge);
    posterWrap.appendChild(favBtn);

    if (item.poster) {
      const img = document.createElement('img');
      img.className = 'movie-card__poster';
      img.src = item.poster;
      img.alt = item.title;
      img.loading = 'lazy';
      img.onerror = () => {
        img.remove();
        posterWrap.appendChild(createPosterFallback(item));
      };
      posterWrap.appendChild(img);
    } else {
      posterWrap.appendChild(createPosterFallback(item));
    }

    const info = document.createElement('div');
    info.className = 'movie-card__info';

    const titleEl = document.createElement('h3');
    titleEl.className = 'movie-card__title';
    titleEl.textContent = item.title;

    const metaEl = document.createElement('p');
    metaEl.className = 'movie-card__meta';
    metaEl.textContent = `${item.year} • ${item.genres.slice(0, 2).join(', ')}`;

    info.appendChild(titleEl);
    info.appendChild(metaEl);

    card.appendChild(posterWrap);
    card.appendChild(info);

    card.addEventListener('click', () => onCardClick(item));
    gridEl.appendChild(card);
  });
}

// Модальное окно быстрого просмотра при клике на карточку
export function renderQuickModal(container, item, isFav, { onToggleFav, onOpenFull }) {
  container.innerHTML = '';

  const posterCol = document.createElement('div');
  posterCol.className = 'quick-view__poster';
  if (item.poster) {
    const img = document.createElement('img');
    img.src = item.poster;
    img.alt = item.title;
    img.onerror = () => {
      img.remove();
      posterCol.appendChild(createPosterFallback(item));
    };
    posterCol.appendChild(img);
  } else {
    posterCol.appendChild(createPosterFallback(item));
  }

  const bodyCol = document.createElement('div');
  bodyCol.className = 'quick-view__body';

  const title = document.createElement('h2');
  title.className = 'quick-view__title';
  title.textContent = item.title;

  const sub = document.createElement('p');
  sub.className = 'quick-view__meta';
  sub.textContent = `${item.year} • ${item.country} • ${item.genres.join(', ')} • ★ ${item.rating}`;

  const desc = document.createElement('p');
  desc.className = 'quick-view__desc';
  desc.textContent = item.shortDesc;

  const actions = document.createElement('div');
  actions.className = 'quick-view__actions';

  const goFullBtn = document.createElement('button');
  goFullBtn.className = 'btn btn--primary';
  goFullBtn.textContent = 'Перейти →';
  goFullBtn.addEventListener('click', onOpenFull);

  const favBtn = document.createElement('button');
  favBtn.className = 'btn';
  favBtn.textContent = isFav ? '♥ В избранном' : '♡ В избранное';
  favBtn.addEventListener('click', onToggleFav);

  actions.appendChild(goFullBtn);
  actions.appendChild(favBtn);

  bodyCol.appendChild(title);
  bodyCol.appendChild(sub);
  bodyCol.appendChild(desc);
  bodyCol.appendChild(actions);

  container.appendChild(posterCol);
  container.appendChild(bodyCol);
}

// Полноценная страница фильма (во весь экран вместо каталога) + лента актёров с фото и ролями
export function renderFilmPage(container, item, isFav, currentUser, reviews, { onToggleFav, onOpenAuth, onSubmitReview }) {
  container.innerHTML = '';

  const pageCard = document.createElement('article');
  pageCard.className = 'film-page__card';

  const headerBlock = document.createElement('div');
  headerBlock.className = 'full-view__header';

  const posterBox = document.createElement('div');
  posterBox.className = 'full-view__poster';
  if (item.poster) {
    const img = document.createElement('img');
    img.src = item.poster;
    img.alt = item.title;
    img.onerror = () => {
      img.remove();
      posterBox.appendChild(createPosterFallback(item));
    };
    posterBox.appendChild(img);
  } else {
    posterBox.appendChild(createPosterFallback(item));
  }

  const infoBox = document.createElement('div');
  infoBox.className = 'full-view__info';

  const title = document.createElement('h1');
  title.className = 'full-view__title';
  title.textContent = item.title;

  const orig = document.createElement('p');
  orig.className = 'full-view__orig';
  orig.textContent = item.originalTitle && item.originalTitle !== item.title ? item.originalTitle : '';

  const specs = document.createElement('ul');
  specs.className = 'full-view__specs';
  const specRows = [
    ['Рейтинг', `★ ${item.rating}`],
    ['Год выхода', String(item.year)],
    ['Страна', item.country],
    ['Жанры', item.genres.join(', ')],
    ['Длительность', item.duration],
    ['Режиссёр / Студия', item.director]
  ];
  specRows.forEach(([label, val]) => {
    const li = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    li.appendChild(strong);
    li.appendChild(document.createTextNode(val));
    specs.appendChild(li);
  });

  const favBtn = document.createElement('button');
  favBtn.className = 'btn btn--primary';
  favBtn.style.marginTop = '16px';
  favBtn.textContent = isFav ? '♥ Убрать из избранного' : '♡ Добавить в избранное';
  favBtn.addEventListener('click', onToggleFav);

  infoBox.appendChild(title);
  if (orig.textContent) infoBox.appendChild(orig);
  infoBox.appendChild(specs);
  infoBox.appendChild(favBtn);

  headerBlock.appendChild(posterBox);
  headerBlock.appendChild(infoBox);

  // Описание сюжета
  const descTitle = document.createElement('h2');
  descTitle.className = 'full-view__section-title';
  descTitle.textContent = 'Описание сюжета';

  const fullDesc = document.createElement('p');
  fullDesc.className = 'full-view__desc';
  fullDesc.textContent = item.fullDesc;

  pageCard.appendChild(headerBlock);
  pageCard.appendChild(descTitle);
  pageCard.appendChild(fullDesc);

  // Горизонтальная лента актёров с фотографиями и ролями
  if (Array.isArray(item.actors) && item.actors.length > 0) {
    const castTitle = document.createElement('h2');
    castTitle.className = 'full-view__section-title';
    castTitle.textContent = 'В главных ролях';

    const castStrip = document.createElement('div');
    castStrip.className = 'cast-strip';

    item.actors.forEach((actor) => {
      const actorObj = typeof actor === 'string' ? { name: actor, role: 'Роль', photo: '' } : actor;

      const castCard = document.createElement('div');
      castCard.className = 'cast-card';

      const photoWrap = document.createElement('div');
      photoWrap.className = 'cast-card__photo-wrap';

      const makeInitials = () => {
        const initials = document.createElement('span');
        initials.className = 'cast-card__initials';
        initials.textContent = actorObj.name
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0] || '')
          .join('')
          .toUpperCase();
        photoWrap.appendChild(initials);
      };

      if (actorObj.photo) {
        const img = document.createElement('img');
        img.className = 'cast-card__photo';
        img.src = actorObj.photo;
        img.alt = actorObj.name;
        img.loading = 'lazy';
        img.onerror = () => {
          img.remove();
          makeInitials();
        };
        photoWrap.appendChild(img);
      } else {
        makeInitials();
      }

      const cardBody = document.createElement('div');
      cardBody.className = 'cast-card__body';

      const nameEl = document.createElement('p');
      nameEl.className = 'cast-card__name';
      nameEl.textContent = actorObj.name;

      const roleEl = document.createElement('p');
      roleEl.className = 'cast-card__role';
      roleEl.textContent = actorObj.role ? `Роль: ${actorObj.role}` : '';

      cardBody.appendChild(nameEl);
      if (roleEl.textContent) cardBody.appendChild(roleEl);

      castCard.appendChild(photoWrap);
      castCard.appendChild(cardBody);
      castStrip.appendChild(castCard);
    });

    pageCard.appendChild(castTitle);
    pageCard.appendChild(castStrip);
  }

  // Секция оценок и рецензий
  const reviewsSection = document.createElement('div');
  reviewsSection.className = 'reviews-section';

  const revHeading = document.createElement('h2');
  revHeading.className = 'full-view__section-title';
  revHeading.textContent = `Оценки и рецензии зрителей (${reviews.length})`;
  reviewsSection.appendChild(revHeading);

  if (!currentUser) {
    const guestNote = document.createElement('div');
    guestNote.className = 'guest-banner';
    const noteText = document.createElement('span');
    noteText.textContent = 'Оставлять оценки и писать рецензии могут только зарегистрированные пользователи. ';
    const loginLink = document.createElement('button');
    loginLink.className = 'btn btn--primary btn--sm';
    loginLink.textContent = 'Войти / Регистрация';
    loginLink.addEventListener('click', onOpenAuth);
    guestNote.appendChild(noteText);
    guestNote.appendChild(loginLink);
    reviewsSection.appendChild(guestNote);
  } else {
    const form = document.createElement('form');
    form.className = 'review-form';

    const formRow = document.createElement('div');
    formRow.className = 'review-form__row';

    const scoreLabel = document.createElement('label');
    scoreLabel.textContent = 'Ваша оценка: ';

    const scoreSelect = document.createElement('select');
    scoreSelect.className = 'sort-box__select';
    for (let s = 10; s >= 1; s--) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = `★ ${s} из 10`;
      scoreSelect.appendChild(opt);
    }
    scoreLabel.appendChild(scoreSelect);
    formRow.appendChild(scoreLabel);

    const textarea = document.createElement('textarea');
    textarea.className = 'review-form__textarea';
    textarea.rows = 3;
    textarea.placeholder = 'Поделитесь впечатлениями о фильме (минимум 5 символов)...';

    const errorEl = document.createElement('p');
    errorEl.className = 'validation-msg hidden';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn btn--primary';
    submitBtn.textContent = 'Опубликовать рецензию';

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const result = onSubmitReview({
        rating: Number(scoreSelect.value),
        text: textarea.value
      });
      if (!result.ok) {
        errorEl.textContent = result.error;
        errorEl.classList.remove('hidden');
      } else {
        errorEl.classList.add('hidden');
        textarea.value = '';
      }
    });

    form.appendChild(formRow);
    form.appendChild(textarea);
    form.appendChild(errorEl);
    form.appendChild(submitBtn);
    reviewsSection.appendChild(form);
  }

  const reviewsList = document.createElement('div');
  reviewsList.className = 'reviews-list';

  if (reviews.length === 0) {
    const emptyRev = document.createElement('p');
    emptyRev.className = 'text-muted';
    emptyRev.textContent = 'Пока нет ни одной рецензии. Станьте первым!';
    reviewsList.appendChild(emptyRev);
  } else {
    reviews.forEach((rev) => {
      const revCard = document.createElement('div');
      revCard.className = 'review-card';

      const revTop = document.createElement('div');
      revTop.className = 'review-card__top';

      const author = document.createElement('strong');
      author.textContent = rev.authorName;

      const scoreBadge = document.createElement('span');
      scoreBadge.className = 'review-card__score';
      scoreBadge.textContent = `★ ${rev.rating}/10 • ${rev.date}`;

      revTop.appendChild(author);
      revTop.appendChild(scoreBadge);

      const revBody = document.createElement('p');
      revBody.className = 'review-card__text';
      revBody.textContent = rev.text;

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
  container.innerHTML = '';

  const layout = document.createElement('div');
  layout.className = 'profile-layout';

  const leftCard = document.createElement('aside');
  leftCard.className = 'profile-card';

  const head = document.createElement('div');
  head.className = 'profile-card__head';

  const avatar = document.createElement('div');
  avatar.className = 'profile-card__avatar';
  avatar.textContent = (currentUser.name || 'U').slice(0, 1).toUpperCase();

  const headInfo = document.createElement('div');
  const titleEl = document.createElement('h1');
  titleEl.className = 'profile-card__name';
  titleEl.textContent = currentUser.name;

  const emailEl = document.createElement('p');
  emailEl.className = 'profile-card__email';
  emailEl.textContent = currentUser.email;

  headInfo.appendChild(titleEl);
  headInfo.appendChild(emailEl);
  head.appendChild(avatar);
  head.appendChild(headInfo);
  leftCard.appendChild(head);

  const form = document.createElement('form');
  form.className = 'profile-form';

  const nameGroup = document.createElement('div');
  nameGroup.className = 'auth-field';
  const nameLabel = document.createElement('label');
  nameLabel.className = 'auth-field__label';
  nameLabel.textContent = 'Имя пользователя';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'auth-field__input';
  nameInput.value = currentUser.name || '';
  nameGroup.appendChild(nameLabel);
  nameGroup.appendChild(nameInput);

  const emailGroup = document.createElement('div');
  emailGroup.className = 'auth-field';
  const emailLabel = document.createElement('label');
  emailLabel.className = 'auth-field__label';
  emailLabel.textContent = 'Электронная почта';
  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.className = 'auth-field__input';
  emailInput.value = currentUser.email || '';
  emailGroup.appendChild(emailLabel);
  emailGroup.appendChild(emailInput);

  const bioGroup = document.createElement('div');
  bioGroup.className = 'auth-field';
  const bioLabel = document.createElement('label');
  bioLabel.className = 'auth-field__label';
  bioLabel.textContent = 'О себе';
  const bioInput = document.createElement('textarea');
  bioInput.className = 'profile-form__textarea';
  bioInput.rows = 3;
  bioInput.placeholder = 'Расскажите о себе и какие жанры кино вам ближе...';
  bioInput.value = currentUser.bio || '';
  bioGroup.appendChild(bioLabel);
  bioGroup.appendChild(bioInput);

  const favMoviesGroup = document.createElement('div');
  favMoviesGroup.className = 'auth-field';
  const favMoviesLabel = document.createElement('label');
  favMoviesLabel.className = 'auth-field__label';
  favMoviesLabel.textContent = 'Любимые фильмы и вселенные';
  const favMoviesInput = document.createElement('textarea');
  favMoviesInput.className = 'profile-form__textarea';
  favMoviesInput.rows = 2;
  favMoviesInput.placeholder = 'Например: Киновселенная Marvel, Гарри Поттер, Интерстеллар...';
  favMoviesInput.value = currentUser.favoriteMoviesNote || '';
  favMoviesGroup.appendChild(favMoviesLabel);
  favMoviesGroup.appendChild(favMoviesInput);

  const errMsg = document.createElement('p');
  errMsg.className = 'validation-msg hidden';

  const successMsg = document.createElement('p');
  successMsg.className = 'profile-success-msg hidden';

  const actionsRow = document.createElement('div');
  actionsRow.className = 'profile-actions-row';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn btn--primary';
  saveBtn.textContent = 'Сохранить изменения';

  const logoutBtn = document.createElement('button');
  logoutBtn.type = 'button';
  logoutBtn.className = 'btn btn--danger-outline';
  logoutBtn.textContent = 'Выйти из аккаунта';
  logoutBtn.addEventListener('click', onLogout);

  actionsRow.appendChild(saveBtn);
  actionsRow.appendChild(logoutBtn);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errMsg.classList.add('hidden');
    successMsg.classList.add('hidden');

    const res = onSaveProfile({
      name: nameInput.value,
      email: emailInput.value,
      bio: bioInput.value,
      favoriteMoviesNote: favMoviesInput.value
    });

    if (!res.ok) {
      errMsg.textContent = res.error;
      errMsg.classList.remove('hidden');
    } else {
      successMsg.textContent = 'Данные профиля успешно сохранены!';
      successMsg.classList.remove('hidden');
      titleEl.textContent = res.user.name;
      emailEl.textContent = res.user.email;
      avatar.textContent = (res.user.name || 'U').slice(0, 1).toUpperCase();
    }
  });

  form.appendChild(nameGroup);
  form.appendChild(emailGroup);
  form.appendChild(bioGroup);
  form.appendChild(favMoviesGroup);
  form.appendChild(errMsg);
  form.appendChild(successMsg);
  form.appendChild(actionsRow);

  leftCard.appendChild(form);

  const rightCol = document.createElement('div');
  rightCol.className = 'profile-main-col';

  const avgScore = userReviews.length > 0
    ? (userReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / userReviews.length).toFixed(1)
    : '—';

  const statsGrid = document.createElement('div');
  statsGrid.className = 'stats-grid';

  const statItems = [
    { value: String(favoritesCount), label: 'Тайтлов в избранном' },
    { value: String(userReviews.length), label: 'Оставлено оценок и отзывов' },
    { value: avgScore === '—' ? '—' : `★ ${avgScore}`, label: 'Ваша средняя оценка' }
  ];

  statItems.forEach((st) => {
    const tile = document.createElement('div');
    tile.className = 'stat-tile';

    const valEl = document.createElement('div');
    valEl.className = 'stat-tile__value';
    valEl.textContent = st.value;

    const lblEl = document.createElement('div');
    lblEl.className = 'stat-tile__label';
    lblEl.textContent = st.label;

    tile.appendChild(valEl);
    tile.appendChild(lblEl);
    statsGrid.appendChild(tile);
  });

  rightCol.appendChild(statsGrid);

  const historyCard = document.createElement('section');
  historyCard.className = 'profile-card';

  const historyHeader = document.createElement('div');
  historyHeader.style.display = 'flex';
  historyHeader.style.justifyContent = 'space-between';
  historyHeader.style.alignItems = 'center';
  historyHeader.style.gap = '12px';
  historyHeader.style.flexWrap = 'wrap';
  historyHeader.style.marginBottom = '16px';

  const historyTitle = document.createElement('h2');
  historyTitle.style.fontSize = '1.25rem';
  historyTitle.textContent = `Мои оценки и рецензии (${userReviews.length})`;

  const favLinkBtn = document.createElement('button');
  favLinkBtn.type = 'button';
  favLinkBtn.className = 'btn btn--sm';
  favLinkBtn.textContent = `♥ Открыть избранное (${favoritesCount})`;
  favLinkBtn.addEventListener('click', onOpenFavoritesTab);

  historyHeader.appendChild(historyTitle);
  historyHeader.appendChild(favLinkBtn);
  historyCard.appendChild(historyHeader);

  const list = document.createElement('div');
  list.className = 'user-reviews-list';

  if (userReviews.length === 0) {
    const emptyText = document.createElement('p');
    emptyText.className = 'text-muted';
    emptyText.textContent = 'Вы ещё не оставили ни одной оценки. Откройте любой фильм, сериал или аниме и напишите свою первую рецензию!';
    list.appendChild(emptyText);
  } else {
    userReviews.forEach((rev) => {
      const row = document.createElement('article');
      row.className = 'user-review-item';

      const top = document.createElement('div');
      top.className = 'user-review-item__top';

      const itemTitle = document.createElement('span');
      itemTitle.className = 'user-review-item__title';
      itemTitle.textContent = rev.itemTitle || 'Тайтл из каталога';

      const badge = document.createElement('span');
      badge.className = 'user-review-item__badge';
      badge.textContent = `Ваша оценка: ★ ${rev.rating} / 10`;

      top.appendChild(itemTitle);
      top.appendChild(badge);

      const textEl = document.createElement('p');
      textEl.className = 'user-review-item__text';
      textEl.textContent = rev.text;

      const footer = document.createElement('div');
      footer.className = 'user-review-item__footer';

      const dateSpan = document.createElement('span');
      dateSpan.textContent = `Дата публикации: ${rev.date}`;

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn--sm';
      openBtn.textContent = 'Перейти к тайтлу →';
      openBtn.addEventListener('click', () => onOpenItemById(rev.itemId));

      footer.appendChild(dateSpan);
      footer.appendChild(openBtn);

      row.appendChild(top);
      row.appendChild(textEl);
      row.appendChild(footer);
      list.appendChild(row);
    });
  }

  historyCard.appendChild(list);
  rightCol.appendChild(historyCard);

  layout.appendChild(leftCard);
  layout.appendChild(rightCol);
  container.appendChild(layout);
}

// Красивое модальное окно входа / регистрации
export function renderAuthModal(container, currentUser, initialMode, notice, { onLogin, onRegister, onLogout }) {
  container.innerHTML = '';

  if (currentUser) {
    const card = document.createElement('div');
    card.className = 'auth-card';

    const header = document.createElement('div');
    header.className = 'auth-card__header';

    const title = document.createElement('h2');
    title.className = 'auth-card__title';
    title.textContent = 'Личный кабинет';

    const subtitle = document.createElement('p');
    subtitle.className = 'auth-card__subtitle';
    subtitle.textContent = 'Вы успешно авторизованы в каталоге КиноЛента';

    header.appendChild(title);
    header.appendChild(subtitle);

    const profileBox = document.createElement('div');
    profileBox.className = 'auth-profile-box';

    const avatar = document.createElement('div');
    avatar.className = 'auth-profile-avatar';
    avatar.textContent = (currentUser.name || 'U').slice(0, 1).toUpperCase();

    const details = document.createElement('div');
    details.className = 'auth-profile-details';

    const nameRow = document.createElement('strong');
    nameRow.textContent = currentUser.name;

    const emailRow = document.createElement('span');
    emailRow.textContent = currentUser.email;

    details.appendChild(nameRow);
    details.appendChild(emailRow);
    profileBox.appendChild(avatar);
    profileBox.appendChild(details);

    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'btn btn--primary auth-submit-btn';
    logoutBtn.textContent = 'Выйти из аккаунта';
    logoutBtn.addEventListener('click', onLogout);

    card.appendChild(header);
    card.appendChild(profileBox);
    card.appendChild(logoutBtn);
    container.appendChild(card);
    return;
  }

  let mode = initialMode === 'register' ? 'register' : 'login';

  const card = document.createElement('div');
  card.className = 'auth-card';

  const header = document.createElement('div');
  header.className = 'auth-card__header';

  const title = document.createElement('h2');
  title.className = 'auth-card__title';
  title.textContent = mode === 'login' ? 'Вход в аккаунт' : 'Регистрация';

  const subtitle = document.createElement('p');
  subtitle.className = 'auth-card__subtitle';
  subtitle.textContent = mode === 'login'
    ? 'Заполните поля ниже, чтобы войти в личный кабинет'
    : 'Создайте аккаунт, чтобы сохранять избранное и писать рецензии';

  header.appendChild(title);
  header.appendChild(subtitle);

  const tabs = document.createElement('div');
  tabs.className = 'auth-switcher';

  const loginTab = document.createElement('button');
  loginTab.type = 'button';
  loginTab.className = `auth-switcher__btn ${mode === 'login' ? 'active' : ''}`;
  loginTab.textContent = 'Вход';

  const regTab = document.createElement('button');
  regTab.type = 'button';
  regTab.className = `auth-switcher__btn ${mode === 'register' ? 'active' : ''}`;
  regTab.textContent = 'Регистрация';

  tabs.appendChild(loginTab);
  tabs.appendChild(regTab);

  card.appendChild(header);
  card.appendChild(tabs);

  if (notice) {
    const noticeEl = document.createElement('p');
    noticeEl.style.color = 'var(--accent-primary)';
    noticeEl.style.fontSize = '0.9rem';
    noticeEl.style.margin = '0';
    noticeEl.textContent = notice;
    card.appendChild(noticeEl);
  }

  const form = document.createElement('form');
  form.className = 'auth-form';

  const nameGroup = document.createElement('div');
  nameGroup.className = `auth-field ${mode === 'login' ? 'hidden' : ''}`;
  const nameLabel = document.createElement('label');
  nameLabel.className = 'auth-field__label';
  nameLabel.textContent = 'Имя';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'auth-field__input';
  nameInput.placeholder = 'Например: Мария';
  nameGroup.appendChild(nameLabel);
  nameGroup.appendChild(nameInput);

  const emailGroup = document.createElement('div');
  emailGroup.className = 'auth-field';
  const emailLabel = document.createElement('label');
  emailLabel.className = 'auth-field__label';
  emailLabel.textContent = 'Электронная почта';
  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.className = 'auth-field__input';
  emailInput.placeholder = 'user@example.ru';
  emailGroup.appendChild(emailLabel);
  emailGroup.appendChild(emailInput);

  const passGroup = document.createElement('div');
  passGroup.className = 'auth-field';
  const passLabel = document.createElement('label');
  passLabel.className = 'auth-field__label';
  passLabel.textContent = 'Пароль';
  const passInput = document.createElement('input');
  passInput.type = 'password';
  passInput.className = 'auth-field__input';
  passInput.placeholder = 'Минимум 4 символа';
  passGroup.appendChild(passLabel);
  passGroup.appendChild(passInput);

  const termsGroup = document.createElement('label');
  termsGroup.className = `auth-terms ${mode === 'login' ? 'hidden' : ''}`;
  const termsCheckbox = document.createElement('input');
  termsCheckbox.type = 'checkbox';
  termsCheckbox.checked = true;
  const termsText = document.createElement('span');
  termsText.textContent = 'Я принимаю правила пользования каталогом';
  termsGroup.appendChild(termsCheckbox);
  termsGroup.appendChild(termsText);

  const errorEl = document.createElement('p');
  errorEl.className = 'validation-msg hidden';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn--primary auth-submit-btn';
  submitBtn.textContent = mode === 'login' ? 'Войти' : 'Зарегистрироваться';

  function switchMode(newMode) {
    mode = newMode;
    errorEl.classList.add('hidden');
    if (mode === 'login') {
      loginTab.classList.add('active');
      regTab.classList.remove('active');
      nameGroup.classList.add('hidden');
      termsGroup.classList.add('hidden');
      title.textContent = 'Вход в аккаунт';
      subtitle.textContent = 'Заполните поля ниже, чтобы войти в личный кабинет';
      submitBtn.textContent = 'Войти';
    } else {
      regTab.classList.add('active');
      loginTab.classList.remove('active');
      nameGroup.classList.remove('hidden');
      termsGroup.classList.remove('hidden');
      title.textContent = 'Регистрация';
      subtitle.textContent = 'Создайте аккаунт, чтобы сохранять избранное и писать рецензии';
      submitBtn.textContent = 'Зарегистрироваться';
    }
  }

  loginTab.addEventListener('click', () => switchMode('login'));
  regTab.addEventListener('click', () => switchMode('register'));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (mode === 'register' && !termsCheckbox.checked) {
      errorEl.textContent = 'Необходимо принять правила пользования каталогом.';
      errorEl.classList.remove('hidden');
      return;
    }
    const payload = {
      name: nameInput.value,
      email: emailInput.value,
      password: passInput.value
    };
    const res = mode === 'login' ? onLogin(payload) : onRegister(payload);
    if (!res.ok) {
      errorEl.textContent = res.error;
      errorEl.classList.remove('hidden');
    }
  });

  form.appendChild(nameGroup);
  form.appendChild(emailGroup);
  form.appendChild(passGroup);
  form.appendChild(termsGroup);
  form.appendChild(errorEl);
  form.appendChild(submitBtn);

  card.appendChild(form);
  container.appendChild(card);
}
