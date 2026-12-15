// Початковий контент сайту. Якщо сховище недоступне, сайт показує саме це.
// «&nbsp;» тут лише для зручності запису: при завантаженні стає нерозривним пробілом.
// У текстах: Enter = новий рядок всюди, [к] = новий рядок лише на комп'ютері, [т] = лише на телефоні.

const nb = s => s.replace(/&nbsp;/g, ' ');
const deep = v => typeof v === 'string' ? nb(v) : Array.isArray(v) ? v.map(deep)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v;

export const SCHEMA_VERSION = 2;

export const DEFAULTS = deep({
  v: SCHEMA_VERSION,
  site: {
    name: 'VaboTrans',
    brand: 'Vabo Logistics',
    phone: '+380 (67) 214-58-39',
    address: 'По всій\nУкраїні',
    city: 'Львів',
    region: 'Львівська область',
    schedule: 'Пн–Нд, 10:00–19:00',
    socials: [
      { k: 'telegram', show: true, url: 'https://t.me/' },
      { k: 'viber', show: true, url: 'viber://chat?number=%2B380672145839' },
      { k: 'whatsapp', show: true, url: 'https://wa.me/380672145839' },
      { k: 'instagram', show: true, url: 'https://instagram.com/' },
      { k: 'facebook', show: true, url: 'https://facebook.com/' }
    ],
    marquee: 'Vabo Logistics',
    copyright: '© 2026 Vabo Logistics',
    policyLabel: 'Політика конфіденційності',
    policyUrl: '#',
    offerLabel: 'Публічна оферта',
    offerUrl: '#'
  },
  header: {
    nav: [
      { label: 'Головна', href: '#home' },
      { label: 'Про нас', href: '#about-us' },
      { label: 'Автокрани', href: '#equipment' },
      { label: 'Екскаватори', href: '#equipment' },
      { label: 'Підйомники', href: '#equipment' },
      { label: 'Контакти', href: '#contacts' }
    ],
    cta: 'Залишити заявку',
    ctaHref: '#contacts'
  },
  hero: {
    pill: 'Працюємо по&nbsp;всій Україні',
    title: 'Оренда спецтехніки \nпо всій Україні',
    sub: 'Доставляємо автокрани, екскаватори, \nпідйомники та&nbsp;іншу спецтехніку [т]прямо на об’єкт',
    clients: '105',
    clientsLabel: 'Задоволених клієнтів',
    btn: 'Переглянути каталог',
    btnHref: '#equipment',
    photo: '/assets/img/hero-excavator.webp'
  },
  equipment: {
    show: true,
    title: 'Техніка під[к] ваші&nbsp;задачі',
    titleMobile: 'Спецтехніка під ваші&nbsp;задачі',
    text: 'Доставляємо автокрани, [к]екскаватори, [т]підйомники та&nbsp;іншу [к]спецтехніку [т]прямо на&nbsp;об’єкт',
    btn: 'Залишити заявку',
    btnHref: '#contacts',
    cards: [
      { photo: '/assets/img/card-1.jpg', title: 'Автокрани', sub: 'Для підйому та&nbsp;монтажу вантажів', btn: 'Переглянути', href: '#contacts',
        slug: 'orenda-avtokraniv', pageTitle: 'Оренда автокранів \nпо всій Україні', pageSub: 'Автокрани від 30 до 100&nbsp;т з&nbsp;досвідченим \nкранівником, доставка [т]прямо на об’єкт', pagePhoto: '/assets/img/hero-avtokrany.webp',
        specsTitle: 'Характеристики [к]автокранів', specsText: 'Підберемо кран під вагу вантажу, [к]висоту й&nbsp;умови на&nbsp;об’єкті',
        specsItems: [
          { photo: '/assets/img/spec-load.jpg', label: 'Вантажопідйомність', value: 'від 30 до 100 т' },
          { photo: '/assets/img/spec-boom.jpg', label: 'Довжина стріли', value: 'від 30 до 60 м' },
          { photo: '/assets/img/spec-height.jpg', label: 'Висота підйому', value: 'до 72 м' }
        ],
        specs: [{ k: 'Автом', v: 'від 30 до 100т' }, { k: 'Стріла', v: 'від 3 до 10м' }, { k: 'Вартість', v: 'від 1400/год' }] },
      { photo: '/assets/img/card-2.jpg', title: 'Екскаватори', sub: 'Для земляних робіт і&nbsp;демонтажу', btn: 'Переглянути', href: '#contacts',
        slug: 'orenda-ekskavatoriv', pageTitle: 'Оренда екскаваторів \nпо всій Україні', pageSub: 'Екскаватори для котлованів, траншей \nі&nbsp;демонтажу з&nbsp;оператором [т]прямо на об’єкт', pagePhoto: '/assets/img/hero-ekskavatory.webp',
        specsTitle: 'Характеристики [к]екскаваторів', specsText: 'Підберемо екскаватор під об’єм робіт, [к]ґрунт і&nbsp;глибину котловану',
        specsItems: [
          { photo: '/assets/img/spec-ex-weight.jpg', label: 'Робоча маса', value: 'від 5 до 40 т' },
          { photo: '/assets/img/spec-ex-depth.jpg', label: 'Глибина копання', value: 'до 7 м' },
          { photo: '/assets/img/spec-ex-bucket.jpg', label: 'Об’єм ковша', value: 'до 2 м³' }
        ],
        specs: [{ k: 'Автом', v: 'від 30 до 100т' }, { k: 'Стріла', v: 'від 3 до 10м' }, { k: 'Вартість', v: 'від 1800/год' }] },
      { photo: '/assets/img/card-3.jpg', title: 'Підйомники', sub: 'Для робіт на висоті', btn: 'Переглянути', href: '#contacts',
        slug: 'orenda-pidiomnykiv', pageTitle: 'Оренда підйомників \nпо всій Україні', pageSub: 'Автовишки та&nbsp;підйомники для робіт \nна&nbsp;висоті з&nbsp;оператором [т]прямо на об’єкт', pagePhoto: '/assets/img/hero-pidiomnyky.webp',
        specsTitle: 'Характеристики [к]підйомників', specsText: 'Підберемо підйомник під висоту, [к]вагу в&nbsp;кошику й&nbsp;доступ до&nbsp;об’єкта',
        specsItems: [
          { photo: '/assets/img/spec-lift-height.jpg', label: 'Робоча висота', value: 'до 45 м' },
          { photo: '/assets/img/spec-lift-basket.jpg', label: 'Вантаж у кошику', value: 'до 300 кг' },
          { photo: '/assets/img/spec-lift-reach.jpg', label: 'Виліт стріли', value: 'до 20 м' }
        ],
        specs: [{ k: 'Автом', v: 'від 30 до 100т' }, { k: 'Стріла', v: 'від 3 до 10м' }, { k: 'Вартість', v: 'від 2500/год' }] }
    ]
  },
  how: {
    show: true,
    title: 'З&nbsp;нами ви можете \nбути спокійні',
    sub: 'Доставляємо автокрани, екскаватори, [т]підйомники [к]та&nbsp;іншу спецтехніку [т]прямо на&nbsp;об’єкт',
    steps: [
      { title: 'Консультація', text: 'Наш менеджер оперативно зв’яжеться з&nbsp;вами, уточнить завдання, умови на об’єкті та&nbsp;терміни і&nbsp;допоможе з&nbsp;вибором техніки' },
      { title: 'Підбір техніки', text: 'Підбираємо техніку з&nbsp;потрібними характеристиками під ваш обсяг робіт і&nbsp;особливості об’єкта та&nbsp;погоджуємо погодинну вартість' },
      { title: 'Доставка на об’єкт', text: 'Беремо на себе всі питання з&nbsp;перевезенням і&nbsp;доставляємо техніку на об’єкт точно в&nbsp;узгоджений час' },
      { title: 'Розрахунок і&nbsp;документи', text: 'Після завершення робіт фіксуємо відпрацьовані години, проводимо розрахунок і&nbsp;готуємо документи' }
    ]
  },
  about: {
    show: true,
    photo: '/assets/img/about-excavator.webp',
    title: 'Беремо на&nbsp;себе техніку, [т]щоб&nbsp;ви&nbsp;думали лише про&nbsp;результат',
    paragraphs: [
      { text: 'VaboTrans&nbsp;— компанія з&nbsp;оренди спецтехніки по&nbsp;всій Україні. Надаємо автокрани, екскаватори та&nbsp;підйомники з&nbsp;досвідченими операторами для&nbsp;будівництва, монтажу, земляних і&nbsp;висотних робіт.' },
      { text: 'Уся техніка проходить регулярне обслуговування, а&nbsp;кожне замовлення веде персональний менеджер: від&nbsp;підбору машини до&nbsp;закриття документів.' }
    ],
    btn: 'Залишити заявку',
    btnHref: '#contacts',
    facts: [
      { num: '105', suffix: '+', label: 'задоволених клієнтів' },
      { num: '30', suffix: '+', label: 'одиниць техніки в&nbsp;парку' },
      { num: '98', suffix: '%', label: 'клієнтів задоволені якістю техніки' },
      { num: '24/7', suffix: '', label: 'приймаємо заявки без&nbsp;вихідних' }
    ]
  },
  form: {
    title: 'Залиште заявку, і&nbsp;ми [т]розрахуємо вартість оренди',
    nameLabel: 'Ваше імʼя та прізвище',
    namePh: 'Наприклад: Коваленко Андрій',
    phoneLabel: 'Телефон',
    btn: 'Відправити заявку',
    consent: 'Натискаючи кнопку, ви погоджуєтесь з&nbsp;',
    consentLink: 'політикою конфіденційності',
    ok: 'Дякуємо! Ми звʼяжемося з&nbsp;вами найближчим часом.'
  },
  footer: {
    nav: [
      { label: 'Головна', href: '#home' },
      { label: 'Про нас', href: '#about-us' },
      { label: 'Наші переваги', href: '#about' },
      { label: 'Автокрани', href: '#equipment' },
      { label: 'Екскаватори', href: '#equipment' },
      { label: 'Підйомники', href: '#equipment' },
      { label: 'Контакти', href: '#contacts' }
    ],
    phoneLabel: 'Зателефонуйте нам',
    contactsLabel: 'Контакти',
    scheduleLabel: 'Графік роботи',
    socialsLabel: 'Соціальні мережі'
  },
  geo: {
    show: true,
    homeTitle: 'Міста й області, де ми працюємо',
    cityTitle: 'Також працюємо поруч',
    regionTitle: 'Міста й області, де ми працюємо'
  },
  cityTpl: {
    pill: 'Працюємо {у місті} та&nbsp;околицях',
    title: 'Оренда спецтехніки \n{у місті}',
    sub: 'Доставляємо автокрани, екскаватори, \nпідйомники та&nbsp;іншу спецтехніку [т]на об’єкт {у місті}',
    address: '{місто}, та\n{область}',
    oblPill: 'Працюємо {в області}',
    oblAddress: '{область}',
    about: 'VaboTrans&nbsp;— компанія з&nbsp;оренди спецтехніки {у місті} та&nbsp;по&nbsp;всій Україні. Надаємо автокрани, екскаватори та&nbsp;підйомники з&nbsp;досвідченими операторами для&nbsp;будівництва, монтажу, земляних і&nbsp;висотних робіт.'
  },
  cities: [
    { id: 'lviv', name: 'Львів', loc: 'у Львові', oblast: 'lvivska-oblast', slug: 'lviv', show: true, featured: true, lat: 49.8397, lng: 24.0297 }
  ],
  // окремі сторінки областей (з заходу до центру)
  oblasts: ['lvivska-oblast', 'volynska-oblast', 'zakarpatska-oblast', 'ivano-frankivska-oblast', 'ternopilska-oblast', 'rivnenska-oblast',
    'chernivetska-oblast', 'khmelnytska-oblast', 'zhytomyrska-oblast', 'vinnytska-oblast', 'kyivska-oblast', 'cherkaska-oblast',
    'kirovohradska-oblast', 'poltavska-oblast', 'chernihivska-oblast']
});
