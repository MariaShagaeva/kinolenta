// Модуль работы с REST API (TVMaze API + ПоискКино API / OMDb API)
import { getKpApiKey, getPosterCache, savePosterToCache } from './storage.js';

const GENRE_MAP = {
  'Drama': 'Драма',
  'Comedy': 'Комедия',
  'Science-Fiction': 'Фантастика',
  'Sci-Fi': 'Фантастика',
  'Action': 'Боевик',
  'Adventure': 'Приключения',
  'Mystery': 'Детектив',
  'Crime': 'Криминал',
  'Fantasy': 'Фэнтези',
  'Thriller': 'Триллер',
  'Romance': 'Мелодрама',
  'Family': 'Семейный',
  'Children': 'Семейный',
  'Biography': 'Биография',
  'History': 'История',
  'Horror': 'Ужасы',
  'Supernatural': 'Фэнтези',
  'Medical': 'Драма',
  'Legal': 'Драма'
};

const COUNTRY_MAP = {
  'United States': 'США',
  'United Kingdom': 'Великобритания',
  'France': 'Франция',
  'Japan': 'Япония',
  'Korea, Republic of': 'Южная Корея',
  'South Korea': 'Южная Корея',
  'Germany': 'Германия',
  'Italy': 'Италия',
  'Spain': 'Испания',
  'Canada': 'Канада',
  'New Zealand': 'Новая Зеландия',
  'Russian Federation': 'Россия',
  'Russia': 'Россия',
  'Soviet Union': 'СССР'
};

const IMDB_ID_OVERRIDES = {
  'Dune: Part One': 'tt1160419',
  'Dune: Part Two': 'tt15239678',
  'Kholop': 'tt10539608',
  'Kholop 2': 'tt28769619',
  'Brother': 'tt0118767',
  'Going Vertical': 'tt7060344',
  'Cheburashka': 'tt21222434',
  'The Master and Margarita': 'tt14536120',
  'The Diamond Arm': 'tt0062759',
  'Ivan Vasilievich Changes Profession': 'tt0070233',
  'The Intouchables': 'tt1675434',
  'Amelie': 'tt0211915',
  "Knockin' on Heaven's Door": 'tt0119472',
  'Perfect Strangers': 'tt4901306'
};

const ACTOR_EN_MAP = {
  'Роберт Дауни мл.': 'Robert Downey Jr.',
  'Гвинет Пэлтроу': 'Gwyneth Paltrow',
  'Джефф Бриджес': 'Jeff Bridges',
  'Крис Эванс': 'Chris Evans',
  'Скарлетт Йоханссон': 'Scarlett Johansson',
  'Марк Руффало': 'Mark Ruffalo',
  'Крис Пратт': 'Chris Pratt',
  'Зои Салдана': 'Zoe Saldana',
  'Дэйв Батиста': 'Dave Bautista',
  'Себастиан Стэн': 'Sebastian Stan',
  'Джош Бролин': 'Josh Brolin',
  'Том Холланд': 'Tom Holland',
  'Зендея': 'Zendaya',
  'Бенедикт Камбербэтч': 'Benedict Cumberbatch',
  'Джонни Депп': 'Johnny Depp',
  'Орландо Блум': 'Orlando Bloom',
  'Кира Найтли': 'Keira Knightley',
  'Джеффри Раш': 'Geoffrey Rush',
  'Билл Найи': 'Bill Nighy',
  'Пенелопа Крус': 'Penelope Cruz',
  'Хавьер Бардем': 'Javier Bardem',
  'Дэниэл Рэдклифф': 'Daniel Radcliffe',
  'Руперт Гринт': 'Rupert Grint',
  'Эмма Уотсон': 'Emma Watson',
  'Алан Рикман': 'Alan Rickman',
  'Гэри Олдмен': 'Gary Oldman',
  'Майкл Гэмбон': 'Michael Gambon',
  'Рэйф Файнс': 'Ralph Fiennes',
  'Дэниел Крейг': 'Daniel Craig',
  'Ана де Армас': 'Ana de Armas',
  'Эдвард Нортон': 'Edward Norton',
  'Джанел Монэ': 'Janelle Monae',
  'Милош Бикович': 'Milos Bikovic',
  'Александра Бортич': 'Aleksandra Bortich',
  'Иван Охлобыстин': 'Ivan Okhlobystin',
  'Аглая Тарасова': 'Aglaya Tarasova',
  'Тимоти Шаламе': 'Timothee Chalamet',
  'Ребекка Фергюсон': 'Rebecca Ferguson',
  'Оскар Айзек': 'Oscar Isaac',
  'Остин Батлер': 'Austin Butler',
  'Роберт Дювалл': 'Robert Duvall',
  'Вера Фармига': 'Vera Farmiga',
  'Джесси Айзенберг': 'Jesse Eisenberg',
  'Вуди Харрельсон': 'Woody Harrelson',
  'Сергей Бодров мл.': 'Sergei Bodrov Jr.',
  'Виктор Сухоруков': 'Viktor Sukhorukov',
  'Владимир Машков': 'Vladimir Mashkov',
  'Андрей Смоляков': 'Andrei Smolyakov',
  'Сергей Гармаш': 'Sergei Garmash',
  'Елена Яковлева': 'Elena Yakovleva',
  'Аугуст Диль': 'August Diehl',
  'Евгений Цыганов': 'Evgeniy Tsyganov',
  'Юлия Снигирь': 'Yuliya Snigir',
  'Франсуа Клюзе': 'Francois Cluzet',
  'Омар Си': 'Omar Sy',
  'Одри Тоту': 'Audrey Tautou',
  'Матьё Кассовиц': 'Mathieu Kassovitz',
  'Тиль Швайгер': 'Til Schweiger',
  'Ян Йозеф Лиферс': 'Jan Josef Liefers',
  'Марко Джаллини': 'Marco Giallini',
  'Касия Смутняк': 'Kasia Smutniak',
  'Марлон Брандо': 'Marlon Brando',
  'Аль Пачино': 'Al Pacino',
  'Джеймс Каан': 'James Caan',
  'Майкл Дж. Фокс': 'Michael J. Fox',
  'Кристофер Ллойд': 'Christopher Lloyd',
  'Тим Роббинс': 'Tim Robbins',
  'Морган Фриман': 'Morgan Freeman',
  'Том Хэнкс': 'Tom Hanks',
  'Робин Райт': 'Robin Wright',
  'Киану Ривз': 'Keanu Reeves',
  'Лоренс Фишбёрн': 'Laurence Fishburne',
  'Кэрри-Энн Мосс': 'Carrie-Anne Moss',
  'Леонардо ДиКаприо': 'Leonardo DiCaprio',
  'Кейт Уинслет': 'Kate Winslet',
  'Брэд Питт': 'Brad Pitt',
  'Джон Траволта': 'John Travolta',
  'Сэмюэл Л. Джексон': 'Samuel L. Jackson',
  'Ума Турман': 'Uma Thurman',
  'Юрий Никулин': 'Yuri Nikulin',
  'Андрей Миронов': 'Andrei Mironov',
  'Анатолий Папанов': 'Anatoli Papanov',
  'Юрий Яковлев': 'Yuri Yakovlev',
  'Леонид Куравлёв': 'Leonid Kuravlyov',
  'Александр Демьяненко': 'Aleksandr Demyanenko'
};

