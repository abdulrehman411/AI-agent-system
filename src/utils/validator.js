export function validateQuery(query) {
  if (!query || typeof query !== 'string' || !query.trim()) throw new Error('Invalid query');
  if (query.length > 2000) throw new Error('Query too long');
  return query.trim();
}

export function sanitizeChartInput(input) {
  if (!input) return {};
  return {
    title: input.title?.toString().slice(0, 100),
    labels: Array.isArray(input.labels) ? input.labels.slice(0, 20).map(String) : undefined,
    data: Array.isArray(input.data) ? input.data.slice(0, 20).map(d => Number(d) || 0) : undefined
  };
}
