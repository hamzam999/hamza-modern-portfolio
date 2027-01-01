#!/usr/bin/env node
/**
 * Two-proportion z-test for the A/B test.
 *
 *   node scripts/significance.mjs <usersA> <convertedA> <usersB> <convertedB>
 *   node scripts/significance.mjs 1000 52 1000 71
 *
 * Prints rates, the pooled z statistic, the two-sided p-value, the 95 % confidence interval of (rateB - rateA)
 * (unpooled standard error) and a verdict. Use users who could convert (visitors), and "converted" as users with at least one
 * contact event (email_click, email_copy, cta_hire_me or cta_start_project).
 */
import { pathToFileURL } from 'node:url';

/** Standard normal CDF (Abramowitz-Stegun 7.1.26 through erf, max error about 1.5e-7). */
export function normalCdf(x) {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-z * z);
  return x >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

export function twoProportion(nA, xA, nB, xB) {
  for (const [n, v] of [['usersA', nA], ['convertedA', xA], ['usersB', nB], ['convertedB', xB]]) {
    if (!Number.isFinite(v) || v < 0 || (n.startsWith('users') && v === 0)) throw new Error(`${n} must be a non-negative number (users above 0)`);
  }
  if (xA > nA || xB > nB) throw new Error('converted cannot exceed users');
  const pA = xA / nA;
  const pB = xB / nB;
  const pooled = (xA + xB) / (nA + nB);
  const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
  const z = sePooled === 0 ? 0 : (pB - pA) / sePooled;
  const p = sePooled === 0 ? 1 : 2 * (1 - normalCdf(Math.abs(z)));
  const se = Math.sqrt((pA * (1 - pA)) / nA + (pB * (1 - pB)) / nB);
  const diff = pB - pA;
  return { pA, pB, diff, relative: pA === 0 ? null : diff / pA, z, p, ci: [diff - 1.96 * se, diff + 1.96 * se] };
}

const pct = (v, d = 2) => `${(v * 100).toFixed(d)}%`;

export function report(nA, xA, nB, xB) {
  const r = twoProportion(nA, xA, nB, xB);
  const verdict = r.p < 0.05 ? (r.diff > 0 ? 'B is better (p < 0.05)' : 'A is better (p < 0.05)') : 'No significant difference yet (p >= 0.05): keep collecting data';
  return [
    `A: ${xA} / ${nA} = ${pct(r.pA)}`,
    `B: ${xB} / ${nB} = ${pct(r.pB)}`,
    `Difference (B - A): ${pct(r.diff)}${r.relative === null ? '' : ` (${(r.relative * 100).toFixed(1)}% relative)`}`,
    `z = ${r.z.toFixed(3)}`,
    `p-value (two-sided) = ${r.p < 0.0001 ? '< 0.0001' : r.p.toFixed(4)}`,
    `95% CI of difference: ${pct(r.ci[0])} to ${pct(r.ci[1])}`,
    `Verdict: ${verdict}`,
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2).map(Number);
  if (args.length !== 4 || args.some((n) => Number.isNaN(n))) {
    console.error('Usage: node scripts/significance.mjs <usersA> <convertedA> <usersB> <convertedB>');
    process.exit(2);
  }
  try {
    console.log(report(...args));
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
}