const SERIES_QUERIES = [
  { tvmazeId: 38753, q: 'Avatar: The Last Airbender', ruTitle: 'Аватар: Легенда об Аанге (Netflix)', ruDesc: 'Игровая адаптация культовой истории о юном маге воздуха Аанге, который пробуждается спустя сто лет и должен овладеть всеми четырьмя стихиями, чтобы остановить войну Народа Огня.' },
  { q: 'Loki', ruTitle: 'Локи (Marvel)', ruDesc: 'Бог обмана Локи попадает в таинственную организацию «Управление временными изменениями» и вынужден исправлять опасные разломы мультивселенной.' },
  { q: 'WandaVision', ruTitle: 'ВандаВижн (Marvel)', ruDesc: 'Ванда Максимофф и Вижн ведут идеальную семейную жизнь в тихом городке Уэствью, но за фасадом классических ситкомов скрывается пугающая тайна.' },
  { q: 'Daredevil', ruTitle: 'Сорвиголова (Marvel)', ruDesc: 'Ослепший в детстве адвокат Мэтт Мёрдок днём защищает невиновных в суде Адской кухни, а ночью выходит на улицы Нью-Йорка в маске Сорвиголовы.' },
  { q: 'Moon Knight', ruTitle: 'Лунный рыцарь (Marvel)', ruDesc: 'Скромный работник сувенирной лавки Стивен Грант узнаёт, что страдает диссоциативным расстройством личности и делит тело с наёмником, наделённым силой египетского бога.' },
  { q: 'The Falcon and the Winter Soldier', ruTitle: 'Сокол и Зимний солдат (Marvel)', ruDesc: 'Сэм Уилсон и Баки Барнс объединяются в глобальном приключении, которое проверяет на прочность их дружбу и право нести щит Капитана Америки.' },
  { q: 'Hawkeye', ruTitle: 'Соколиный глаз (Marvel)', ruDesc: 'Клинт Бартон хочет просто вернуться к семье на Рождество, но вынужден объединиться с юной лучницей Кейт Бишоп, чтобы разобраться с врагами из своего прошлого.' },
  { q: 'The Good Doctor', ruTitle: 'Хороший доктор', ruDesc: 'Молодой талантливый хирург Шон Мёрфи с аутизмом и синдромом саванта начинает работу в престижной больнице, доказывая коллегам и пациентам свой уникальный дар.' },
  { q: 'House', ruTitle: 'Доктор Хаус', ruDesc: 'Гениальный, но циничный диагност Грегори Хаус вместе со своей командой врачей расследует самые редкие и загадочные медицинские случаи.' },
  { q: 'Sherlock', ruTitle: 'Шерлок', ruDesc: 'Современная интерпретация историй о великом сыщике Шерлоке Холмсе и докторе Джоне Ватсоне, раскрывающих сложнейшие преступления в Лондоне XXI века.' },
  { q: 'The Big Bang Theory', ruTitle: 'Теория Большого взрыва', ruDesc: 'Жизнь двух гениальных физиков Леонарда и Шелдона кардинально меняется, когда в квартиру напротив переезжает очаровательная официантка Пенни.' },
  { q: 'Young Sheldon', ruTitle: 'Детство Шелдона', ruDesc: 'История взросления девятилетнего вундеркинда Шелдона Купера в небольшом техасском городке, где его выдающийся интеллект постоянно сталкивается с обычной жизнью.' },
  { q: 'Georgie & Mandy', ruTitle: 'Первый брак Джорджи и Мэнди', ruDesc: 'Молодая семья Джорджи Купера и Мэнди МакАллистер пытается построить взрослую жизнь, растить ребёнка и справляться с финансовыми трудностями в Техасе.' },
  { q: 'The Method', ruTitle: 'Метод', countryOverride: 'Россия', ruDesc: 'Следователь Родион Меглин, обладающий уникальным даром понимать психологию маньяков, берёт в стажёры выпускницу юрфака Есеню Стеклову.' },
  { q: 'Silver Spoon', ruTitle: 'Мажор', countryOverride: 'Россия', ruDesc: 'Избалованный сын богатого бизнесмена Игорь Соколовский по воле отца попадает на службу в обычное отделение полиции, где учится настоящей ответственности.' },
  { q: 'Kitchen', ruTitle: 'Кухня', countryOverride: 'Россия', ruDesc: 'Амбициозный повар Максим Лавров устраивается в элитный московский ресторан «Клод Моне», которым руководит вспыльчивый и харизматичный шеф Виктор Баринов.' },
  { q: 'Vampires of the Midland', ruTitle: 'Вампиры средней полосы', countryOverride: 'Россия', ruDesc: 'В Смоленске веками мирно живёт семья вампиров во главе с дедом Славой, но таинственные убийства в берёзовой роще ставят под угрозу их многолетний договор с людьми.' },
  { q: 'Trigger', ruTitle: 'Триггер', countryOverride: 'Россия', ruDesc: 'Психолог Артём Стрелецкий использует метод провокативной терапии, намеренно выводя клиентов из зоны комфорта, чтобы помочь им решить проблемы за один-два сеанса.' },
  { q: 'Breaking Bad', ruTitle: 'Во все тяжкие', ruDesc: 'Школьный учитель химии Уолтер Уайт, узнав о смертельном диагнозе, решает обеспечить будущее своей семьи и начинает варить метамфетамин вместе с бывшим учеником.' },
  { q: 'Game of Thrones', ruTitle: 'Игра престолов', ruDesc: 'Благородные дома Вестероса ведут беспощадную борьбу за Железный Трон, пока с севера надвигается древняя угроза Белых Ходоков.' },
  { q: 'Stranger Things', ruTitle: 'Очень странные дела', ruDesc: 'В тихом городке Хоукинс таинственно исчезает мальчик, а его друзья встречают девочку со сверхспособностями и сталкиваются с пугающей Изнанкой.' },
  { q: 'The Last of Us', ruTitle: 'Одни из нас', ruDesc: 'Контрабандист Джоэл сопровождает девочку-подростка Элли через постапокалиптическую Америку, охваченную грибковой пандемией.' },
  { q: 'Wednesday', ruTitle: 'Уэнсдэй', ruDesc: 'Мрачная и остроумная Уэнсдэй Аддамс поступает в академию «Невермор», где учится управлять своими экстрасенсорными способностями и расследует серию загадочных убийств.' },
  { q: 'Friends', ruTitle: 'Друзья', ruDesc: 'Шестеро близких друзей из Нью-Йорка вместе строят карьеру, влюбляются, попадают в нелепые ситуации и поддерживают друг друга за чашкой кофе.' },
  { q: 'The Office', ruTitle: 'Офис', ruDesc: 'Псевдодокументальная комедия о буднях сотрудников регионального филиала бумажной компании Dunder Mifflin под руководством эксцентричного босса Майкла Скотта.' },
  { q: 'Supernatural', ruTitle: 'Сверхъестественное', ruDesc: 'Братья Сэм и Дин Винчестеры путешествуют по Америке на чёрной Chevrolet Impala и охотятся на призраков, демонов и других мистических существ.' },
  { q: 'Peaky Blinders', ruTitle: 'Острые козырьки', ruDesc: 'Криминальная сага о семье Шелби, превратившей уличную банду в послевоенном Бирмингеме 1920-х годов в могущественную подпольную империю.' },
  { q: 'The Witcher', ruTitle: 'Ведьмак', ruDesc: 'Мутировавший охотник на чудовищ Геральт из Ривии ищет своё место в жестоком мире Континента, где люди часто оказываются коварнее монстров.' },
  { q: 'The Boys', ruTitle: 'Пацаны', ruDesc: 'Отряд мстителей без суперспособностей бросает вызов коррумпированным супергероям, которые злоупотребляют своей славой и силой под прикрытием корпорации Vought.' }
];

