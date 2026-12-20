import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  FileText,
  KeyRound,
  Layers,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AgentDto,
  ApiError,
  ApplicationDto,
  AuthenticatedSessionDto,
  FeatureDto,
  GroupDto,
  HabilitationDto,
  JournalPageDto,
  ReshAgentDto,
  hcApi,
} from '../api/hcApi';
import { AdminSection } from '../types/hc';

interface AdminConsoleProps {
  session: AuthenticatedSessionDto;
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  onSessionExpired: () => void;
}

const SECTIONS = [
  { id: AdminSection.DASHBOARD, label: 'Vue d’ensemble', icon: LayoutDashboard },
  { id: AdminSection.APPLICATIONS, label: 'Applications OIDC', icon: Layers },
  { id: AdminSection.COMPTES, label: 'Comptes agents', icon: Users },
  { id: AdminSection.HABILITATIONS, label: 'Habilitations', icon: KeyRound },
  { id: AdminSection.JOURNAL, label: 'Journal d’audit', icon: FileText },
];

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Une erreur inattendue est survenue.';
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    ACTIF: 'Actif',
    SUSPENDU: 'Suspendu',
    VERROUILLE: 'Verrouillé',
    INACTIF: 'Inactif',
  };
  return labels[status] ?? status;
}

export function AdminConsole({
  session,
  activeSection,
  onSelectSection,
  onSessionExpired,
}: AdminConsoleProps) {
  const token = session.consoleToken;
  const [agents, setAgents] = useState<AgentDto[]>([]);
  const [applications, setApplications] = useState<ApplicationDto[]>([]);
  const [journal, setJournal] = useState<JournalPageDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      const [nextAgents, nextApplications, nextJournal] = await Promise.all([
        hcApi.listAgents(token),
        hcApi.listApplications(token),
        hcApi.journal(token, { page: 0, taille: 10 }),
      ]);
      setAgents(nextAgents);
      setApplications(nextApplications);
      setJournal(nextJournal);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        onSessionExpired();
        return;
      }
      setError(errorText(requestError));
    } finally {
      setLoading(false);
    }
  }, [onSessionExpired, token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = useCallback(async <T,>(
    operation: () => Promise<T>,
    successMessage?: string,
    afterSuccess?: (value: T) => void
  ) => {
    setError(null);
    setNotice(null);
    try {
      const value = await operation();
      afterSuccess?.(value);
      if (successMessage) setNotice(successMessage);
      await refresh();
      return value;
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        onSessionExpired();
      } else {
        setError(errorText(requestError));
      }
      return undefined;
    }
  }, [onSessionExpired, refresh]);

  const counts = useMemo(() => ({
    activeAgents: agents.filter((agent) => agent.statut === 'ACTIF').length,
    activeApplications: applications.filter((app) => app.statut === 'ACTIF').length,
  }), [agents, applications]);

  return (
    <main className="min-h-[calc(100vh-67px)] bg-[#F6F9F7] text-[#112419]">
      <div className="mx-auto grid min-h-[calc(100vh-67px)] max-w-[1440px] grid-cols-1 lg:grid-cols-[272px_1fr]">
        <aside className="border-b border-[#DCE5DF] bg-white lg:sticky lg:top-[67px] lg:h-[calc(100vh-67px)] lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col justify-between">
            <div className="p-4 lg:p-5">
              <div className="mb-5 hidden px-2 pt-1 lg:block">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B85A0E]">Espace Administration</p>
                <p className="mt-0.5 text-xs text-[#586E61]">Gouvernance des accès & OIDC</p>
              </div>
              <nav aria-label="Menu d’administration" className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                {SECTIONS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={activeSection === id ? 'page' : undefined}
                    onClick={() => onSelectSection(id)}
                    className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${activeSection === id ? 'bg-[#EAF6EF] font-semibold text-[#106335]' : 'font-medium text-[#465E50] hover:bg-[#F6F9F7]'}`}
                  >
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${activeSection === id ? 'bg-[#168045] text-white' : 'bg-[#F6F9F7] text-[#586E61]'}`}><Icon className="h-[18px] w-[18px]" /></span>
                    <span className="whitespace-nowrap">{label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <div className="hidden border-t border-[#DCE5DF] bg-[#FCFDFC] p-5 lg:block">
              <p className="text-xs font-bold text-[#112419]">{session.agent.prenom} {session.agent.nom}</p>
              <p className="mt-1 font-mono text-[11px] text-[#586E61]">{session.agent.matricule} · {session.agent.structure}</p>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#168045]"><ShieldCheck className="h-3.5 w-3.5" /> Session authentifiée par HC</p>
            </div>
          </div>
        </aside>

        <section className="min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="mb-6 flex items-start justify-between gap-4 border-b border-[#DCE5DF] pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B85A0E]">Administration · DGTCP</p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#112419] sm:text-3xl">
                {activeSection === AdminSection.DASHBOARD ? `Bonjour ${session.agent.prenom} ${session.agent.nom}` : SECTIONS.find((item) => item.id === activeSection)?.label}
              </h1>
              <p className="mt-1 text-sm text-[#465E50]">Données lues et modifiées via les API sécurisées du backend HC.</p>
            </div>
            <button type="button" onClick={() => void refresh()} aria-label="Actualiser les données" className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#DCE5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#465E50] hover:border-[#168045] hover:text-[#168045]">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
          </div>

          {notice && <div role="status" className="mb-5 rounded-xl border border-[#B7DFC7] bg-[#EAF6EF] px-4 py-3 text-sm text-[#24543A]">{notice}</div>}
          {error && <div role="alert" className="mb-5 rounded-xl border border-[#D97828]/50 bg-[#FDF8F3] px-4 py-3 text-sm text-[#8D460E]">{error}</div>}
          {loading && !agents.length && !applications.length ? (
            <div className="rounded-2xl border border-[#DCE5DF] bg-white p-8 text-center text-sm text-[#586E61]">Chargement des données HC…</div>
          ) : (
            <>
              {activeSection === AdminSection.DASHBOARD && (
                <Dashboard agents={agents} applications={applications} journal={journal} counts={counts} onSelectSection={onSelectSection} />
              )}
              {activeSection === AdminSection.COMPTES && token && (
                <Accounts agents={agents} token={token} currentMatricule={session.agent.matricule} run={run} />
              )}
              {activeSection === AdminSection.APPLICATIONS && token && (
                <Applications applications={applications} token={token} run={run} />
              )}
              {activeSection === AdminSection.HABILITATIONS && token && (
                <Habilitations agents={agents} applications={applications} token={token} run={run} />
              )}
              {activeSection === AdminSection.JOURNAL && token && (
                <Journal token={token} initialPage={journal} />
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

interface DashboardProps {
  agents: AgentDto[];
  applications: ApplicationDto[];
  journal: JournalPageDto | null;
  counts: { activeAgents: number; activeApplications: number };
  onSelectSection: (section: AdminSection) => void;
}

function Dashboard({ agents, applications, journal, counts, onSelectSection }: DashboardProps) {
  const cards = [
    { title: 'Comptes agents', value: agents.length, active: counts.activeAgents, section: AdminSection.COMPTES, icon: Users },
    { title: 'Applications OIDC', value: applications.length, active: counts.activeApplications, section: AdminSection.APPLICATIONS, icon: Layers },
    { title: 'Événements journalisés', value: journal?.totalElements ?? 0, active: null, section: AdminSection.JOURNAL, icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ title, value, active, section, icon: Icon }) => (
          <button key={title} type="button" onClick={() => onSelectSection(section)} className="admin-card rounded-2xl border border-[#DCE5DF] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[#168045]/60">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-[#586E61]">{title}</span>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#112419]">{value}</p>
                {active !== null && <p className="mt-2 text-[11px] text-[#586E61]">{active} actif(s)</p>}
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF6EF] text-[#168045]"><Icon className="h-[18px] w-[18px]" /></span>
            </div>
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCE5DF] px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-[#112419]">Activité récente</h2>
            <p className="mt-1 text-xs text-[#586E61]">Événements directement issus du journal HC.</p>
          </div>
          <button type="button" onClick={() => onSelectSection(AdminSection.JOURNAL)} className="text-xs font-semibold text-[#168045] hover:underline">Ouvrir le journal</button>
        </div>
        <JournalRows rows={journal?.contenu.slice(0, 5) ?? []} />
      </section>
    </div>
  );
}

interface RunAction {
  <T>(operation: () => Promise<T>, successMessage?: string, afterSuccess?: (value: T) => void): Promise<T | undefined>;
}

function Accounts({
  agents,
  token,
  currentMatricule,
  run,
}: {
  agents: AgentDto[];
  token: string;
  currentMatricule: string;
  run: RunAction;
}) {
  const [query, setQuery] = useState('');
  const [matricule, setMatricule] = useState('');
  const [telephone, setTelephone] = useState('');
  const [reshAgent, setReshAgent] = useState<ReshAgentDto | null>(null);
  const [oneTimePassword, setOneTimePassword] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<AgentDto | null>(null);
  const [searching, setSearching] = useState(false);
  const visibleAgents = agents.filter((agent) => `${agent.matricule} ${agent.nom} ${agent.prenom} ${agent.structure}`.toLowerCase().includes(query.toLowerCase()));

  const lookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearching(true);
    setOneTimePassword(null);
    try {
      setReshAgent(await hcApi.searchResh(token, matricule.trim().toUpperCase(), telephone.trim()));
    } catch (error) {
      setReshAgent(null);
      await run(() => Promise.reject(error));
    } finally {
      setSearching(false);
    }
  };

  const create = async () => {
    if (!reshAgent) return;
    setOneTimePassword(null);
    await run(
      () => hcApi.createAgent(token, reshAgent.matricule, telephone.trim()),
      'Le compte agent a été créé.',
      (result) => setOneTimePassword(result.motDePasseProvisoire)
    );
    setReshAgent(null);
  };

  const resetPassword = async (agent: AgentDto) => {
    setOneTimePassword(null);
    setSelectedAgent(agent);
    await run(
      () => hcApi.resetAgentPassword(token, agent.matricule),
      `Mot de passe provisoire renouvelé pour ${agent.matricule}.`,
      (result) => setOneTimePassword(result.motDePasseProvisoire)
    );
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#DCE5DF] bg-white p-5">
        <h2 className="text-sm font-bold text-[#112419]">Créer un compte depuis le RESH</h2>
        <form onSubmit={lookup} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input required value={matricule} onChange={(event) => setMatricule(event.target.value)} placeholder="Matricule RESH" aria-label="Matricule RESH" className="rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-sm font-mono uppercase focus:border-[#168045] focus:outline-none" />
          <input required value={telephone} onChange={(event) => setTelephone(event.target.value)} placeholder="Téléphone enregistré dans le RESH" aria-label="Téléphone RESH" className="rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-sm focus:border-[#168045] focus:outline-none" />
          <button disabled={searching} type="submit" className="btn-tactile rounded-full bg-[#168045] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{searching ? 'Recherche…' : 'Vérifier RESH'}</button>
        </form>
        {reshAgent && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B7DFC7] bg-[#EAF6EF] p-4 text-sm">
            <span><strong>{reshAgent.prenom} {reshAgent.nom}</strong> · {reshAgent.matricule} · {reshAgent.structure}</span>
            <button type="button" onClick={() => void create()} className="rounded-full bg-[#168045] px-4 py-2 text-xs font-semibold text-white">Créer le compte</button>
          </div>
        )}
        {oneTimePassword && (
          <div className="mt-4 rounded-xl border border-[#EBD9C8] bg-[#FDF8F3] p-4">
            <p className="text-xs font-bold text-[#8D460E]">Mot de passe provisoire — à communiquer une seule fois</p>
            <code className="mt-2 block break-all font-mono text-sm text-[#112419]">{oneTimePassword}</code>
            <button type="button" onClick={() => setOneTimePassword(null)} className="mt-2 text-xs font-semibold text-[#B85A0E] hover:underline">Masquer</button>
          </div>
        )}
        {selectedAgent && oneTimePassword && <p className="mt-1 text-[11px] text-[#586E61]">Compte concerné : {selectedAgent.matricule}</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#DCE5DF] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-sm font-bold text-[#112419]">Comptes agents</h2><p className="mt-1 text-xs text-[#586E61]">{agents.length} compte(s) retourné(s) par HC</p></div>
          <label className="relative block sm:w-64"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#73887B]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un agent" className="w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] py-2 pl-9 pr-3 text-xs focus:border-[#168045] focus:outline-none" /></label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="bg-[#F6F9F7] text-[#586E61]"><tr><th className="px-4 py-3 font-semibold">Agent</th><th className="px-4 py-3 font-semibold">Structure</th><th className="px-4 py-3 font-semibold">Statut</th><th className="px-4 py-3 font-semibold">2FA</th><th className="px-4 py-3 font-semibold">Actions</th></tr></thead>
            <tbody className="divide-y divide-[#EEF3EF]">
              {visibleAgents.map((agent) => (
                <tr key={agent.matricule}>
                  <td className="px-4 py-3"><strong>{agent.prenom} {agent.nom}</strong><span className="mt-1 block font-mono text-[11px] text-[#73887B]">{agent.matricule}</span></td>
                  <td className="px-4 py-3">{agent.structure || '—'}</td>
                  <td className="px-4 py-3">{statusLabel(agent.statut)}</td>
                  <td className="px-4 py-3">{agent.methode2fa || 'Non configuré'}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {agent.statut === 'SUSPENDU'
                        ? <button type="button" onClick={() => void run(() => hcApi.agentAction(token, agent.matricule, 'reactiver'), 'Compte réactivé.')} className="font-semibold text-[#168045] hover:underline">Réactiver</button>
                        : <button type="button" disabled={agent.matricule === currentMatricule} onClick={() => void run(() => hcApi.agentAction(token, agent.matricule, 'suspendre'), 'Compte suspendu.')} className="font-semibold text-[#B85A0E] hover:underline disabled:opacity-40">Suspendre</button>}
                      {agent.statut === 'VERROUILLE' && <button type="button" onClick={() => void run(() => hcApi.agentAction(token, agent.matricule, 'deverrouiller'), 'Compte déverrouillé.')} className="font-semibold text-[#168045] hover:underline">Déverrouiller</button>}
                      <button type="button" disabled={agent.matricule === currentMatricule} onClick={() => void resetPassword(agent)} className="font-semibold text-[#465E50] hover:underline disabled:opacity-40">Réinitialiser le mot de passe</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!visibleAgents.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-[#73887B]">Aucun compte correspondant.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Applications({ applications, token, run }: { applications: ApplicationDto[]; token: string; run: RunAction }) {
  const [editing, setEditing] = useState<ApplicationDto | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ code: '', nom: '', referent: '', redirectUris: '', postLogoutRedirectUri: '', scopes: 'openid profile' });
  const [oneTimeSecret, setOneTimeSecret] = useState<string | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);
  const [groups, setGroups] = useState<GroupDto[]>([]);
  const [features, setFeatures] = useState<FeatureDto[]>([]);
  const [newFeature, setNewFeature] = useState({ code: '', libelle: '' });
  const [newGroup, setNewGroup] = useState({ code: '', libelle: '', fonctionnalites: '' });
  const [referentialError, setReferentialError] = useState<string | null>(null);
  const selectedApp = applications.find((app) => app.id === selectedAppId) ?? null;

  useEffect(() => {
    if (!selectedAppId) {
      setGroups([]);
      setFeatures([]);
      return;
    }
    let active = true;
    setReferentialError(null);
    Promise.all([hcApi.listGroups(token, selectedAppId), hcApi.listFeatures(token, selectedAppId)])
      .then(([nextGroups, nextFeatures]) => {
        if (active) {
          setGroups(nextGroups);
          setFeatures(nextFeatures);
        }
      })
      .catch((error: unknown) => {
        if (active) setGroups([]);
        if (active) setFeatures([]);
        if (active && !(error instanceof ApiError && error.status === 401)) {
          setReferentialError(errorText(error));
        }
      });
    return () => { active = false; };
  }, [selectedAppId, token]);

  const beginCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm({ code: '', nom: '', referent: '', redirectUris: '', postLogoutRedirectUri: '', scopes: 'openid profile' });
    setOneTimeSecret(null);
  };

  const beginEdit = (app: ApplicationDto) => {
    setCreating(false);
    setEditing(app);
    setSelectedAppId(app.id);
    setForm({
      code: app.code,
      nom: app.nom,
      referent: app.referent,
      redirectUris: app.redirectUris.join('\n'),
      postLogoutRedirectUri: app.postLogoutRedirectUri ?? '',
      scopes: app.scopes.join(' '),
    });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = {
      nom: form.nom.trim(),
      referent: form.referent.trim(),
      postLogoutRedirectUri: form.postLogoutRedirectUri.trim(),
      redirectUris: form.redirectUris.split(/\r?\n/).map((uri) => uri.trim()).filter(Boolean),
      scopes: form.scopes.split(/\s+/).map((scope) => scope.trim()).filter(Boolean),
    };
    if (creating) {
      const result = await run(
        () => hcApi.createApplication(token, { ...body, code: form.code.trim().toUpperCase() }),
        'Application enregistrée.'
      );
      if (result) {
        setOneTimeSecret(result.clientSecret);
        setSelectedAppId(result.application.id);
      }
    } else if (editing) {
      await run(() => hcApi.updateApplication(token, editing.id, body), 'Application mise à jour.');
      setEditing(null);
    }
  };

  const createFeature = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedAppId) return;
    const result = await run(
      () => hcApi.createFeature(token, selectedAppId, newFeature),
      'Fonctionnalité créée.',
      (value) => setFeatures((current) => [...current, value])
    );
    if (result) setNewFeature({ code: '', libelle: '' });
  };

  const createGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedAppId) return;
    const result = await run(
      () => hcApi.createGroup(token, selectedAppId, {
        code: newGroup.code.trim().toUpperCase(),
        libelle: newGroup.libelle.trim(),
        fonctionnalites: newGroup.fonctionnalites.split(/\s*,\s*/).filter(Boolean),
      }),
      'Groupe créé.',
      (value) => setGroups((current) => [...current, value])
    );
    if (result) setNewGroup({ code: '', libelle: '', fonctionnalites: '' });
  };

  return (
    <div className="space-y-5">
      {oneTimeSecret && <div className="rounded-xl border border-[#EBD9C8] bg-[#FDF8F3] p-4"><p className="text-xs font-bold text-[#8D460E]">Secret client affiché une seule fois — copiez-le maintenant.</p><code className="mt-2 block break-all font-mono text-sm">{oneTimeSecret}</code><button type="button" onClick={() => setOneTimeSecret(null)} className="mt-2 text-xs font-semibold text-[#B85A0E] hover:underline">Masquer le secret</button></div>}

      {(creating || editing) && (
        <form onSubmit={(event) => void save(event)} className="space-y-4 rounded-2xl border border-[#DCE5DF] bg-white p-5">
          <div className="flex items-center justify-between"><h2 className="text-sm font-bold">{creating ? 'Nouvelle application cliente' : `Modifier ${editing?.code}`}</h2><button type="button" onClick={() => { setCreating(false); setEditing(null); }} className="text-xs text-[#586E61] hover:underline">Annuler</button></div>
          {creating && <label className="block text-xs font-semibold">Code application<input required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-sm uppercase" /></label>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold">Nom<input required value={form.nom} onChange={(event) => setForm({ ...form, nom: event.target.value })} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-sm" /></label>
            <label className="block text-xs font-semibold">Référent technique<input required value={form.referent} onChange={(event) => setForm({ ...form, referent: event.target.value })} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-sm" /></label>
          </div>
          <label className="block text-xs font-semibold">URI de redirection (une par ligne)<textarea required rows={3} value={form.redirectUris} onChange={(event) => setForm({ ...form, redirectUris: event.target.value })} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 font-mono text-xs" /></label>
          <label className="block text-xs font-semibold">URI après déconnexion<input value={form.postLogoutRedirectUri} onChange={(event) => setForm({ ...form, postLogoutRedirectUri: event.target.value })} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 font-mono text-xs" /></label>
          <label className="block text-xs font-semibold">Scopes séparés par des espaces<input required value={form.scopes} onChange={(event) => setForm({ ...form, scopes: event.target.value })} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 font-mono text-xs" /></label>
          <button type="submit" className="btn-tactile rounded-full bg-[#168045] px-5 py-2.5 text-xs font-semibold text-white">Enregistrer</button>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE5DF] p-4"><div><h2 className="text-sm font-bold">Applications clientes</h2><p className="mt-1 text-xs text-[#586E61]">{applications.length} application(s) configurée(s)</p></div><button type="button" onClick={beginCreate} className="btn-tactile rounded-full bg-[#168045] px-4 py-2.5 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" />Créer une application</button></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs">
          <thead className="bg-[#F6F9F7] text-[#586E61]"><tr><th className="px-4 py-3">Application</th><th className="px-4 py-3">Client ID</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3">Scopes</th><th className="px-4 py-3">Actions</th></tr></thead>
          <tbody className="divide-y divide-[#EEF3EF]">{applications.map((app) => <tr key={app.id}><td className="px-4 py-3"><strong>{app.nom}</strong><span className="mt-1 block font-mono text-[11px] text-[#73887B]">{app.code}</span></td><td className="px-4 py-3 font-mono">{app.clientId}</td><td className="px-4 py-3">{statusLabel(app.statut)}</td><td className="px-4 py-3">{app.scopes.join(', ')}</td><td className="px-4 py-3"><div className="flex flex-wrap gap-2"><button type="button" onClick={() => beginEdit(app)} className="font-semibold text-[#168045] hover:underline">Modifier</button><button type="button" onClick={() => { setSelectedAppId(app.id); void run(() => hcApi.rotateApplicationSecret(token, app.id), 'Secret régénéré — il ne sera plus affiché.', (result) => setOneTimeSecret(result.clientSecret)); }} className="font-semibold text-[#465E50] hover:underline">Nouveau secret</button><button type="button" onClick={() => void run(() => hcApi.applicationAction(token, app.id, app.statut === 'ACTIF' ? 'suspendre' : 'reactiver'), app.statut === 'ACTIF' ? 'Application suspendue.' : 'Application réactivée.')} className="font-semibold text-[#B85A0E] hover:underline">{app.statut === 'ACTIF' ? 'Suspendre' : 'Réactiver'}</button></div></td></tr>)}
          {!applications.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-[#73887B]">Aucune application n’a été retournée par HC.</td></tr>}</tbody>
        </table></div>
      </section>

      <section className="rounded-2xl border border-[#DCE5DF] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-bold">Groupes & fonctionnalités</h2><p className="mt-1 text-xs text-[#586E61]">Référentiels associés à une application.</p></div><select aria-label="Application pour référentiel" value={selectedAppId ?? ''} onChange={(event) => setSelectedAppId(event.target.value ? Number(event.target.value) : null)} className="rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2 text-xs"><option value="">Sélectionner une application</option>{applications.map((app) => <option key={app.id} value={app.id}>{app.nom}</option>)}</select></div>
        {selectedApp && (
          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            {referentialError && <p role="alert" className="rounded-lg bg-[#FDF8F3] p-3 text-xs text-[#8D460E] lg:col-span-2">{referentialError}</p>}
            <div>
              <h3 className="mb-3 text-xs font-bold text-[#465E50]">Créer une fonctionnalité</h3>
              <form onSubmit={(event) => void createFeature(event)} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input required placeholder="Code" value={newFeature.code} onChange={(event) => setNewFeature({ ...newFeature, code: event.target.value })} className="min-w-0 rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2 text-xs uppercase" />
                <input required placeholder="Libellé" value={newFeature.libelle} onChange={(event) => setNewFeature({ ...newFeature, libelle: event.target.value })} className="min-w-0 rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2 text-xs" />
                <button type="submit" className="rounded-lg bg-[#168045] px-3 py-2 text-xs font-semibold text-white">Ajouter</button>
              </form>
              <ul className="mt-3 space-y-1 text-xs text-[#586E61]">{features.map((feature) => <li key={feature.id}><code>{feature.code}</code> · {feature.libelle}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-3 text-xs font-bold text-[#465E50]">Créer un groupe</h3>
              <form onSubmit={(event) => void createGroup(event)} className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2"><input required placeholder="Code" value={newGroup.code} onChange={(event) => setNewGroup({ ...newGroup, code: event.target.value })} className="rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2 text-xs uppercase" /><input required placeholder="Libellé" value={newGroup.libelle} onChange={(event) => setNewGroup({ ...newGroup, libelle: event.target.value })} className="rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2 text-xs" /></div>
                <input required placeholder="Codes fonctionnalités séparés par des virgules" value={newGroup.fonctionnalites} onChange={(event) => setNewGroup({ ...newGroup, fonctionnalites: event.target.value })} className="w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2 text-xs" />
                <button type="submit" className="rounded-lg bg-[#168045] px-3 py-2 text-xs font-semibold text-white">Créer le groupe</button>
              </form>
              <ul className="mt-3 space-y-1 text-xs text-[#586E61]">{groups.map((group) => <li key={group.id}><code>{group.code}</code> · {group.libelle} — {group.fonctionnalites.join(', ')}</li>)}</ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Habilitations({ agents, applications, token, run }: { agents: AgentDto[]; applications: ApplicationDto[]; token: string; run: RunAction }) {
  const [matricule, setMatricule] = useState(agents[0]?.matricule ?? '');
  const [applicationCode, setApplicationCode] = useState(applications[0]?.code ?? '');
  const [structure, setStructure] = useState('');
  const [groups, setGroups] = useState<GroupDto[]>([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [records, setRecords] = useState<HabilitationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [referentialError, setReferentialError] = useState<string | null>(null);
  const app = applications.find((item) => item.code === applicationCode);

  const refresh = useCallback(async () => {
    if (!matricule) {
      setRecords([]);
      return;
    }
    setLoading(true);
    try {
      setRecords(await hcApi.listHabilitations(token, matricule));
    } catch (error) {
      await run(() => Promise.reject(error));
    } finally {
      setLoading(false);
    }
  }, [matricule, run, token]);

  useEffect(() => {
    if (agents.length && !agents.some((agent) => agent.matricule === matricule)) {
      setMatricule(agents[0].matricule);
    }
  }, [agents, matricule]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!app) {
      setGroups([]);
      return;
    }
    let active = true;
    setReferentialError(null);
    hcApi.listGroups(token, app.id)
      .then((items) => {
        if (active) {
          setGroups(items);
          setSelectedGroup(items[0]?.code ?? '');
        }
      })
      .catch((error: unknown) => {
        if (active) setGroups([]);
        if (active && !(error instanceof ApiError && error.status === 401)) {
          setReferentialError(errorText(error));
        }
      });
    return () => { active = false; };
  }, [app, token]);

  const assign = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!app || !selectedGroup) return;
    await run(
      () => hcApi.assignHabilitations(token, { matricule, applicationCode, structure: structure.trim(), groupes: [selectedGroup] }),
      'Habilitation attribuée.',
      (created) => setRecords((current) => [...current, ...created])
    );
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#DCE5DF] bg-white p-5">
        <h2 className="text-sm font-bold">Attribuer une habilitation</h2>
        {referentialError && <p role="alert" className="mt-3 rounded-lg bg-[#FDF8F3] p-3 text-xs text-[#8D460E]">{referentialError}</p>}
        <form onSubmit={(event) => void assign(event)} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-semibold">Agent<select required value={matricule} onChange={(event) => setMatricule(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-xs"><option value="">Sélectionner</option>{agents.map((agent) => <option key={agent.matricule} value={agent.matricule}>{agent.matricule} · {agent.prenom} {agent.nom}</option>)}</select></label>
          <label className="text-xs font-semibold">Application<select required value={applicationCode} onChange={(event) => setApplicationCode(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-xs"><option value="">Sélectionner</option>{applications.map((item) => <option key={item.id} value={item.code}>{item.nom}</option>)}</select></label>
          <label className="text-xs font-semibold">Structure<input required value={structure} onChange={(event) => setStructure(event.target.value)} placeholder="Code de structure" className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-xs uppercase" /></label>
          <label className="text-xs font-semibold">Groupe<select required value={selectedGroup} onChange={(event) => setSelectedGroup(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-3 py-2.5 text-xs"><option value="">Sélectionner</option>{groups.map((group) => <option key={group.id} value={group.code}>{group.code} · {group.libelle}</option>)}</select></label>
          <button disabled={!agents.length || !applications.length || !selectedGroup} type="submit" className="btn-tactile rounded-full bg-[#168045] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50 sm:col-span-2 xl:col-span-4">Attribuer le groupe</button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCE5DF] p-4"><div><h2 className="text-sm font-bold">Habilitations de l’agent</h2><p className="mt-1 text-xs text-[#586E61]">{matricule || 'Aucun agent sélectionné'}</p></div><button type="button" onClick={() => void refresh()} className="text-xs font-semibold text-[#168045] hover:underline">{loading ? 'Chargement…' : 'Actualiser'}</button></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-[#F6F9F7] text-[#586E61]"><tr><th className="px-4 py-3">Application</th><th className="px-4 py-3">Structure</th><th className="px-4 py-3">Groupe</th><th className="px-4 py-3">Attribué le</th><th className="px-4 py-3">Action</th></tr></thead><tbody className="divide-y divide-[#EEF3EF]">{records.map((record) => <tr key={record.id}><td className="px-4 py-3">{record.applicationCode}</td><td className="px-4 py-3">{record.structure}</td><td className="px-4 py-3">{record.groupe}</td><td className="px-4 py-3">{record.dateAttribution}</td><td className="px-4 py-3"><button type="button" onClick={() => void run(() => hcApi.revokeHabilitation(token, record.id), 'Habilitation retirée.', () => setRecords((current) => current.filter((item) => item.id !== record.id)))} className="inline-flex items-center gap-1.5 font-semibold text-[#B85A0E] hover:underline"><Trash2 className="h-3.5 w-3.5" />Retirer</button></td></tr>)}{!records.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-[#73887B]">{loading ? 'Chargement…' : 'Aucune habilitation active pour cet agent.'}</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}

function Journal({ token, initialPage }: { token: string; initialPage: JournalPageDto | null }) {
  const [page, setPage] = useState<JournalPageDto | null>(initialPage);
  const [actions, setActions] = useState<string[]>([]);
  const [filters, setFilters] = useState({ matricule: '', auteur: '', action: '', du: '', au: '' });
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    hcApi.journalActions(token)
      .then((items) => { if (active) setActions(items); })
      .catch((requestError: unknown) => { if (active) setError(errorText(requestError)); });
    return () => { active = false; };
  }, [token]);

  const search = async (event?: FormEvent<HTMLFormElement>, requestedPage = 0) => {
    event?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await hcApi.journal(token, { ...filters, page: requestedPage, taille: 20 });
      setPage(result);
      setPageIndex(requestedPage);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={(event) => void search(event)} className="grid gap-3 rounded-2xl border border-[#DCE5DF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-6">
        <label className="text-[11px] font-semibold">Du<input type="date" value={filters.du} onChange={(event) => setFilters({ ...filters, du: event.target.value })} className="mt-1 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-2.5 py-2 text-xs" /></label>
        <label className="text-[11px] font-semibold">Au<input type="date" value={filters.au} onChange={(event) => setFilters({ ...filters, au: event.target.value })} className="mt-1 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-2.5 py-2 text-xs" /></label>
        <label className="text-[11px] font-semibold">Matricule<input value={filters.matricule} onChange={(event) => setFilters({ ...filters, matricule: event.target.value })} className="mt-1 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-2.5 py-2 font-mono text-xs uppercase" /></label>
        <label className="text-[11px] font-semibold">Auteur<input value={filters.auteur} onChange={(event) => setFilters({ ...filters, auteur: event.target.value })} className="mt-1 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-2.5 py-2 font-mono text-xs uppercase" /></label>
        <label className="text-[11px] font-semibold">Action<select value={filters.action} onChange={(event) => setFilters({ ...filters, action: event.target.value })} className="mt-1 w-full rounded-lg border border-[#DCE5DF] bg-[#F6F9F7] px-2.5 py-2 text-xs"><option value="">Toutes</option>{actions.map((action) => <option key={action} value={action}>{action}</option>)}</select></label>
        <button type="submit" className="btn-tactile self-end rounded-full bg-[#168045] px-4 py-2.5 text-xs font-semibold text-white">{loading ? 'Recherche…' : 'Filtrer'}</button>
      </form>
      {error && <div role="alert" className="rounded-xl border border-[#D97828]/50 bg-[#FDF8F3] px-4 py-3 text-sm text-[#8D460E]">{error}</div>}
      <section className="overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white">
        <div className="border-b border-[#DCE5DF] p-4"><h2 className="text-sm font-bold">Événements du journal</h2><p className="mt-1 text-xs text-[#586E61]">{page?.totalElements ?? 0} événement(s)</p></div>
        <JournalRows rows={page?.contenu ?? []} />
        <div className="flex items-center justify-between border-t border-[#DCE5DF] px-4 py-3 text-xs"><span>Page {page ? pageIndex + 1 : 0} / {page?.totalPages ?? 0}</span><div className="flex gap-2"><button type="button" disabled={!pageIndex || loading} onClick={() => void search(undefined, pageIndex - 1)} className="rounded-lg border border-[#DCE5DF] px-3 py-1.5 disabled:opacity-40">Précédent</button><button type="button" disabled={!page || pageIndex + 1 >= page.totalPages || loading} onClick={() => void search(undefined, pageIndex + 1)} className="rounded-lg border border-[#DCE5DF] px-3 py-1.5 disabled:opacity-40">Suivant</button></div></div>
      </section>
    </div>
  );
}

function JournalRows({ rows }: { rows: JournalPageDto['contenu'] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-xs">
        <thead className="bg-[#F6F9F7] text-[#586E61]"><tr><th className="px-4 py-3">Date / heure</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Matricule</th><th className="px-4 py-3">Auteur</th><th className="px-4 py-3">Détails</th></tr></thead>
        <tbody className="divide-y divide-[#EEF3EF]">{rows.map((entry) => <tr key={entry.id}><td className="whitespace-nowrap px-4 py-3">{new Date(entry.dateHeure).toLocaleString('fr-FR', { timeZone: 'UTC' })} UTC</td><td className="px-4 py-3 font-semibold">{entry.action}</td><td className="px-4 py-3 font-mono">{entry.matriculeAgent || '—'}</td><td className="px-4 py-3 font-mono">{entry.auteurMatricule || '—'}</td><td className="max-w-[360px] px-4 py-3 text-[#586E61]">{entry.details || '—'}</td></tr>)}{!rows.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-[#73887B]">Aucun événement pour ces critères.</td></tr>}</tbody>
      </table>
    </div>
  );
}
