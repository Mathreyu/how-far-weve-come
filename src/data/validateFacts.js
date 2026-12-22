const REQUIRED = ['id', 'chapter', 'role', 'claim', 'value', 'year', 'region', 'catch', 'checkedBy', 'sources', 'checked'];

export function validateFacts(facts) {
  const problems = [];
  const seen = new Set();
  for (const fact of facts) {
    for (const key of REQUIRED) {
      const v = fact[key];
      if (!v || (Array.isArray(v) && v.length === 0)) problems.push(`${fact.id}: missing ${key}`);
    }
    if ((fact.sources ?? []).some((s) => !s.url?.startsWith('https://'))) problems.push(`${fact.id}: source must be https`);
    if (seen.has(fact.id)) problems.push(`${fact.id}: duplicate id`);
    seen.add(fact.id);
  }
  return problems;
}
