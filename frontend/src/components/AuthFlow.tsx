import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import { ApiError, AuthenticatedSessionDto, AuthResponse, hcApi } from '../api/hcApi';
import { ReactiveImageFrame } from './ReactiveImageFrame';
import { LOGO_URL } from './TopBar';

type AuthStep = 'credentials' | 'change-password' | 'choose-2fa' | 'verify-2fa';

interface AuthFlowProps {
  onAuthenticated: (session: AuthenticatedSessionDto) => void;
  onCancel: () => void;
}

const IDENTITY_IMAGE = '/src/assets/images/hero_oidc_identity_1797594788492.webp';

function messageFromError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Une erreur inattendue est survenue. Réessayez.';
}

export function AuthFlow({ onAuthenticated, onCancel }: AuthFlowProps) {
  const [step, setStep] = useState<AuthStep>('credentials');
  const [matricule, setMatricule] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authResponse, setAuthResponse] = useState<AuthResponse | null>(null);
  const [method, setMethod] = useState<'TOTP' | 'SMS'>('TOTP');
  const [otpCode, setOtpCode] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!authResponse?.otpAuthUri) {
      setQrDataUrl(null);
      return () => {
        active = false;
      };
    }

    QRCode.toDataURL(authResponse.otpAuthUri, { width: 220, margin: 1 })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch((error: unknown) => {
        if (active) setErrorMessage(`Impossible de générer le QR code : ${messageFromError(error)}`);
      });

    return () => {
      active = false;
    };
  }, [authResponse?.otpAuthUri]);

  const run = async (action: () => Promise<void>) => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await action();
    } catch (error) {
      setErrorMessage(messageFromError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCredentials = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(async () => {
      const response = await hcApi.login(matricule.trim().toUpperCase(), password);
      setAuthResponse(response);
      setStep(response.prochaineEtape === 'CHOISIR_MOT_DE_PASSE' ? 'change-password' : 'choose-2fa');
    });
  };

  const handlePasswordChange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMessage('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    void run(async () => {
      const loginResponse = authResponse;
      const response = await hcApi.changePassword(matricule.trim().toUpperCase(), password, newPassword);
      setAuthResponse({
        ...response,
        methodesDisponibles: loginResponse?.methodesDisponibles,
        totpDisponible: loginResponse?.totpDisponible,
        totpActif: loginResponse?.totpActif,
        smsActif: loginResponse?.smsActif,
      });
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStep('choose-2fa');
    });
  };

  const handleChoose2fa = () => {
    if (!authResponse?.totpDisponible) {
      setErrorMessage('Aucun second facteur utilisable n’est configuré pour ce compte.');
      return;
    }

    void run(async () => {
      const response = await hcApi.choose2fa(matricule.trim().toUpperCase(), 'QR_CODE');
      setAuthResponse(response);
      setOtpCode('');
      setStep('verify-2fa');
    });
  };

  const handleVerify2fa = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(async () => {
      const result = await hcApi.verify2fa(matricule.trim().toUpperCase(), otpCode);
      if (!result.succes) throw new ApiError(result.message || 'Code de vérification invalide.', 401);

      const session = await hcApi.currentSession();
      if (session.agent.profil === 'ADMIN_HC' && session.consoleToken) {
        onAuthenticated(session);
        return;
      }

      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl);
        return;
      }

      setAuthResponse(result);
      setErrorMessage('Connexion validée. Ouvrez l’application cliente pour démarrer son parcours OpenID Connect.');
      setStep('credentials');
    });
  };

  const hasTotp = authResponse?.totpDisponible === true && !authResponse.smsActif;
  const stepIndex = ['credentials', 'change-password', 'choose-2fa', 'verify-2fa'].indexOf(step);
  const progress = `${Math.max(1, stepIndex + 1) * 25}%`;

  return (
    <main className="min-h-[calc(100vh-67px)] bg-[#F6F9F7] px-4 py-10 md:py-14">
      <div className="mx-auto w-full max-w-[1040px]">
        <div className="grid overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white shadow-[0_24px_60px_rgba(17,36,25,0.06)] lg:grid-cols-[0.95fr_1.05fr]">
          <aside className="flex flex-col justify-between gap-8 border-b border-[#DCE5DF] bg-[#FDF8F3] p-7 md:p-9 lg:border-b-0 lg:border-r">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EBD9C8] bg-white p-1">
                  <img src={LOGO_URL} alt="Logo DGTCP" className="h-full w-full object-contain" />
                </span>
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#B85A0E]">DGTCP · Côte d’Ivoire</span>
                  <span className="block text-sm font-bold text-[#112419]">Habilitation Centralisée</span>
                </div>
              </div>
              <ReactiveImageFrame
                src={IDENTITY_IMAGE}
                alt="Authentification sécurisée OpenID Connect"
                loading="eager"
                className="aspect-16/9 w-full rounded-xl border border-[#DCE5DF]"
                overlay={<div className="absolute inset-x-3 bottom-3 rounded-lg bg-white/80 px-3 py-2 text-[11px] font-semibold text-[#112419]">Authentification en plusieurs étapes · Session sécurisée par le serveur</div>}
              />
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[#3B5244]">
                  <span>Progression</span>
                  <span className="font-mono text-[#B85A0E]">{stepIndex + 1} / 4</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#EBD9C8]">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#168045] to-[#D97828] transition-all duration-500" style={{ width: progress }} />
                </div>
              </div>
            </div>
            <p className="flex items-center gap-2.5 border-t border-[#EBD9C8] pt-4 text-xs text-[#465E50]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#168045]" />
              Les secrets d’authentification restent traités par le backend HC.
            </p>
          </aside>

          <section className="flex flex-col">
            <div className="flex items-center justify-between border-b border-[#DCE5DF] bg-[#F6F9F7] px-7 py-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#3B5244]">Guichet d’authentification HC</span>
              <button type="button" onClick={onCancel} className="text-xs font-semibold text-[#586E61] hover:text-[#168045]">Retour au portail</button>
            </div>

            <div className="flex flex-1 flex-col justify-center p-7 md:p-9">
              {step === 'credentials' && (
                <form onSubmit={handleCredentials} className="space-y-5">
                  <div>
                    <h1 className="text-2xl font-bold text-[#112419] md:text-3xl">Bienvenue</h1>
                    <p className="mt-1 text-sm text-[#465E50]">Connectez-vous avec les identifiants gérés par HC.</p>
                  </div>
                  <label className="block text-xs font-semibold text-[#3B5244]">
                    Matricule
                    <input required autoComplete="username" value={matricule} onChange={(event) => setMatricule(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-4 py-2.5 font-mono text-sm uppercase text-[#112419] focus:border-[#168045] focus:bg-white focus:outline-none" />
                  </label>
                  <label className="block text-xs font-semibold text-[#3B5244]">
                    Mot de passe
                    <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-4 py-2.5 text-sm text-[#112419] focus:border-[#168045] focus:bg-white focus:outline-none" />
                  </label>
                  <Feedback message={errorMessage} />
                  <button disabled={isSubmitting} type="submit" className="btn-tactile w-full rounded-full bg-[#168045] px-5 py-3 text-sm font-semibold text-white hover:bg-[#106335] disabled:cursor-wait disabled:opacity-60">
                    <Lock className="h-4 w-4" />
                    {isSubmitting ? 'Vérification…' : 'Continuer'}
                  </button>
                </form>
              )}

              {step === 'change-password' && (
                <form onSubmit={handlePasswordChange} className="space-y-5">
                  <div>
                    <p className="mb-1 text-xs font-semibold text-[#B85A0E]">Première connexion</p>
                    <h1 className="text-2xl font-bold text-[#112419] md:text-3xl">Choisissez un mot de passe personnel</h1>
                    <p className="mt-2 text-sm leading-relaxed text-[#465E50]">Le backend vérifiera les règles du mot de passe et enregistrera le changement.</p>
                  </div>
                  <label className="block text-xs font-semibold text-[#3B5244]">
                    Nouveau mot de passe
                    <input required minLength={10} type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-4 py-2.5 text-sm text-[#112419] focus:border-[#168045] focus:bg-white focus:outline-none" />
                  </label>
                  <label className="block text-xs font-semibold text-[#3B5244]">
                    Confirmation
                    <input required minLength={10} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-4 py-2.5 text-sm text-[#112419] focus:border-[#168045] focus:bg-white focus:outline-none" />
                  </label>
                  <Feedback message={errorMessage} />
                  <button disabled={isSubmitting} type="submit" className="btn-tactile w-full rounded-full bg-[#168045] px-5 py-3 text-sm font-semibold text-white hover:bg-[#106335] disabled:opacity-60">
                    <KeyRound className="h-4 w-4" />
                    {isSubmitting ? 'Enregistrement…' : 'Enregistrer et continuer'}
                  </button>
                </form>
              )}

              {step === 'choose-2fa' && (
                <div className="space-y-5">
                  <div>
                    <p className="mb-1 text-xs font-semibold text-[#B85A0E]">Deuxième facteur</p>
                    <h1 className="text-2xl font-bold text-[#112419] md:text-3xl">Vérifiez votre identité</h1>
                    <p className="mt-2 text-sm leading-relaxed text-[#465E50]">Utilisez l’application d’authentification liée à votre compte ou configurez-la maintenant.</p>
                  </div>
                  {hasTotp ? (
                    <>
                      <div className="rounded-xl border border-[#B7DFC7] bg-[#EAF6EF] p-4 text-sm text-[#3B5244]">
                        Le code à usage unique est vérifié par le backend. Le canal SMS n’est pas proposé tant qu’un fournisseur réel n’est pas configuré.
                      </div>
                      <button disabled={isSubmitting} type="button" onClick={handleChoose2fa} className="btn-tactile w-full rounded-full bg-[#168045] px-5 py-3 text-sm font-semibold text-white hover:bg-[#106335] disabled:opacity-60">
                        <ShieldCheck className="h-4 w-4" />
                        {isSubmitting ? 'Préparation…' : 'Continuer avec TOTP'}
                      </button>
                    </>
                  ) : (
                    <div className="rounded-xl border border-[#EBD9C8] bg-[#FDF8F3] p-4 text-sm text-[#8D460E]">
                      {authResponse?.smsActif
                        ? 'Ce compte est associé au canal SMS, mais aucun fournisseur réel n’est configuré. Contactez l’administrateur HC avant de poursuivre.'
                        : 'Aucun canal de second facteur opérationnel n’est disponible. Contactez l’administrateur HC.'}
                    </div>
                  )}
                  <Feedback message={errorMessage} />
                </div>
              )}

              {step === 'verify-2fa' && (
                <form onSubmit={handleVerify2fa} className="space-y-5">
                  <div>
                    <p className="mb-1 text-xs font-semibold text-[#B85A0E]">Vérification TOTP</p>
                    <h1 className="text-2xl font-bold text-[#112419] md:text-3xl">{authResponse?.otpAuthUri ? 'Enrôlez votre application' : 'Saisissez votre code'}</h1>
                    <p className="mt-2 text-sm leading-relaxed text-[#465E50]">{authResponse?.message}</p>
                  </div>
                  {authResponse?.otpAuthUri && (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-[#DCE5DF] bg-[#F6F9F7] p-4">
                      {qrDataUrl ? <img src={qrDataUrl} alt="QR code d’enrôlement TOTP" width={220} height={220} /> : <p className="text-xs text-[#586E61]">Génération du QR code…</p>}
                      <p className="break-all text-center text-[11px] text-[#586E61]">Scannez ce QR code dans une application TOTP. Ne partagez pas le secret d’enrôlement.</p>
                    </div>
                  )}
                  <label className="block text-xs font-semibold text-[#3B5244]">
                    Code à 6 chiffres
                    <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otpCode} onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, ''))} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-4 py-3 text-center font-mono text-xl tracking-[0.4em] text-[#112419] focus:border-[#168045] focus:bg-white focus:outline-none" />
                  </label>
                  <Feedback message={errorMessage} />
                  <button disabled={isSubmitting || otpCode.length !== 6} type="submit" className="btn-tactile group w-full rounded-full bg-[#168045] px-5 py-3 text-sm font-semibold text-white hover:bg-[#106335] disabled:cursor-not-allowed disabled:opacity-60">
                    {isSubmitting ? 'Vérification…' : 'Valider la connexion'}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function Feedback({ message }: { message: string | null }) {
  return message ? (
    <div role="alert" className="rounded-lg border border-[#D97828]/50 bg-[#FDF8F3] px-4 py-3 text-sm font-medium text-[#A84E0A]">
      {message}
    </div>
  ) : null;
}
