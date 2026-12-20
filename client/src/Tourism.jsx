import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from './router.jsx';

// width and height are the real picture sizes. Captions come from your file names, so please check them.
export const PHOTOS = {
  painting: { src: '/img/painting-dancers.jpg', w: 1000, h: 713, alt: 'Painting of four Tiv women dancing in black-and-white striped cloth in front of thatched huts', caption: 'Dancers in a\u2019nger cloth (painting)' },
  mountains: { src: '/img/ushongu-mountains.jpg', w: 640, h: 480, alt: 'Rocky hills rising beside a road under a colourful evening sky, captioned Ushongu Mountains, Benue State', caption: 'Ushongu Mountains, Benue State', credit: 'Photo credit on the picture: PocketDrones' },
  market: { src: '/img/ihugh-market.jpg', w: 701, h: 438, alt: 'A busy open-air market with large sacks of produce and many people', caption: 'Market day at Ihugh' },
  entrance: { src: '/img/palace-entrance.jpg', w: 699, h: 439, alt: 'The black-and-white entrance of the Tor Tiv Palace with a lion statue and a sign reading Tor Tiv Palace', caption: 'The entrance of the Tor Tiv Palace' },
  grounds: { src: '/img/palace-grounds.jpg', w: 679, h: 452, alt: 'A lion statue on a stepped stone base in front of the palace buildings', caption: 'Palace grounds with the lion statue' },
  aerial: { src: '/img/palace-aerial.jpg', w: 640, h: 480, alt: 'View from above of houses and green lawns in the palace area', caption: 'The palace area from above' },
  court: { src: '/img/court-visitors.jpg', w: 640, h: 360, alt: 'The Tor Tiv seated on a golden throne, receiving visitors in a hall with striped steps', caption: 'The Tor Tiv\u2019s court receiving visitors' },
  tor: { src: '/img/tor-portrait.jpg', w: 655, h: 468, alt: 'The Tor Tiv in black-and-white striped a\u2019nger cloth and beads, seated on a golden throne', caption: 'The Tor Tiv, the paramount ruler of the Tiv' },
};
const P = PHOTOS;

/* ---------- Hero slideshow ---------- */
const SLIDES = [P.painting, P.mountains, P.market, P.entrance];

export function HeroSlides() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (paused || reduce) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 5500);
    return () => clearInterval(t);
  }, [paused, reduce]);
  return (
    <figure className="slides" aria-roledescription="carousel" aria-label="Pictures of Tiv culture and land">
      {SLIDES.map((s, n) => (
        <img key={s.src} src={s.src} width={s.w} height={s.h} alt={s.alt} className={n === i ? 'on' : ''}
          aria-hidden={n === i ? undefined : 'true'} loading={n === 0 ? 'eager' : 'lazy'} fetchpriority={n === 0 ? 'high' : undefined} />
      ))}
      <figcaption>{SLIDES[i].caption}</figcaption>
      <div className="slide-controls">
        {SLIDES.map((s, n) => (
          <button key={s.src} className={n === i ? 'dot on' : 'dot'} onClick={() => setI(n)} aria-label={`Show picture ${n + 1}: ${s.caption}`} aria-current={n === i} />
        ))}
        <button className="pause" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>{paused ? 'Play' : 'Pause'}</button>
      </div>
    </figure>
  );
}

export function QuickLinks() {
  const items = [['Community', '#community'], ['Get the app', '#app'], ['Discover', '#discover'], ['Gallery', '#gallery'], ['Map', '#map'], ['Phrasebook', '#phrasebook'], ['Plan a visit', '#plan']];
  return (
    <nav className="quick" aria-label="Jump to a section">
      {items.map(([t, h]) => <a key={h} href={h}>{t}</a>)}
    </nav>
  );
}

