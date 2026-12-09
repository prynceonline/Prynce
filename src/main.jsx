import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { Search, Menu, Smartphone, Tv, Tablet, ChevronDown, ChevronRight, Download, ShieldCheck, Home, Grid3X3, UserRound, ArrowUpRight, X, Star, Globe2, CircleHelp, Share2 } from 'lucide-react';
import './styles.css';
import { loadActiveCatalogue } from './lib/active-catalogue.js';
import DeveloperHub from './DeveloperHub.jsx';

// Store-distributed native builds must not download or install third-party APKs.
// The public web catalogue remains the separate release-download channel.
const isStoreApp = Capacitor.isNativePlatform();

const apps = [
 {id:'news',name:'PRYNCE NEWS 24',category:'News',icon:'📰',summary:'News, opportunities and updates from Ghana and around the world.',status:'Website available',kind:'Prynce app',devices:['This device','Android TV','Tablet'],url:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/',tone:'news'},
 {id:'tv',name:'PRYNCE TV',category:'Entertainment',icon:'📺',summary:'Open the Prynce TV web experience for Ghanaian television, sports and entertainment.',status:'TV website available',kind:'Prynce app',devices:['This device','Android TV','Tablet'],url:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/tv.html',tone:'tv'},
 {id:'market',name:'PRYNCE Marketplace',category:'Shopping',icon:'🛍️',summary:'Discover products, sellers and services in one marketplace.',status:'In development',kind:'Prynce app',devices:['This device','Tablet'],tone:'market'},
 {id:'jewelry',name:'STEP IN JEWELRIES',category:'Shopping',icon:'💎',summary:'Explore a premium jewellery shopping experience.',status:'Website available',kind:'Prynce project',devices:['This device','Tablet'],url:'https://prynceonline.wixsite.com/step-in-jewelries',tone:'jewel'},
 {id:'school',name:'School Management',category:'Education',icon:'🎓',summary:'A digital school experience for students, parents and teachers.',status:'In development',kind:'Prynce app',devices:['This device','Tablet'],tone:'school'},
 {id:'rider',name:'Rider Connect',category:'Lifestyle',icon:'🏍️',summary:'Connect riders with opportunities and delivery services.',status:'In development',kind:'Prynce app',devices:['This device'],tone:'rider'},
 {id:'online',name:'Prynce Online',category:'Productivity',icon:'🌐',summary:'The central Prynce digital ecosystem and online services.',status:'Website available',kind:'Prynce platform',devices:['This device','Android TV','Tablet'],url:'https://headless-bkznydlmefs-prynceonline-140c.wix-site-host.com/',tone:'online'},
 {id:'prynce-x',name:'PrynceX',category:'Shopping',icon:'✦',summary:'Prynce sales and commerce platform concept.',status:'In development',kind:'Prynce project',devices:['This device','Tablet'],tone:'prynce'}
];
const categories=['For you','All apps','News','Entertainment','Shopping','Education','Lifestyle','Productivity'];
const deviceOptions=[{label:'This device',icon:Smartphone},{label:'Android TV',icon:Tv},{label:'Tablet',icon:Tablet}];

function AppIcon({app,large=false}) {
 const imageUrl=typeof app.iconUrl==='string' && (app.iconUrl.startsWith('https://') || app.iconUrl.startsWith('http://')) ? app.iconUrl : null;
 return <span className={'app-icon '+app.tone+(large?' large':'')}>
  <span className="app-icon-fallback" aria-hidden="true">{app.icon||'⬡'}</span>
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
  <div className="app-card-footer"><span className="app-status"><span className={'dot '+((app.url||app.downloadUrl)?'live':'pending')}/>{app.status}</span>{app.downloadUrl&&!isStoreApp?<a href={app.downloadUrl} target="_blank" rel="noreferrer">Download <Download size={13}/></a>:app.url?<a href={app.url} target="_blank" rel="noreferrer">Open <ArrowUpRight size={13}/></a>:isStoreApp&&app.downloadUrl?<span className="free-label">Release on ACTIVE website</span>:<span className="free-label">{app.status === 'In development' ? 'Coming soon' : 'Details coming soon'}</span>}</div>
 </article>;
}
function AppStore(){
 const [catalogueApps,setCatalogueApps]=useState(apps);
 const [catalogueLive,setCatalogueLive]=useState(false);
 const [developerHubOpen,setDeveloperHubOpen]=useState(false);
 const [installPrompt,setInstallPrompt]=useState(null);
 const [appInstalled,setAppInstalled]=useState(()=>window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
 const [updateAvailable,setUpdateAvailable]=useState(false);
 const applyAppUpdate=()=>navigator.serviceWorker?.getRegistration().then(registration=>registration?.waiting?.postMessage({type:'SKIP_WAITING'}));
 const [installHelp,setInstallHelp]=useState(false);
 const [shareFeedback,setShareFeedback]=useState('');
 const [query,setQuery]=useState('');
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{loadActiveCatalogue(query).then(remote=>{if(!active)return;const names=new Set(remote.map(a=>a.name.trim().toLowerCase()));const preserved=apps.filter(a=>!names.has(a.name.trim().toLowerCase()));setCatalogueApps([...remote,...preserved]);if(remote.length)setCatalogueLive(true)}).catch(()=>{});},220);return()=>{active=false;clearTimeout(timer)}},[query]);
 const [category,setCategory]=useState('For you');
 const [device,setDevice]=useState('This device');
 const [deviceOpen,setDeviceOpen]=useState(false);
 const [selected,setSelected]=useState(null);
 const [menuOpen,setMenuOpen]=useState(false);
 const [activeNav,setActiveNav]=useState('Home');
 const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem('active-saved-apps')||'[]')}catch{return []}});
 useEffect(()=>{try{localStorage.setItem('active-saved-apps',JSON.stringify(saved))}catch{}},[saved]);
 useEffect(()=>{const capture=e=>{e.preventDefault();setInstallPrompt(e)};const installed=()=>{setAppInstalled(true);setInstallPrompt(null)};window.addEventListener('beforeinstallprompt',capture);window.addEventListener('appinstalled',installed);return()=>{window.removeEventListener('beforeinstallprompt',capture);window.removeEventListener('appinstalled',installed)}},[]);
 useEffect(()=>{if(!('serviceWorker' in navigator)||!import.meta.env.PROD)return;let active=true;let refreshing=false;const onControllerChange=()=>{if(!refreshing){refreshing=true;window.location.reload()}};navigator.serviceWorker.addEventListener('controllerchange',onControllerChange);const register=async()=>{try{const registration=await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);if(!active)return;const check=()=>{if(registration.waiting&&navigator.serviceWorker.controller)setUpdateAvailable(true)};check();registration.addEventListener('updatefound',()=>{const worker=registration.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)setUpdateAvailable(true)})});await registration.update();check()}catch{}};if(document.readyState==='complete')register();else window.addEventListener('load',register,{once:true});return()=>{active=false;window.removeEventListener('load',register);navigator.serviceWorker.removeEventListener('controllerchange',onControllerChange)}},[]);
 const installApp=async()=>{if(!installPrompt){setInstallHelp(true);return}await installPrompt.prompt();setInstallPrompt(null)};
 const filtered=useMemo(()=>catalogueApps.filter(a=>(category==='For you'||category==='All apps'||a.category===category)&&(a.name+' '+a.category+' '+a.summary).toLowerCase().includes(query.toLowerCase())&&a.devices.includes(device)&& (activeNav!=='Saved'||saved.includes(a.id))),[catalogueApps,query,category,device,activeNav,saved]);
 useEffect(()=>{if(!selected)return;const onKeyDown=e=>{if(e.key==='Escape')setSelected(null)};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown)},[selected]);
 useEffect(()=>{const sharedId=new URLSearchParams(window.location.search).get('app');if(!sharedId)return;const sharedApp=catalogueApps.find(app=>app.id===sharedId);if(sharedApp)setSelected(sharedApp)},[catalogueApps]);
 const featuredApps=catalogueApps.filter(a=>['tv','news','jewelry','online'].includes(a.id));
 const save=(id)=>setSaved(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
 const shareContent=async(app=null)=>{
  const knownSlugs={news:'prynce-news-24',tv:'prynce-tv',market:'prynce-marketplace',jewelry:'step-in-jewelries',school:'school-management',rider:'rider-connect',online:'prynce-online','prynce-x':'prynce-x'};
  const rawId=app?String(app.id||app.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''):null;
  const slug=app?(knownSlugs[rawId]||rawId):null;
  const staticSlugs=new Set(['prynce-news-24','prynce-tv','prynce-marketplace','step-in-jewelries','school-management','rider-connect','prynce-online','prynce-x']);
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
  {updateAvailable&&<section className="active-update-banner" role="status" aria-live="polite"><span><b>A newer ACTIVE update is ready.</b><small>Refresh ACTIVE to use the latest version and improvements.</small></span><button onClick={applyAppUpdate}>Update ACTIVE <ArrowUpRight size={15}/></button></section>}
  <div className="device-row">
   <div className="device-picker-wrap"><button className="device-picker" onClick={()=>setDeviceOpen(!deviceOpen)}><span className="check">✓</span>{device}<ChevronDown size={16}/></button>
   {deviceOpen&&<div className="device-menu">{deviceOptions.map(d=><button key={d.label} onClick={()=>{setDevice(d.label);setDeviceOpen(false)}}><d.icon size={17}/>{d.label}{device===d.label&&<span className="selected-check">✓</span>}</button>)}</div>}</div>
   <span className="secure-note"><ShieldCheck size={14}/> Public app directory</span>
  </div>
  <div className="category-tabs">{categories.map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div>
  <main>
   <section className="welcome">
    <div><span className="eyebrow">WELCOME TO ACTIVE</span><h1>Apps for everything.<br/><em>One place to discover.</em></h1><p>{isStoreApp?'Discover Prynce apps and useful digital experiences. Browse listings and visit publisher websites.':'Explore Prynce applications and useful digital experiences. Free to browse, open and download approved releases.'}</p><a href="#all-apps" className="explore-button">Explore apps <ChevronRight size={17}/></a></div>
    <div className="welcome-art"><div className="art-circle"></div><div className="art-card card-a"><span>📺</span><b>PRYNCE TV</b><small>Entertainment</small></div><div className="art-card card-b"><span>💎</span><b>STEP IN JEWELRIES</b><small>Shopping</small></div><div className="art-card card-c"><span>📰</span><b>NEWS 24</b><small>News</small></div><div className="art-spark">✦</div></div>
   </section>
   <section className="phone-install-promo" aria-labelledby="phone-install-title">
    <div className="phone-install-icon"><Smartphone size={27}/><Download size={15}/></div>
    <div className="phone-install-copy"><span className="eyebrow">TAKE ACTIVE WITH YOU</span><h2 id="phone-install-title">{appInstalled?'ACTIVE is on your phone':'Install ACTIVE on your phone'}</h2><p>{appInstalled?'You can open ACTIVE from your home screen.':'Add ACTIVE to your Android home screen for quick access. Free to install, with no APK download needed.'}</p><small><ShieldCheck size={13}/> Secure web-app installation · No unknown APK files</small></div>
    <div className="phone-install-actions"><button className="phone-install-primary" onClick={installApp} disabled={appInstalled}>{appInstalled?'Installed ✓':<><Download size={16}/> Install ACTIVE</>}</button><button className="phone-install-secondary" onClick={()=>setInstallHelp(true)}>How to install</button></div>
   </section>
   <section className="featured-shelf" aria-labelledby="featured-heading">
    <div className="shelf-heading"><div><span className="eyebrow">THE PRYNCE ECOSYSTEM</span><h2 id="featured-heading">Featured experiences</h2><p>Explore the services and projects available across ACTIVE.</p></div><button className="shelf-link" onClick={()=>{setActiveNav('Apps');setCategory('All apps');document.getElementById('all-apps')?.scrollIntoView({behavior:'smooth'})}}>View all apps <ArrowUpRight size={15}/></button></div>
    <div className="featured-track">{featuredApps.map(app=><button className={'featured-card '+app.tone} key={app.id} onClick={()=>setSelected(app)}><span className="featured-icon"><AppIcon app={app}/></span><span className="featured-copy"><small>{app.category}</small><b>{app.name}</b><span>{app.url?'Explore now':'Discover project'}</span></span><ArrowUpRight className="featured-arrow" size={17}/></button>)}</div>
   </section>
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
    <div className="app-grid">{filtered.map(a=><AppCard key={a.id} app={a} onOpen={setSelected}/>)}</div>
    {filtered.length===0&&<div className="empty"><Search/><b>{activeNav==='Saved'?'No saved apps yet':query?'No matching apps found':'No apps available for this device'}</b><span>{activeNav==='Saved'?'Open an app and select Save app to add it to this collection.':query?'Try a different app name or category.':'Try another device or browse all apps.'}</span>{activeNav==='Saved'&&<button className="empty-action" onClick={()=>{setActiveNav('Apps');setCategory('All apps')}}>Explore apps <ArrowUpRight size={14}/></button>}</div>}
   </section>

   <section className="safety"><ShieldCheck/><span><b>Browse freely. No untested APKs are promoted.</b><small>Install ACTIVE as a web app now. Android downloads will appear only after signing, security checks and representative physical-phone testing.</small></span><a href="https://prynceonline.github.io/Prynce/" aria-label="Open ACTIVE web app">Open ACTIVE</a></section>
  </main>
  {shareFeedback&&<div className="share-feedback" role="status" aria-live="polite">{shareFeedback}</div>}
  <footer><a className="brand" href="#"><span className="brand-logo"><svg className="active-mark" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M256 70 445 440H344L256 258 168 440H67L256 70ZM256 190 218 280H294L256 190Z"/><circle cx="302" cy="365" r="25" fill="#F4B72D"/></svg></span><span>ACTIVE<small>by PRYNCE</small></span></a><span>Discover more. Do more.</span><nav className="legal-links" aria-label="Legal information"><a href="https://prynceonline.github.io/Prynce/privacy-policy.html" target="_blank" rel="noreferrer">Privacy Policy</a><a href="https://prynceonline.github.io/Prynce/delete-account.html" target="_blank" rel="noreferrer">Delete Account</a></nav><small>© {new Date().getFullYear()} Prynce · Independent app discovery platform</small></footer>
  <button className="mobile-install-fab" onClick={installApp} disabled={appInstalled}><Download size={18}/><span>{appInstalled?"ACTIVE installed":"Download ACTIVE"}</span></button>
  <nav className="bottom-nav"><button className={activeNav==='Home'?'on':''} onClick={()=>{setActiveNav('Home');setCategory('For you')}}><Home/><span>Home</span></button><button className={activeNav==='Entertainment'?'on':''} onClick={()=>{setActiveNav('Entertainment');setCategory('Entertainment')}}><Tv/><span>Entertainment</span></button><button className={activeNav==='Apps'?'on':''} onClick={()=>{setActiveNav('Apps');setCategory('All apps')}}><Grid3X3/><span>Apps</span></button><button className={activeNav==='Saved'?'on':''} onClick={()=>{setActiveNav('Saved');setCategory('All apps');setQuery('')}}><UserRound/><span>Saved</span></button><button onClick={()=>setDeveloperHubOpen(true)}><UserRound/><span>Developers</span></button></nav>
  {developerHubOpen&&<DeveloperHub onClose={()=>setDeveloperHubOpen(false)}/>}
  {installHelp&&<div className="modal-backdrop" onClick={()=>setInstallHelp(false)}><div className="app-modal install-help" role="dialog" aria-modal="true" aria-labelledby="install-dialog-title" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setInstallHelp(false)} aria-label="Close install help"><X/></button><div className="modal-head"><span className="brand-logo"><svg className="active-mark" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M256 70 445 440H344L256 258 168 440H67L256 70ZM256 190 218 280H294L256 190Z"/><circle cx="302" cy="365" r="25" fill="#F4B72D"/></svg></span><div><h2 id="install-dialog-title">Install ACTIVE</h2><span>Keep the app on your home screen</span></div></div><ol><li><b>Android:</b> Open this page in Chrome, tap the <b>⋮</b> menu, choose <b>Install app</b> or <b>Add to Home screen</b>, then confirm.</li><li><b>iPhone or iPad:</b> Open this page in Safari, tap <b>Share</b>, choose <b>Add to Home Screen</b>, then tap <b>Add</b>.</li><li><b>Computer:</b> In a supported Chrome or Edge browser, use the install icon in the address bar or browser menu.</li></ol><p className="install-help-note">ACTIVE installs as a web app from this official website. No APK is needed, and the same link works across supported phones, tablets and computers. If your browser does not offer installation, you can still use ACTIVE directly on the website.</p><div className="modal-actions"><button className="install-button" onClick={()=>setInstallHelp(false)}>Got it</button></div></div></div>}
  {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="app-modal" role="dialog" aria-modal="true" aria-labelledby="app-dialog-title" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)} aria-label="Close app details"><X/></button><div className="modal-head"><AppIcon app={selected} large/><div><h2 id="app-dialog-title">{selected.name}</h2><span>{selected.category} · {selected.kind}</span></div></div><p>{selected.summary}</p><div className="modal-meta"><span><ShieldCheck size={15}/> {selected.url?'Website available':'Release in development'}</span><span><Globe2 size={15}/> Free to access</span><span><UserRound size={15}/> Publisher: Prynce</span></div><div className="modal-platforms"><b>Available on</b>{selected.devices.map(platform=><span key={platform}>{platform}</span>)}</div><div className="modal-description">ACTIVE listing status: <b>{selected.status}</b>. {selected.downloadUrl&&!isStoreApp?'A published release is available. Check the publisher and release details before installing.':selected.downloadUrl&&isStoreApp?'This release is listed on the ACTIVE website. The store-distributed app does not download or install other apps.':selected.url?'You can open the current project website.':'The app listing is being prepared for release.'}</div><div className="modal-actions">{selected.downloadUrl&&!isStoreApp?<a className="install-button" href={selected.downloadUrl} target="_blank" rel="noreferrer" download><Download size={16}/> Download release</a>:selected.url?<a className="install-button" href={selected.url} target="_blank" rel="noreferrer">Open project <ArrowUpRight size={16}/></a>:selected.downloadUrl&&isStoreApp?<a className="install-button" href="https://prynceonline.github.io/Prynce/" target="_blank" rel="noreferrer">View on ACTIVE website <ArrowUpRight size={16}/></a>:<button className="install-button disabled" disabled>Release in development</button>}<button className="save-button share-app-button" onClick={()=>shareContent(selected)}><Share2 size={15}/> Share app</button><button className="save-button" onClick={()=>save(selected.id)}>{saved.includes(selected.id)?'Saved ✓':'Save app'}</button></div></div></div>}
 </div>;
}
createRoot(document.getElementById('root')).render(<AppStore/>);

