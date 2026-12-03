import { useRef } from 'react';
import { DeviceFrame } from '@/components/device/DeviceFrame';
import { ScreenMedia } from '@/components/device/ScreenMedia';
import { useLiveFrames } from '@/components/device/useLiveFrames';
import { PROJECT_COUNT } from '@/content/cards';
import { WORK_CARDS } from '@/content/site';
import { useCards, useCategoryGroups, useEarlier } from '@/i18n/localize';
import { LocaleLink as Link, useT } from '@/i18n/react';
import { fmt } from '@/i18n/locales';
import { Rich } from './Rich';

/** Selected work: a sticky stack of browser-frame mockups (the full-page captures), then chips to the rest. */
export function Work() {
  const t = useT();
  const WORK = t.work;
  const dv = t.device;
  const CARDS = useCards();
  const CATEGORY_GROUPS = useCategoryGroups();
  const EARLIER_WORK = useEarlier();
  const stack = useRef<HTMLDivElement>(null);
  useLiveFrames(stack, { exclusive: true });
  return (
    <section className="sec s3" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <p className="kick" data-reveal="up">{WORK.kicker}</p>
        <h2 id="work-title" data-lines><Rich text={WORK.title} /></h2>
        <div className="stack" ref={stack}>
          {WORK_CARDS.map((s, i) => {
            const c = { ...s, ...WORK.cards[i]! };
            const card = CARDS.find((x) => x.slug === c.slug);
            const frameUrl = card?.frameUrl ?? null;
            const openUrl = card?.liveUrl ?? null;
            return (
            <article key={c.slug} className="card" aria-labelledby={`work-${c.slug}`}>
              <div className="card__dev">
                {frameUrl ? (
                  <DeviceFrame kind="desktop" liveUrl={frameUrl} openUrl={openUrl} tabTitle={c.title} title={fmt(dv.liveTitle, { title: c.title })} className="dev--lg">
                    <picture>
                      <source type="image/avif" srcSet={`/projects/${c.slug}/hero-640.avif 640w, /projects/${c.slug}/hero-1280.avif 1280w`} sizes="(min-width: 901px) 640px, 100vw" />
                      <img className="dev__poster" src={`/projects/${c.slug}/hero-1280.webp`} srcSet={`/projects/${c.slug}/hero-640.webp 640w, /projects/${c.slug}/hero-1280.webp 1280w`} sizes="(min-width: 901px) 640px, 100vw" alt={fmt(dv.posterAlt, { title: c.title })} width={1280} height={800} loading="lazy" decoding="async" />
                    </picture>
                  </DeviceFrame>
                ) : (
                  <DeviceFrame kind="desktop" openUrl={openUrl} tabTitle={c.title} title={c.title} note={openUrl ? dv.blockedCapture : undefined} className="dev--lg">
                    <div className="vp">
                      <picture>
                        <source type="image/avif" srcSet={`/projects/${c.slug}/frame-desktop.avif`} />
                        <img src={`/projects/${c.slug}/full-desktop.webp`} alt={c.alt} width={c.w} height={c.h} loading="lazy" decoding="async" />
                      </picture>
                    </div>
                  </DeviceFrame>
                )}
                {/* Phones: every card shows the phone mockup, embeddable or not (live site, else the phone capture). */}
                <DeviceFrame kind="phone" liveUrl={frameUrl} openUrl={openUrl} title={fmt(dv.livePhoneTitle, { title: c.title })} note={frameUrl ? undefined : openUrl ? dv.blockedCapture : card?.captureNote} className="dev--sm">
                  <ScreenMedia slug={c.slug} kind="phone" alt={fmt(dv.phoneAlt, { title: c.title })} note={card?.captureNote} />
                </DeviceFrame>
              </div>
              <div className="pr">
                <p className="n">
                  {c.big}
                  <small>{c.unit}</small>
                </p>
                <h3 id={`work-${c.slug}`}>
                  <Link className="case-link" to={`/projects/${c.slug}`}>{c.title}</Link>
                </h3>
                <p data-words>{c.text}</p>
                <ul className="tg">
                  {c.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <span className="case-cta" aria-hidden="true">{WORK.caseLabel}</span>
              </div>
            </article>
            );
          })}
        </div>
        <h3 className="more-h">{WORK.moreLabel}</h3>
        <ul className="cats">
          {CATEGORY_GROUPS.map((g) => (
            <li key={g.category} className="cat" data-tone={g.tone}>
              <div className="cat__h">
                <h4 className="cat__t">{g.label}</h4>
                <span className="cat__n">{fmt(g.cards.length === 1 ? WORK.projectOne : WORK.projectMany, { n: g.cards.length })}</span>
              </div>
              <ul className="cat__l">
                {g.cards.map((c) => (
                  <li key={c.slug}>
                    <Link to={`/projects/${c.slug}`}>{c.cardTitle}</Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="all-row">
          <Link className="chipbar__all" to="/projects">{fmt(WORK.seeAll, { n: PROJECT_COUNT })}</Link>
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
