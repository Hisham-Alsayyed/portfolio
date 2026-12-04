'use strict';
/**
 * Content schema — single source of truth.
 * Used by the server to validate/sanitize content.json AND served to the admin (GET /api/schema)
 * so the dashboard builds its forms and inline validation from the same descriptor.
 *
 * Field types: bi (bilingual line) | bitext (bilingual multi-line) | text | url | email | bool |
 *              tags | bilist | image | gallery | path | color
 */
const f = (key, type, en, ar, extra = {}) => ({ key, type, label: { en, ar }, ...extra });

const section = {
  profile: {
    kind: 'object',
    label: { en: 'Hero & about', ar: 'الواجهة ونبذة عني' },
    fields: [
      f('name', 'bi', 'Full name', 'الاسم الكامل', { required: true, max: 80 }),
      f('title', 'bi', 'Job title', 'المسمى الوظيفي', { required: true, max: 120 }),
      f('lead', 'bi', 'Hero tagline', 'جملة التعريف في الصفحة الرئيسية', { max: 300 }),
      f('badge', 'bi', 'Availability badge', 'شارة التوفر', { max: 120 }),
      f('summary', 'bitext', 'About me (also the default SEO description)', 'نبذة عني (تُستخدم أيضاً كوصف افتراضي لمحركات البحث)', { max: 1500 }),
      f('photo', 'image', 'Profile photo', 'الصورة الشخصية')
    ]
  },
  facts: {
    kind: 'object',
    label: { en: 'Key facts', ar: 'حقائق سريعة' },
    fields: [
      f('location', 'bi', 'Location', 'الموقع', { max: 80 }),
      f('experience', 'bi', 'Experience', 'الخبرة', { max: 80 }),
      f('education', 'bi', 'Education', 'التعليم', { max: 120 }),
      f('languages', 'bi', 'Languages', 'اللغات', { max: 120 })
    ]
  },
  contact: {
    kind: 'object',
    label: { en: 'Contact details', ar: 'بيانات التواصل' },
    fields: [
      f('email', 'email', 'Public email', 'البريد الإلكتروني المعروض', { required: true, max: 120 }),
      f('phone', 'text', 'Phone', 'الهاتف', { max: 30 }),
      f('showPhone', 'bool', 'Show phone on the site', 'إظهار الهاتف في الموقع'),
      f('formKey', 'text', 'Web3Forms access key (sends form messages straight to your email; safe to be public)', 'مفتاح Web3Forms (يرسل رسائل النموذج مباشرة إلى بريدك؛ آمن حتى لو كان علنياً)', { max: 80 })
    ]
  },
  cv: {
    kind: 'object',
    label: { en: 'CV', ar: 'السيرة الذاتية' },
    fields: [f('path', 'path', 'CV file (PDF)', 'ملف السيرة الذاتية (PDF)', { pdf: true })]
  },
  site: {
    kind: 'object',
    label: { en: 'Site settings & SEO', ar: 'إعدادات الموقع وSEO' },
    fields: [
      f('title', 'bi', 'Site title (browser tab / search results)', 'عنوان الموقع (التبويب / نتائج البحث)', { max: 100 }),
      f('description', 'bitext', 'SEO meta description (leave empty to use the About text)', 'وصف محركات البحث (اتركه فارغاً لاستخدام نبذة عني)', { max: 300 }),
      f('ogImage', 'image', 'Social sharing image (Open Graph)', 'صورة المشاركة الاجتماعية (Open Graph)'),
      f('showCertificates', 'bool', 'Show the Certificates block on the site', 'إظهار قسم الشهادات في الموقع'),
      f('colorPrimary', 'color', 'Primary color (buttons, links)', 'اللون الأساسي (الأزرار والروابط)'),
      f('colorAccent', 'color', 'Accent color (highlights)', 'لون التمييز (التظليل)')
    ]
  },

  socials: {
    kind: 'list', titleKey: 'label', subKey: 'platform', max: 20,
    label: { en: 'Social links', ar: 'روابط التواصل الاجتماعي' }, itemLabel: { en: 'social link', ar: 'رابط' },
    fields: [
      f('platform', 'text', 'Platform (github, linkedin, x, facebook, instagram, youtube, telegram, whatsapp, website)', 'المنصة (github, linkedin, x, facebook, instagram, youtube, telegram, whatsapp, website)', { required: true, max: 20 }),
      f('label', 'bi', 'Label', 'الاسم', { required: true, max: 40 }),
      f('url', 'url', 'URL', 'الرابط', { required: true, max: 300 })
    ]
  },
  skills: {
    kind: 'list', titleKey: 'name', subKey: 'category', max: 80,
    label: { en: 'Skills', ar: 'المهارات' }, itemLabel: { en: 'skill', ar: 'مهارة' },
    fields: [
      f('name', 'bi', 'Name', 'الاسم', { required: true, max: 80 }),
      f('category', 'bi', 'Category (pick an existing one or create a new one)', 'الفئة (اختر من الفئات الموجودة أو أنشئ جديدة)', { required: true, max: 40, choiceFrom: 'skills.category' }),
      f('level', 'text', 'Level (optional, e.g. Advanced)', 'المستوى (اختياري)', { max: 30 })
    ]
  },
  projects: {
    kind: 'list', titleKey: 'title', subKey: 'category', imageKey: 'cover', yearKey: 'year', max: 50,
    label: { en: 'Projects', ar: 'المشاريع' }, itemLabel: { en: 'project', ar: 'مشروع' },
    fields: [
      f('title', 'bi', 'Title', 'العنوان', { required: true, max: 160 }),
      f('category', 'bi', 'Category (used by the filter, e.g. Web, Mobile)', 'الفئة (تُستخدم في الفلترة، مثل ويب، موبايل)', { max: 40 }),
      f('description', 'bitext', 'Short description', 'وصف مختصر', { max: 600 }),
      f('highlights', 'bilist', 'Details (bullets, shown in the detail view)', 'التفاصيل (نقاط تظهر في نافذة التفاصيل)', { max: 300, maxItems: 20 }),
      f('tech', 'tags', 'Technologies', 'التقنيات', { max: 40, maxItems: 20 }),
      f('cover', 'image', 'Cover image', 'صورة الغلاف'),
      f('gallery', 'gallery', 'Gallery images', 'معرض الصور', { maxItems: 12 }),
      f('live', 'url', 'Live demo URL', 'رابط العرض المباشر', { max: 300 }),
      f('github', 'url', 'Source code URL', 'رابط الكود المصدري', { max: 300 }),
      f('year', 'text', 'Year', 'السنة', { max: 12 })
    ]
  },
  certificates: {
    kind: 'list', titleKey: 'title', subKey: 'issuer', imageKey: 'file', yearKey: 'year', max: 60,
    label: { en: 'Certificates', ar: 'الشهادات' }, itemLabel: { en: 'certificate', ar: 'شهادة' },
    fields: [
      f('title', 'bi', 'Title', 'العنوان', { required: true, max: 160 }),
      f('issuer', 'bi', 'Issuer', 'الجهة المانحة', { required: true, max: 120 }),
      f('year', 'text', 'Date', 'التاريخ', { max: 24 }),
      f('url', 'url', 'Credential URL (optional)', 'رابط الشهادة (اختياري)', { max: 300 }),
      f('file', 'image', 'Certificate image / PDF (optional)', 'صورة الشهادة أو PDF (اختياري)', { allowPdf: true, altOptional: true })
    ]
  },
  education: {
    kind: 'list', titleKey: 'degree', subKey: 'school', yearKey: 'dates', max: 20,
    label: { en: 'Education', ar: 'التعليم' }, itemLabel: { en: 'education entry', ar: 'مؤهل' },
    fields: [
      f('degree', 'bi', 'Degree', 'الشهادة العلمية', { required: true, max: 200 }),
      f('school', 'bi', 'Institution', 'المؤسسة التعليمية', { required: true, max: 200 }),
      f('dates', 'text', 'Education status', 'الحالة الدراسية', { max: 30, options: [
        { value: '', label: { en: 'Select status', ar: 'اختر الحالة' } },
        { value: 'Currently enrolled', label: { en: 'Student', ar: 'طالب' } },
        { value: 'Graduate', label: { en: 'Graduate', ar: 'خريج' } }
      ] }),
      f('details', 'bitext', 'Details (optional)', 'تفاصيل (اختياري)', { max: 600 })
    ]
  },
  experience: {
    kind: 'list', titleKey: 'role', subKey: 'org', yearKey: 'year', max: 20,
    label: { en: 'Experience', ar: 'الخبرة' }, itemLabel: { en: 'experience entry', ar: 'خبرة' },
    fields: [
      f('role', 'bi', 'Role', 'الدور', { required: true, max: 120 }),
      f('org', 'bi', 'Organization', 'الجهة', { required: true, max: 120 }),
      f('text', 'bitext', 'Description', 'الوصف', { max: 800 }),
      f('year', 'text', 'Dates', 'الفترة', { max: 40 })
    ]
  }
};

module.exports = { section };
