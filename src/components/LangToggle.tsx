import { useTranslation } from 'react-i18next'

export default function LangToggle({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const current = i18n.resolvedLanguage === 'es' ? 'es' : 'en'
  return (
    <div role="group" aria-label={t('lang.label')} className={`flex items-center text-[13px] tracking-wide ${className}`}>
      {(['en', 'es'] as const).map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden className="mx-1.5 h-3 w-px bg-current opacity-30" />}
          <button
            type="button"
            onClick={() => i18n.changeLanguage(l)}
            aria-pressed={current === l}
            className={`min-h-11 min-w-9 px-1 transition-opacity ${current === l ? 'font-semibold opacity-100' : 'opacity-55 hover:opacity-90'}`}
          >
            {t(`lang.${l}`)}
          </button>
        </span>
      ))}
    </div>
  )
}