/* ---------- Things to discover ---------- */
const EXPERIENCES = [
  { img: P.entrance, tag: 'Heritage', title: 'The Tor Tiv Palace', text: 'See the black-and-white gates, the lion statues and the seat of the Tiv paramount ruler.', to: '#gallery', label: 'See the photos' },
  { img: P.mountains, tag: 'Landscape', title: 'Ushongu Mountains', text: 'Rocky hills beside the road in Benue State, loved by photographers at sunrise and sunset.', to: '#map', label: 'Find Benue on the map' },
  { img: P.market, tag: 'Food and markets', title: 'Market days', text: 'Sacks of produce, bargaining and conversation. Tiv farmers grow yam, cassava, beans, maize and more.', to: '#plan', label: 'Tips for visitors' },
  { img: P.painting, tag: 'Dance and dress', title: 'A\u2019nger cloth and dance', text: 'The black-and-white striped cloth is the best-known Tiv dress, seen at weddings, courts and dances.', to: '#history', label: 'Read the history' },
  { img: P.court, tag: 'Leadership', title: 'The court of the Tor Tiv', text: 'Learn how the Tiv, who once had no kings, came to have a paramount ruler.', to: '#history', label: 'Read the history' },
  { img: P.aerial, tag: 'Language', title: 'Learn a few words first', text: 'Greet people in Tiv. Try the phrasebook, the dictionary and the AI helper before you go.', to: '/chat', label: 'Open the dictionary', page: true },
];