const CARTOONS_QUERIES = [
  { tvmazeId: 555, q: 'Avatar: The Last Airbender', ruTitle: 'Аватар: Легенда об Аанге (Nickelodeon)', ruDesc: 'Культовый анимационный сериал от Nickelodeon о двенадцатилетнем Аанге — последнем маге воздуха и Аватаре, которому предстоит овладеть всеми четырьмя стихиями и восстановить мир.' },
  { tvmazeId: 178, q: 'The Legend of Korra', ruTitle: 'Аватар: Легенда о Корре', ruDesc: 'Продолжение истории Аватара: дерзкая и решительная девушка Корра из Южного Племени Воды осваивает магию воздуха и защищает Республиканский город.' },
  { q: 'Gravity Falls', ruTitle: 'Гравити Фолз', ruDesc: 'Близнецы Диппер и Мэйбл проводят летние каникулы в загадочном городке Гравити Фолз, где находят таинственный дневник и сталкиваются с паранормальными явлениями.' },
  { q: 'Rick and Morty', ruTitle: 'Рик и Морти', ruDesc: 'Безумный гениальный учёный Рик Санчез берёт своего робкого внука Морти в головокружительные и опасные путешествия по параллельным вселенным.' },
  { q: 'Adventure Time', ruTitle: 'Время приключений', ruDesc: 'Мальчик Финн и его волшебный пёс Джейк, умеющий менять форму, исследуют удивительные Земли Ууу, спасают принцесс и сражаются со Снежным Королём.' },
  { q: 'Over the Garden Wall', ruTitle: 'По ту сторону изгороди', ruDesc: 'Два брата Вирт и Грег заблудились в таинственном осеннем лесу Неизведанного и пытаются найти дорогу домой, встречая странных и сказочных обитателей.' },
  { q: 'Arcane', ruTitle: 'Аркейн', ruDesc: 'На фоне противостояния процветающего Пилтовера и мрачного подземного Зауна две сестры Вай и Джинкс оказываются по разные стороны баррикад.' },
  { tvmazeId: 5557, q: 'Miraculous: Les aventures de Ladybug et Chat Noir', ruTitle: 'Леди Баг и Супер-Кот', ruDesc: 'Парижские школьники Маринетт и Адриан превращаются в супергероев Леди Баг и Супер-Кота, чтобы защищать город от злодея Бражника и его акум.' },
  { q: 'DuckTales', ruTitle: 'Утиные истории', ruDesc: 'Самый богатый селезень в мире Скрудж Макдак вместе с племянниками Билли, Вилли и Дилли отправляется на поиски древних сокровищ по всему свету.' },
  { q: 'Chip n Dale Rescue Rangers', ruTitle: 'Чип и Дейл спешат на помощь', ruDesc: 'Отважные бурундуки Чип и Дейл вместе с Рокфором, Гаечкой и Вжиком создают команду спасателей и расследуют преступления, слишком мелкие для полиции.' },
  { q: 'SpongeBob SquarePants', ruTitle: 'Губка Боб Квадратные Штаны', ruDesc: 'Неунывающий оптимист Губка Боб живёт в ананасе на дне океана в городке Бикини Боттом, работает в «Красти Краб» и попадает в весёлые передряги с другом Патриком.' },
  { q: 'Tom and Jerry', ruTitle: 'Том и Джерри', ruDesc: 'Классическая комедийная история бесконечного и изобретательного соперничества неуклюжего кота Тома и находчивого мышонка Джерри.' },
  { tvmazeId: 3358, q: 'Scooby Doo, Where Are You!', ruTitle: 'Скуби-Ду, где ты!', ruDesc: 'Четверо подростков и их трусливый, но преданный пёс Скуби-Ду колесят по стране в «Фургончике тайн» и разоблачают лже-призраков.' },
  { q: 'The Simpsons', ruTitle: 'Симпсоны', ruDesc: 'Сатирический мультсериал о повседневной жизни, приключениях и нелепых ситуациях семейства Симпсонов из вымышленного городка Спрингфилд.' },
  { q: 'Futurama', ruTitle: 'Футурама', ruDesc: 'Разносчик пиццы Филип Фрай случайно замораживает себя в 1999 году и просыпается в XXXI веке, где устраивается на работу в межпланетную службу доставки.' },
  { q: 'The Owl House', ruTitle: 'Дом совы', ruDesc: 'Обычная школьница Луз случайно попадает через портал в волшебный мир Кипящих Островов и становится ученицей эксцентричной ведьмы Иды.' },
  { q: 'Amphibia', ruTitle: 'Амфибия', ruDesc: 'Тринадцатилетняя Энн Бунчуй открывает таинственную шкатулку и переносится в волшебную страну разумных лягушек, где находит верных друзей.' },
  { q: 'Star vs. the Forces of Evil', ruTitle: 'Звёздная принцесса и силы зла', ruDesc: 'Юную принцессу из другого измерения Звёздочку Баттерфляй отправляют на Землю, где она вместе с другом Марко сражается с монстрами за волшебную палочку.' },
  { q: 'Teen Titans', ruTitle: 'Юные титаны', ruDesc: 'Команда молодых супергероев во главе с Робином защищает свой город от коварных злодеев и учится работать сообща.' },
  { q: 'Batman: The Animated Series', ruTitle: 'Бэтмен (мультсериал)', ruDesc: 'Культовый нуарный мультсериал о Тёмном Рыцаре Готэма, защищающем город от Джокера, Двуликого, Пингвина и других легендарных злодеев.' },
  { q: 'Spider-Man: The Animated Series', ruTitle: 'Человек-паук (1994)', ruDesc: 'Студент Питер Паркер совмещает учёбу в университете и работу фотографом с защитой Нью-Йорка в образе дружелюбного соседа Человека-паука.' },
  { q: 'X-Men: The Animated Series', ruTitle: 'Люди Икс (1992)', ruDesc: 'Команда мутантов под руководством профессора Чарльза Ксавьера борется за мирное сосуществование людей и мутантов, противостоя Магнето и Стражам.' },
  { q: 'Winx Club', ruTitle: 'Клуб Винкс', ruDesc: 'Девушка Блум узнаёт, что обладает магией Огня Дракона, поступает в школу фей Алфею и вместе с подругами создаёт команду «Клуб Винкс».' },
  { q: 'W.I.T.C.H.', ruTitle: 'Чародейки', ruDesc: 'Пять школьниц становятся Стражницами Завесы и получают власть над стихиями Воды, Огня, Земли, Воздуха и Энергии для защиты параллельных миров.' },
  { q: 'Kim Possible', ruTitle: 'Ким Пять-с-плюсом', ruDesc: 'Старшеклассница Ким Пять-с-плюсом и её верный друг Рон Так-Себе спасают мир от суперзлодеев, умудряясь при этом делать уроки и ходить на тренировки.' },
  { q: 'Phineas and Ferb', ruTitle: 'Финес и Ферб', ruDesc: 'Сводные братья Финес и Ферб каждый день летних каникул строят невероятные изобретения, пока их утконос Перри тайно сражается с доктором Фуфелшмертцем.' },
  { q: 'Ben 10', ruTitle: 'Бен 10', ruDesc: 'Десятилетний Бен Теннисон находит инопланетные часы Омнитрикс, позволяющие ему превращаться в десять различных космических супергероев.' },
  { q: 'Kung Fu Panda: Legends of Awesomeness', ruTitle: 'Кунг-фу Панда: Удивительные легенды', ruDesc: 'Воин Дракона панда По продолжает обучение в Нефритовом дворце вместе с Неистовой Пятёркой и защищает Долину Мира от новых угроз.' },
  { q: 'How to Train Your Dragon', ruTitle: 'Драконы: Всадники Олуха', ruDesc: 'После примирения викингов и драконов Иккинг и Беззубик открывают на острове Олух академию дрессировки драконов и исследуют новые земли.' },
  { q: 'Masha and the Bear', ruTitle: 'Маша и Медведь', countryOverride: 'Россия', ruDesc: 'Весёлые и трогательные истории о непоседливой девочке Маше и её добром друге Медведе, бывшем цирковом артисте, который старается приглядывать за малышкой.' }
];

