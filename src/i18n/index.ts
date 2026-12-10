import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from './en.json'
import es from './es.json'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, es: { translation: es } },
    fallbackLng: 'en',
    supportedLngs: ['en', 'es'],
    nonExplicitSupportedLngs: true,
    // English by default; only a saved choice switches it. Browser language is not used on purpose.
    detection: { order: ['localStorage'], lookupLocalStorage: 'heravel-lang', caches: ['localStorage'] },
    interpolation: { escapeValue: false },
  })

i18n.on('languageChanged', (lng) => { document.documentElement.lang = lng })
document.documentElement.lang = i18n.resolvedLanguage ?? 'en'

export default i18n
