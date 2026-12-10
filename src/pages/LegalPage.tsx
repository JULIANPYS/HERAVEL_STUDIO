import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import RichText from '../components/RichText'
import { company } from '../legal/company'
import type { LegalKey } from '../legal/types'
import { useLang, usePublic, useSettings } from '../content/hooks'
import { defaults } from '../content/defaults'
import { tr } from '../content/types'
import { SHOW_SAMPLES } from '../sample'

export default function LegalPage({ doc }: { doc: LegalKey }) {
  const { t } = useTranslation()
  const lang = useLang()
  const s = useSettings()
  const { rows, loading } = usePublic('legal_pages')
  const row = rows.find((r) => r.key === doc) ?? (loading ? null : defaults.legal_pages.find((r) => r.key === doc)!)
  const date = row?.effective_date ?? company.effectiveDate
  const values: Record<string, string> = {
    brand: company.brand, legalName: s.legalName, address: s.address, email: s.email, phone: s.phone, website: s.website,
    state: company.state, county: company.county, country: company.country, effectiveDate: date,
  }
  const fill = (k: string) => k in values
    ? (values[k] || <mark className="rounded bg-gold/20 px-1 text-gold-deep">{t('legal.pending')}</mark>)
    : null

  return (
    <>
      <PageIntro title={row ? tr(row, 'title', lang) : ' '} />
      <article className="px-[max(5vw,16px)] pb-[clamp(64px,9vw,120px)]">
        <div className="mx-auto min-h-[40vh] max-w-[720px]">
          {row && (
            <>
              <p className="text-[13.5px] text-carbon/60">{t('legal.effective')}: {date}</p>
              <RichText text={tr(row, 'body', lang)} fill={fill} className="mt-2 text-[16px] leading-relaxed text-carbon/80 [&>p:first-child]:text-[17px]" />
            </>
          )}
          {SHOW_SAMPLES && <p className="mt-14 border-t border-gold/40 pt-6 text-[13px] text-carbon/55">{t('legal.template')}</p>}
        </div>
      </article>
    </>
  )
}