const ANIME_QUERIES = [
  { q: 'Naruto', ruTitle: 'Наруто', ruDesc: 'Шумный и упорный юный ниндзя Наруто Узумаки мечтает стать Хокаге — сильнейшим лидером своей деревни — и заслужить признание окружающих.' },
  { q: 'Naruto Shippuden', ruTitle: 'Наруто: Ураганные хроники', ruDesc: 'Повзрослевший Наруто возвращается в Деревню Скрытого Листа, чтобы спасти своего друга Саске и остановить опасную организацию «Акацуки».' },
  { q: 'Attack on Titan', ruTitle: 'Атака титанов', ruDesc: 'Остатки человечества живут за гигантскими стенами, спасаясь от людоедов-титанов, пока юный Эрен Йегер не вступает в Разведкорпус, чтобы узнать правду о мире.' },
  { q: 'Death Note', ruTitle: 'Тетрадь смерти', ruDesc: 'Гениальный школьник Лайт Ягами находит тетрадь бога смерти, способную убить любого человека, чьё имя в неё вписано, и вступает в интеллектуальную дуэль с детективом L.' },
  { q: 'Demon Slayer', ruTitle: 'Клинок, рассекающий демонов', ruDesc: 'Добрый юноша Танджиро Камадо становится истребителем демонов, чтобы отомстить за гибель семьи и вернуть человеческий облик своей младшей сестре Незуко.' },
  { q: 'Jujutsu Kaisen', ruTitle: 'Магическая битва', ruDesc: 'Старшеклассник Юдзи Итадори проглатывает проклятый палец древнего демона Сукуны и поступает в Токийский магический колледж, чтобы бороться с проклятиями.' },
  { q: 'Fullmetal Alchemist: Brotherhood', ruTitle: 'Стальной алхимик: Братство', ruDesc: 'Братья Эдвард и Альфонс Элрики нарушают главный запрет алхимии и отправляются на поиски легендарного Философского камня, чтобы вернуть свои тела.' },
  { q: 'One Piece', ruTitle: 'Ван-Пис', ruDesc: 'Юный пират Монки Д. Луффи, чьё тело стало резиновым после съедения Дьявольского плода, собирает команду и плывёт по Гранд Лайн за сокровищем Ван-Пис.' },
  { q: 'My Hero Academia', ruTitle: 'Моя геройская академия', ruDesc: 'В мире, где почти каждый обладает суперспособностями, мальчик без причуды Изуку Мидория получает силу величайшего героя и поступает в академию Юэй.' },
  { q: 'Hunter x Hunter', ruTitle: 'Охотник х Охотник', ruDesc: 'Юный Гон Фрикс отправляется на сложнейший экзамен Охотников, чтобы пройти по стопам своего отца и встретить верных друзей в опасном мире приключений.' },
  { q: 'Tokyo Ghoul', ruTitle: 'Токийский гуль', ruDesc: 'После трагической случайности тихий студент Кэн Канэки становится наполовину гулем и вынужден выживать на границе мира людей и существ, питающихся плотью.' },
  { q: 'Spy x Family', ruTitle: 'Семья шпиона', ruDesc: 'Для выполнения секретной миссии шпион Сумрак создаёт фиктивную семью, не подозревая, что его жена — наёмная убийца, а приёмная дочь Аня умеет читать мысли.' },
  { q: 'Chainsaw Man', ruTitle: 'Человек-бензопила', ruDesc: 'Юноша Дэндзи сливается со своим демоном-псом Почитой, получает способность превращать части тела в бензопилы и становится охотником на демонов.' },
  { q: 'Bleach', ruTitle: 'Блич', ruDesc: 'Школьник Ичиго Куросаки, способный видеть призраков, случайно получает силы проводника душ и берёт на себя обязанность защищать людей от злых духов Пустых.' },
  { q: 'Sword Art Online', ruTitle: 'Мастера Меча Онлайн', ruDesc: 'Десять тысяч игроков оказываются запертыми в виртуальной ролевой игре, где смерть аватара означает гибель в реальном мире, пока кто-то не пройдёт все 100 уровней.' },
  { q: 'One-Punch Man', ruTitle: 'Ванпанчмен', ruDesc: 'Супергерой Сайтама тренировался так усердно, что стал побеждать любого монстра одним ударом, и теперь страдает от скуки в поисках достойного соперника.' },
  { q: 'Mob Psycho 100', ruTitle: 'Моб Психо 100', ruDesc: 'Скромный восьмиклассник Сигэо Кагэяма по прозвищу Моб обладает колоссальной психической силой, но старается сдерживать эмоции, чтобы жить обычной жизнью.' },
  { q: 'Cowboy Bebop', ruTitle: 'Ковбой Бибоп', ruDesc: 'Экипаж космического корабля «Бибоп» во главе с бывшим гангстером Спайком Шпигелем путешествует по Солнечной системе 2071 года в поисках беглых преступников.' },
  { q: 'Neon Genesis Evangelion', ruTitle: 'Евангелион', ruDesc: 'Подросток Синдзи Икари прибывает в футуристический город Токио-3, чтобы управлять гигантским биороботом Евангелионом и защищать Землю от загадочных Ангелов.' },
  { q: 'Code Geass', ruTitle: 'Код Гиас', ruDesc: 'Изгнанный принц Лелуш получает таинственную силу абсолютного подчинения Гиас и под маской Зеро возглавляет восстание против Британской империи.' },
  { q: 'Steins;Gate', ruTitle: 'Врата Штейна', ruDesc: 'Самопровозглашённый сумасшедший учёный Ринтаро Окабэ случайно изобретает способ отправлять сообщения в прошлое и сталкивается с последствиями изменения мировых линий.' },
  { q: 'Vinland Saga', ruTitle: 'Сага о Винланде', ruDesc: 'Юный викинг Торфинн проводит детство на полях сражений Англии XI века, мечтая отомстить за отца и обрести путь к мирной земле Винланд.' },
  { q: 'Frieren', ruTitle: 'Провожающая в последний путь Фрирен', ruDesc: 'После победы над Королём Демонов бессмертная эльфийка-маг Фрирен отправляется в новое путешествие, чтобы научиться понимать чувства своих смертных спутников.' },
  { q: 'Pokemon', ruTitle: 'Покемон', ruDesc: 'Десятилетний Эш Кетчум и его верный напарник Пикачу путешествуют по разным регионам, участвуют в битвах тренеров и стремятся стать мастерами покемонов.' }
];

