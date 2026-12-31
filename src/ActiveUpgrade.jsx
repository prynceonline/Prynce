import React from 'react';
import { ArrowUpRight, Bookmark, Compass, Download, GraduationCap, Newspaper, ShoppingBag, Smartphone, Tv, Globe2, ShieldCheck } from 'lucide-react';

const categoryArt = { News: Newspaper, Entertainment: Tv, Shopping: ShoppingBag, Education: GraduationCap, Lifestyle: Compass, Productivity: Globe2 };

function Artwork({ app }) {
  const Art = categoryArt[app.category] || Compass;
  const imageUrl = typeof app.iconUrl === 'string' && /^https?:\/\//i.test(app.iconUrl) ? app.iconUrl : null;
  return <div className={`active-artwork active-artwork-${app.tone || 'default'}`} aria-hidden="true">
    <span className="active-artwork-orbit active-orbit-one" />
    <span className="active-artwork-orbit active-orbit-two" />
    <span className="active-artwork-mark">
      {app.brandMark ? <span className="active-project-mark">{app.brandMark}</span> : <Art size={43} strokeWidth={1.45}/>} {imageUrl && <img src={imageUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true;}}/>}
    </span>
    <span className="active-artwork-caption">{app.category}</span>
  </div>;
}

export default function ActiveUpgrade({ apps, onOpen, onCategory, onSave, savedIds = [] }) {
  const picks = apps.filter(app => app.url || app.downloadUrl).slice(0, 3);
  const collections = [
    { name: 'Entertainment', line: 'TV, streaming and experiences', icon: Tv, tone: 'violet' },
    { name: 'News', line: 'Stories and current affairs', icon: Newspaper, tone: 'blue' },
    { name: 'Shopping', line: 'Stores, products and services', icon: ShoppingBag, tone: 'amber' },
    { name: 'Education', line: 'Learning and school tools', icon: GraduationCap, tone: 'green' }
  ];
  return <section className="active-upgrade" aria-label="Explore ACTIVE">
    <div className="active-upgrade-heading">
      <div><span className="eyebrow">DISCOVER SOMETHING USEFUL</span><h2>Explore the world of apps.</h2><p>Publisher-linked experiences, clear availability and useful collections.</p></div>
      <span className="active-discovery-stamp"><Compass size={17}/> Curated discovery</span>
    </div>
    {picks.length > 0 && <div className="active-spotlight-grid">
      {picks.map((app, index) => <article className={`active-spotlight active-spotlight-${index + 1}`} key={app.id}>
        <button className="active-spotlight-open" onClick={() => onOpen(app)} aria-label={`View ${app.name} details`}>
          <Artwork app={app}/>
          <span className="active-spotlight-content"><small>{app.category} · {app.kind}</small><b>{app.name}</b><span>{app.summary}</span><span className="active-spotlight-status"><i className={app.url || app.downloadUrl ? 'is-available' : 'is-building'}/>{app.status}</span><em>{app.downloadUrl ? 'View release' : 'Open experience'} <ArrowUpRight size={15}/></em></span>
        </button>
        <div className="active-spotlight-footer"><span><ShieldCheck size={14}/> Publisher listing</span><button onClick={()=>onSave(app.id)} aria-pressed={savedIds.includes(app.id)} aria-label={savedIds.includes(app.id)?`Remove ${app.name} from saved apps`:`Save ${app.name}`}><Bookmark size={15} fill={savedIds.includes(app.id)?'currentColor':'none'}/>{savedIds.includes(app.id)?'Saved':'Save'}</button></div>
      </article>)}
    </div>}
    <div className="active-collection-heading"><div><span className="eyebrow">BROWSE BY INTEREST</span><h3>Find your next destination</h3></div><span>Choose a collection to explore</span></div>
    <div className="active-collection-grid">
      {collections.map(item => { const Icon = item.icon; return <button className={`active-collection active-collection-${item.tone}`} key={item.name} onClick={() => onCategory(item.name)}>
        <span className="active-collection-icon"><Icon size={21}/></span><span><b>{item.name}</b><small>{item.line}</small></span><ArrowUpRight size={16}/>
      </button>; })}
    </div>
    <div className="active-trust-strip">
      <span><ShieldMark/><b>Publisher-led listings</b><small>Clear publisher and availability details</small></span>
      <span><Smartphone size={19}/><b>Made for every screen</b><small>Phone, tablet and TV discovery</small></span>
      <span><Download size={19}/><b>Careful downloads</b><small>Only approved releases are offered</small></span>
    </div>
  </section>;
}
function ShieldMark() { return <span className="active-shield-mark" aria-hidden="true">✓</span>; }
