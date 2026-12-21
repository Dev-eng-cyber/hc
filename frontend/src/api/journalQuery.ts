export function journalQuery(filters: {
  matricule?: string;
  auteur?: string;
  action?: string;
  du?: string;
  au?: string;
  page?: number;
  taille?: number;
}): URLSearchParams {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') query.set(key, String(value));
  });
  return query;
}