function stripHtml(htmlText) {
  if (!htmlText) return 'Описание сюжета доступно в карточке шоу.';
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = htmlText;
  return tempDiv.textContent || tempDiv.innerText || 'Описание сюжета доступно в карточке шоу.';
}

function mapGenres(rawGenres, extraGenres = []) {
  const combined = [...(Array.isArray(rawGenres) ? rawGenres : []), ...extraGenres];
  if (combined.length === 0) return ['Драма'];
  const mapped = combined
    .map((g) => GENRE_MAP[g] || g)
    .filter((v, i, arr) => arr.indexOf(v) === i);
  return mapped.length > 0 ? mapped : ['Драма'];
}

function mapCountry(rawCountry) {
  if (!rawCountry) return 'США';
  return COUNTRY_MAP[rawCountry] || rawCountry;
}

function toHttps(url) {
  if (!url || typeof url !== 'string') return '';
  return url.replace(/^http:\/\//i, 'https://');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Запрос постера из российского API (ПоискКино / poiskkino.dev)
async function fetchPosterFromPoiskKino(movie, apiKey) {
  const searchTitle = movie.title || movie.originalTitle;
  if (!searchTitle || !apiKey) return { url: '', authError: false };

  try {
    const url = `https://api.poiskkino.dev/v1.4/movie/search?page=1&limit=5&query=${encodeURIComponent(searchTitle)}`;
    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          'X-API-KEY': apiKey,
          'Accept': 'application/json'
        }
      },
      4500
    );

    if (res.status === 401 || res.status === 403) return { url: '', authError: true };
    if (!res.ok) return { url: '', authError: false };

    const data = await res.json();
    const docs = Array.isArray(data.docs) ? data.docs : [];
    if (docs.length === 0) return { url: '', authError: false };

    const exactYear = docs.find((d) => Math.abs((d.year || 0) - movie.year) <= 1 && (d.poster?.previewUrl || d.poster?.url));
    const chosen = exactYear || docs.find((d) => d.poster?.previewUrl || d.poster?.url);
    const rawPoster = chosen ? (chosen.poster.previewUrl || chosen.poster.url) : '';
    return {
      url: toHttps(rawPoster),
      authError: false
    };
  } catch {
    return { url: '', authError: false };
  }
}

