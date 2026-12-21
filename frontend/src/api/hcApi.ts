import { journalQuery } from './journalQuery';

export interface AgentDto {
  matricule: string;
  nom: string;
  prenom: string;
  telephone: string;
  structure: string;
  statut: string;
  profil: string;
  premierConnexion: boolean;
  methode2fa: string | null;
}

export interface ReshAgentDto {
  matricule: string;
  nom: string;
  prenom: string;
  telephone: string;
  structure: string;
  actif: boolean;
}

export interface ApplicationDto {
  id: number;
  clientId: string;
  code: string;
  nom: string;
  referent: string;
  statut: string;
  postLogoutRedirectUri: string | null;
  redirectUris: string[];
  scopes: string[];
}

export interface ApplicationSecretDto {
  application: ApplicationDto;
  clientSecret: string;
  avertissement: string;
}

export interface GroupDto {
  id: number;
  code: string;
  libelle: string;
  fonctionnalites: string[];
}

export interface FeatureDto {
  id: number;
  code: string;
  libelle: string;
}

export interface HabilitationDto {
  id: number;
  matricule: string;
  applicationCode: string;
  structure: string;
  groupe: string;
  dateAttribution: string;
  attribuePar: string;
}

export interface JournalDto {
  id: number;
  dateHeure: string;
  action: string;
  matriculeAgent: string | null;
  auteurMatricule: string | null;
  adresseIp: string | null;
  details: string | null;
}

export interface JournalPageDto {
  contenu: JournalDto[];
  page: number;
  taille: number;
  totalElements: number;
  totalPages: number;
}

export interface AuthResponse {
  succes: boolean;
  message: string;
  matricule: string;
  prochaineEtape: string | null;
  methodesDisponibles?: string[];
  totpDisponible?: boolean;
  totpActif?: boolean | null;
  smsActif?: boolean;
  otpAuthUri?: string | null;
  telephoneMasque?: string | null;
  profil?: string | null;
  admin?: boolean;
  accessToken?: string | null;
  expiresIn?: number | null;
  redirectUrl?: string | null;
}

export interface AuthenticatedSessionDto {
  agent: AgentDto;
  consoleToken: string | null;
  expiresIn: number | null;
}

