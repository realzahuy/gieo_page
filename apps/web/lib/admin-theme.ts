/** localStorage key of the Admin light/dark choice. */
export const ADMIN_THEME_KEY = 'gieo-admin-theme';

/**
 * Runs with the theme script, before the first paint: a reload of an Admin URL with the content editor open (`?edit=…&editor=content`)
 * covers the page until the editor is back, so the list and the form never flash first.
 * `setUrlParam` removes the cover once `editor` leaves the URL; after 10 s it goes anyway, so
 * a page that never reopens the editor is not left hidden.
 */
const restoringEditorScript = `var q=new URLSearchParams(location.search);if(location.pathname.indexOf('/admin')===0&&q.get('editor')==='content'&&q.get('edit')){document.documentElement.dataset.adminRestoring='';setTimeout(function(){delete document.documentElement.dataset.adminRestoring},10000)}`;

/**
 * Runs in <head> before the first paint: applies the saved (or system) Admin theme to
 * <html data-admin-theme>, so Admin pages never flash the wrong theme. The attribute only
 * affects elements inside `.admin`.
 */
export const adminThemeScript = `try{var t=localStorage.getItem('${ADMIN_THEME_KEY}');if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.adminTheme=t;${restoringEditorScript}}catch(e){}`;
