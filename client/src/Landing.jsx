import { useEffect } from 'react';
import ReadMore from './ReadMore.jsx';
import { Link } from './router.jsx';
import { useAuth } from './auth.jsx';
import { GenealogyArt, FarmArt } from './art.jsx';
import { AddWords, Discussion } from './Community.jsx';
import InstallApp from './InstallApp.jsx';
import { HeroSlides, QuickLinks, Discover, Gallery, MapSection, Phrasebook, PlanVisit } from './Tourism.jsx';

const SOURCES = [
  ['Tiv people (Wikipedia)', 'https://en.wikipedia.org/wiki/Tiv_people'],
  ['Tiv language and alphabet (Omniglot)', 'https://www.omniglot.com/writing/tiv.htm'],
  ['Tiv: cultural summary (Yale eHRAF World Cultures)', 'https://ehrafworldcultures.yale.edu/cultures/FF57/summary'],
  ['Tiv in Nigeria (Minority Rights Group, via Refworld)', 'https://www.refworld.org/node/65056'],
  ['Tiv (Encyclopaedia Britannica)', 'https://www.britannica.com/topic/Tiv'],
  ['Tiv (Database of Religious History, UBC)', 'https://open.library.ubc.ca/cIRcle/collections/staging/items/1.0423505'],
];

const HISTORY = [
  ['Origins: the coming down', `Tiv oral tradition says the people descend from an ancestor named Tiv. It describes a long journey from the southeast, which the Tiv call "coming down", made by successive groups. Writers place the main spread into the Benue valley between the early 1600s and the 1700s.

Tradition names Tiv's two sons, Ichongo and Ipusu, and every Tiv traces descent through one of them. The family tree is oral history, not a written record, so versions differ.`],
  ['A society without kings', `Traditionally the Tiv had no chiefs or kings. People were grouped by patrilineal descent into lineages, from large branches down to small family units, and respected elders settled disputes. Anthropologists Paul and Laura Bohannan made this one of the best-known examples of a "segmentary lineage" society.`],
  ['Meeting the British', `One ethnographic summary dates the first recorded European contact to 1852. British forces entered Tivland in 1906. The Tiv were among the last major peoples in Nigeria to come under British control. With no king to work through, indirect rule struggled, and in the 1940s the administration created the office of the Tor Tiv, the paramount ruler.`],
  ['Independence and a home state', `Many Tiv opposed the Native Authority system of the north. Unrest followed in 1952, 1960 and 1964, and Tiv agitation helped bring about Benue-Plateau State in 1967 and then Benue State in 1976, which gave the Tiv a homeland where they are the majority.`],
  ['Farmers of the Benue valley', `The Tiv are mainly farmers, often called Nigeria's food basket. Yam, cassava, beans, maize and sesame (benniseed) have been important crops, and yam is at the heart of many meals.

In recent decades many Tiv communities have also faced land disputes and displacement, which human rights organisations have documented.`],
  ['Culture and dress', `The traditional cloth is the black-and-white striped a'nger, worn by elders and rulers and woven into wedding clothes. The performing art Kwagh-hir tells stories with carved masks and puppets. Drums, horns and wooden instruments carried messages across the land, and Swange is one of the best-known dances.`],
  ['The language', `Tiv belongs to the Benue-Congo branch of the Niger-Congo family. It was passed on by speech for most of its history, and is now written in the Latin alphabet and taught in schools in Benue State. The first grammar appeared in 1933 and a dictionary in 1940. Tiv has five tones, which are usually not marked in writing.

Tiv people also live around the world and form unions such as Mzough U Tiv (MUT) in places like the United States and the United Kingdom.`],
];

