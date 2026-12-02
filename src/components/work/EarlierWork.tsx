/** Earlier work: plain lines, no links, no pages (03-content "Earlier work"). */
const EARLIER: readonly { name: string; year: string; text: string }[] = [
  { name: 'Louis Cardin', year: '2026', text: 'Shopify store for a UAE perfume brand launching in India.' },
  { name: 'Sedef Anatolia', year: '2026', text: 'Shopify store for an inspired-perfume brand from India.' },
  { name: 'Slurvo', year: '2025', text: 'Next.js B2B site for a pet treat manufacturer and exporter.' },
  { name: 'WanHam Leathers', year: '2025', text: 'Export website for leather belts, pet accessories and equestrian goods.' },
  { name: 'Bizthon Cursor', year: '2025', text: 'VS Code extension in React for AI coding help across 10+ models, built at ITH Technologies.' },
];

export function EarlierWork() {
  return (
    <section className="earlier grid grid--cap" aria-labelledby="earlier-h">
      <h2 id="earlier-h" className="t-m earlier__h c1">Earlier work</h2>
      <ul className="earlier__list c5">
        {EARLIER.map((w) => (
          <li key={w.name} className="t-s">
            <strong>{w.name}</strong>, <span className="num">{w.year}</span>. {w.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
