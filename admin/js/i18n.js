/* Dashboard UI strings (EN / AR). Content-field labels come from the server schema. */
const dict = {
  en: {
    skip: 'Skip to content', brand: 'Hisham Al-Sayed', menu: 'Open menu', viewSite: 'View site', logout: 'Log out', publish: 'Publish changes',
    'login.title': 'Dashboard login', 'login.password': 'Password', 'login.submit': 'Log in',
    'login.invalid': 'Wrong password.', 'login.locked': 'Too many failed attempts. Try again in 15 minutes.', 'login.expired': 'Your session expired. Log in again — your draft is safe.',
    'login.notConfigured': 'Admin password is not configured on the server. Run: npm run set-password', 'login.required': 'Enter your password.',
    'nav.overview': 'Overview', 'nav.profile': 'Profile & site', 'nav.media': 'Media library', 'nav.settings': 'Settings',
    'status.saved': 'All changes published', 'status.dirty': 'Unsaved changes', 'status.draft': 'Draft kept on this device', 'status.publishing': 'Publishing…', 'status.published': 'Published', 'status.failed': 'Publish failed',
    'ov.title': 'Overview', 'ov.lastSaved': 'Last saved', 'ov.never': 'Unknown', 'ov.quick': 'Quick actions', 'ov.items': 'items', 'ov.visible': 'visible', 'ov.unsaved': 'You have unpublished changes.', 'ov.clean': 'Everything is published.',
    'add': 'Add', 'edit': 'Edit', 'delete': 'Delete', 'cancel': 'Cancel', 'save': 'Save', 'saveItem': 'Save item', 'back': 'Back', 'close': 'Close', 'confirm': 'Confirm', 'choose': 'Choose', 'upload': 'Upload', 'remove': 'Remove', 'copyUrl': 'Copy URL', 'copied': 'URL copied', 'replace': 'Replace',
    'list.empty': 'Nothing here yet.', 'list.published': 'Published', 'list.hidden': 'Hidden (draft)', 'list.moveUp': 'Move up', 'list.moveDown': 'Move down', 'list.drag': 'Drag to reorder', 'list.moved': 'Moved to position {n} of {total}',
    'list.toggle': 'Visible on the site', 'list.new': 'New {item}', 'list.edit': 'Edit {item}', 'list.deleteQ': 'Delete this {item}?', 'list.deleteMsg': 'It will be removed from the draft. You can still restore it by discarding the draft before publishing.',
    'field.visible': 'Visible on the site', 'field.en': 'English', 'field.ar': 'العربية', 'field.alt': 'Alt text', 'field.addTag': 'Add and press Enter', 'field.addRow': 'Add row', 'field.addImage': 'Add image',
    'img.none': 'No image', 'img.choose': 'Choose from library', 'img.upload': 'Upload new', 'img.altRequired': 'Alt text is required for accessibility (both languages).',
    'form.fixErrors': 'Please fix the highlighted fields.', 'form.saved': 'Saved to draft. Remember to publish.',
    'err.required': 'This field is required.', 'err.tooLong': 'Maximum {max} characters.', 'err.invalidUrl': 'Enter a valid http(s) URL.', 'err.invalidEmail': 'Enter a valid email address.', 'err.invalidPath': 'Invalid file path.', 'err.tooMany': 'Too many items (max {max}).', 'err.invalid': 'Invalid value.',
    'pub.errorsTitle': 'Cannot publish yet', 'pub.errorsMsg': 'These fields need attention:', 'pub.ok': 'Changes published.', 'pub.network': 'Network error — your draft is safe on this device. Try again.', 'pub.noChanges': 'No changes to publish.', 'pub.confirm': 'Publish changes to the live site?',
    'draft.found': 'Unpublished draft found', 'draft.msg': 'A draft saved on {time} is different from the published content.', 'draft.restore': 'Restore draft', 'draft.discard': 'Discard draft',
    'leave.warn': 'You have unpublished changes.',
    'media.title': 'Media library', 'media.drop': 'Drag & drop images or a PDF here, paste an image, or', 'media.browse': 'browse files', 'media.limits': 'JPG, PNG, WebP or SVG up to 3 MB (PDF up to 5 MB). Images are optimised automatically.', 'media.empty': 'No uploads yet.',
    'media.inUse': 'This file is used in the content. Delete anyway?', 'media.deleteQ': 'Delete this file?', 'media.deleted': 'File deleted.', 'media.uploaded': 'Uploaded.', 'media.uploading': 'Uploading…', 'media.replaced': 'Replaced in {n} place(s).', 'media.usedIn': 'Used in {n}', 'media.unused': 'Not used',
    'media.pick': 'Choose a file', 'media.replacePick': 'Pick the replacement file',
    'up.tooLarge': 'File is too large.', 'up.unsupportedType': 'Unsupported file type. Use JPG, PNG, WebP or SVG (or PDF where allowed).', 'up.invalidImage': 'This is not a valid image.', 'up.unsafeFile': 'The file contains unsafe content and was rejected.', 'up.noFile': 'No file selected.', 'up.uploadFailed': 'Upload failed.', 'up.network': 'Network error during upload.', 'up.serverError': 'Server error.', 'up.pdfOnly': 'Only PDF files are allowed here.',
    'profile.title': 'Profile, contact & site', 'profile.cvUpload': 'Upload CV (PDF)', 'profile.cvCurrent': 'Current file', 'profile.groups.profile': 'Hero & about', 'profile.groups.facts': 'Key facts', 'profile.groups.contact': 'Contact', 'profile.groups.cv': 'CV', 'profile.groups.site': 'Site settings & SEO',
    'set.title': 'Settings', 'set.password': 'Change password', 'set.current': 'Current password', 'set.new': 'New password (min 10 characters)', 'set.confirm': 'Repeat new password', 'set.mismatch': 'Passwords do not match.', 'set.weak': 'Use at least 10 characters.', 'set.wrong': 'Current password is wrong.', 'set.changed': 'Password changed.',
    'set.export': 'Export content', 'set.exportDesc': 'Download the published content.json.', 'set.exportBtn': 'Download content.json',
    'set.import': 'Import content', 'set.importDesc': 'Load a content.json file into the draft. Nothing is published until you press Publish.', 'set.importBtn': 'Choose file…', 'set.importPreview': 'Preview of changes', 'set.importApply': 'Load into draft', 'set.importInvalid': 'This file is not valid content.', 'set.importSame': 'No differences from the current draft.', 'set.importDone': 'Imported into draft. Review and publish.',
    'set.backups': 'Backups', 'set.backupsDesc': 'The last 10 published versions are kept automatically.', 'set.restore': 'Restore', 'set.restoreQ': 'Restore this backup?', 'set.restoreMsg': 'The live content and your current draft will be replaced. The current live version is backed up first.', 'set.restored': 'Backup restored.', 'set.noBackups': 'No backups yet.',
    'diff.added': 'added', 'diff.removed': 'removed', 'diff.changed': 'changed',
 'nav.messages': 'Messages', 'nav.email': 'Email settings', 'reset': 'Reset', 'err.invalidColor': 'Use a hex colour like #759d39.',
    'msg.title': 'Messages', 'msg.empty': 'No messages yet.', 'msg.unread': 'New', 'msg.markRead': 'Mark as read', 'msg.markUnread': 'Mark as unread', 'msg.deleteQ': 'Delete this message?', 'msg.deleted': 'Message deleted.', 'msg.reply': 'Reply by email', 'msg.delivered': 'Emailed', 'msg.notDelivered': 'Email failed', 'msg.stored': 'Inbox only',
    'em.title': 'Email settings', 'em.intro': 'Messages from the contact form are always saved in Messages. Choose how they are also emailed to you. These settings are stored on the server and never exposed to visitors.', 'em.provider': 'Delivery method', 'em.none': 'Inbox only (no email)', 'em.smtp': 'SMTP (Gmail, Outlook, your host)', 'em.formspree': 'Formspree', 'em.to': 'Send messages to (your email)', 'em.endpoint': 'Formspree endpoint (https://formspree.io/f/xxxx)', 'em.host': 'SMTP host', 'em.port': 'Port', 'em.secure': 'Use TLS (port 465)', 'em.user': 'SMTP username', 'em.pass': 'SMTP password / app password', 'em.passKeep': 'Saved. Leave empty to keep it.', 'em.from': 'From address (optional)', 'em.save': 'Save email settings', 'em.saved': 'Email settings saved.', 'em.test': 'Send test email', 'em.testOk': 'Test email sent.', 'em.testSkip': 'Nothing to send: delivery is set to inbox only.', 'em.testFail': 'Delivery failed',
    'net.error': 'Network error. Please try again.', 'srv.error': 'Server error. Please try again.'
  },
  ar: {
    skip: 'انتقل إلى المحتوى', brand: 'هشام السيد', menu: 'فتح القائمة', viewSite: 'عرض الموقع', logout: 'تسجيل الخروج', publish: 'نشر التغييرات',
    'login.title': 'تسجيل الدخول إلى لوحة التحكم', 'login.password': 'كلمة المرور', 'login.submit': 'تسجيل الدخول',
    'login.invalid': 'كلمة المرور غير صحيحة.', 'login.locked': 'محاولات فاشلة كثيرة. حاول مجدداً بعد 15 دقيقة.', 'login.expired': 'انتهت الجلسة. سجّل الدخول من جديد — مسودتك محفوظة.',
    'login.notConfigured': 'لم تُضبط كلمة مرور المسؤول على الخادم. شغّل: npm run set-password', 'login.required': 'أدخل كلمة المرور.',
    'nav.overview': 'نظرة عامة', 'nav.profile': 'الملف والموقع', 'nav.media': 'مكتبة الوسائط', 'nav.settings': 'الإعدادات',
    'status.saved': 'كل التغييرات منشورة', 'status.dirty': 'تغييرات غير منشورة', 'status.draft': 'المسودة محفوظة على هذا الجهاز', 'status.publishing': 'جارٍ النشر…', 'status.published': 'تم النشر', 'status.failed': 'فشل النشر',
    'ov.title': 'نظرة عامة', 'ov.lastSaved': 'آخر حفظ', 'ov.never': 'غير معروف', 'ov.quick': 'إجراءات سريعة', 'ov.items': 'عناصر', 'ov.visible': 'ظاهرة', 'ov.unsaved': 'لديك تغييرات غير منشورة.', 'ov.clean': 'كل شيء منشور.',
    'add': 'إضافة', 'edit': 'تعديل', 'delete': 'حذف', 'cancel': 'إلغاء', 'save': 'حفظ', 'saveItem': 'حفظ العنصر', 'back': 'رجوع', 'close': 'إغلاق', 'confirm': 'تأكيد', 'choose': 'اختيار', 'upload': 'رفع', 'remove': 'إزالة', 'copyUrl': 'نسخ الرابط', 'copied': 'تم نسخ الرابط', 'replace': 'استبدال',
    'list.empty': 'لا يوجد شيء هنا بعد.', 'list.published': 'منشور', 'list.hidden': 'مخفي (مسودة)', 'list.moveUp': 'نقل للأعلى', 'list.moveDown': 'نقل للأسفل', 'list.drag': 'اسحب لإعادة الترتيب', 'list.moved': 'نُقل إلى الموضع {n} من {total}',
    'list.toggle': 'ظاهر في الموقع', 'list.new': '{item} جديد', 'list.edit': 'تعديل: {item}', 'list.deleteQ': 'حذف هذا العنصر ({item})؟', 'list.deleteMsg': 'سيُزال من المسودة. يمكنك استرجاعه بتجاهل المسودة قبل النشر.',
    'field.visible': 'ظاهر في الموقع', 'field.en': 'English', 'field.ar': 'العربية', 'field.alt': 'النص البديل', 'field.addTag': 'اكتب ثم اضغط Enter', 'field.addRow': 'إضافة صف', 'field.addImage': 'إضافة صورة',
    'img.none': 'لا توجد صورة', 'img.choose': 'اختيار من المكتبة', 'img.upload': 'رفع جديد', 'img.altRequired': 'النص البديل مطلوب لإتاحة الوصول (باللغتين).',
    'form.fixErrors': 'يرجى تصحيح الحقول المظلّلة.', 'form.saved': 'حُفظ في المسودة. لا تنس النشر.',
    'err.required': 'هذا الحقل مطلوب.', 'err.tooLong': 'الحد الأقصى {max} حرفاً.', 'err.invalidUrl': 'أدخل رابطاً صحيحاً يبدأ بـ http أو https.', 'err.invalidEmail': 'أدخل بريداً إلكترونياً صحيحاً.', 'err.invalidPath': 'مسار ملف غير صالح.', 'err.tooMany': 'عدد العناصر كبير (الحد الأقصى {max}).', 'err.invalid': 'قيمة غير صالحة.',
    'pub.errorsTitle': 'لا يمكن النشر بعد', 'pub.errorsMsg': 'هذه الحقول تحتاج إلى معالجة:', 'pub.ok': 'تم نشر التغييرات.', 'pub.network': 'خطأ في الشبكة — مسودتك محفوظة على هذا الجهاز. حاول مجدداً.', 'pub.noChanges': 'لا توجد تغييرات للنشر.', 'pub.confirm': 'هل تريد نشر التغييرات على الموقع؟',
    'draft.found': 'تم العثور على مسودة غير منشورة', 'draft.msg': 'توجد مسودة محفوظة بتاريخ {time} تختلف عن المحتوى المنشور.', 'draft.restore': 'استرجاع المسودة', 'draft.discard': 'تجاهل المسودة',
    'leave.warn': 'لديك تغييرات غير منشورة.',
    'media.title': 'مكتبة الوسائط', 'media.drop': 'اسحب الصور أو ملف PDF وأفلتها هنا، أو الصق صورة، أو', 'media.browse': 'تصفّح الملفات', 'media.limits': 'JPG أو PNG أو WebP أو SVG حتى 3 ميغابايت (PDF حتى 5 ميغابايت). تُحسَّن الصور تلقائياً.', 'media.empty': 'لا توجد ملفات مرفوعة بعد.',
    'media.inUse': 'هذا الملف مستخدم في المحتوى. هل تريد حذفه رغم ذلك؟', 'media.deleteQ': 'حذف هذا الملف؟', 'media.deleted': 'تم حذف الملف.', 'media.uploaded': 'تم الرفع.', 'media.uploading': 'جارٍ الرفع…', 'media.replaced': 'تم الاستبدال في {n} موضع.', 'media.usedIn': 'مستخدم في {n}', 'media.unused': 'غير مستخدم',
    'media.pick': 'اختر ملفاً', 'media.replacePick': 'اختر الملف البديل',
    'up.tooLarge': 'الملف كبير جداً.', 'up.unsupportedType': 'نوع الملف غير مدعوم. استخدم JPG أو PNG أو WebP أو SVG (أو PDF حيث يُسمح).', 'up.invalidImage': 'هذه ليست صورة صالحة.', 'up.unsafeFile': 'يحتوي الملف على محتوى غير آمن وتم رفضه.', 'up.noFile': 'لم يُحدَّد ملف.', 'up.uploadFailed': 'فشل الرفع.', 'up.network': 'خطأ في الشبكة أثناء الرفع.', 'up.serverError': 'خطأ في الخادم.', 'up.pdfOnly': 'يُسمح بملفات PDF فقط هنا.',
    'profile.title': 'الملف والموقع', 'profile.cvUpload': 'رفع السيرة الذاتية (PDF)', 'profile.cvCurrent': 'الملف الحالي', 'profile.groups.profile': 'الملف الشخصي', 'profile.groups.facts': 'حقائق سريعة', 'profile.groups.contact': 'التواصل', 'profile.groups.cv': 'السيرة الذاتية', 'profile.groups.site': 'الموقع',
    'set.title': 'الإعدادات', 'set.password': 'تغيير كلمة المرور', 'set.current': 'كلمة المرور الحالية', 'set.new': 'كلمة المرور الجديدة (10 أحرف على الأقل)', 'set.confirm': 'أعد كتابة كلمة المرور الجديدة', 'set.mismatch': 'كلمتا المرور غير متطابقتين.', 'set.weak': 'استخدم 10 أحرف على الأقل.', 'set.wrong': 'كلمة المرور الحالية غير صحيحة.', 'set.changed': 'تم تغيير كلمة المرور.',
    'set.export': 'تصدير المحتوى', 'set.exportDesc': 'نزّل ملف content.json المنشور.', 'set.exportBtn': 'تنزيل content.json',
    'set.import': 'استيراد المحتوى', 'set.importDesc': 'حمّل ملف content.json في المسودة. لا يُنشر شيء حتى تضغط «نشر».', 'set.importBtn': 'اختر ملفاً…', 'set.importPreview': 'معاينة التغييرات', 'set.importApply': 'تحميل في المسودة', 'set.importInvalid': 'هذا الملف ليس محتوى صالحاً.', 'set.importSame': 'لا فروق عن المسودة الحالية.', 'set.importDone': 'تم الاستيراد في المسودة. راجع ثم انشر.',
    'set.backups': 'النسخ الاحتياطية', 'set.backupsDesc': 'تُحفظ آخر 10 نسخ منشورة تلقائياً.', 'set.restore': 'استرجاع', 'set.restoreQ': 'استرجاع هذه النسخة؟', 'set.restoreMsg': 'سيُستبدل المحتوى المنشور ومسودتك الحالية. تُحفظ النسخة المنشورة الحالية احتياطياً أولاً.', 'set.restored': 'تم استرجاع النسخة.', 'set.noBackups': 'لا توجد نسخ احتياطية بعد.',
    'diff.added': 'مضاف', 'diff.removed': 'محذوف', 'diff.changed': 'معدّل',
 'nav.messages': 'الرسائل', 'nav.email': 'إعدادات البريد', 'reset': 'إعادة ضبط', 'err.invalidColor': 'استخدم لوناً بصيغة hex مثل #759d39.',
    'msg.title': 'الرسائل', 'msg.empty': 'لا توجد رسائل بعد.', 'msg.unread': 'جديدة', 'msg.markRead': 'تحديد كمقروءة', 'msg.markUnread': 'تحديد كغير مقروءة', 'msg.deleteQ': 'حذف هذه الرسالة؟', 'msg.deleted': 'تم حذف الرسالة.', 'msg.reply': 'الرد بالبريد', 'msg.delivered': 'أُرسلت بالبريد', 'msg.notDelivered': 'فشل إرسال البريد', 'msg.stored': 'في الصندوق فقط',
    'em.title': 'إعدادات البريد', 'em.intro': 'تُحفظ رسائل نموذج التواصل دائماً في صفحة الرسائل. اختر كيف تصلك أيضاً بالبريد. تُخزَّن هذه الإعدادات على الخادم ولا تظهر للزوار.', 'em.provider': 'طريقة الإرسال', 'em.none': 'الصندوق فقط (بدون بريد)', 'em.smtp': 'SMTP (Gmail أو Outlook أو الاستضافة)', 'em.formspree': 'Formspree', 'em.to': 'إرسال الرسائل إلى (بريدك)', 'em.endpoint': 'رابط Formspree (https://formspree.io/f/xxxx)', 'em.host': 'خادم SMTP', 'em.port': 'المنفذ', 'em.secure': 'استخدام TLS (المنفذ 465)', 'em.user': 'اسم مستخدم SMTP', 'em.pass': 'كلمة مرور SMTP / كلمة مرور التطبيق', 'em.passKeep': 'محفوظة. اتركها فارغة للإبقاء عليها.', 'em.from': 'عنوان المرسل (اختياري)', 'em.save': 'حفظ إعدادات البريد', 'em.saved': 'تم حفظ إعدادات البريد.', 'em.test': 'إرسال بريد تجريبي', 'em.testOk': 'تم إرسال البريد التجريبي.', 'em.testSkip': 'لا شيء للإرسال: الإرسال مضبوط على الصندوق فقط.', 'em.testFail': 'فشل الإرسال',
    'net.error': 'خطأ في الشبكة. حاول مجدداً.', 'srv.error': 'خطأ في الخادم. حاول مجدداً.'
  }
};

let lang = localStorage.getItem('admin-lang') || ((navigator.language || 'en').toLowerCase().startsWith('ar') ? 'ar' : 'en');
if (lang !== 'en' && lang !== 'ar') lang = 'en';

export const getLang = () => lang;
export const t = (key, params = {}) => String((dict[lang][key] ?? dict.en[key] ?? key)).replace(/\{(\w+)\}/g, (m, k) => (params[k] ?? m));
/** Picks the right language from a {en, ar} label object. */
export const lbl = (o) => (o && (o[lang] || o.en)) || '';

export function setLang(l) {
  lang = l;
  localStorage.setItem('admin-lang', l);
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-label]').forEach((n) => n.setAttribute('aria-label', t(n.dataset.i18nLabel)));
  document.querySelectorAll('.lang__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  const ll = document.getElementById('loginLang'); if (ll) ll.textContent = l === 'ar' ? 'English' : 'العربية';
  document.dispatchEvent(new CustomEvent('adminlang'));
}
