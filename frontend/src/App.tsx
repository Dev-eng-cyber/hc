import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { ApiError, AuthenticatedSessionDto, hcApi } from './api/hcApi';
import { AdminConsole } from './components/AdminConsole';
import { AuthFlow } from './components/AuthFlow';
import { PortalHome } from './components/PortalHome';
import { TopBar } from './components/TopBar';
import { AdminSection, ViewRoute } from './types/hc';

export default function App() {
  const [session, setSession] = useState<AuthenticatedSessionDto | null>(null);
  const [activeRoute, setActiveRoute] = useState<ViewRoute>(ViewRoute.PORTAL);
  const [adminSection, setAdminSection] = useState<AdminSection>(AdminSection.DASHBOARD);
  const [loadingSession, setLoadingSession] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    let active = true;
    hcApi.currentSession()
      .then((current) => {
        if (!active) return;
        if (current.agent.profil === 'ADMIN_HC' && current.consoleToken) {
          setSession(current);
          setActiveRoute(ViewRoute.ADMIN);
        }
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) return;
        if (active) setNotice(error instanceof Error ? error.message : 'Impossible de vérifier la session.');
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let visible = false;
    const updateVisibility = () => {
      const next = window.scrollY > 420;
      if (next !== visible) {
        visible = next;
        setShowBackToTop(next);
      }
    };

    window.addEventListener('scroll', updateVisibility, { passive: true });
    updateVisibility();
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  useEffect(() => {
    if (!session?.expiresIn) return;
    const timer = window.setTimeout(() => {
      setSession(null);
      setActiveRoute(ViewRoute.LOGIN);
      setNotice('La session d’administration a expiré. Reconnectez-vous.');
    }, session.expiresIn * 1000);
    return () => window.clearTimeout(timer);
  }, [session]);

  const navigate = (route: ViewRoute, section?: AdminSection) => {
    if (section) setAdminSection(section);
    if (route === ViewRoute.ADMIN && !session?.consoleToken) {
      setActiveRoute(ViewRoute.LOGIN);
      return;
    }
    setNotice(null);
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthenticated = (authenticated: AuthenticatedSessionDto) => {
    if (authenticated.agent.profil === 'ADMIN_HC' && authenticated.consoleToken) {
      setSession(authenticated);
      setActiveRoute(ViewRoute.ADMIN);
      setNotice(null);
      return;
    }
    setSession(authenticated);
    setActiveRoute(ViewRoute.PORTAL);
    setNotice('Connexion validée. Ouvrez l’application cliente pour démarrer son parcours OpenID Connect.');
  };

  const handleLogout = async () => {
    setSession(null);
    setActiveRoute(ViewRoute.PORTAL);
    try {
      await hcApi.logout();
      setNotice('Vous êtes déconnecté.');
    } catch (error) {
      setNotice(`Session locale fermée, mais la déconnexion serveur n’a pas pu être confirmée : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
    }
  };

  const handleExpiredSession = () => {
    setSession(null);
    setActiveRoute(ViewRoute.LOGIN);
    setNotice('Votre session administrateur a expiré. Veuillez vous reconnecter.');
  };

  return (
    <div className="min-h-screen bg-white text-[#112419]">
      <TopBar activeRoute={activeRoute} session={session} onNavigate={navigate} onLogout={() => void handleLogout()} />
      {notice && (
        <div role="status" className="mx-auto mt-4 max-w-[1360px] px-4 sm:px-6">
          <div className="rounded-xl border border-[#B7DFC7] bg-[#EAF6EF] px-4 py-3 text-sm text-[#24543A]">{notice}</div>
        </div>
      )}
      <div key={activeRoute} className="min-h-[calc(100vh-67px)]">
        {activeRoute === ViewRoute.PORTAL && (
          <PortalHome onNavigate={(route, section) => navigate(route, section)} />
        )}
        {activeRoute === ViewRoute.LOGIN && (
          loadingSession
            ? <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#586E61]">Vérification de la session…</div>
            : <AuthFlow onAuthenticated={handleAuthenticated} onCancel={() => navigate(ViewRoute.PORTAL)} />
        )}
        {activeRoute === ViewRoute.ADMIN && session?.consoleToken && (
          <AdminConsole
            session={session}
            activeSection={adminSection}
            onSelectSection={setAdminSection}
            onSessionExpired={handleExpiredSession}
          />
        )}
      </div>
      <footer className="border-t border-[#DCE5DF] bg-[#F6F9F7] px-4 py-6 text-center text-xs text-[#586E61]">
        Direction Générale du Trésor et de la Comptabilité Publique · Habilitation Centralisée
      </footer>
      <button
        type="button"
        aria-label="Retour en haut de page"
        aria-hidden={!showBackToTop}
        tabIndex={showBackToTop ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`group fixed bottom-5 right-5 z-50 inline-flex items-center justify-center rounded-full border border-white/25 bg-gradient-to-r from-[#112419] via-[#168045] to-[#106335] p-2 text-white shadow-[0_12px_30px_rgba(17,36,25,0.28)] transition-all duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D97828] ${showBackToTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10">
          <ArrowUp className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5" />
        </span>
      </button>
    </div>
  );
}