// Запрос постера из OMDb API (для 8-значных ключей OMDb)
async function fetchPosterFromOmdb(movie, apiKey) {
  const searchTitle = movie.originalTitle || movie.title;
  if (!searchTitle || !apiKey) return { url: '', authError: false };

  try {
    const imdbId = IMDB_ID_OVERRIDES[searchTitle];
    if (imdbId) {
      const idUrl = `https://www.omdbapi.com/?apikey=${encodeURIComponent(apiKey)}&i=${imdbId}`;
      const idRes = await fetchWithTimeout(idUrl, {}, 4000);
      if (idRes.status === 401) return { url: '', authError: true };
      if (idRes.ok) {
        const idData = await idRes.json();
        if (idData.Poster && idData.Poster !== 'N/A') {
          return { url: toHttps(idData.Poster), authError: false };
        }
      }
    }

    const url = `https://www.omdbapi.com/?apikey=${encodeURIComponent(apiKey)}&t=${encodeURIComponent(searchTitle)}&y=${movie.year}&type=movie`;
    const res = await fetchWithTimeout(url, {}, 4000);
    if (res.status === 401) return { url: '', authError: true };
    if (!res.ok) return { url: '', authError: false };

    const data = await res.json();
    if (data.Response === 'False' && data.Error && data.Error.toLowerCase().includes('invalid api key')) {
      return { url: '', authError: true };
    }
    if (data.Poster && data.Poster !== 'N/A') {
      return { url: toHttps(data.Poster), authError: false };
    }

    const fallbackUrl = `https://www.omdbapi.com/?apikey=${encodeURIComponent(apiKey)}&t=${encodeURIComponent(searchTitle)}&type=movie`;
    const fallbackRes = await fetchWithTimeout(fallbackUrl, {}, 4000);
    if (fallbackRes.ok) {
      const fallbackData = await fallbackRes.json();
      if (fallbackData.Poster && fallbackData.Poster !== 'N/A') {
        return { url: toHttps(fallbackData.Poster), authError: false };
      }
    }
    return { url: '', authError: false };
  } catch {
    return { url: '', authError: false };
  }
}

