import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { Search, Menu, Smartphone, Tv, Tablet, ChevronDown, ChevronRight, Download, ShieldCheck, Home, Grid3X3, UserRound, ArrowUpRight, X, Star, Globe2, CircleHelp, Share2 } from 'lucide-react';
import './styles.css';
import './active-soft-blue.css';
import { loadActiveCatalogue } from './lib/active-catalogue.js';
import DeveloperHub from './DeveloperHub.jsx';
import ActiveUpgrade from './ActiveUpgrade.jsx';

// Store-distributed native builds must not download or install third-party APKs.
// The public web catalogue remains the separate release-download channel.
const isStoreApp = Capacitor.isNativePlatform();

const apps = [
 {id:'news',name:'PRYNCE NEWS 24',category:'News',icon:'📰',brandMark:'N24',iconUrl:'https://static.wixstatic.com/media/b4e436_77938681af7d47ac836b1d1c7e341ca7~mv2.png',summary:'News, opportunities and updates from Ghana and around the world.',status:'Website available',kind:'Prynce app',devices:['This device','Android TV','Tablet'],url:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/news24.html',tone:'news'},
 {id:'tv',name:'PRYNCE ORIGINAL TV',category:'Entertainment',icon:'📺',brandMark:'TV',iconUrl:'https://static.wixstatic.com/media/b4e436_6cf27ce07eb54eceb0073d462563982a~mv2.png',summary:'The original Prynce television experience for Ghanaian stations, sports and entertainment.',status:'Website available',kind:'Prynce app',devices:['This device','Android TV','Tablet'],url:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/tv.html',tone:'tv'},
 {id:'cinema',name:'PRYNCE CINEMA',category:'Entertainment',icon:'🎬',brandMark:'PC',iconUrl:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/assets/prynce-cinema-icon.svg',summary:'The Prynce movie and cinema experience for discovering films and entertainment.',status:'Website available',kind:'Prynce app',devices:['This device','Tablet'],url:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/youtube.html',tone:'cinema'},
 {id:'bible',name:'PRYNCE BIBLE',category:'Education',icon:'✝',brandMark:'B',iconUrl:'https://headless-ajmgoogcbwq-prynceonline-140c.wix-site-host.com/assets/prynce-bible.svg',summary:'The Prynce Bible platform and scripture study project.',status:'Website available',kind:'Prynce platform',devices:['This device','Tablet'],url:'https://headless-ajmgoogcbwq-prynceonline-140c.wix-site-host.com/',tone:'bible'},
 {id:'homework',name:'ACTIVE HOMEWORK',category:'Education',icon:'📚',brandMark:'HW',summary:'Learning support and homework tools for Ghanaian students and families.',status:'Website available',kind:'Prynce app',devices:['This device','Tablet'],url:'https://headless-irbfceltfco-prynceonline-140c.wix-site-host.com/',tone:'homework'},
 {id:'sm-food',name:'SM FOOD',category:'Shopping',icon:'🍽️',brandMark:'SM',iconUrl:'https://headless-vjnigdqfwyp-prynceonline-140c.wix-site-host.com/sm-food-icon.svg',summary:'The SM FOOD restaurant and food discovery project. Website available; app release remains in development.',status:'Website available',kind:'Prynce project',devices:['This device','Tablet'],url:'https://headless-vjnigdqfwyp-prynceonline-140c.wix-site-host.com/',tone:'food'},
 {id:'market',name:'PRYNCE MARKETPLACE',category:'Shopping',icon:'🛍️',brandMark:'PM',iconUrl:'https://headless-qrwposqgpag-prynceonline-140c.wix-site-host.com/Prynce/prynce-marketplace-monogram.svg',summary:'Discover products, sellers and services in one marketplace.',status:'Website available',kind:'Prynce app',devices:['This device','Tablet'],url:'https://headless-nenvkxaagpe-prynceonline-140c.wix-site-host.com/',tone:'market'},
 {id:'jewelry',name:'STEP IN JEWELRIES',category:'Shopping',icon:'💎',brandMark:'SJ',iconUrl:'https://static.wixstatic.com/media/b4e436_09b891fe9c5344928a851bca3665a306~mv2.png',summary:'Explore a premium jewellery shopping experience.',status:'Website available',kind:'Prynce project',devices:['This device','Tablet'],url:'https://prynceonline.wixsite.com/step-in-jewelries',tone:'jewel'},
 {id:'school',name:'CHRIST BETHEL SCHOOL MANAGEMENT',category:'Education',icon:'🎓',brandMark:'CB',summary:'School administration and learning management project.',status:'In development',kind:'Prynce project',devices:['This device','Tablet'],tone:'school'},
 {id:'rider',name:'RIDERS CONNECT',category:'Lifestyle',icon:'🏍️',brandMark:'RC',summary:'Connect riders with opportunities and delivery services.',status:'In development',kind:'Prynce project',devices:['This device'],tone:'rider'},
 {id:'online',name:'PRYNCE ONLINE',category:'Productivity',icon:'🌐',brandMark:'PO',iconUrl:'https://static.wixstatic.com/media/b4e436_6cf27ce07eb54eceb0073d462563982a~mv2.png',summary:'The central Prynce digital ecosystem and online services.',status:'Website available',kind:'Prynce platform',devices:['This device','Android TV','Tablet'],url:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/',tone:'online'},
 {id:'prynce-x',name:'PRYNCEX',category:'Shopping',icon:'✦',brandMark:'PX',summary:'The Prynce sales and commerce platform.',status:'In development',kind:'Prynce project',devices:['This device','Tablet'],tone:'prynce'},
 {id:'prynce-sport',name:'PRYNCE SPORT',category:'Entertainment',icon:'⚽',brandMark:'SP',iconUrl:'https://headless-orvvdsitnbd-prynceonline-140c.wix-site-host.com/icons/icon.svg',summary:'The Prynce sports destination for leagues, fixtures and sports coverage.',status:'Website available',kind:'Prynce project',devices:['This device','Android TV','Tablet'],url:'https://headless-orvvdsitnbd-prynceonline-140c.wix-site-host.com/',tone:'sport'},
 {id:'prynce-creative',name:'PRYNCE CREATIVE',category:'Productivity',icon:'✦',brandMark:'CR',summary:'Creative services and media production across the Prynce ecosystem.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'creative'},
 {id:'food-connect-global',name:'FOOD CONNECT GLOBAL',category:'Shopping',icon:'🍲',brandMark:'FC',iconUrl:'https://headless-tzpfjcyrklf-prynceonline-140c.wix-site-host.com/icon.svg',summary:'A global food discovery and connection project.',status:'Website available',kind:'Prynce project',devices:['This device','Tablet'],url:'https://headless-tzpfjcyrklf-prynceonline-140c.wix-site-host.com/',tone:'food'},
 {id:'prynce-chow',name:'PRYNCE CHOW',category:'Shopping',icon:'🍛',brandMark:'CH',summary:'Food ordering and discovery under the Prynce ecosystem.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'food'},
 {id:'trust-buy-central',name:'TRUST BUY CENTRAL',category:'Shopping',icon:'✓',brandMark:'TB',summary:'A commerce and trusted-buying project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'market'},
 {id:'prynce-e-shop',name:'PRYNCE E-SHOP',category:'Shopping',icon:'🛒',brandMark:'ES',summary:'Prynce online shopping and retail project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'market'},
 {id:'active-global-marketplace',name:'ACTIVE GLOBAL MARKETPLACE',category:'Shopping',icon:'◇',brandMark:'AG',summary:'A global marketplace project within the ACTIVE ecosystem.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'market'},
 {id:'gcla-learning-app',name:'GCLA LEARNING APP',category:'Education',icon:'📖',brandMark:'GL',summary:'A learning and education platform project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'school'},
 {id:'prynce-academy-kids',name:'PRYNCE ACADEMY / PRYNCE KIDS',category:'Education',icon:'📚',brandMark:'PK',summary:'Learning and educational experiences for children and families.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'school'},
 {id:'shocker-ai',name:'SHOCKER AI',category:'Productivity',icon:'✧',brandMark:'SA',summary:'A named Prynce technology project in the ecosystem directory.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'technology'},
 {id:'prynce-technology',name:'PRYNCE TECHNOLOGY',category:'Productivity',icon:'⌘',brandMark:'PT',summary:'Technology products and services across Prynce.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'technology'},
 {id:'prynce-intelligence',name:'PRYNCE INTELLIGENCE',category:'Productivity',icon:'◎',brandMark:'PI',summary:'A Prynce intelligence and research project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'technology'},
 {id:'pryncelab',name:'PRYNCELAB',category:'Productivity',icon:'⚙',brandMark:'PL',summary:'Research, experimentation and product development under Prynce.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'technology'},
 {id:'gameplug-ai',name:'GAMEPLUG AI',category:'Entertainment',icon:'🎮',brandMark:'GP',summary:'A gaming and interactive entertainment project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'sport'},
 {id:'sand-us-delivery',name:'SAND US DELIVERY',category:'Lifestyle',icon:'📦',brandMark:'SD',summary:'A delivery and logistics project in the Prynce ecosystem.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'rider'},
 {id:'prynce-security',name:'PRYNCE SECURITY',category:'Productivity',icon:'🛡️',brandMark:'SC',summary:'Security services and digital safety project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'technology'},
 {id:'prynce-business',name:'PRYNCE BUSINESS',category:'Productivity',icon:'▣',brandMark:'PB',summary:'Business tools and services across the Prynce ecosystem.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'online'},
 {id:'active-media-ghana',name:'ACTIVE MEDIA GHANA',category:'Entertainment',icon:'🎥',brandMark:'AM',summary:'Media, publishing and promotion project in Ghana.',status:'Website available',kind:'Prynce project',devices:['This device','Android TV','Tablet'],url:'https://headless-dxufikficgw-prynceonline-140c.wix-site-host.com/',tone:'creative'},
 {id:'icgc-connect',name:'ICGC CONNECT',category:'Education',icon:'✝',brandMark:'IC',summary:'A church connection and digital community platform project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'bible'},
 {id:'the-prynce-diary',name:'THE PRYNCE DIARY',category:'News',icon:'📔',brandMark:'PD',summary:'Editorial stories, reflections and publishing project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'news'},
 {id:'weija-justice-portal',name:'WEIJA JUSTICE PORTAL',category:'Productivity',icon:'⚖',brandMark:'WJ',summary:'A justice information and public service portal project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'technology'},
 {id:'prynce-news-social-hub',name:'PRYNCE NEWS SOCIAL HUB',category:'News',icon:'🗞️',brandMark:'NS',summary:'A social publishing and news community project.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'news'},
 {id:'active-venom',name:'ACTIVE VENOM',category:'Entertainment',icon:'⚡',brandMark:'AV',summary:'An entertainment and digital experience project under ACTIVE.',status:'Project listed',kind:'Prynce project',devices:['This device','Tablet'],tone:'sport'}
];
const categories=['For you','All apps','News','Entertainment','Shopping','Education','Lifestyle','Productivity'];
const deviceOptions=[{label:'This device',icon:Smartphone},{label:'Android TV',icon:Tv},{label:'Tablet',icon:Tablet}];

function AppIcon({app,large=false}) {
 const imageUrl=typeof app.iconUrl==='string' && (app.iconUrl.startsWith('https://') || app.iconUrl.startsWith('http://')) ? app.iconUrl : null;
 return <span className={'app-icon '+app.tone+(large?' large':'')}>
  <span className={'app-icon-fallback '+(app.brandMark?'app-brand-mark':'')} aria-hidden="true">{app.brandMark||app.icon||'⬡'}</span>
  {imageUrl&&<img className="app-icon-image" src={imageUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={event=>{event.currentTarget.hidden=true;}}/>}
 </span>;
}
function AppCard({app,onOpen}) {
 return <article className="app-card">
  <button className="app-card-main" onClick={()=>onOpen(app)} title={`View ${app.name} details`}>
   <AppIcon app={app}/>
   <span className="app-info"><b>{app.name}</b><small>{app.category} <i>·</i> {app.kind}</small><span className="app-desc">{app.summary}</span></span>
   <ChevronRight size={18} className="arrow"/>
  </button>
  <div className="app-card-footer"><span className="app-status"><span className={'dot '+((app.url||app.downloadUrl)?'live':'pending')}/>{app.status}</span>{app.downloadUrl&&!isStoreApp?<a href={app.downloadUrl} target="_blank" rel="noreferrer">Download <Download size={13}/></a>:app.url?<a href={app.url} target="_blank" rel="noreferrer">Open <ArrowUpRight size={13}/></a>:isStoreApp&&app.downloadUrl?<span className="free-label">Release on ACTIVE website</span>:<span className="free-label">{app.status === 'In development' ? 'Coming soon' : app.status === 'Project listed' ? 'Project profile' : 'Details coming soon'}</span>}</div>
 </article>;
}
function AppStore(){
 const [catalogueApps,setCatalogueApps]=useState(apps);
 const [catalogueLive,setCatalogueLive]=useState(false);
 const [developerHubOpen,setDeveloperHubOpen]=useState(false);
 const [installPrompt,setInstallPrompt]=useState(null);
 const [installHelp,setInstallHelp]=useState(false);
 const [shareFeedback,setShareFeedback]=useState('');
 const [query,setQuery]=useState('');
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{loadActiveCatalogue(query).then(remote=>{if(!active)return;const names=new Set(remote.map(a=>a.name.trim().toLowerCase()));const fallbackByName=new Map(apps.map(a=>[a.name.trim().toLowerCase(),a]));const hydrated=remote.map(a=>{const fallback=fallbackByName.get(a.name.trim().toLowerCase());return fallback?{...fallback,...a,iconUrl:a.iconUrl||fallback.iconUrl,url:a.url||fallback.url,downloadUrl:a.downloadUrl||fallback.downloadUrl,status:(a.url||a.downloadUrl)?a.status:(fallback.status||a.status),devices:a.devices?.length?a.devices:fallback.devices,brandMark:a.brandMark||fallback.brandMark,tone:a.tone||fallback.tone}:a});const preserved=apps.filter(a=>!names.has(a.name.trim().toLowerCase()));setCatalogueApps([...hydrated,...preserved]);if(remote.length)setCatalogueLive(true)}).catch(()=>{});},220);return()=>{active=false;clearTimeout(timer)}},[query]);
 const [category,setCategory]=useState('For you');
 const [device,setDevice]=useState('This device');
 const [deviceOpen,setDeviceOpen]=useState(false);
 const [selected,setSelected]=useState(null);
 const [menuOpen,setMenuOpen]=useState(false);
 const [activeNav,setActiveNav]=useState('Home');
 const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem('active-saved-apps')||'[]')}catch{return []}});
 const [recent,setRecent]=useState(()=>{try{return JSON.parse(localStorage.getItem('active-recent-apps')||'[]')}catch{return []}});
 useEffect(()=>{try{localStorage.setItem('active-saved-apps',JSON.stringify(saved))}catch{}},[saved]);
 useEffect(()=>{try{localStorage.setItem('active-recent-apps',JSON.stringify(recent))}catch{}},[recent]);
 useEffect(()=>{const capture=e=>{e.preventDefault();setInstallPrompt(e)};window.addEventListener('beforeinstallprompt',capture);return()=>window.removeEventListener('beforeinstallprompt',capture)},[]);
 const installApp=async()=>{if(!installPrompt){setInstallHelp(true);return}await installPrompt.prompt();setInstallPrompt(null)};
 const filtered=useMemo(()=>catalogueApps.filter(a=>(category==='For you'||category==='All apps'||a.category===category)&&(a.name+' '+a.category+' '+a.summary).toLowerCase().includes(query.toLowerCase())&&a.devices.includes(device)&& (activeNav!=='Saved'||saved.includes(a.id))),[catalogueApps,query,category,device,activeNav,saved]);
 useEffect(()=>{if(!selected)return;const onKeyDown=e=>{if(e.key==='Escape')setSelected(null)};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown)},[selected]);
 useEffect(()=>{const sharedId=new URLSearchParams(window.location.search).get('app');if(!sharedId)return;const sharedApp=catalogueApps.find(app=>app.id===sharedId);if(sharedApp)setSelected(sharedApp)},[catalogueApps]);
 const featuredApps=catalogueApps.filter(a=>['tv','news','cinema','online','homework','bible','sm-food','market','jewelry','prynce-x','prynce-sport','active-media-ghana'].includes(a.id));
 const save=(id)=>setSaved(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
 const openApp=(app)=>{setRecent(items=>[app.id,...items.filter(id=>id!==app.id)].slice(0,8));setSelected(app)};
 const recentApps=useMemo(()=>recent.map(id=>catalogueApps.find(app=>app.id===id)).filter(Boolean),[recent,catalogueApps]);
 const shareContent=async(app=null)=>{
  const knownSlugs={news:'prynce-news-24',tv:'prynce-tv',cinema:'prynce-cinema',bible:'prynce-bible',homework:'active-homework','sm-food':'sm-food',market:'prynce-marketplace',jewelry:'step-in-jewelries',school:'christ-bethel-school-management',rider:'riders-connect',online:'prynce-online','prynce-x':'pryncex', 'prynce-sport':'prynce-sport','prynce-creative':'prynce-creative','food-connect-global':'food-connect-global','prynce-chow':'prynce-chow','trust-buy-central':'trust-buy-central','prynce-e-shop':'prynce-e-shop','active-global-marketplace':'active-global-marketplace','gcla-learning-app':'gcla-learning-app','prynce-academy-kids':'prynce-academy-kids','shocker-ai':'shocker-ai','prynce-technology':'prynce-technology','prynce-intelligence':'prynce-intelligence','pryncelab':'pryncelab','gameplug-ai':'gameplug-ai','riders-connect':'riders-connect','sand-us-delivery':'sand-us-delivery','prynce-security':'prynce-security','prynce-business':'prynce-business','active-media-ghana':'active-media-ghana','icgc-connect':'icgc-connect','the-prynce-diary':'the-prynce-diary','weija-justice-portal':'weija-justice-portal','prynce-news-social-hub':'prynce-news-social-hub','active-venom':'active-venom'};
  const rawId=app?String(app.id||app.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''):null;
  const slug=app?(knownSlugs[rawId]||rawId):null;
  const staticSlugs=new Set(Object.values(knownSlugs));
  const url=app?new URL(staticSlugs.has(slug)?`apps/${slug}/`:`?app=${encodeURIComponent(app.id)}`,window.location.origin+import.meta.env.BASE_URL).href:window.location.href;
  const title=app?`${app.name} on ACTIVE`:'Discover ACTIVE by PRYNCE';
  const text=app?`${app.name} — ${app.summary} Discover it on ACTIVE.`:'Discover apps and digital experiences from ACTIVE by PRYNCE. Browse and share free listings.';
  try{
   if(navigator.share){await navigator.share({title,text,url});setShareFeedback('Shared successfully');}
   else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);setShareFeedback('Link copied — share it anywhere');}
   else{window.prompt('Copy this share link',url);setShareFeedback('Share link ready');}
  }catch(error){if(error?.name!=='AbortError')setShareFeedback('Could not share. Please try again.');}
  window.setTimeout(()=>setShareFeedback(''),3500);
 };
 return <div className="store">
  <header className="topbar">
   <a className="brand" href="#top"><span className="brand-logo"><svg className="active-mark" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M256 70 445 440H344L256 258 168 440H67L256 70ZM256 190 218 280H294L256 190Z"/><circle cx="302" cy="365" r="25" fill="#F4B72D"/></svg></span><span>ACTIVE<small>by PRYNCE</small></span></a>
   <div className="search-wrap"><Search size={19}/><input aria-label="Search apps" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search apps and games"/>{query&&<button onClick={()=>setQuery('')} aria-label="Clear search"><X size={17}/></button>}</div>
   <button className="developer-nav-button" onClick={()=>setDeveloperHubOpen(true)} aria-label="For Developers"><UserRound size={15}/><span>For Developers</span></button>
   <button className="share-site-button" onClick={()=>shareContent()} aria-label="Share ACTIVE"><Share2 size={15}/><span>Share</span></button>
   <button className="install-app-button" onClick={installApp} aria-label="Install ACTIVE on this device"><Download size={15}/><span>Install</span></button>
   <a className="profile" href="#about" aria-label="About ACTIVE"><UserRound size={19}/></a>
   <button className="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Menu" aria-expanded={menuOpen}><Menu/></button>
   {menuOpen&&<div className="device-menu main-menu"><button onClick={()=>{setActiveNav('Apps');setCategory('All apps');setMenuOpen(false)}}><Grid3X3 size={17}/> Browse all apps</button><button onClick={()=>{setActiveNav('Saved');setCategory('All apps');setMenuOpen(false)}}><UserRound size={17}/> Saved apps</button><button onClick={()=>{setDeveloperHubOpen(true);setMenuOpen(false)}}>Developer Hub</button><a href="#about" onClick={()=>setMenuOpen(false)}>About ACTIVE</a></div>}
  </header>
  <div className="device-row">
   <div className="device-picker-wrap"><button className="device-picker" onClick={()=>setDeviceOpen(!deviceOpen)}><span className="check">✓</span>{device}<ChevronDown size={16}/></button>
   {deviceOpen&&<div className="device-menu">{deviceOptions.map(d=><button key={d.label} onClick={()=>{setDevice(d.label);setDeviceOpen(false)}}><d.icon size={17}/>{d.label}{device===d.label&&<span className="selected-check">✓</span>}</button>)}</div>}</div>
   <span className="secure-note"><ShieldCheck size={14}/> Public app directory</span>
  </div>
  <div className="category-tabs">{categories.map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div>
  <main>
   <section className="welcome">
    <div><span className="eyebrow">WELCOME TO ACTIVE</span><h1>Apps for everything.<br/><em>One place to discover.</em></h1><p>{isStoreApp?'Discover Prynce apps and useful digital experiences. Browse listings and visit publisher websites.':'Explore Prynce applications and useful digital experiences. Free to browse, open and download approved releases.'}</p><a href="#all-apps" className="explore-button">Explore apps <ChevronRight size={17}/></a>
     <a href={`${import.meta.env.BASE_URL}download.html`} className="download-entry-button"><Download size={16}/> Download ACTIVE for any device</a></div>
    <div className="welcome-art"><div className="art-circle"></div><div className="art-card card-a"><span className="art-icon-wrap"><AppIcon app={apps.find(a=>a.id==='tv')}/></span><b>PRYNCE ORIGINAL TV</b><small>Entertainment</small></div><div className="art-card card-b"><span className="art-icon-wrap"><AppIcon app={apps.find(a=>a.id==='jewelry')}/></span><b>STEP IN JEWELRIES</b><small>Shopping</small></div><div className="art-card card-c"><span className="art-icon-wrap"><AppIcon app={apps.find(a=>a.id==='news')}/></span><b>PRYNCE NEWS 24</b><small>News</small></div><div className="art-spark">✦</div></div>
   </section>
   <ActiveUpgrade apps={featuredApps} onOpen={openApp} onSave={save} savedIds={saved} onCategory={name=>{setActiveNav('Apps');setCategory(name);document.getElementById('all-apps')?.scrollIntoView({behavior:'smooth'})}}/>
   {recentApps.length>0&&<section className="recent-shelf" aria-labelledby="recent-heading">
    <div className="recent-shelf-heading"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2 id="recent-heading">Recently opened</h2><p>Your latest Prynce destinations, kept on this device.</p></div><button onClick={()=>setRecent([])}>Clear history</button></div>
    <div className="recent-shelf-grid">{recentApps.slice(0,4).map(app=><button className="recent-app" key={app.id} onClick={()=>openApp(app)}><AppIcon app={app}/><span><b>{app.name}</b><small>{app.category} · {app.status}</small></span><ChevronRight size={16}/></button>)}</div>
   </section>}
   <section className="collection-shelf" aria-labelledby="collections-heading">
    <div className="collection-heading"><div><span className="eyebrow">EXPLORE YOUR WAY</span><h2 id="collections-heading">Discover by collection</h2><p>Curated places to start, from entertainment to everyday tools.</p></div></div>
    <div className="collection-grid">
     <button className="collection-tile collection-entertainment" onClick={()=>{setActiveNav('Apps');setCategory('Entertainment');document.getElementById('all-apps')?.scrollIntoView({behavior:'smooth'})}}><span className="collection-symbol">▶</span><span><small>WATCH & ENJOY</small><b>Entertainment</b><em>TV, video and more</em></span><ArrowUpRight size={18}/></button>
     <button className="collection-tile collection-commerce" onClick={()=>{setActiveNav('Apps');setCategory('Shopping');document.getElementById('all-apps')?.scrollIntoView({behavior:'smooth'})}}><span className="collection-symbol">◇</span><span><small>SHOP & DISCOVER</small><b>Shopping</b><em>Products and marketplaces</em></span><ArrowUpRight size={18}/></button>
     <button className="collection-tile collection-learning" onClick={()=>{setActiveNav('Apps');setCategory('Education');document.getElementById('all-apps')?.scrollIntoView({behavior:'smooth'})}}><span className="collection-symbol">✳</span><span><small>LEARN & GROW</small><b>Education</b><em>Learning and school tools</em></span><ArrowUpRight size={18}/></button>
    </div>
   </section>
   <section className="developer-banner" id="developers"><div className="dev-icon"><Grid3X3/></div><div><span className="eyebrow">ACTIVE DEVELOPER CENTRE</span><h2>Build. Submit. Track. Publish.</h2><p>Create a free developer account, submit your app, follow review progress and upload a private Android package. Every step and status is shown in your Developer Hub.</p><div className="developer-steps"><span>1 · Create account</span><span>2 · Submit listing</span><span>3 · Track review</span><span>4 · Upload release</span></div></div><button className="explore-button" onClick={()=>setDeveloperHubOpen(true)}>Open Developer Hub <ArrowUpRight size={16}/></button></section>
   <section className="quick-cats"><button onClick={()=>setCategory('Entertainment')}><span className="quick-icon purple"><Tv/></span><span>Entertainment</span></button><button onClick={()=>setCategory('Shopping')}><span className="quick-icon orange"><Grid3X3/></span><span>Shopping</span></button><button onClick={()=>setCategory('Education')}><span className="quick-icon green"><Tablet/></span><span>Education</span></button><button onClick={()=>setCategory('News')}><span className="quick-icon blue"><Globe2/></span><span>News</span></button></section>
   <section className="catalogue" id="all-apps">
    <div className="section-title"><div><span className="eyebrow">DISCOVER THE PRYNCE ECOSYSTEM</span><h2>{activeNav==='Saved'?'Your saved apps':category==='For you'?'Apps made for you':category}</h2><p>{activeNav==='Saved'?'Your personal collection of apps and projects.':'Explore available projects and follow development of upcoming apps.'}</p></div><span className="result-count">{filtered.length} results{catalogueLive?' · live catalogue':''}</span></div>
    <div className="filter-line"><span>Browse the catalogue</span><span className="filter-device"><Smartphone size={14}/>{device}</span></div>
    <div className="app-grid">{filtered.map(a=><AppCard key={a.id} app={a} onOpen={openApp}/>)}</div>
    {filtered.length===0&&<div className="empty"><Search/><b>{activeNav==='Saved'?'No saved apps yet':query?'No matching apps found':'No apps available for this device'}</b><span>{activeNav==='Saved'?'Open an app and select Save app to add it to this collection.':query?'Try a different app name or category.':'Try another device or browse all apps.'}</span>{activeNav==='Saved'&&<button className="empty-action" onClick={()=>{setActiveNav('Apps');setCategory('All apps')}}>Explore apps <ArrowUpRight size={14}/></button>}</div>}
   </section>

   <section className="safety"><ShieldCheck/><span><b>Browse freely. No untested APKs are promoted.</b><small>Install ACTIVE as a web app now. Android downloads will appear only after signing, security checks and representative physical-phone testing.</small></span><a href="https://headless-qrwposqgpag-prynceonline-140c.wix-site-host.com/Prynce/index.html" aria-label="Open ACTIVE web app">Open ACTIVE</a></section>
  </main>
  {shareFeedback&&<div className="share-feedback" role="status" aria-live="polite">{shareFeedback}</div>}
  <footer><a className="brand" href="#"><span className="brand-logo"><svg className="active-mark" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M256 70 445 440H344L256 258 168 440H67L256 70ZM256 190 218 280H294L256 190Z"/><circle cx="302" cy="365" r="25" fill="#F4B72D"/></svg></span><span>ACTIVE<small>by PRYNCE</small></span></a><span>Discover more. Do more.</span><nav className="legal-links" aria-label="Legal information"><a href="https://headless-qrwposqgpag-prynceonline-140c.wix-site-host.com/Prynce/privacy-policy.html" target="_blank" rel="noreferrer">Privacy Policy</a><a href="https://headless-qrwposqgpag-prynceonline-140c.wix-site-host.com/Prynce/delete-account.html" target="_blank" rel="noreferrer">Delete Account</a></nav><small>© {new Date().getFullYear()} Prynce · Independent app discovery platform</small></footer>
  <nav className="bottom-nav"><button className={activeNav==='Home'?'on':''} onClick={()=>{setActiveNav('Home');setCategory('For you')}}><Home/><span>Home</span></button><button className={activeNav==='Entertainment'?'on':''} onClick={()=>{setActiveNav('Entertainment');setCategory('Entertainment')}}><Tv/><span>Entertainment</span></button><button className={activeNav==='Apps'?'on':''} onClick={()=>{setActiveNav('Apps');setCategory('All apps')}}><Grid3X3/><span>Apps</span></button><button className={activeNav==='Saved'?'on':''} onClick={()=>{setActiveNav('Saved');setCategory('All apps');setQuery('')}}><UserRound/><span>Saved</span></button><button onClick={()=>setDeveloperHubOpen(true)}><UserRound/><span>Developers</span></button></nav>
  {developerHubOpen&&<DeveloperHub onClose={()=>setDeveloperHubOpen(false)}/>}
  {installHelp&&<div className="modal-backdrop" onClick={()=>setInstallHelp(false)}><div className="app-modal install-help" role="dialog" aria-modal="true" aria-labelledby="install-dialog-title" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setInstallHelp(false)} aria-label="Close install help"><X/></button><div className="modal-head"><span className="brand-logo"><svg className="active-mark" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M256 70 445 440H344L256 258 168 440H67L256 70ZM256 190 218 280H294L256 190Z"/><circle cx="302" cy="365" r="25" fill="#F4B72D"/></svg></span><div><h2 id="install-dialog-title">Install ACTIVE</h2><span>Keep the app on your home screen</span></div></div><ol><li>Open this page in Chrome on Android.</li><li>Tap the browser menu <b>⋮</b>.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm to add ACTIVE to your device.</li></ol><p className="install-help-note">If the install option is unavailable, refresh the page and check that you are using a supported browser.</p><div className="modal-actions"><button className="install-button" onClick={()=>setInstallHelp(false)}>Got it</button></div></div></div>}
  {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="app-modal" role="dialog" aria-modal="true" aria-labelledby="app-dialog-title" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)} aria-label="Close app details"><X/></button><div className="modal-head"><AppIcon app={selected} large/><div><h2 id="app-dialog-title">{selected.name}</h2><span>{selected.category} · {selected.kind}</span></div></div><p>{selected.summary}</p><div className="modal-meta"><span><ShieldCheck size={15}/> {selected.status}</span><span><Globe2 size={15}/> Free to access</span><span><UserRound size={15}/> Publisher: Prynce</span></div><div className="modal-platforms"><b>Available on</b>{selected.devices.map(platform=><span key={platform}>{platform}</span>)}</div><div className="modal-description">ACTIVE listing status: <b>{selected.status}</b>. {selected.downloadUrl&&!isStoreApp?'A published release is available. Check the publisher and release details before installing.':selected.downloadUrl&&isStoreApp?'This release is listed on the ACTIVE website. The store-distributed app does not download or install other apps.':selected.url?'You can open the current project website.':selected.status==='Project listed'?'This project is listed in the Prynce directory. A verified public website or release link has not yet been added.':'The app listing is being prepared for release.'}</div><div className="modal-actions">{selected.downloadUrl&&!isStoreApp?<a className="install-button" href={selected.downloadUrl} target="_blank" rel="noreferrer" download><Download size={16}/> Download release</a>:selected.url?<a className="install-button" href={selected.url} target="_blank" rel="noreferrer">Open project <ArrowUpRight size={16}/></a>:selected.downloadUrl&&isStoreApp?<a className="install-button" href="https://headless-qrwposqgpag-prynceonline-140c.wix-site-host.com/Prynce/index.html" target="_blank" rel="noreferrer">View on ACTIVE website <ArrowUpRight size={16}/></a>:<button className="install-button disabled" disabled>Release in development</button>}<button className="save-button share-app-button" onClick={()=>shareContent(selected)}><Share2 size={15}/> Share app</button><button className="save-button" onClick={()=>save(selected.id)}>{saved.includes(selected.id)?'Saved ✓':'Save app'}</button></div></div></div>}
 </div>;
}
createRoot(document.getElementById('root')).render(<AppStore/>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const isWixStaticHost = window.location.hostname.endsWith('.wix-site-host.com');
    const workerUrl = isWixStaticHost ? '/active-pwa-sw.js' : `${import.meta.env.BASE_URL}sw.js`;
    const workerOptions = isWixStaticHost ? { scope: '/Prynce/' } : undefined;
    navigator.serviceWorker.register(workerUrl, workerOptions).catch(() => {});
  });
}
