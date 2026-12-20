import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { AdminSection, ViewRoute } from '../types/hc';
import { ReactiveImageFrame } from './ReactiveImageFrame';
import { LOGO_URL } from './TopBar';

interface PortalHomeProps {
  onNavigate: (route: ViewRoute, adminSection?: AdminSection) => void;
}

const IMG_HERO_ATRIUM = '/src/assets/images/hero_tresor_atrium_1797594787330.webp';
const IMG_HERO_IDENTITY = '/src/assets/images/hero_oidc_identity_1797594788492.webp';
const IMG_CARD_CONGES = '/src/assets/images/card_conges_app_1797594789135.webp';
const IMG_CARD_VAULT = '/src/assets/images/card_pkce_vault_1797594788098.webp';
const IMG_CARD_GOVERNANCE = '/src/assets/images/card_admin_governance_1797594789796.webp';

const HERO_SLIDES = [
  {
    id: 'atrium',
    title: 'Siège DGTCP · Abidjan Plateau',
    subtitle: 'Porte d’entrée unique 2FA & OpenID Connect',
    image: IMG_HERO_ATRIUM,
  },
  {
    id: 'identity',
    title: 'Identité Numérique & PKCE S256',
    subtitle: 'Authentification agent sans exposition de mot de passe',
    image: IMG_HERO_IDENTITY,
  },
  {
    id: 'vault',
    title: 'Coffre & Infrastructure OIDC',
    subtitle: 'Secrets hachés BCrypt et signature RS256',
    image: IMG_CARD_VAULT,
  },
  {
    id: 'governance',
    title: 'Gouvernance & Habilitations',
    subtitle: 'Droits par structure du Trésor Public en Côte d’Ivoire',
    image: IMG_CARD_GOVERNANCE,
  },
];

const INSTITUTIONAL_ENTITIES = [
  'DGTCP · Trésor Public',
  'DSIN · Étude & Conception',
  'RESH · Référentiel Agents',
  'TG-ABJ · Abidjan',
  'DRH-PAIE · Solde',
  'PG-BKE · Bouaké',
];

interface ModuleAccordionItem {
  id: string;
  title: string;
  summary: string;
  specs: string[];
  actionLabel: string;
  image: string;
  imageCaption: string;
  accent: 'green' | 'orange';
  targetRoute: ViewRoute;
  adminSection?: AdminSection;
}

const MODULE_ACCORDIONS: ModuleAccordionItem[] = [
  {
    id: 'auth',
    title: 'Connexion & Double Facteur',
    summary:
      'L’agent s’authentifie chez HC par matricule RESH et mot de passe, puis valide un second facteur TOTP avant toute remise de jeton.',
    specs: [
      'EF-01 / EF-02 : Matricule RESH + mot de passe puis code TOTP lorsque le compte est enrôlé',
      'EF-04 / RG-06 : Changement obligatoire du mot de passe provisoire à la 1re connexion',
      'RG-05 : Verrouillage automatique de 15 minutes après 5 erreurs consécutives',
      'EF-05 / RG-08 : Session SSO de 30 minutes évitant la ressaisie entre applications',
    ],
    actionLabel: 'Accéder au guichet',
    image: IMG_HERO_IDENTITY,
    imageCaption: 'Double facteur TOTP',
    accent: 'green',
    targetRoute: ViewRoute.LOGIN,
  },
  {
    id: 'apps',
    title: 'Applications Clientes & Secrets',
    summary:
      'Enregistrement des applications autorisées, génération de secrets BCrypt affichés une seule fois et gestion des groupes fonctionnels.',
    specs: [
      'EF-09 / RG-11 : Adresses de retour HTTPS strictes (localhost toléré en profil dev)',
      'EF-10 / EF-11 : Secret de 32 octets aléatoires affiché une seule fois, haché en base',
      'EF-12 / RG-14 : Suspension immédiate bloquant toute nouvelle émission ou renouvellement',
      'EF-13 : Déclaration des fonctionnalités et regroupement par profil métier',
    ],
    actionLabel: 'Gérer les applications',
    image: IMG_CARD_VAULT,
    imageCaption: 'Coffre OIDC & Secrets BCrypt',
    accent: 'orange',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.APPLICATIONS,
  },
  {
    id: 'accounts',
    title: 'Comptes Agents & RESH',
    summary:
      'Création de comptes à partir du référentiel RESH, avec cycle de vie complet et protection contre l’auto-administration.',
    specs: [
      'EF-06 / RG-07 : Recherche par matricule RESH et remise unique d’un mot de passe provisoire (72 h)',
      'EF-07 : Filtrage instantané par matricule ou nom et suivi du statut (Actif, Suspendu, Verrouillé)',
      'EF-08 : Déverrouillage, suspension, réactivation et réinitialisation de mot de passe',
      'Un administrateur ADMIN_HC n’agit jamais sur son propre compte',
    ],
    actionLabel: 'Gérer les comptes',
    image: IMG_CARD_CONGES,
    imageCaption: 'Parcours agent & référentiel RESH',
    accent: 'green',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.COMPTES,
  },
  {
    id: 'habs',
    title: 'Habilitations & Journalisation UTC',
    summary:
      'Attribution directe des groupes d’une application pour une structure de rattachement de l’agent et audit complet des connexions et actions.',
    specs: [
      'EF-14 / EF-15 : Attribution et retrait immédiat sans suppression de l’historique',
      'EF-16 / RG-15 : Jetons signés RS256 portant structures[] uniquement pour la portée habilitations',
      'EF-17 / EF-18 : Journal des connexions et d’administration sans jamais exposer de secret',
      'EF-19 : Filtres croisés par période UTC (Abidjan), matricule et résultat',
    ],
    actionLabel: 'Consulter les habilitations',
    image: IMG_CARD_GOVERNANCE,
    imageCaption: 'Gouvernance par structure & Audit UTC',
    accent: 'orange',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.HABILITATIONS,
  },
];

interface GalleryPanelItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  cta: string;
  accent: 'green' | 'orange';
  targetRoute: ViewRoute;
  adminSection?: AdminSection;
}

