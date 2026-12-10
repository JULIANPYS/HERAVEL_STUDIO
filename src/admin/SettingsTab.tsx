import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { adminLoadSettings, adminSaveSettings, DEMO } from '../content/store'
import type { Settings } from '../content/types'
import { areaCls, Card, inputCls, labelCls } from './ui'

type K = keyof Settings
const groups: { title: string; hint?: string; fields: { k: K; type?: string; ph?: string; area?: boolean }[] }[] = [
  { title: 'adm.set.contact', hint: 'adm.set.contactHint', fields: [
    { k: 'email', type: 'email', ph: 'hello@heravel.com' }, { k: 'phone', type: 'tel', ph: '+1 954 000 0000' }, { k: 'whatsapp', type: 'tel', ph: '+1 954 000 0000' },
  ] },
  { title: 'adm.set.social', hint: 'adm.set.socialHint', fields: [
    { k: 'instagram', ph: '@heravel.events' }, { k: 'facebook', ph: 'heravel.events' }, { k: 'tiktok', ph: '@heravel' },
  ] },
  { title: 'adm.set.company', hint: 'adm.set.companyHint', fields: [
    { k: 'legalName', ph: 'Héravel Event Studio LLC' }, { k: 'address', ph: '—' }, { k: 'city', ph: 'Florida, USA' }, { k: 'website', type: 'url', ph: 'https://' },
  ] },
  { title: 'adm.set.hero', hint: 'adm.set.heroHint', fields: [
    { k: 'heroTitle_en' }, { k: 'heroTitle_es' }, { k: 'heroLead_en', area: true }, { k: 'heroLead_es', area: true },
  ] },
]

export default function SettingsTab() {
  const { t } = useTranslation()
  const [saved, setSaved] = useState<Settings | null>(null)
  const [s, setS] = useState<Settings | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    adminLoadSettings().then((r) => { setSaved(r); setS(r) }).catch((e) => setMsg({ kind: 'err', text: `${t('adm.loadError')} (${(e as Error).message})` }))
  }, [t])

  const dirty = !!s && JSON.stringify(s) !== JSON.stringify(saved)
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (!s) return <Card><p className="text-carbon/50">{msg?.text ?? '…'}</p></Card>

  const invalid = s.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.email) ? t('contact.invalidEmail') : ''
  const save = async () => {
    setBusy(true); setMsg(null)
    const clean = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v ?? '').trim()])) as Settings
    try { await adminSaveSettings(clean); setSaved(clean); setS(clean); setMsg({ kind: 'ok', text: DEMO ? t('adm.savedDemo') : t('adm.saved') }) }
    catch (e) { setMsg({ kind: 'err', text: `${t('adm.saveError')} (${(e as Error).message})` }) }
    setBusy(false)
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.title} title={t(g.title)} hint={g.hint && t(g.hint)}>
            <div className="grid gap-5">
              {g.fields.map((f) => (
                <div key={f.k}>
                  <label htmlFor={`st-${f.k}`} className={labelCls}>{t(`adm.set.f.${f.k}`)}</label>
                  {f.area
                    ? <textarea id={`st-${f.k}`} rows={3} maxLength={300} value={s[f.k]} placeholder={f.ph} onChange={(e) => setS({ ...s, [f.k]: e.target.value })} className={areaCls} />
                    : <input id={`st-${f.k}`} type={f.type ?? 'text'} maxLength={200} value={s[f.k]} placeholder={f.ph} onChange={(e) => setS({ ...s, [f.k]: e.target.value })} className={inputCls} />}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <div className="sticky bottom-3 z-30 mt-8 flex flex-wrap items-center justify-between gap-4 bg-carbon px-5 py-4 text-ivory shadow-2xl sm:px-7">
        <span role="status" className={`text-[13.5px] ${msg?.kind === 'err' || invalid ? 'text-[#f0b4a8]' : 'text-gold'}`}>{invalid || msg?.text || (dirty ? t('admin.unsaved') : '')}</span>
        <div className="flex gap-3">
          <button type="button" disabled={!dirty || busy} onClick={() => { setS(saved); setMsg(null) }} className="min-h-11 rounded-full border border-ivory/30 px-5 text-[14px] disabled:opacity-40">{t('admin.discard')}</button>
          <button type="button" disabled={!dirty || busy || !!invalid} onClick={save} className="min-h-11 rounded-full bg-gold px-6 text-[14px] font-medium text-carbon disabled:opacity-40">{busy ? '…' : t('adm.save')}</button>
        </div>
      </div>
    </>
  )
}
