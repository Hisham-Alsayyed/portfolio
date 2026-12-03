/* =========================================================
   i18n — all fixed UI copy lives here (EN + AR).
   Elements use data-i18n="key" (text) or data-i18n-label="key" (aria-label).
   Editable content (profile, projects, ...) comes from data/content.json via the dashboard.
   ========================================================= */
(function () {
  'use strict';

  const translations = {
    en: {
      'nav.skip': 'Skip to content', 'nav.menu': 'Menu',
      'nav.about': 'About', 'nav.skills': 'Skills', 'nav.experience': 'Experience', 'nav.projects': 'Projects',
      'nav.education': 'Education', 'nav.contact': 'Contact',
      'hero.hi': "Hi, I'm", 'hero.projects': 'View Projects', 'hero.contact': 'Contact Me', 'hero.cv': 'Download CV',
      'about.eyebrow': 'About me', 'about.title': 'Who I am',
      'facts.location': 'Location', 'facts.experience': 'Experience', 'facts.education': 'Education', 'facts.languages': 'Languages',
      'skills.eyebrow': 'Skills', 'skills.title': 'Tools I work with',
      'exp.eyebrow': 'Experience', 'exp.title': "Where I've worked and learned",
      'projects.eyebrow': 'Projects', 'projects.title': 'Selected work',
      'projects.all': 'All', 'projects.live': 'Live demo', 'projects.code': 'Source code', 'projects.details': 'Details',
      'projects.close': 'Close', 'projects.tech': 'Technologies', 'projects.gallery': 'Gallery',
      'projects.empty': 'Projects are coming soon. In the meantime, you can browse my code on GitHub.',
      'projects.github': 'Browse GitHub',
      'edu.eyebrow': 'Education & certificates', 'edu.title': 'Learning that backs the work',
      'edu.education': 'Education', 'edu.certificates': 'Certificates', 'edu.view': 'View credential',
      'edu.certEmpty': 'Certificates will appear here.',
      'contact.eyebrow': 'Contact', 'contact.title': "Let's work together",
      'contact.text': 'Have a project, an opportunity or just a question? Send a message and I will get back to you.',
      'contact.email': 'Email', 'contact.phone': 'Phone', 'contact.location': 'Location', 'contact.follow': 'Follow me',
      'form.name': 'Name', 'form.email': 'Email', 'form.subject': 'Subject', 'form.message': 'Message', 'form.send': 'Send message',
      'form.sending': 'Sending…', 'form.ok': 'Thank you! Your message was sent. I will reply soon.',
      'form.error': 'Sorry, the message could not be sent. Please try again or email me directly.',
      'form.rate': 'Too many messages. Please try again later.',
      'form.err.required': 'This field is required.', 'form.err.email': 'Please enter a valid email address.', 'form.err.short': 'Please write a little more (at least 10 characters).',
      'footer.rights': 'All rights reserved.', 'footer.top': 'Back to top',
      'lang.switch': 'عربي', 'lang.label': 'Switch to Arabic', 'social.aria': 'Social links'
    },
    ar: {
      'nav.skip': 'انتقل إلى المحتوى', 'nav.menu': 'القائمة',
      'nav.about': 'نبذة', 'nav.skills': 'المهارات', 'nav.experience': 'الخبرة', 'nav.projects': 'المشاريع',
      'nav.education': 'التعليم', 'nav.contact': 'تواصل',
      'hero.hi': 'مرحباً، أنا', 'hero.projects': 'عرض المشاريع', 'hero.contact': 'تواصل معي', 'hero.cv': 'تحميل السيرة الذاتية',
      'about.eyebrow': 'نبذة عني', 'about.title': 'من أنا',
      'facts.location': 'الموقع', 'facts.experience': 'الخبرة', 'facts.education': 'التعليم', 'facts.languages': 'اللغات',
      'skills.eyebrow': 'المهارات', 'skills.title': 'الأدوات التي أعمل بها',
      'exp.eyebrow': 'الخبرة', 'exp.title': 'أين عملت وتعلّمت',
      'projects.eyebrow': 'المشاريع', 'projects.title': 'أعمال مختارة',
      'projects.all': 'الكل', 'projects.live': 'عرض مباشر', 'projects.code': 'الكود المصدري', 'projects.details': 'التفاصيل',
      'projects.close': 'إغلاق', 'projects.tech': 'التقنيات', 'projects.gallery': 'معرض الصور',
      'projects.empty': 'المشاريع قادمة قريباً. يمكنك في الأثناء تصفّح أكوادي على GitHub.',
      'projects.github': 'تصفّح GitHub',
      'edu.eyebrow': 'التعليم والشهادات', 'edu.title': 'تعلّم يدعم العمل',
      'edu.education': 'التعليم', 'edu.certificates': 'الشهادات', 'edu.view': 'عرض الشهادة',
      'edu.certEmpty': 'ستظهر الشهادات هنا.',
      'contact.eyebrow': 'تواصل', 'contact.title': 'لنعمل معاً',
      'contact.text': 'لديك مشروع أو فرصة أو سؤال؟ أرسل رسالة وسأردّ عليك.',
      'contact.email': 'البريد الإلكتروني', 'contact.phone': 'الهاتف', 'contact.location': 'الموقع', 'contact.follow': 'تابعني',
      'form.name': 'الاسم', 'form.email': 'البريد الإلكتروني', 'form.subject': 'الموضوع', 'form.message': 'الرسالة', 'form.send': 'إرسال الرسالة',
      'form.sending': 'جارٍ الإرسال…', 'form.ok': 'شكراً لك! تم إرسال رسالتك وسأردّ قريباً.',
      'form.error': 'عذراً، تعذّر إرسال الرسالة. حاول مجدداً أو راسلني مباشرة بالبريد.',
      'form.rate': 'رسائل كثيرة. حاول مجدداً لاحقاً.',
      'form.err.required': 'هذا الحقل مطلوب.', 'form.err.email': 'يرجى إدخال بريد إلكتروني صحيح.', 'form.err.short': 'يرجى كتابة المزيد (10 أحرف على الأقل).',
      'footer.rights': 'جميع الحقوق محفوظة.', 'footer.top': 'العودة للأعلى',
      'lang.switch': 'EN', 'lang.label': 'التبديل إلى الإنجليزية', 'social.aria': 'روابط التواصل الاجتماعي'
    }
  };

  const STORAGE_KEY = 'lang';
  let current = 'en';

  const t = (key) => (translations[current] && translations[current][key]) ?? translations.en[key] ?? key;

  function detect() {
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* storage unavailable */ }
    if (saved === 'en' || saved === 'ar') return saved;
    return (navigator.language || 'en').toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }

  function apply() {
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-label]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
    const sw = document.getElementById('langSwitchText');
    if (sw) sw.textContent = t('lang.switch');
    const btn = document.getElementById('langSwitch');
    if (btn) btn.setAttribute('aria-label', t('lang.label'));
  }

  function setLang(lang) {
    current = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage unavailable */ }
    apply();
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
  }

  window.I18N = { t, setLang, init() { setLang(detect()); }, get lang() { return current; } };
})();