const IMMERSIVE_GALLERY: GalleryPanelItem[] = [
  {
    id: 'siege',
    title: 'Atrium DGTCP',
    subtitle: 'Guichet unique centralisé pour l’ensemble des directions du Trésor Public.',
    image: IMG_HERO_ATRIUM,
    cta: 'Ouvrir la connexion',
    accent: 'green',
    targetRoute: ViewRoute.LOGIN,
  },
  {
    id: 'pkce',
    title: 'Identité PKCE',
    subtitle: 'Authentification 2FA sans jamais partager le mot de passe avec les applications.',
    image: IMG_HERO_IDENTITY,
    cta: 'Explorer le circuit',
    accent: 'orange',
    targetRoute: ViewRoute.LOGIN,
  },
  {
    id: 'oidc',
    title: 'OpenID Connect',
    subtitle: 'Les applications clientes utilisent les routes d’autorisation OAuth2/OIDC configurées.',
    image: IMG_HERO_IDENTITY,
    cta: 'Ouvrir le guichet',
    accent: 'green',
    targetRoute: ViewRoute.LOGIN,
  },
  {
    id: 'secrets',
    title: 'Coffre OIDC',
    subtitle: 'Enregistrement des applications clientes et hachage BCrypt des secrets.',
    image: IMG_CARD_VAULT,
    cta: 'Gérer les clients',
    accent: 'orange',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.APPLICATIONS,
  },
  {
    id: 'conseil',
    title: 'Gouvernance',
    subtitle: 'Supervision des accès, habilitations par structure et journalisation UTC.',
    image: IMG_CARD_GOVERNANCE,
    cta: 'Tableau de bord',
    accent: 'green',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.DASHBOARD,
  },
];

interface StackedModuleCard {
  tag: string;
  title: string;
  description: string;
  image: string;
  accent: 'green' | 'orange';
  targetRoute: ViewRoute;
  adminSection?: AdminSection;
}

const STACKED_MODULES: StackedModuleCard[] = [
  {
    tag: 'Authentification 2FA',
    title: 'Connexion & Second Facteur',
    description:
      'Vérification du matricule RESH et du mot de passe sur le portail centralisé, remplacement du mot de passe provisoire si requis et validation TOTP.',
    image: IMG_HERO_IDENTITY,
    accent: 'green',
    targetRoute: ViewRoute.LOGIN,
  },
  {
    tag: 'Registre OIDC',
    title: 'Applications & Secrets',
    description:
      'Déclaration des clients autorisés, émission unique des secrets chiffrés BCrypt, contrôle des adresses de retour et structuration des fonctionnalités.',
    image: IMG_CARD_VAULT,
    accent: 'orange',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.APPLICATIONS,
  },
  {
    tag: 'Référentiel RESH',
    title: 'Comptes des Agents',
    description:
      'Enrôlement direct à partir du référentiel RESH, gestion des comptes actifs, verrouillés ou suspendus et émission contrôlée des accès provisoires.',
    image: IMG_CARD_CONGES,
    accent: 'green',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.COMPTES,
  },
  {
    tag: 'Droits & Audit UTC',
    title: 'Habilitations & Journal',
    description:
      'Affectation par structure administrative (TG-ABJ, DRH-PAIE, PG-BKE) et journalisation horodatée UTC de chaque tentative de connexion ou action d’administration.',
    image: IMG_CARD_GOVERNANCE,
    accent: 'orange',
    targetRoute: ViewRoute.ADMIN,
    adminSection: AdminSection.HABILITATIONS,
  },
];

interface GuaranteePinCard {
  ruleRef: string;
  headline: string;
  quote: string;
  author: string;
  role: string;
  alignment: 'left' | 'right' | 'center';
  accent: 'green' | 'orange';
}

const GUARANTEE_CARDS: GuaranteePinCard[] = [
  {
    ruleRef: 'RG-01 · RG-02 · RG-13',
    headline: 'Le mot de passe reste strictement chez HC.',
    quote:
      'L’application cliente redirige l’agent vers HC avec preuve PKCE S256 et n’obtient ses jetons signés RS256 qu’en prouvant son secret serveur à serveur.',
    author: 'Circuit Code d’Autorisation',
    role: '9 échanges · DSIN Architecture',
    alignment: 'left',
    accent: 'green',
  },
  {
    ruleRef: 'RG-04 · RG-05 · RG-06',
    headline: 'Double facteur obligatoire et verrouillage actif.',
    quote:
      'Aucun jeton n’est émis sans validation des deux facteurs. Cinq erreurs consécutives verrouillent automatiquement le compte pendant quinze minutes.',
    author: 'Contrôle d’Accès Multi-Facteurs',
    role: 'Sécurité des Comptes Agents',
    alignment: 'right',
    accent: 'orange',
  },
  {
    ruleRef: 'EF-12 · EF-15 · RG-14',
    headline: 'Suspension et retrait à effet immédiat.',
    quote:
      'Une application ou un compte suspendu ne reçoit plus aucun jeton, renouvellement compris. Le retrait d’un groupe s’applique au renouvellement suivant.',
    author: 'Gouvernance des Habilitations',
    role: 'Administration Centralisée',
    alignment: 'left',
    accent: 'green',
  },
  {
    ruleRef: 'EF-17 · EF-18 · EF-19',
    headline: 'Traçabilité intégrale sur l’heure d’Abidjan.',
    quote:
      'Toutes les connexions et modifications d’administration sont consignées en temps universel UTC avec valeurs avant et après, sans jamais écrire de secret.',
    author: 'Audit & Conformité DGTCP',
    role: 'Journal Connexions & Admin',
    alignment: 'right',
    accent: 'orange',
  },
];

const RULES_MILESTONES = [
  {
    title: 'Jetons RS256 & Code Unique',
    desc: 'Code d’autorisation 1 min · id_token & access_token 15 min · refresh_token tournant 8 h.',
    ref: 'RG-01 — RG-03',
  },
  {
    title: 'Second Facteur & Anti-Bruteforce',
    desc: 'Validation TOTP · Verrouillage après plusieurs échecs consécutifs.',
    ref: 'RG-04 — RG-05',
  },
  {
    title: 'Politique de Mot de Passe',
    desc: 'Provisoire 12 caractères valable 72 h · Définitif 10 caractères minimum lettres et chiffres.',
    ref: 'RG-06 — RG-07',
  },
  {
    title: 'Secrets Clients & Structures',
    desc: '32 octets aléatoires stockés hachés BCrypt · Claim structures[] filtré par portée habilitations.',
    ref: 'RG-12 — RG-15',
  },
];

const MARQUEE_ROW_ONE = [
  'Authentification',
  'Double Facteur',
  'OpenID Connect',
  'Habilitations',
];