export async function fetchMovies() {
  const response = await fetch('./data/movies.json');
  if (!response.ok) {
    throw new Error(`Ошибка загрузки фильмов: ${response.status}`);
  }
  const movies = await response.json();
  const apiKey = getKpApiKey();
  const cache = getPosterCache();

  for (const movie of movies) {
    if (!movie.poster && cache[movie.id]) {
      movie.poster = toHttps(cache[movie.id]);
    }
  }

  if (apiKey) {
    const missing = movies.filter((m) => !m.poster);
    if (missing.length > 0) {
      const isRussianApi = apiKey.length > 12;
      const fetcher = isRussianApi ? fetchPosterFromPoiskKino : fetchPosterFromOmdb;

      const firstCheck = await fetcher(missing[0], apiKey);
      if (firstCheck.authError) {
        console.warn('API-ключ не принят сервером (401/403). Проверьте правильность ключа в личном кабинете.');
        return movies;
      }
      if (firstCheck.url) {
        missing[0].poster = firstCheck.url;
        savePosterToCache(missing[0].id, firstCheck.url);
      }

      const batchSize = isRussianApi ? 5 : 15;
      const rest = missing.slice(1);
      for (let i = 0; i < rest.length; i += batchSize) {
        const chunk = rest.slice(i, i + batchSize);
        await Promise.all(
          chunk.map(async (movie) => {
            const res = await fetcher(movie, apiKey);
            if (res.url) {
              movie.poster = res.url;
              savePosterToCache(movie.id, res.url);
            }
          })
        );
      }
    }
  }

  return movies;
}

