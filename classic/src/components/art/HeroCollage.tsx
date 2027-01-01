import { PROJECTS } from '@/content/projects';
import { withBase } from '@/i18n/locales';

const PRINTS = [
  { slug: 'gesim', cls: 'c', note: 'eSIM storefront, blockchain' },
  { slug: 'lammles', cls: 'a', note: 'Checkout, Shopify Functions' },
  { slug: 'nighat-ahmad-official', cls: 'b', note: 'Shopify Storefront' },
] as const;

/**
 * Hero collage: project screenshots as taped prints, a ticket stub, a film reel and stickers. Purely decorative
 * (aria-hidden, empty alts). Idle motion is CSS transforms only and is off under reduced motion.
 */
export function HeroCollage() {
  return (
    <div className="collage" aria-hidden="true">
      {PRINTS.map((p, i) => {
        const project = PROJECTS.find((x) => x.slug === p.slug);
        return (
          <figure key={p.slug} className={`print print--${p.cls}`}>
            <img
              src={withBase(`/projects/${p.slug}/print-360.webp`)}
              srcSet={`${withBase(`/projects/${p.slug}/print-360.webp`)} 360w, ${withBase(`/projects/${p.slug}/print-720.webp`)} 720w`}
              sizes="(min-width: 1024px) 270px, 42vw"
              width={360}
              height={270}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
            />
            <figcaption>
              <b>{project?.cardTitle ?? p.slug}</b> {p.note}
            </figcaption>
            <i className="strip" />
          </figure>
        );
      })}
 
      <img className="film-reel" src={withBase('/art/reel.svg')} width={240} height={240} alt="" loading="lazy" decoding="async" />
      <span className="sticker sticker--a">6+ yrs</span>
      <span className="sticker sticker--b">144 FPS</span>
      <span className="sticker sticker--c">Javascript</span>
    </div>
  );
}