interface RequestOptions extends RequestInit {
  token?: string | null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getCookie(name: string): string | null {
  const prefix = `${name}=`;
  const entry = document.cookie.split('; ').find((cookie) => cookie.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

async function ensureCsrfToken(): Promise<string> {
  const existing = getCookie('XSRF-TOKEN');
  if (existing) return existing;

  const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  if (!response.ok) {
    throw new ApiError('Impossible de préparer la protection CSRF.', response.status);
  }

  const token = getCookie('XSRF-TOKEN');
  if (!token) {
    throw new ApiError('Le serveur n’a pas fourni de jeton CSRF.', response.status);
  }
  return token;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, headers: requestHeaders, ...init } = options;
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(requestHeaders);
  headers.set('Accept', 'application/json');

  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers.set('X-XSRF-TOKEN', await ensureCsrfToken());
  }

  const response = await fetch(path, {
    ...init,
    method,
    headers,
    credentials: 'same-origin',
  });
  const contentType = response.headers.get('content-type') ?? '';
  const payload = response.status === 204
    ? undefined
    : contentType.includes('application/json')
      ? await response.json()
      : await response.text();

  if (!response.ok) {
    const body = payload as { message?: string } | string | undefined;
    const message = typeof body === 'string'
      ? body
      : body?.message ?? `La requête a échoué (${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

function jsonBody(value: unknown): Pick<RequestInit, 'body'> {
  return { body: JSON.stringify(value) };
}

export const hcApi = {
  login: (matricule: string, motDePasse: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      ...jsonBody({ matricule, motDePasse }),
    }),

  changePassword: (matricule: string, motDePasseActuel: string, nouveauMotDePasse: string) =>
    request<AuthResponse>('/api/auth/change-password', {
      method: 'POST',
      ...jsonBody({ matricule, motDePasseActuel, nouveauMotDePasse }),
    }),

  choose2fa: (matricule: string, methode: 'SMS' | 'QR_CODE') =>
    request<AuthResponse>('/api/auth/2fa/choose', {
      method: 'POST',
      ...jsonBody({ matricule, methode }),
    }),

  verify2fa: (matricule: string, code: string) =>
    request<AuthResponse>('/api/auth/2fa/verify', {
      method: 'POST',
      ...jsonBody({ matricule, code }),
    }),

  currentSession: () => request<AuthenticatedSessionDto>('/api/auth/session'),

  logout: () => request<void>('/logout', { method: 'POST' }),

  listAgents: (token: string) =>
    request<AgentDto[]>('/admin/agents', { token }),

  searchResh: (token: string, matricule: string, telephone: string) => {
    const query = new URLSearchParams({ matricule, telephone });
    return request<ReshAgentDto>(`/admin/agents/resh?${query}`, { token });
  },

  createAgent: (token: string, matricule: string, telephone: string) =>
    request<{ agent: AgentDto; motDePasseProvisoire: string; avertissement: string }>(
      '/admin/agents',
      {
        method: 'POST',
        token,
        ...jsonBody({ matricule, telephone }),
      }
    ),

  agentAction: (token: string, matricule: string, action: 'suspendre' | 'reactiver' | 'deverrouiller') =>
    request<AgentDto>(`/admin/agents/${encodeURIComponent(matricule)}/${action}`, {
      method: 'POST',
      token,
    }),

  resetAgentPassword: (token: string, matricule: string) =>
    request<{ agent: AgentDto; motDePasseProvisoire: string; avertissement: string }>(
      `/admin/agents/${encodeURIComponent(matricule)}/mot-de-passe`,
      { method: 'POST', token }
    ),

  listApplications: (token: string) =>
    request<ApplicationDto[]>('/admin/applications', { token }),

  createApplication: (
    token: string,
    body: {
      code: string;
      nom: string;
      referent: string;
      postLogoutRedirectUri: string;
      redirectUris: string[];
      scopes: string[];
    }
  ) =>
    request<ApplicationSecretDto>('/admin/applications', {
      method: 'POST',
      token,
      ...jsonBody(body),
    }),

  updateApplication: (
    token: string,
    id: number,
    body: {
      nom: string;
      referent: string;
      postLogoutRedirectUri: string;
      redirectUris: string[];
      scopes: string[];
    }
  ) =>
    request<ApplicationDto>(`/admin/applications/${id}`, {
      method: 'PUT',
      token,
      ...jsonBody(body),
    }),

  applicationAction: (token: string, id: number, action: 'suspendre' | 'reactiver') =>
    request<ApplicationDto>(`/admin/applications/${id}/${action}`, {
      method: 'POST',
      token,
    }),

  rotateApplicationSecret: (token: string, id: number) =>
    request<ApplicationSecretDto>(`/admin/applications/${id}/secret`, {
      method: 'POST',
      token,
    }),

  listGroups: (token: string, appId: number) =>
    request<GroupDto[]>(`/admin/applications/${appId}/groupes`, { token }),

  createGroup: (
    token: string,
    appId: number,
    body: { code: string; libelle: string; fonctionnalites: string[] }
  ) =>
    request<GroupDto>(`/admin/applications/${appId}/groupes`, {
      method: 'POST',
      token,
      ...jsonBody(body),
    }),

  listFeatures: (token: string, appId: number) =>
    request<FeatureDto[]>(`/admin/applications/${appId}/fonctionnalites`, { token }),

  createFeature: (token: string, appId: number, body: { code: string; libelle: string }) =>
    request<FeatureDto>(`/admin/applications/${appId}/fonctionnalites`, {
      method: 'POST',
      token,
      ...jsonBody(body),
    }),

  listHabilitations: (token: string, matricule: string) => {
    const query = new URLSearchParams({ matricule });
    return request<HabilitationDto[]>(`/admin/habilitations?${query}`, { token });
  },

  assignHabilitations: (
    token: string,
    body: { matricule: string; applicationCode: string; structure: string; groupes: string[] }
  ) =>
    request<HabilitationDto[]>('/admin/habilitations', {
      method: 'POST',
      token,
      ...jsonBody(body),
    }),

  revokeHabilitation: (token: string, id: number) =>
    request<void>(`/admin/habilitations/${id}`, { method: 'DELETE', token }),

  journal: (
    token: string,
    filters: {
      matricule?: string;
      auteur?: string;
      action?: string;
      du?: string;
      au?: string;
      page?: number;
      taille?: number;
    }
  ) => {
    const query = journalQuery(filters);
    return request<JournalPageDto>(`/admin/journal?${query}`, { token });
  },

  journalActions: (token: string) =>
    request<string[]>('/admin/journal/actions', { token }),
};