async function fetchSingleShowFromTVMaze(entry, categoryName) {
  try {
    const url = entry.tvmazeId
      ? `https://api.tvmaze.com/shows/${entry.tvmazeId}`
      : `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(entry.q)}`;
    const response = await fetchWithTimeout(url, {}, 4000);
    if (!response.ok) return null;
    const show = await response.json();

    const cleanSummary = entry.ruDesc || stripHtml(show.summary);
    const year = show.premiered ? parseInt(show.premiered.slice(0, 4), 10) : 2020;
    const rawCountry = show.network?.country?.name || show.webChannel?.country?.name || 'United States';
    const extra = categoryName === 'anime' ? ['Фэнтези', 'Приключения'] : [];

    return {
      id: `${categoryName}-${show.id}`,
      tvmazeId: show.id,
      category: categoryName,
      title: entry.ruTitle || show.name,
      originalTitle: show.name,
      year: Number.isNaN(year) ? 2020 : year,
      rating: show.rating?.average ? Number(show.rating.average.toFixed(1)) : 8.0,
      genres: mapGenres(show.genres, extra),
      country: entry.countryOverride || (categoryName === 'anime' ? 'Япония' : mapCountry(rawCountry)),
      duration: show.averageRuntime ? `${show.averageRuntime} мин / серия` : '45 мин / серия',
      director: show.network?.name || show.webChannel?.name || 'Телесеть / Студия',
      actors: [],
      poster: toHttps(show.image?.medium || show.image?.original || ''),
      shortDesc: cleanSummary.length > 170 ? `${cleanSummary.slice(0, 167)}...` : cleanSummary,
      fullDesc: cleanSummary
    };
  } catch {
    return null;
  }
}

async function fetchBatchFromTVMaze(entriesList, categoryName) {
  const results = await Promise.all(
    entriesList.map((entry) => fetchSingleShowFromTVMaze(entry, categoryName))
  );
  const validItems = results.filter(Boolean);
  if (validItems.length === 0) {
    throw new Error('Не удалось получить данные от TVMaze API');
  }
  return validItems;
}

export async function fetchSeries() {
  return await fetchBatchFromTVMaze(SERIES_QUERIES, 'series');
}

export async function fetchCartoons() {
  return await fetchBatchFromTVMaze(CARTOONS_QUERIES, 'cartoons');
}

export async function fetchAnime() {
  return await fetchBatchFromTVMaze(ANIME_QUERIES, 'anime');
}

export async function fetchSeriesCast(tvmazeId) {
  try {
    const response = await fetchWithTimeout(`https://api.tvmaze.com/shows/${tvmazeId}/cast`, {}, 3500);
    if (!response.ok) return [];
    const castList = await response.json();
    return castList.slice(0, 10).map((entry) => ({
      name: entry.person?.name || 'Актёр',
      role: entry.character?.name || 'Персонаж',
      photo: toHttps(entry.person?.image?.medium || entry.character?.image?.medium || '')
    }));
  } catch {
    return [];
  }
}

// Резервный поиск портрета актёра через открытый MediaWiki API (если актёра нет в американской базе TVMaze)
async function fetchActorPhotoFromWiki(ruName, enName) {
  const attempts = [
    { domain: 'ru.wikipedia.org', title: ruName },
    { domain: 'en.wikipedia.org', title: enName }
  ].filter((item) => Boolean(item.title));

  for (const { domain, title } of attempts) {
    try {
      const url = `https://${domain}/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&format=json&pithumbsize=300&redirects=1&origin=*`;
      const res = await fetchWithTimeout(url, {}, 3500);
      if (!res.ok) continue;
      const data = await res.json();
      const pages = data?.query?.pages || {};
      const firstPage = Object.values(pages)[0];
      if (firstPage && firstPage.thumbnail && firstPage.thumbnail.source) {
        return toHttps(firstPage.thumbnail.source);
      }
    } catch {
      // Переходим к следующему источнику
    }
  }
  return '';
}

export async function enrichActorsWithPhotos(actorsList) {
  if (!Array.isArray(actorsList)) return [];
  const enriched = await Promise.all(
    actorsList.map(async (actor) => {
      if (actor.photo) return actor;
      const searchName = ACTOR_EN_MAP[actor.name] || actor.name.replace('мл.', '').trim();

      // Источник 1: TVMaze People API
      try {
        const res = await fetchWithTimeout(`https://api.tvmaze.com/search/people?q=${encodeURIComponent(searchName)}`, {}, 3500);
        if (res.ok) {
          const data = await res.json();
          const photoUrl = data[0]?.person?.image?.medium || '';
          if (photoUrl) return { ...actor, photo: toHttps(photoUrl) };
        }
      } catch {
        // Игнорируем ошибку
      }

      // Источник 2 (резервный): MediaWiki API (для российских, советских и европейских актёров)
      const wikiPhoto = await fetchActorPhotoFromWiki(actor.name, searchName);
      if (wikiPhoto) {
        return { ...actor, photo: wikiPhoto };
      }

      return actor;
    })
  );
  return enriched;
}