const MARQUEE_ROW_TWO = [
  'Trésor Public',
  'PKCE S256',
  'Comptes RESH',
  'Traçabilité UTC',
];

function useInViewOnce(threshold = 0.08): [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, visible];
}

/**
 * Novasite ScrollTrigger SplitText Character-by-Character Scrub Reveal
 */
function useScrollScrubProgress(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const measure = () => {
      rafId = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const startY = vh * 0.92;
      const endY = vh * 0.25;
      const raw = (startY - rect.top) / (startY - endY);
      setProgress(Math.max(0, Math.min(1, raw)));
    };

    const onScrollOrResize = () => {
      if (!rafId) rafId = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  return [ref, progress];
}

const ScrollScrubText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const [containerRef, progress] = useScrollScrubProgress();
  const words = text.split(' ');
  const totalChars = Math.max(1, text.replace(/\s+/g, '').length);

  let runningCharIdx = 0;

  return (
    <div ref={containerRef} aria-label={text} className={className}>
      {words.map((word, wIdx) => {
        const chars = Array.from(word);
        return (
          <span key={`w-${wIdx}`} aria-hidden="true" className="inline-block mr-[0.28em]">
            {chars.map((char, cIdx) => {
              const charPos = runningCharIdx / totalChars;
              runningCharIdx += 1;
              const local = Math.max(0, Math.min(1, (progress - charPos * 0.78) / 0.22));
              const opacity = 0.16 + local * 0.84;
              return (
                <span
                  key={`c-${wIdx}-${cIdx}`}
                  style={{ opacity }}
                  className="inline-block transition-opacity duration-75"
                >
                  {char}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Novasite Clip-Mask Line Slide-Up on Scroll Entry
 */
const ClipRevealHeading: React.FC<{
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}> = ({ children, className = '', delayMs = 0 }) => {
  const [ref, visible] = useInViewOnce(0.1);
  return (
    <div ref={ref} className="clip-reveal-mask">
      <div
        data-visible={visible ? 'true' : 'false'}
        style={{ transitionDelay: `${delayMs}ms` }}
        className={`clip-reveal-line ${className}`}
      >
        {children}
      </div>
    </div>
  );
};

/**
 * Novasite Sticky Stacked Showcase Card (scales gently back in depth as subsequent cards glide over it)
 */
const StackedShowcaseCard: React.FC<{
  item: StackedModuleCard;
  index: number;
  onSelect: () => void;
}> = ({ item, index, onSelect }) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [dimOpacity, setDimOpacity] = useState(1);
  const isReversed = index % 2 === 1;

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const stickyTop = 84 + index * 18;
      // Once the card pins at its stickyTop, scroll distance beyond stickyTop compresses it gently like Novasite
      const pushed = Math.max(0, stickyTop - rect.top);
      const ratio = Math.min(1, pushed / 420);
      setScale(1 - ratio * 0.065);
      setDimOpacity(1 - ratio * 0.14);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [index]);

  const stickyTopPx = 84 + index * 16;

  return (
    <div ref={wrapperRef} className="pb-10 lg:pb-16">
      <div
        style={{
          top: `${stickyTopPx}px`,
          transform: `scale(${scale.toFixed(4)})`,
          opacity: dimOpacity,
          transformOrigin: 'top center',
        }}
        className="lg:sticky will-change-transform transition-shadow duration-300"
      >
        <button
          type="button"
          onClick={onSelect}
          className={`group relative w-full overflow-hidden rounded-2xl border bg-white text-left shadow-[0_20px_50px_rgba(17,36,25,0.08)] focus-visible:outline-2 focus-visible:outline-[#168045] ${
            item.accent === 'green'
              ? 'border-[#B7DFC7] hover:border-[#168045]'
              : 'border-[#EBD9C8] hover:border-[#D97828]'
          }`}
        >
          <div
            className={`grid grid-cols-1 items-stretch min-h-[340px] lg:min-h-[400px] ${
              isReversed ? 'lg:grid-cols-[1fr_1.15fr]' : 'lg:grid-cols-[1.15fr_1fr]'
            }`}
          >
            {/* Left Content Pane */}
            <div
              className={`p-8 md:p-11 flex flex-col justify-between gap-6 bg-white ${
                isReversed ? 'lg:order-2' : 'lg:order-1'
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    item.accent === 'green' ? 'text-[#168045]' : 'text-[#B85A0E]'
                  }`}
                >
                  {item.tag}
                </span>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-2xl md:text-4xl font-bold uppercase tracking-tight text-[#112419] group-hover:text-[#168045] transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm md:text-base text-[#465E50] leading-relaxed max-w-xl">
                  {item.description}
                </p>
              </div>

              <div className="border-t border-[#DCE5DF] pt-5">
                <span
                  className={`inline-flex items-center gap-2 text-xs font-bold transition-transform duration-300 group-hover:translate-x-1 ${
                    item.accent === 'green' ? 'text-[#168045]' : 'text-[#B85A0E]'
                  }`}
                >
                  <span>Ouvrir ce module</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            {/* Right Full-Bleed Reactive Architectural Photograph */}
            <ReactiveImageFrame
              src={item.image}
              alt={item.title}
              maxTiltDeg={5.5}
              maxShiftPx={14}
              sheenTint={item.accent}
              enableScrollParallax
              scrollAmplitudePx={20}
              className={`min-h-[220px] lg:min-h-full ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}
              overlay={
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/30 via-transparent to-transparent lg:bg-gradient-to-r lg:from-white/20 lg:via-transparent lg:to-transparent"
                />
              }
            />
          </div>
        </button>
      </div>
    </div>
  );
};

const RotatingEmblem: React.FC<{ color: string; sizeClass?: string }> = ({
  color,
  sizeClass = 'h-7 w-7 md:h-9 md:w-9',
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 32 32"
    className={`${sizeClass} shrink-0 animate-spin-slow`}
    fill="none"
  >
    <path
      d="M16 1L18.8 11.2L29 8L20.8 16L29 24L18.8 20.8L16 31L13.2 20.8L3 24L11.2 16L3 8L13.2 11.2L16 1Z"
      fill={color}
    />
  </svg>
);

export const PortalHome: React.FC<PortalHomeProps> = ({ onNavigate }) => {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [openAccordionId, setOpenAccordionId] = useState<string>('auth');
  const [hoveredAccordionId, setHoveredAccordionId] = useState<string | null>(null);
  const [activeGalleryId, setActiveGalleryId] = useState<string>('siege');
  const [heroScrollRatio, setHeroScrollRatio] = useState(0);
  const [processScrollOffset, setProcessScrollOffset] = useState(0);

  const processCardsRef = useRef<HTMLDivElement | null>(null);
  const [processRef, processVisible] = useInViewOnce(0.05);
  const [awardsRef, awardsVisible] = useInViewOnce(0.08);

  // Sticky Hero Curtain Effect (matches Novasite fixed banner scaled down softly as ® About glides over)
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const vh = window.innerHeight || 900;
        const ratio = Math.max(0, Math.min(1, window.scrollY / vh));
        setHeroScrollRatio(ratio);

        const processCards = processCardsRef.current;
        if (processCards) {
          const cardsTop = processCards.getBoundingClientRect().top;
          const scrollStart = vh * 0.8;
          const progress = Math.max(0, Math.min(1, (scrollStart - cardsTop) / scrollStart));
          setProcessScrollOffset(progress * 64);
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    if (isCarouselPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeSlideIdx, isCarouselPaused]);

  const activeSlide = HERO_SLIDES[activeSlideIdx];
  const previewAccordion =
    MODULE_ACCORDIONS.find((m) => m.id === (hoveredAccordionId ?? openAccordionId)) ??
    MODULE_ACCORDIONS[0];

  return (
    <div className="bg-white text-[#112419] overflow-x-clip">
      {/* SECTION 1: STICKY CURTAIN HERO — Auto-Crossfade + Gentle Scroll Zoom */}
      <section className="relative lg:sticky lg:top-[65px] z-0 min-h-[calc(100vh-65px)] flex flex-col justify-between overflow-hidden border-b border-[#DCE5DF] bg-white">
        {/* Crossfading Hero Backdrops */}
        <div
          style={{
            transform: `scale(${(1.02 + heroScrollRatio * 0.04).toFixed(4)})`,
          }}
          className="absolute inset-0 z-0 transition-transform duration-300 ease-out"
        >
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeSlideIdx;
            return (
              <img
                key={slide.id}
                src={slide.image}
                alt={slide.title}
                referrerPolicy="no-referrer"
                loading={isActive ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={isActive ? 'high' : 'low'}
                className={`absolute inset-0 h-full w-full object-cover object-center ${
                  isActive ? 'opacity-100 hero-bg-active' : 'opacity-0 hero-bg-idle'
                }`}
              />
            );
          })}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-white/84 via-white/58 to-white/88"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#D97828] via-white to-[#168045]"
          />
        </div>

        <div
          style={{
            transform: `scale(${(1 - heroScrollRatio * 0.045).toFixed(4)}) translate3d(0, ${Math.round(
              heroScrollRatio * 18
            )}px, 0)`,
            opacity: Math.max(0.25, 1 - heroScrollRatio * 0.72),
          }}
          className="relative z-10 flex-1 flex flex-col justify-between will-change-transform"
        >
          {/* Top Editorial Split inside Hero */}
          <div className="mx-auto w-full max-w-[1360px] px-6 pt-12 md:pt-16">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-10">
              {/* Left Proposition */}
              <div className="max-w-lg space-y-6 animate-panel-enter">
                <div className="inline-flex items-center gap-3.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#DCE5DF] bg-white p-1.5 shadow-sm">
                    <img
                      src={LOGO_URL}
                      alt="Trésor Public DGTCP"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-[#B85A0E]">
                      DGTCP · Côte d’Ivoire
                    </span>
                    <span className="block text-xs font-medium text-[#465E50]">
                      Direction Générale du Trésor et de la Comptabilité Publique
                    </span>
                  </div>
                </div>

                <p className="text-lg md:text-2xl font-semibold leading-snug text-[#112419]">
                  Un guichet unique d’authentification OpenID Connect à deux facteurs pour les
                  agents et applications métiers du Trésor Public.
                </p>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(ViewRoute.LOGIN)}
                    className="btn-roll rounded-full bg-[#168045] px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 hc-ease hover:bg-[#106335] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168045]"
                  >
                    <span className="btn-roll-track">
                      <span className="btn-roll-label">
                        <span>Accéder au guichet</span>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                      <span className="btn-roll-label" aria-hidden="true">
                        <span>Accéder au guichet</span>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(ViewRoute.LOGIN)}
                    className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#B85A0E] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Accéder au guichet</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>

              {/* Right quiet institutional scope summary (no redundant buttons duplicating header nav) */}
              <div className="hidden md:flex flex-col items-end gap-1.5 text-xs font-medium text-[#465E50] animate-panel-enter">
                <span>Double facteur TOTP</span>
                <span>Applications clientes OIDC</span>
                <span>Comptes agents RESH</span>
                <span>Habilitations & audit UTC</span>
              </div>
            </div>
          </div>

          {/* Bottom Display Title + Synchronized Miniature Carousel Card */}
          <div className="mx-auto w-full max-w-[1360px] px-6 pb-10 pt-14">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
              <div className="min-w-0">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#B85A0E]">
                  Serveur OpenID Connect allégé · DSIN Abidjan
                </p>
                <h1
                  className="font-editorial font-extrabold tracking-tight text-[#112419] leading-[0.9] uppercase sm:whitespace-nowrap"
                  style={{ fontSize: 'clamp(2.5rem, 6.2vw, 5.75rem)' }}
                >
                  TRÉSOR <span className="text-[#168045]">HC</span>
                </h1>
              </div>

              {/* Bottom-right Miniature Slider Card (Reactive 3D Tilt + Progress Bar) */}
              <div
                className="w-full max-w-[320px] shrink-0"
                onMouseEnter={() => setIsCarouselPaused(true)}
                onMouseLeave={() => setIsCarouselPaused(false)}
              >
                <div className="overflow-hidden rounded-xl border border-[#DCE5DF] bg-white shadow-sm">
                  <ReactiveImageFrame
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    loading="eager"
                    fetchPriority="low"
                    interactive
                    maxTiltDeg={5}
                    maxShiftPx={8}
                    sheenTint={activeSlideIdx % 2 === 1 ? 'orange' : 'green'}
                    className="aspect-16/9 w-full"
                  />
                  <div className="px-4 py-3 min-w-0">
                    <p className="text-xs font-bold text-[#112419] truncate">
                      {activeSlide.title}
                    </p>
                    <p className="text-[11px] text-[#465E50] truncate">{activeSlide.subtitle}</p>
                  </div>
                </div>
                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {HERO_SLIDES.map((slide, index) => {
                    const isCurrent = activeSlideIdx === index;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        aria-label={`Afficher la diapositive ${slide.title}`}
                        onClick={() => setActiveSlideIdx(index)}
                        className="relative h-1.5 overflow-hidden rounded-full bg-[#DCE5DF] hover:bg-[#B7DFC7] transition-colors"
                      >
                        {isCurrent && (
                          <span
                            key={`prog-${activeSlideIdx}-${isCarouselPaused ? 'p' : 'r'}`}
                            className={`block h-full w-full ${
                              index % 2 === 1 ? 'bg-[#D97828]' : 'bg-[#168045]'
                            } ${isCarouselPaused ? '' : 'animate-slide-progress'}`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CURTAIN WRAPPER OVER STICKY HERO (z-10 glides smoothly over Hero like Novasite section-about) */}
      <div className="relative z-10 bg-white shadow-[0_-24px_60px_rgba(17,36,25,0.08)]">
        {/* SECTION 2: ® À PROPOS — Character Scrub Reveal + Institutional Strip (Novasite About + Logo Strip) */}
        <section className="bg-[#FDF8F3] border-b border-[#EBD9C8]">
          <div className="mx-auto max-w-[1360px] px-6 py-20 md:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B85A0E]">
                  ® À propos de HC
                </p>
                <p className="text-xs text-[#586E61] leading-relaxed">
                  Cahier des charges DGTCP · Version allégée
                </p>
              </div>
              <ScrollScrubText
                text="L’agent s’authentifie une seule fois sur le portail du Trésor Public et accède à toutes ses applications habilitées sans jamais confier son mot de passe aux clients."
                className="font-display text-2xl md:text-4xl lg:text-[2.75rem] font-semibold leading-[1.15] text-[#112419]"
              />
            </div>

            {/* Institutional Entities Marquee Strip (replaces Novasite Logoipsum strip) */}
            <div className="mt-16 pt-10 border-t border-[#EBD9C8] overflow-hidden marquee-wrapper">
              <div className="animate-marquee-left items-center">
                {[0, 1].map((dup) => (
                  <div key={`inst-${dup}`} className="flex items-center gap-12 pr-12">
                    {INSTITUTIONAL_ENTITIES.map((entity, idx) => (
                      <div
                        key={`${dup}-${entity}`}
                        className="flex items-center gap-3 whitespace-nowrap"
                      >
                        <RotatingEmblem
                          color={idx % 2 === 0 ? '#168045' : '#D97828'}
                          sizeClass="h-4 w-4"
                        />
                        <span className="font-display text-sm font-bold tracking-wide text-[#3B5244]">
                          {entity}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: CLIP-MASK TITLE + STAGGERED 01 / 02 / 03 PKCE PROCESS (Novasite Work Process) */}
        <section ref={processRef} className="bg-white border-b border-[#DCE5DF]">
          <div className="mx-auto max-w-[1360px] px-6 py-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#168045] mb-2">
                  Protocole OpenID Connect
                </p>
                <ClipRevealHeading>
                  <h2
                    className="font-display font-bold tracking-tight text-[#112419] uppercase leading-[0.95]"
                    style={{ fontSize: 'clamp(2.25rem, 5vw, 4rem)', textWrap: 'balance' }}
                  >
                    Circuit PKCE
                  </h2>
                </ClipRevealHeading>
              </div>
              <p className="max-w-md text-sm md:text-base text-[#465E50] leading-relaxed">
                Les échanges 1 à 5 passent par le navigateur ; les échanges 6 à 8 se font de
                serveur à serveur, là où le secret et les jetons signés RS256 restent à l’abri.
              </p>
            </div>

            <div
              ref={processCardsRef}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
            >
              {/* Card 01 */}
              <article
                className={`rounded-xl border border-[#DCE5DF] bg-[#F6F9F7] p-7 flex flex-col justify-between min-h-[260px] transition-all duration-700 hover:-translate-y-1.5 hover:border-[#168045] hover:bg-white ${
                  processVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                }`}
              >
                <div className="mb-10 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#168045] tabular-nums">
                    Étape 1
                  </span>
                  <span className="font-mono text-xs text-[#465E50]">EF-01 · EF-02</span>
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#112419] uppercase tracking-tight mb-2">
                    Double Facteur 2FA
                  </h3>
                  <p className="text-sm text-[#465E50] leading-relaxed">
                    Saisie du matricule RESH et du mot de passe sur HC, changement du mot de passe
                    provisoire si requis, puis validation du second facteur TOTP configuré.
                  </p>
                </div>
              </article>

              {/* Card 02 — gently lowers as the section scrolls */}
              <div className="relative" style={{ top: `${processScrollOffset}px` }}>
                <article
                  style={{ transitionDelay: '110ms' }}
                  className={`rounded-xl border border-[#EBD9C8] bg-[#FDF8F3] p-7 flex flex-col justify-between min-h-[260px] transition-all duration-700 hover:-translate-y-1.5 hover:border-[#D97828] hover:bg-white ${
                    processVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                  }`}
                >
                  <div className="mb-10 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#B85A0E] tabular-nums">
                      Étape 2
                    </span>
                    <span className="font-mono text-xs text-[#B85A0E]">
                      S256 · client_secret_basic
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#112419] uppercase tracking-tight mb-2">
                      Échange Serveur à Serveur
                    </h3>
                    <p className="text-sm text-[#465E50] leading-relaxed">
                      Le code d’autorisation à usage unique (1 minute) est échangé via{' '}
                      <code className="font-mono text-[#112419]">/oauth2/token</code> contre un{' '}
                      <code className="font-mono text-[#112419]">id_token</code>,{' '}
                      <code className="font-mono text-[#112419]">access_token</code> et{' '}
                      <code className="font-mono text-[#112419]">refresh_token</code>.
                    </p>
                  </div>
                </article>
              </div>

              {/* Card 03 */}
              <article
                style={{ transitionDelay: '220ms' }}
                className={`rounded-xl border border-[#DCE5DF] bg-[#F6F9F7] p-7 flex flex-col justify-between min-h-[260px] transition-all duration-700 hover:-translate-y-1.5 hover:border-[#168045] hover:bg-white ${
                  processVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                }`}
              >
                <div className="mb-10 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#168045] tabular-nums">
                    Étape 3
                  </span>
                  <span className="font-mono text-xs text-[#465E50]">structures[]</span>
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#112419] uppercase tracking-tight mb-2">
                    Droits par Structure
                  </h3>
                  <p className="text-sm text-[#465E50] leading-relaxed">
                    Chaque jeton porte l’identité{' '}
                    <code className="font-mono text-[#112419]">sub</code> et les groupes et
                    fonctionnalités attribués à l’agent par structure de la DGTCP.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 4: CHARACTER SCRUB REVEAL + CLIP-MASKED ACCORDION TITLES (Novasite Services) */}
        <section className="bg-[#F6F9F7] border-b border-[#DCE5DF]">
          <div className="mx-auto max-w-[1360px] px-6 py-24">
            <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 mb-16">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B85A0E]">
                Périmètre fonctionnel
              </p>
              <ScrollScrubText
                text="Vingt exigences fonctionnelles et seize règles de gestion réunies dans un portail sobre, conforme et testable immédiatement."
                className="font-display text-2xl md:text-4xl font-semibold text-[#112419] leading-tight"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-10 items-start">
              <div
                className="divide-y divide-[#DCE5DF] border-t border-b border-[#DCE5DF]"
                onMouseLeave={() => setHoveredAccordionId(null)}
              >
                {MODULE_ACCORDIONS.map((mod, idx) => {
                  const isOpen = openAccordionId === mod.id;
                  return (
                    <div
                      key={mod.id}
                      className="py-6"
                      onMouseEnter={() => setHoveredAccordionId(mod.id)}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenAccordionId(isOpen ? '' : mod.id)}
                        className="w-full flex items-center justify-between gap-4 text-left group focus-visible:outline-2 focus-visible:outline-[#168045]"
                      >
                        <ClipRevealHeading delayMs={idx * 60}>
                          <span
                            className={`block font-display text-2xl md:text-3xl xl:text-4xl font-bold uppercase tracking-tight transition-colors duration-300 ${
                              isOpen ? 'text-[#168045]' : 'text-[#112419] group-hover:text-[#B85A0E]'
                            }`}
                          >
                            {mod.title}
                          </span>
                        </ClipRevealHeading>
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                            isOpen
                              ? 'border-[#D97828] bg-[#FDF8F3] text-[#B85A0E]'
                              : 'border-[#DCE5DF] bg-white text-[#465E50] group-hover:border-[#168045] group-hover:text-[#168045]'
                          }`}
                        >
                          <Plus
                            className={`h-5 w-5 transition-transform duration-300 ${
                              isOpen ? 'rotate-45' : 'rotate-0'
                            }`}
                          />
                        </span>
                      </button>

                      <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                        <div className="accordion-panel-inner">
                          <div className="pt-5 space-y-4">
                            <p className="max-w-2xl text-sm md:text-base text-[#3B5244] leading-relaxed">
                              {mod.summary}
                            </p>
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#3B5244]">
                              {mod.specs.map((spec) => (
                                <li
                                  key={spec}
                                  className="rounded-lg border border-[#DCE5DF] bg-white px-4 py-3 leading-relaxed"
                                >
                                  {spec}
                                </li>
                              ))}
                            </ul>

                            <button
                              type="button"
                              onClick={() => onNavigate(mod.targetRoute, mod.adminSection)}
                              className={`group/link inline-flex items-center gap-2 pt-1 text-xs font-bold underline-offset-4 hover:underline ${
                                mod.accent === 'green' ? 'text-[#168045]' : 'text-[#B85A0E]'
                              }`}
                            >
                              <span>{mod.actionLabel}</span>
                              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-1" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sticky Reactive Visual Preview synced with hovered or active accordion row */}
              <div className="hidden lg:block sticky top-[96px]">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onNavigate(previewAccordion.targetRoute, previewAccordion.adminSection)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate(previewAccordion.targetRoute, previewAccordion.adminSection);
                    }
                  }}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white shadow-[0_20px_48px_rgba(17,36,25,0.08)] focus-visible:outline-2 focus-visible:outline-[#168045]"
                >
                  <ReactiveImageFrame
                    src={previewAccordion.image}
                    alt={previewAccordion.title}
                    interactive
                    maxTiltDeg={5}
                    maxShiftPx={10}
                    sheenTint={previewAccordion.accent}
                    className="aspect-4/3 w-full"
                    overlay={
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/75 via-transparent to-transparent"
                      />
                    }
                  />
                  <div className="p-6 flex items-center justify-between gap-4 bg-white">
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold uppercase tracking-wider ${
                          previewAccordion.accent === 'green' ? 'text-[#168045]' : 'text-[#B85A0E]'
                        }`}
                      >
                        {previewAccordion.imageCaption}
                      </p>
                      <p className="mt-1 font-display text-lg font-bold text-[#112419] truncate">
                        {previewAccordion.title}
                      </p>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1 ${
                        previewAccordion.accent === 'green' ? 'text-[#168045]' : 'text-[#B85A0E]'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: STICKY STACKED MODULE SHOWCASE (Novasite Latest Projects Scale-Stack Animation) */}
        <section className="bg-white border-b border-[#DCE5DF]">
          <div className="mx-auto max-w-[1360px] px-6 py-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#168045] mb-2">
                  Maquettes Annexe A
                </p>
                <ClipRevealHeading>
                  <h2
                    className="font-display font-bold tracking-tight text-[#112419] uppercase leading-[0.95]"
                    style={{ fontSize: 'clamp(2.25rem, 4.8vw, 3.75rem)', textWrap: 'balance' }}
                  >
                    Modules & Écrans
                  </h2>
                </ClipRevealHeading>
              </div>
              <p className="max-w-md text-sm text-[#465E50]">
                Faites défiler pour empiler chaque module de l’Annexe A et cliquez sur une carte
                pour ouvrir directement l’écran correspondant.
              </p>
            </div>

            <div>
              {STACKED_MODULES.map((item, index) => (
                <StackedShowcaseCard
                  key={item.title}
                  item={item}
                  index={index}
                  onSelect={() => onNavigate(item.targetRoute, item.adminSection)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: PINNED CENTER HEADING + ALTERNATING SCROLL CARDS (Novasite Client Feedback) */}
        <section className="bg-[#FDF8F3] border-b border-[#EBD9C8]">
          <div className="mx-auto max-w-[1360px] px-6 py-24 lg:py-32">
            {/* Pinned Dead-Center Title on Desktop */}
            <div className="lg:sticky lg:top-[38vh] z-10 text-center pointer-events-none mb-12 lg:mb-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B85A0E] mb-2">
                Garanties & Conformité
              </p>
              <h2
                className="font-display font-extrabold uppercase tracking-tight text-[#112419] leading-[0.95] mx-auto max-w-[360px]"
                style={{ fontSize: 'clamp(1.7rem, 2.6vw, 2.35rem)', textWrap: 'balance' }}
              >
                Exigences & Garanties
              </h2>
            </div>

            {/* Alternating Floating Cards scrolling past the pinned center heading */}
            <div className="relative z-20 space-y-10 lg:space-y-24 lg:pt-8">
              {GUARANTEE_CARDS.map((card) => {
                const alignClass =
                  card.alignment === 'left'
                    ? 'lg:mr-auto'
                    : card.alignment === 'right'
                    ? 'lg:ml-auto'
                    : 'lg:mx-auto';

                return (
                  <article
                    key={card.ruleRef}
                    className={`w-full max-w-[375px] rounded-2xl border bg-white p-7 shadow-[0_18px_45px_rgba(17,36,25,0.06)] transition-transform duration-300 hover:-translate-y-1 ${alignClass} ${
                      card.accent === 'green' ? 'border-[#B7DFC7]' : 'border-[#EBD9C8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <span
                        className={`font-mono text-xs font-bold ${
                          card.accent === 'green' ? 'text-[#168045]' : 'text-[#B85A0E]'
                        }`}
                      >
                        {card.ruleRef}
                      </span>
                      <RotatingEmblem
                        color={card.accent === 'green' ? '#168045' : '#D97828'}
                        sizeClass="h-5 w-5"
                      />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#112419] leading-snug mb-3">
                      {card.headline}
                    </h3>
                    <p className="text-sm text-[#465E50] leading-relaxed mb-6">
                      « {card.quote} »
                    </p>
                    <div className="border-t border-[#DCE5DF] pt-4 flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#112419]">{card.author}</span>
                      <span className="font-medium text-[#586E61]">{card.role}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 6.5: INTERACTIVE EXPANDING IMAGE GALLERY */}
        <section className="bg-white border-b border-[#DCE5DF]">
          <div className="mx-auto max-w-[1360px] px-6 py-20 md:py-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#168045] mb-2">
                  Galerie interactive
                </p>
                <ClipRevealHeading>
                  <h2
                    className="font-display font-bold tracking-tight text-[#112419] uppercase leading-[0.95]"
                    style={{ fontSize: 'clamp(2rem, 4.4vw, 3.4rem)', textWrap: 'balance' }}
                  >
                    Immersion DGTCP
                  </h2>
                </ClipRevealHeading>
              </div>
              <p className="max-w-md text-sm text-[#465E50]">
                Survolez ou touchez un panneau pour déployer la vue correspondante et accéder
                directement à son module.
              </p>
            </div>

            <div className="flex flex-col lg:flex-row gap-3.5 min-h-[560px] lg:h-[440px]">
              {IMMERSIVE_GALLERY.map((panel) => {
                const isExpanded = activeGalleryId === panel.id;
                return (
                  <button
                    key={panel.id}
                    type="button"
                    data-expanded={isExpanded ? 'true' : 'false'}
                    onMouseEnter={() => setActiveGalleryId(panel.id)}
                    onFocus={() => setActiveGalleryId(panel.id)}
                    onClick={() => {
                      if (isExpanded) {
                        onNavigate(panel.targetRoute, panel.adminSection);
                      } else {
                        setActiveGalleryId(panel.id);
                      }
                    }}
                    className={`gallery-panel group relative overflow-hidden rounded-2xl border bg-[#F6F9F7] text-left focus-visible:outline-2 focus-visible:outline-[#168045] ${
                      isExpanded
                        ? panel.accent === 'green'
                          ? 'border-[#168045] min-h-[260px] lg:min-h-0'
                          : 'border-[#D97828] min-h-[260px] lg:min-h-0'
                        : 'border-[#DCE5DF] min-h-[82px] lg:min-h-0'
                    }`}
                  >
                    <img
                      src={panel.image}
                      alt={panel.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      fetchPriority="low"
                      className="gallery-panel-img absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <div
                      aria-hidden="true"
                      className={`absolute inset-0 transition-opacity duration-500 ${
                        isExpanded
                          ? 'bg-gradient-to-t from-white/95 via-white/30 to-transparent opacity-100'
                          : 'bg-gradient-to-t from-white/92 via-white/55 to-white/15 opacity-95'
                      }`}
                    />
                    <div className={`relative z-10 h-full flex flex-col justify-end min-w-0 ${isExpanded ? 'p-5 lg:p-6' : 'p-4'}`}>

                      <div className="space-y-1.5 min-w-0">
                        <h3
                          className={`font-display font-bold text-[#112419] ${
                            isExpanded
                              ? 'text-xl lg:text-2xl leading-tight'
                              : 'text-sm lg:text-[15px] leading-snug'
                          }`}
                        >
                          {panel.title}
                        </h3>
                        <p
                          className={`text-xs text-[#3B5244] leading-relaxed max-w-sm transition-opacity duration-300 ${
                            isExpanded ? 'opacity-100' : 'opacity-0 lg:hidden'
                          }`}
                        >
                          {panel.subtitle}
                        </p>
                        {isExpanded && (
                          <span
                            className={`inline-flex items-center gap-1.5 pt-1 text-xs font-bold ${
                              panel.accent === 'green' ? 'text-[#168045]' : 'text-[#B85A0E]'
                            }`}
                          >
                            {panel.cta}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 7: RULES & MILESTONES (Novasite Winning Awards Staggered Rows) + REACT ENVIRONMENTS */}
        <section ref={awardsRef} className="bg-white border-b border-[#DCE5DF]">
          <div className="mx-auto max-w-[1360px] px-6 py-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B85A0E] mb-2">
                  Paramètres applicables · application.yml (hc.*)
                </p>
                <ClipRevealHeading>
                  <h2
                    className="font-display font-bold tracking-tight text-[#112419] uppercase leading-[0.95]"
                    style={{ fontSize: 'clamp(2rem, 4.5vw, 3.5rem)', textWrap: 'balance' }}
                  >
                    Seuils & Règles
                  </h2>
                </ClipRevealHeading>
              </div>
              <p className="max-w-md text-sm text-[#465E50]">
                Les 16 règles de gestion paramétrables appliquées en temps réel dans le moteur React
                et vérifiées par tests unitaires.
              </p>
            </div>

            <div className="divide-y divide-[#DCE5DF] border-t border-b border-[#DCE5DF] mb-20">
              {RULES_MILESTONES.map((rule, idx) => (
                <div
                  key={rule.title}
                  style={{ transitionDelay: `${idx * 80}ms` }}
                  className={`py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-700 ${
                    awardsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                  }`}
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-lg md:text-xl font-bold text-[#112419] uppercase">
                      {rule.title}
                    </h3>
                    <p className="text-sm text-[#465E50]">{rule.desc}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#168045] whitespace-nowrap tabular-nums">
                    {rule.ref}
                  </span>
                </div>
              ))}
            </div>

            {/* Two Interactive React Workspaces */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#168045] mb-2">
                  Parcours fonctionnels
                </p>
                <h2
                  className="font-display font-bold tracking-tight text-[#112419] uppercase leading-[0.95]"
                  style={{ fontSize: 'clamp(1.85rem, 4vw, 3rem)', textWrap: 'balance' }}
                >
                  Accès sécurisés
                </h2>
              </div>
              <p className="max-w-md text-sm text-[#465E50]">
                Utilisez le guichet OpenID Connect ou accédez à la console d’administration après authentification.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Card 1: OpenID Connect access */}
              <div className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#DCE5DF] bg-[#F6F9F7] transition-all duration-300 hover:-translate-y-1 hover:border-[#168045] hover:bg-white">
                <ReactiveImageFrame
                  src={IMG_CARD_CONGES}
                  alt="Portail d’identité numérique OpenID Connect"
                  maxTiltDeg={6}
                  maxShiftPx={12}
                  sheenTint="green"
                  enableScrollParallax
                  scrollAmplitudePx={14}
                  className="aspect-16/10 w-full"
                  overlay={
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/50 via-transparent to-transparent"
                    />
                  }
                />
                <div className="p-7 flex flex-col justify-between flex-1 gap-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#168045] mb-2">
                      Portail d’identité
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#112419] mb-2">
                      Applications clientes OpenID Connect
                    </h3>
                    <p className="text-sm text-[#465E50] leading-relaxed">
                      Les applications clientes utilisent les routes d’autorisation du serveur HC. Le portail ne fabrique ni ne simule de jetons.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(ViewRoute.LOGIN)}
                    className="group/link inline-flex w-fit items-center gap-2 text-sm font-bold text-[#168045] underline-offset-4 hover:underline"
                  >
                    <span>Ouvrir le guichet</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-1" />
                  </button>
                </div>
              </div>

              {/* Card 2: Admin HC Console */}
              <div className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#EBD9C8] bg-[#FDF8F3] transition-all duration-300 hover:-translate-y-1 hover:border-[#D97828] hover:bg-white">
                <ReactiveImageFrame
                  src={IMG_CARD_GOVERNANCE}
                  alt="Conseil de gouvernance et d'administration DGTCP Abidjan"
                  maxTiltDeg={6}
                  maxShiftPx={12}
                  sheenTint="orange"
                  enableScrollParallax
                  scrollAmplitudePx={14}
                  className="aspect-16/10 w-full"
                  overlay={
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/50 via-transparent to-transparent"
                    />
                  }
                />
                <div className="p-7 flex flex-col justify-between flex-1 gap-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#B85A0E] mb-2">
                      Console ADMIN_HC
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#112419] mb-2">
                      Console d’Administration Centralisée
                    </h3>
                    <p className="text-sm text-[#465E50] leading-relaxed">
                      Enregistrez des applications, gérez les comptes RESH, attribuez des droits par
                      structure et auditez le journal en temps universel UTC.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(ViewRoute.ADMIN, AdminSection.APPLICATIONS)}
                    className="group/link inline-flex w-fit items-center gap-2 text-sm font-bold text-[#B85A0E] underline-offset-4 hover:underline"
                  >
                    <span>Ouvrir l’administration HC</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: NOVASITE DUAL-ROW INFINITE MARQUEE + ROTATING EMBLEM */}
        <section
          aria-label="Principes d'architecture"
          className="marquee-wrapper overflow-hidden border-b border-[#DCE5DF] bg-[#F6F9F7] py-14 space-y-5"
        >
          {/* Row 1 -> Left */}
          <div className="animate-marquee-left items-center">
            {[0, 1].map((dup) => (
              <div key={`r1-${dup}`} className="flex items-center gap-10 pr-10">
                {MARQUEE_ROW_ONE.map((label, i) => (
                  <React.Fragment key={`${dup}-${label}`}>
                    <span className="font-editorial text-3xl md:text-5xl font-bold uppercase tracking-tight text-[#112419] whitespace-nowrap">
                      {label}
                    </span>
                    <RotatingEmblem color={i % 2 === 0 ? '#168045' : '#D97828'} />
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>

          {/* Row 2 -> Right */}
          <div className="animate-marquee-right items-center">
            {[0, 1].map((dup) => (
              <div key={`r2-${dup}`} className="flex items-center gap-10 pr-10">
                {MARQUEE_ROW_TWO.map((label, i) => (
                  <React.Fragment key={`${dup}-${label}`}>
                    <span
                      className={`font-editorial text-3xl md:text-5xl font-bold uppercase tracking-tight whitespace-nowrap ${
                        i % 2 === 0 ? 'text-[#168045]' : 'text-[#C05D0E]'
                      }`}
                    >
                      {label}
                    </span>
                    <RotatingEmblem color={i % 2 === 0 ? '#D97828' : '#168045'} />
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 9: GIANT BRAND MARQUEE */}
        <section
          aria-label="Bandeau institutionnel DGTCP"
          className="border-t border-[#DCE5DF] bg-[#FDF8F3] py-6 marquee-wrapper overflow-hidden"
        >
          <div className="animate-marquee-left items-center">
            {[0, 1].map((dup) => (
              <div
                key={`fm-${dup}`}
                className="flex items-center gap-8 pr-8 font-editorial text-5xl md:text-7xl font-extrabold uppercase tracking-tight whitespace-nowrap"
              >
                <span className="text-[#112419]">DGTCP</span>
                <span className="text-[#D97828]">·</span>
                <span className="text-[#168045]">TRÉSOR PUBLIC</span>
                <span className="text-[#D97828]">—</span>
                <span className="text-[#112419]">HABILITATION CENTRALISÉE</span>
                <span className="text-[#168045]">—</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
