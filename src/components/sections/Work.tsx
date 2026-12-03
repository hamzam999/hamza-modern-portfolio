import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { DeviceFrame } from '@/components/device/DeviceFrame';
import { useLiveFrames } from '@/components/device/useLiveFrames';
import { CARDS, PROJECT_COUNT } from '@/content/cards';
import { EARLIER_WORK } from '@/content/projects';
import { CATEGORY_LABEL, type ProjectCategory } from '@/types/content';
import { WORK } from '@/content/site';
import { Rich } from './Rich';

const CATEGORIES = Object.keys(CATEGORY_LABEL) as ProjectCategory[];

/** Selected work: a sticky stack of browser-frame mockups (the full-page captures), then chips to the rest. */
export function Work() {
  const stack = useRef<HTMLDivElement>(null);
  useLiveFrames(stack, { exclusive: true });
  return (
    <section className="sec s3" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{WORK.kicker}</p>
        <h2 id="work-title" data-lines><Rich text={WORK.title} /></h2>
        <div className="stack" ref={stack}>
          {WORK.cards.map((c) => {
            const card = CARDS.find((x) => x.slug === c.slug);
            const frameUrl = card?.frameUrl ?? null;
            const openUrl = card?.liveUrl ?? null;
            return (
            <article key={c.slug} className="card" aria-labelledby={`work-${c.slug}`}>
              <div className="card__dev">
                {frameUrl ? (
                  <>
                    <DeviceFrame kind="desktop" liveUrl={frameUrl} openUrl={openUrl} title={`${c.title}, live site preview`} className="dev--lg">
                      <picture>
                        <source type="image/avif" srcSet={`/projects/${c.slug}/hero-640.avif 640w, /projects/${c.slug}/hero-1280.avif 1280w`} sizes="(min-width: 901px) 640px, 100vw" />
                        <img className="dev__poster" src={`/projects/${c.slug}/hero-1280.webp`} srcSet={`/projects/${c.slug}/hero-640.webp 640w, /projects/${c.slug}/hero-1280.webp 1280w`} sizes="(min-width: 901px) 640px, 100vw" alt={`${c.title} website, first screen`} width={1280} height={800} loading="lazy" decoding="async" />
                      </picture>
                    </DeviceFrame>
                    <DeviceFrame kind="phone" liveUrl={frameUrl} title={`${c.title}, live site preview, phone layout`} className="dev--sm">
                      <img className="dev__shot" src={`/projects/${c.slug}/full-mobile.webp`} alt={`${c.title} website, phone layout`} width={585} height={1350} loading="lazy" decoding="async" />
                    </DeviceFrame>
                  </>
                ) : (
                  <DeviceFrame kind="desktop" openUrl={openUrl} title={c.title} note={openUrl ? 'This site blocks embedding, so this is a capture.' : undefined}>
                    <div className="vp">
                      <picture>
                        <source type="image/avif" srcSet={`/projects/${c.slug}/frame-desktop.avif`} />
                        <img src={`/projects/${c.slug}/full-desktop.webp`} alt={c.alt} width={c.w} height={c.h} loading="lazy" decoding="async" />
                      </picture>
                    </div>
                  </DeviceFrame>
                )}
              </div>
              <div className="pr">
                <p className="n">
                  {c.big}
                  <small>{c.unit}</small>
                </p>
                <h3 id={`work-${c.slug}`}>{c.title}</h3>
                <p data-words>{c.text}</p>
                <ul className="tg">
                  {c.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <Link className="case-link" to={`/projects/${c.slug}`}>
                  {WORK.caseLabel}
                  <span className="sr-only">: {c.title}</span>
                </Link>
              </div>
            </article>
            );
          })}
        </div>
        <h3 className="more-h">{WORK.moreLabel}</h3>
        <div className="grp">
          {CATEGORIES.map((cat) => {
            const items = CARDS.filter((c) => c.category === cat);
            if (!items.length) return null;
            return (
              <div key={cat} className="grp__c">
                <h4>{CATEGORY_LABEL[cat]}</h4>
                <ul className="chipbar">
                  {items.map((c) => (
                    <li key={c.slug}>
                      <Link to={`/projects/${c.slug}`}>{c.cardTitle}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="all-row">
          <Link className="chipbar__all" to={WORK.all.href}>{WORK.all.label(PROJECT_COUNT)}</Link>
        </p>
        <h3 className="more-h">{WORK.earlierLabel}</h3>
        <ul className="ew">
          {EARLIER_WORK.map((w) => (
            <li key={w.name}>
              <p className="ew__t">
                <b>{w.name}</b>
                <span>{w.year}, {w.context}</span>
              </p>
              <p>{w.description}</p>
              <ul className="tg">
                {w.stack.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
