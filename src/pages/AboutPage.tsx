import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import About from '../components/About'
import Approach from '../components/Approach'

export default function AboutPage() {
  const { t } = useTranslation()
  return (
    <>
      <PageIntro title={t('home.aboutLink')} />
      <About />
      <Approach />
    </>
  )
}
