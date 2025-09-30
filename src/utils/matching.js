export function computeScore(profileA, profileB){
  const a = (profileA.skills||[]).map(s=>s.toLowerCase());
  const b = (profileB.skills||[]).map(s=>s.toLowerCase());
  if(a.length === 0 || b.length === 0) return 0;
  const common = a.filter(x=>b.includes(x));
  const score = (2 * common.length) / (a.length + b.length);
  return score;
}