export function Discover() {
  return (
    <section id="discover" className="wrap">
      <p className="eyebrow">Discover</p>
      <h2>Places, people and traditions</h2>
      <p className="lead narrow-text">A first look at Tiv land and culture. Tap a card to explore.</p>
      <div className="cards3">
        {EXPERIENCES.map((e) => (
          <article className="place" key={e.title}>
            <img src={e.img.src} width={e.img.w} height={e.img.h} alt={e.img.alt} loading="lazy" />
            <div className="place-body">
              <span className="tag">{e.tag}</span>
              <h3>{e.title}</h3>
              <p>{e.text}</p>
              {e.page ? <Link to={e.to} className="more">{e.label} &rarr;</Link> : <a href={e.to} className="more">{e.label} &rarr;</a>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------- Gallery with a lightbox ---------- */
const GALLERY = [P.court, P.mountains, P.entrance, P.market, P.painting, P.grounds, P.tor, P.aerial];

export function Gallery() {
  const [open, setOpen] = useState(null);
  const closeBtn = useRef(null);
  const opener = useRef(null);
  const go = useCallback((d) => setOpen((n) => (n === null ? n : (n + d + GALLERY.length) % GALLERY.length)), []);
  const close = useCallback(() => { setOpen(null); opener.current?.focus(); }, []);

  useEffect(() => {
    if (open === null) return undefined;
    closeBtn.current?.focus();
    const key = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [open, close, go]);

  const cur = open === null ? null : GALLERY[open];
  return (
    <section id="gallery" className="wrap">
      <p className="eyebrow">Gallery</p>
      <h2>Tiv land in pictures</h2>
      <ul className="gallery">
        {GALLERY.map((g, n) => (
          <li key={g.src}>
            <button onClick={(e) => { opener.current = e.currentTarget; setOpen(n); }} aria-label={`Open picture: ${g.caption}`}>
              <img src={g.src} width={g.w} height={g.h} alt={g.alt} loading="lazy" />
              <span>{g.caption}</span>
            </button>
          </li>
        ))}
      </ul>
      {cur && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={cur.caption} onClick={close}>
          <div className="lb-inner" onClick={(e) => e.stopPropagation()}>
            <img src={cur.src} width={cur.w} height={cur.h} alt={cur.alt} style={{ maxWidth: `min(100%, ${cur.w}px)` }} />
            <p className="lb-cap">{cur.caption}{cur.credit ? ` \u00b7 ${cur.credit}` : ''} <span>({open + 1} of {GALLERY.length})</span></p>
            <div className="lb-bar">
              <button className="btn small" onClick={() => go(-1)}>&larr; Previous</button>
              <button className="btn small" ref={closeBtn} onClick={close}>Close</button>
              <button className="btn small" onClick={() => go(1)}>Next &rarr;</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- Map ---------- */
export function MapSection() {
  const embed = 'https://www.openstreetmap.org/export/embed.html?bbox=7.5%2C7.2%2C9.5%2C8.3&layer=mapnik&marker=7.7337%2C8.5214';
  return (
    <section id="map" className="wrap">
      <p className="eyebrow">Find your way</p>
      <h2>The Benue valley</h2>
      <div className="split top">
        <div className="mapbox">
          <iframe title="Map of the Benue valley with Makurdi marked" src={embed} loading="lazy" referrerPolicy="no-referrer" />
        </div>
        <div className="card">
          <h3>Where the Tiv live</h3>
          <p>
            Most Tiv live in Benue State, on both sides of the Benue River in north-central Nigeria. The marker is
            Makurdi, the state capital, a natural base for visitors. There are also Tiv communities in Taraba, Nasarawa,
            Plateau and Cross River states, and in Cameroon.
          </p>
          <p className="actions">
            <a className="btn small" href="https://www.openstreetmap.org/?mlat=7.7337&mlon=8.5214#map=8/7.73/8.52" target="_blank" rel="noopener noreferrer">Open the big map</a>
            <a className="btn small" href="https://www.google.com/maps/search/?api=1&query=Makurdi%2C+Benue+State%2C+Nigeria" target="_blank" rel="noopener noreferrer">Directions in Google Maps</a>
          </p>
          <p className="muted small-text">Map data from OpenStreetMap contributors.</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Traveller's phrasebook ---------- */
const PHRASES = [
  ['Hello', 'M sugh u'], ['Welcome', 'M sugh u za van'], ['Good morning', 'U nder ver'], ['Good afternoon', 'U pander ver'],
  ['Goodbye', 'Saa shie u gen'], ['Yes', 'Een'], ['No', 'Ei'], ['Please', 'Mzamber we'],
  ['What is your name?', 'Iti yo er nyi?'], ['My name is ...', 'Iti yam er ...'], ['I do not speak Tiv', 'M fa dzwa Tiv ga'],
];

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard not available */ }
  };
  return <button className="btn small" onClick={copy} aria-label={`Copy ${text}`}>{done ? 'Copied' : 'Copy'}</button>;
}

export function Phrasebook() {
  return (
    <section id="phrasebook" className="wrap">
      <p className="eyebrow">Phrasebook</p>
      <h2>Say hello like a local</h2>
      <p className="lead narrow-text">Eleven phrases for your first conversations. These come from public word lists and are still being checked by Tiv speakers, so ask a speaker when you can.</p>
      <ul className="phrases">
        {PHRASES.map(([en, tiv]) => (
          <li key={en}>
            <div><span className="en">{en}</span><strong className="tiv">{tiv}</strong></div>
            <CopyButton text={tiv} />
          </li>
        ))}
      </ul>
      <p><Link to="/chat" className="btn primary">Practise with the dictionary and chat</Link></p>
    </section>
  );
}

/* ---------- Plan your visit ---------- */
const TIPS = [
  ['Check before you travel', 'Read your government\u2019s current travel advice for Nigeria and ask local contacts about road and security conditions in the area you plan to visit.'],
  ['Travel with a local host', 'A guide or host from the community can introduce you, explain customs and help with transport and language.'],
  ['Ask before you photograph', 'Always ask permission before taking pictures of people, the palace, ceremonies and markets.'],
  ['Mind the seasons', 'Rain is heaviest from about April to October. Plan journeys and outdoor visits around it.'],
  ['Greet first', 'Start with a greeting. Even \u201cM sugh u\u201d (hello) shows respect, once a speaker has confirmed it for you.'],
  ['Carry cash and a charged phone', 'Small markets often use cash and mobile signal can be patchy outside towns.'],
];

export function PlanVisit() {
  return (
    <section id="plan" className="wrap">
      <p className="eyebrow">Plan a visit</p>
      <h2>Before you go</h2>
      <div className="tips">
        {TIPS.map(([t, d], n) => (
          <article className="card" key={t}><span className="num">{n + 1}</span><h3>{t}</h3><p>{d}</p></article>
        ))}
      </div>
      <p className="muted small-text">This is general guidance, not official travel advice. Details change, so confirm everything with local hosts. Have a tip to share? <a href="#community">Post it in the community discussion.</a></p>
    </section>
  );
}
