import { Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { AuthenticatedSessionDto } from '../api/hcApi';
import { ViewRoute } from '../types/hc';

export const LOGO_URL = '/assets/branding/dgtcp-embleme.jpeg';

interface TopBarProps {
  activeRoute: ViewRoute;
  session: AuthenticatedSessionDto | null;
  onNavigate: (route: ViewRoute) => void;
  onLogout: () => void;
}

export function TopBar({ activeRoute, session, onNavigate, onLogout }: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const items = [
    { route: ViewRoute.PORTAL, label: 'Portail' },
    { route: ViewRoute.LOGIN, label: 'Connexion' },
    { route: ViewRoute.ADMIN, label: 'Administration' },
  ];

  const navigate = (route: ViewRoute) => {
    setMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE5DF] bg-white/95 backdrop-blur-md">
      <div aria-hidden="true" className="h-[2px] w-full bg-gradient-to-r from-[#D97828] via-[#DCE5DF] to-[#168045]" />
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-5 px-4 py-3 sm:px-6">
        <button type="button" onClick={() => navigate(ViewRoute.PORTAL)} className="flex shrink-0 items-center gap-3 text-left">
          <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[#DCE5DF] bg-white p-1">
            <img src={LOGO_URL} alt="Emblème DGTCP Trésor Public" className="h-full w-full object-contain" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-tight text-[#112419]">DGTCP · <span className="text-[#168045]">HC</span></span>
            <span className="mt-1 hidden text-[11px] font-medium text-[#586E61] sm:block">Habilitation Centralisée</span>
          </span>
        </button>

        <nav aria-label="Navigation principale" className="hidden items-center gap-7 md:flex">
          {items.map((item) => (
            <button key={item.route} type="button" onClick={() => navigate(item.route)} aria-current={activeRoute === item.route ? 'page' : undefined} className={`relative py-2 text-sm transition-colors ${activeRoute === item.route ? 'font-semibold text-[#168045]' : 'font-medium text-[#465E50] hover:text-[#112419]'}`}>
              {item.label}
              {activeRoute === item.route && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#168045]" />}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {session ? (
            <div className="hidden items-center gap-3 md:flex">
              <span className="flex items-center gap-2 text-xs text-[#3B5244]">
                <ShieldCheck className="h-4 w-4 text-[#168045]" />
                <span className="font-mono font-semibold text-[#112419]">{session.agent.matricule}</span>
                <span className="text-[#168045]">{session.agent.profil}</span>
              </span>
              <button type="button" onClick={onLogout} className="btn-sweep rounded-full border border-[#D97828] bg-[#FDF8F3] px-4 py-2 text-xs font-semibold text-[#B85A0E] hover:text-white">Se déconnecter</button>
            </div>
          ) : (
            <button type="button" onClick={() => navigate(ViewRoute.LOGIN)} className="btn-tactile hidden rounded-full bg-[#168045] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#106335] md:inline-flex">Se connecter</button>
          )}
          <button type="button" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="inline-flex items-center justify-center rounded-lg border border-[#DCE5DF] bg-white p-2 text-[#112419] hover:border-[#168045] md:hidden">
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-[#DCE5DF] bg-[#F6F9F7] px-4 py-4 sm:px-6 md:hidden">
          <nav aria-label="Menu mobile" className="flex flex-col gap-1.5">
            {items.map((item) => (
              <button key={item.route} type="button" onClick={() => navigate(item.route)} className={`rounded-lg px-3.5 py-2.5 text-left text-sm ${activeRoute === item.route ? 'bg-[#EAF6EF] font-semibold text-[#168045]' : 'font-medium text-[#3B5244] hover:bg-white'}`}>{item.label}</button>
            ))}
            {session ? (
              <button type="button" onClick={() => { setMenuOpen(false); onLogout(); }} className="mt-2 border-t border-[#DCE5DF] pt-3 text-left text-xs font-semibold text-[#B85A0E]">Se déconnecter · {session.agent.matricule}</button>
            ) : (
              <button type="button" onClick={() => navigate(ViewRoute.LOGIN)} className="mt-2 rounded-full bg-[#168045] px-4 py-2.5 text-xs font-semibold text-white">Se connecter</button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