export default function Landing() {
  const { user, access } = useAuth();
  const price = access?.priceNgn ?? 400;
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView(), 50);
  }, []);

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <p className="eyebrow">Learn and Speak Tiv with WASEM (Tiv Assistant)</p>
            <h1>Discover the Tiv people and speak their language</h1>
            <ReadMore lead text="Explore Tiv culture, learn the language with WASEM, your free dictionary and AI learning assistant, and join a community that is keeping it alive." />
            <div className="actions">
              <Link to="/chat" className="btn primary big">Chat with WASEM</Link>
              {!user && <Link to="/signup" className="btn light big">Create a free account</Link>}
              <a href="#app" className="btn light big hero-app">Get the app</a>
            </div>
          </div>
          <HeroSlides />
        </div>
        <QuickLinks />
      </section>

      <Discussion />

      <section id="wasem" className="wrap" aria-labelledby="wasem-h">
        <div className="wasem-grid">
          <div>
            <p className="eyebrow">Meet WASEM</p>
            <h2 id="wasem-h">Your Tiv learning assistant</h2>
            <ReadMore lead text={`WASEM is the learning agent of the Tiv People package: a friendly guide that helps you look up words, practise phrases and ask questions in Tiv or English. It grows with every word the community adds.

Tiv People brings together a free dictionary, the community discussion, family trees, a culture and travel guide, and the history of the Tiv people. WASEM ties them together, so whatever you are curious about, you can ask.

${access?.subscriptionsEnabled
  ? `The dictionary is always free. Try a few free AI answers, then a \u20A6${price} monthly pass gives you unlimited use.`
  : 'Visitors can try a few questions a day. Create a free account to use much more of the dictionary and WASEM, every day.'} WASEM is an AI and can make mistakes in Tiv, so Tiv speakers check what it learns.`} />
            <div className="actions">
              <Link to="/chat" className="btn primary big">Chat with WASEM</Link>
              <a href="#contribute" className="btn big">Add a word</a>
            </div>
          </div>
          <div className="caps">
            <article className="card"><h3>Look up</h3><p>Search the free dictionary for any Tiv or English word.</p></article>
            <article className="card"><h3>Ask</h3><p>Chat in Tiv or English. WASEM answers in Tiv with an English line.</p></article>
            <article className="card"><h3>Practise</h3><p>Use the phrasebook and the word of the day, a few words at a time.</p></article>
            <article className="card"><h3>Teach</h3><p>Add words and correct mistakes to make WASEM better for everyone.</p></article>
            <aside className="card example" aria-label="Example question">
              <p className="muted small-text">A typical question</p>
              <p className="q">How do I say welcome?</p>
              <p className="a"><strong>WASEM:</strong> From the dictionary: <strong>M sugh u za van</strong> = Welcome (still being checked by Tiv speakers).</p>
            </aside>
          </div>
        </div>
      </section>

      <InstallApp />

      <section id="families" className="wrap" aria-labelledby="fam-band-h">
        <div className="fam-band">
          <div>
            <p className="eyebrow">Family trees</p>
            <h2 id="fam-band-h">Trace your roots</h2>
            <ReadMore text="Every Tiv family can keep its own private tree, visible only to its members. Find your family by name or place, ask to join, and trace your roots from anywhere in the world." />
            <div className="actions">
              <Link to="/family" className="btn primary">Find your family</Link>
            </div>
          </div>
          <div className="mini-tree" aria-hidden="true">
            <span className="mt root">Founding father</span>
            <span className="mt">Son</span><span className="mt">Son</span><span className="mt">Daughter</span>
            <span className="mt small">&hellip; and every generation after</span>
          </div>
        </div>
      </section>

      <section id="games" className="wrap" aria-labelledby="games-band-h">
        <div className="fam-band">
          <div>
            <p className="eyebrow">Play</p>
            <h2 id="games-band-h">Tiv board games</h2>
            <ReadMore text="Play Aterataa kaa, the Tiv seed game (Ayo), and Daa, draughts, free on your phone. Challenge the computer or a friend." />
            <div className="actions">
              <Link to="/games/ayo" className="btn primary">Play Aterataa kaa</Link>
              <Link to="/games/daa" className="btn">Play Daa</Link>
            </div>
          </div>
        </div>
      </section>

      <Discover />
      <Gallery />
      <MapSection />
      <Phrasebook />
      <PlanVisit />

      <AddWords />

      <div className="anger wide" role="presentation" />

      <section id="history" className="wrap history">
        <h2>The Tiv people: a short history</h2>
        <ReadMore lead text="The Tiv are one of the largest peoples of Nigeria's Middle Belt. They live mostly on both sides of the Benue River, with communities in Cameroon too. Estimates of their number run from about 4 million to over 8 million." />

        <div className="hist-art">
          <GenealogyArt />
          <FarmArt />
        </div>

        <div className="hist-grid">
          {HISTORY.map(([title, text]) => (
            <article className="card" key={title}><h3>{title}</h3><ReadMore text={text} /></article>
          ))}
        </div>

        <details className="sources">
          <summary>Sources and further reading</summary>
          <p className="muted small-text">A short summary written for this site. Oral traditions and scholars differ in the details, so please read the sources.</p>
          <ul>{SOURCES.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer">{t}</a></li>)}</ul>
        </details>
      </section>

      <div className="anger wide" role="presentation" />

      <section id="partner" className="wrap partner">
        <h2>Help keep Tiv alive online</h2>
        <ReadMore lead text="Tiv People is developed by FrankieCode Solutions Limited, a Nigerian IT company that builds software and websites, supports IT systems, handles cyber security, trains people in digital skills and designs brands. Partner with us, sponsor the work or invest in it." />
        <div className="features">
          <article className="card"><h3>Partners</h3><p>Schools, churches, publishers and cultural groups who can share checked Tiv words and recordings.</p></article>
          <article className="card"><h3>Sponsors and donors</h3><p>Help cover running costs so more people can use the AI helper for free.</p></article>
          <article className="card"><h3>Investors</h3><p>Back a bigger dictionary, audio and lessons for a trusted Tiv platform.</p></article>
        </div>
        <div className="actions">
          <a className="btn primary big" href={`mailto:info@frankiecode.org.ng?subject=${encodeURIComponent('Tiv People: partnership')}`}>Email us</a>
          <a className="btn big" href={`https://wa.me/2347067584686?text=${encodeURIComponent('Hello, I am interested in Tiv People.')}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a className="btn big" href="tel:+2348028638349">Call 0802 863 8349</a>
        </div>
      </section>
    </>
  );
}
