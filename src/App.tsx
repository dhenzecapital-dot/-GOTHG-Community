import { useEffect, useState } from 'react';
import { apiFetch } from './lib/api';
import { ORG_INFO } from './shared/constants';
import { Footer, TopBar, type AuthUserSummary } from './components/HeaderFooter';
import { AuthModal } from './pages/AuthModal';
import { PublicPages } from './pages/PublicPages';
import { MemberPortal } from './pages/MemberPortal';
import { AdminPortal } from './pages/AdminPortal';

// GitHub Pages hosts this project under /-GOTHG-Community/. Keep app routes
// relative to the app while adding the deployment prefix only to browser URLs.
const APP_BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const normalizeAppPath = (rawPath: string) => {
  const withoutTrailing = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  return withoutTrailing || '/';
};
const readAppPath = () => {
  const pathname = window.location.pathname || '/';
  if (APP_BASE && pathname.startsWith(`${APP_BASE}/`)) {
    return normalizeAppPath(pathname.slice(APP_BASE.length) || '/');
  }
  if (APP_BASE && pathname === APP_BASE) return '/';
  return normalizeAppPath(pathname);
};
const toBrowserPath = (appPath: string) => {
  const [cleanPath, search] = appPath.split('?');
  const normalized = normalizeAppPath(cleanPath || '/');
  const fullPath = `${APP_BASE}${normalized === '/' ? '/' : normalized}`;
  return search ? `${fullPath}?${search}` : fullPath;
};

const ROUTE_TITLES: Record<string, string> = {
  '/': `${ORG_INFO.operatingName} | ${ORG_INFO.platformName}`,
  '/about': `About & Organizational Profile | ${ORG_INFO.legalName}`,
  '/mission': `Mission, Vision & Core Values | ${ORG_INFO.legalName}`,
  '/programs': `Six Integrated Program Divisions | ${ORG_INFO.legalName}`,
  '/ministries': `Faith & Worship Ministry Center | ${ORG_INFO.legalName}`,
  '/community': `Community Outreach & Development | ${ORG_INFO.legalName}`,
  '/education': `Education & Training Center | ${ORG_INFO.legalName}`,
  '/social-services': `Social Services & Wellness | ${ORG_INFO.legalName}`,
  '/media': `Media & Social Impact Center | ${ORG_INFO.legalName}`,
  '/sustainability': `Sustainable Development & Global Partnerships | ${ORG_INFO.legalName}`,
  '/sustainable-development': `Sustainable Development & Global Partnerships | ${ORG_INFO.legalName}`,
  '/gallery': `Our Community in Action · Community Photo Gallery | ${ORG_INFO.legalName}`,
  '/community-gallery': `Our Community in Action · Community Photo Gallery | ${ORG_INFO.legalName}`,
  '/ai-network': `${ORG_INFO.aiInitiativeName} | ${ORG_INFO.legalName}`,
  '/events': `Events & Activities | ${ORG_INFO.legalName}`,
  '/resources': `Community Resources | ${ORG_INFO.legalName}`,
  '/volunteer': `Volunteer Registration | ${ORG_INFO.legalName}`,
  '/donate': `Stewardship & Giving | ${ORG_INFO.legalName}`,
  '/partnerships': `Strategic Partnerships | ${ORG_INFO.legalName}`,
  '/funding': `Funding Opportunities | ${ORG_INFO.legalName}`,
  '/impact': `Community Impact Report | ${ORG_INFO.legalName}`,
  '/contact': `Contact Us | ${ORG_INFO.legalName}`,
  '/privacy': `Privacy Notice (RA 10173) | ${ORG_INFO.legalName}`,
  '/terms': `Terms & Conditions | ${ORG_INFO.legalName}`,
  '/portal': `Member & Administration Portal | ${ORG_INFO.platformName}`,
};

export default function App() {
  const [path, setPath] = useState<string>(() => readAppPath());
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [portalMode, setPortalMode] = useState<'member' | 'admin'>('member');

  const refreshUser = () => {
    apiFetch<{ user: AuthUserSummary }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setUser(null);
      });
  };

  useEffect(() => {
    refreshUser();
    const onPopState = () => setPath(readAppPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const baseKey = path.startsWith('/portal') ? '/portal' : path;
    document.title = ROUTE_TITLES[baseKey] || `${ORG_INFO.operatingName} | ${ORG_INFO.legalName}`;
  }, [path]);

  const navigate = (nextPath: string) => {
    const [rawCleanPath] = nextPath.split('?');
    const normalizedNext = normalizeAppPath(rawCleanPath || '/');
    const targetBrowserUrl = toBrowserPath(nextPath);
    const currentBrowserUrl = `${window.location.pathname}${window.location.search}`;
    if (targetBrowserUrl !== currentBrowserUrl) {
      window.history.pushState({}, '', targetBrowserUrl);
      setPath(normalizedNext);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAuthenticated = (authedUser: AuthUserSummary) => {
    setUser(authedUser);
    const canAdmin =
      authedUser.roles.includes('super_administrator') ||
      authedUser.permissions.includes('admin.portal.view');
    setPortalMode(canAdmin ? 'admin' : 'member');
    navigate('/portal');
  };

  const isPortalRoute = path.startsWith('/portal');
  const canAdmin =
    Boolean(user) &&
    (user!.roles.includes('super_administrator') || user!.permissions.includes('admin.portal.view'));

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-[#F9F5E6] text-[#0C2D58]">
      <TopBar
        currentPath={path}
        onNavigate={navigate}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="w-full min-w-0 flex-1">
        {isPortalRoute ? (
          user ? (
            portalMode === 'admin' && canAdmin ? (
              <AdminPortal user={user} onSwitchToMember={() => setPortalMode('member')} />
            ) : (
              <MemberPortal
                user={user}
                onRefreshUser={refreshUser}
                onLoggedOut={() => {
                  setUser(null);
                  navigate('/');
                }}
                onSwitchToAdmin={() => setPortalMode('admin')}
              />
            )
          ) : (
            <div className="mx-auto max-w-lg px-4 py-20 text-center">
              <h1 className="font-serif text-3xl font-bold text-[#0C2D58]">Authentication Required</h1>
              <p className="mt-2 text-sm text-[#0C2D58]/80">
                Sign in or register to access the Grace of the Holy Garden Member or Administration Portal.
              </p>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="mt-6 rounded-lg bg-[#0B6B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E]"
              >
                Open Sign In Dialog
              </button>
            </div>
          )
        ) : (
          <PublicPages
            path={path}
            onNavigate={navigate}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
