import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import Layout from './Layout'
import Home from './pages/Home'
import ServicesPage from './pages/ServicesPage'
import AboutPage from './pages/AboutPage'
import ContactPage from './pages/ContactPage'
import LegalPage from './pages/LegalPage'
import GalleryPage from './pages/GalleryPage'
import QuotePage from './pages/QuotePage'
import BlogPage from './pages/BlogPage'
import BlogPostPage from './pages/BlogPostPage'
import FaqPage from './pages/FaqPage'

const PREVIEW = import.meta.env.VITE_PREVIEW === '1'
// The admin panel is only downloaded when someone opens /admin.
const AdminPage = lazy(() => import('./admin/AdminPage'))
// Client area: sign-in, password and portal are also loaded on demand.
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SetPasswordPage = lazy(() => import('./pages/SetPasswordPage'))
const PortalPage = lazy(() => import('./portal/PortalPage'))
const wait = <p className="min-h-[80svh] pt-40 text-center text-carbon/60">…</p>

function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="quote" element={<QuotePage />} />
        <Route path="admin" element={<Suspense fallback={wait}><AdminPage /></Suspense>} />
        <Route path="login" element={<Suspense fallback={wait}><LoginPage /></Suspense>} />
        <Route path="portal" element={<Suspense fallback={wait}><PortalPage /></Suspense>} />
        <Route path="portal/password" element={<Suspense fallback={wait}><SetPasswordPage /></Suspense>} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="privacy" element={<LegalPage doc="privacy" />} />
        <Route path="terms" element={<LegalPage doc="terms" />} />
        <Route path="cookies" element={<LegalPage doc="cookies" />} />
        <Route path="accessibility" element={<LegalPage doc="accessibility" />} />
        <Route path="legal-notice" element={<LegalPage doc="notice" />} />
        <Route path="blog" element={<BlogPage />} />
        <Route path="blog/:slug" element={<BlogPostPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  )
}

/** Preview only: mirrors the route in a plain #name hash (the preview host does not allow real paths). */
function HashSync() {
  const loc = useLocation()
  const nav = useNavigate()
  useEffect(() => {
    const name = loc.pathname.replace(/^\//, '')
    if (location.hash.slice(1) !== name) history.replaceState(null, '', name ? `#${name}` : location.pathname)
  }, [loc.pathname])
  useEffect(() => {
    const on = () => nav('/' + location.hash.slice(1))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [nav])
  return null
}

export default function AppRouter() {
  if (PREVIEW) {
    return (
      <MemoryRouter initialEntries={['/' + location.hash.slice(1)]}>
        <HashSync />
        <AppRoutes />
      </MemoryRouter>
    )
  }
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
