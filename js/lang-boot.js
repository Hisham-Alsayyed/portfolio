/* Runs before first paint: sets <html lang/dir> from the saved choice or browser language (avoids an LTR -> RTL flip / layout shift). */
(function () {
  var l = null;
  try { l = localStorage.getItem('lang'); } catch (e) { /* storage unavailable */ }
  if (l !== 'en' && l !== 'ar') l = (navigator.language || 'en').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
})();
