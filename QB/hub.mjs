import {language, theme, setLanguage, applyTheme, localize, translate} from './preferences.mjs';

const languageSelect = document.querySelector('#hub-language');
const themeSelect = document.querySelector('#hub-theme');

function renderPreferences() {
  localize();
  document.title = translate('DSE Study Library');
  languageSelect.value = language;
  themeSelect.value = theme;
}

languageSelect.addEventListener('change', () => {
  setLanguage(languageSelect.value);
  renderPreferences();
});
themeSelect.addEventListener('change', () => applyTheme(themeSelect.value));
window.lucide?.createIcons();
renderPreferences();
