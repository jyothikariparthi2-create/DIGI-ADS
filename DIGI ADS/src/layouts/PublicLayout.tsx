import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from '@/components/public/Header';
import { Footer } from '@/components/public/Footer';
import { apiClient } from '@/api/client';
import { setExternalRedirectsEnabled } from '@/services/clickTrackingService';

/**
 * Public-facing site layout: sticky header + scrollable main + footer.
 * AdminLayout is completely separate — no public nav is rendered there.
 */
export function PublicLayout() {
  const { pathname } = useLocation();
  const [siteSettings, setSiteSettings] = useState({
    siteName: 'Digital Ads',
    contactEmail: 'jyothikariparthi2@gmail.com',
    phoneNumber: '9849291479',
    enableExternalRedirects: true,
  });

  /* Scroll to top on every navigation */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  useEffect(() => {
    let active = true;
    apiClient.get<{ settings: typeof siteSettings }>('/settings')
      .then(({ data }) => {
        if (active) {
          setSiteSettings(data.settings);
          setExternalRedirectsEnabled(data.settings.enableExternalRedirects);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load public site settings.', error);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <a
        href="#main-content"
        className="fixed left-4 top-3 z-[60] -translate-y-20 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-transform focus:translate-y-0"
      >
        Skip to main content
      </a>
      <Header siteName={siteSettings.siteName} />

      <main id="main-content" className="flex-1" tabIndex={-1}>
        <Outlet />
      </main>

      <Footer
        siteName={siteSettings.siteName}
        contactEmail={siteSettings.contactEmail}
        phoneNumber={siteSettings.phoneNumber}
      />
    </div>
  );
}
