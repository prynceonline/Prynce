import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { X, UserRound, UploadCloud, ShieldCheck } from 'lucide-react';

const supabase = createClient(
  'https://hgpiiwigenzggopznpwk.supabase.co',
  'sb_publishable_8W01g_xTbZJa4yw9VsFBMQ_UnW4OtDh'
);

export default function DeveloperHub({ onClose }) {
  const [session, setSession] = useState(null);
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [website, setWebsite] = useState('');
  const [appName, setAppName] = useState('');
  const [packageId, setPackageId] = useState('');
  const [category, setCategory] = useState('Productivity');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    (async () => {
      const { data: profile } = await supabase.from('active_developer_profiles')
        .select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (!profile) {
        const displayName = session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || 'Developer';
        const { error } = await supabase.from('active_developer_profiles')
          .insert({ user_id: session.user.id, display_name: displayName });
        if (error) setMessage(error.message);
      }
      const { data, error } = await supabase.from('active_app_submissions')
        .select('id,app_name,category,status,created_at,reviewer_notes')
        .order('created_at', { ascending: false });
      if (error) setMessage(error.message);
      else setSubmissions(data || []);
    })();
  }, [session]);

  const submitAuth = async (event) => {
    event.preventDefault();
    setBusy(true); setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { display_name: name.trim() } }
        });
        if (error) throw error;
        if (data.session) setSession(data.session);
        else setMessage('Account request received. Check your email to confirm your account, then sign in here.');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setSession(data.session);
      }
    } catch (error) { setMessage(error.message || 'Could not complete sign-in.'); }
    finally { setBusy(false); }
  };

  const submitApp = async (event) => {
    event.preventDefault();
    if (!session?.user) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.from('active_app_submissions').insert({
        developer_id: session.user.id,
        app_name: appName.trim(),
        package_id: packageId.trim() || null,
        category,
        source_repository: source.trim() || null,
        website_url: website.trim() || null,
        notes: notes.trim()
      });
      if (error) throw error;
      setMessage('Submission received. It is pending review and is not published or downloadable yet.');
      setAppName(''); setPackageId(''); setSource(''); setWebsite(''); setNotes('');
      const { data } = await supabase.from('active_app_submissions')
        .select('id,app_name,category,status,created_at,reviewer_notes')
        .order('created_at', { ascending: false });
      setSubmissions(data || []);
    } catch (error) { setMessage(error.message || 'Could not submit this app.'); }
    finally { setBusy(false); }
  };

  const field = { width:'100%', padding:'12px 13px', border:'1px solid #d9d8e8', borderRadius:10, font:'inherit', boxSizing:'border-box', background:'#fff', color:'#211b59' };
  const label = { display:'grid', gap:6, fontSize:13, fontWeight:650, color:'#35324d' };
  const button = { border:0, borderRadius:10, padding:'12px 16px', background:'#30276f', color:'#fff', fontWeight:700, cursor:'pointer', font:'inherit' };

  return <div role="dialog" aria-modal="true" aria-label="ACTIVE Developer Hub" onClick={onClose}
    style={{position:'fixed',inset:0,zIndex:1000,background:'rgba(14,12,36,.62)',display:'grid',placeItems:'center',padding:16}}>
    <section onClick={e=>e.stopPropagation()} style={{width:'min(100%,620px)',maxHeight:'90vh',overflow:'auto',background:'#fff',borderRadius:20,padding:22,boxShadow:'0 24px 80px #0004',color:'#211b59'}}>
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,marginBottom:18}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}><span style={{width:42,height:42,borderRadius:12,display:'grid',placeItems:'center',background:'#eeeaff'}}><UserRound/></span><div><b style={{fontSize:19}}>ACTIVE Developer Hub</b><div style={{fontSize:12,color:'#777'}}>Submit apps for review</div></div></div>
        <button onClick={onClose} aria-label="Close developer hub" style={{border:0,background:'transparent',cursor:'pointer'}}><X/></button>
      </header>
      {!session ? <form onSubmit={submitAuth} style={{display:'grid',gap:13}}>
        <p style={{fontSize:14,lineHeight:1.5,color:'#5f5c73'}}>Create a free developer account or sign in to track your app submissions. Email confirmation may be required.</p>
        {mode==='signup'&&<label style={label}>Developer or studio name<input required minLength="2" maxLength="80" value={name} onChange={e=>setName(e.target.value)} style={field} placeholder="Your name or studio"/></label>}
        <label style={label}>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} style={field} placeholder="you@example.com"/></label>
        <label style={label}>Password<input required type="password" minLength="8" value={password} onChange={e=>setPassword(e.target.value)} style={field} placeholder="At least 8 characters"/></label>
        <button disabled={busy} style={button}>{busy?'Please wait…':mode==='signup'?'Create developer account':'Sign in'}</button>
        <button type="button" onClick={()=>setMode(mode==='signup'?'signin':'signup')} style={{border:0,background:'transparent',color:'#5145a5',fontWeight:700,cursor:'pointer'}}>{mode==='signup'?'Already registered? Sign in':'New to ACTIVE? Create an account'}</button>
      </form> : <div style={{display:'grid',gap:16}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={{fontSize:13,color:'#5f5c73'}}>Signed in as <b>{session.user.email}</b></span><button onClick={()=>supabase.auth.signOut()} style={{border:'1px solid #dedbea',background:'#fff',borderRadius:9,padding:'8px 12px',cursor:'pointer'}}>Sign out</button></div>
        <form onSubmit={submitApp} style={{display:'grid',gap:12}}>
          <h3 style={{margin:'2px 0'}}>Submit an app</h3>
          <label style={label}>App name<input required minLength="2" maxLength="100" value={appName} onChange={e=>setAppName(e.target.value)} style={field}/></label>
          <label style={label}>Category<select value={category} onChange={e=>setCategory(e.target.value)} style={field}>{['Productivity','Education','Entertainment','News','Shopping','Games','Lifestyle','Utilities','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label style={label}>Android package ID (optional)<input value={packageId} onChange={e=>setPackageId(e.target.value)} style={field} placeholder="com.example.app"/></label>
          <label style={label}>Website URL (optional)<input type="url" value={website} onChange={e=>setWebsite(e.target.value)} style={field} placeholder="https://example.com"/></label>
          <label style={label}>Public source repository (optional)<input type="url" value={source} onChange={e=>setSource(e.target.value)} style={field} placeholder="https://github.com/owner/repository"/></label>
          <label style={label}>What does your app do?<textarea required minLength="10" rows="3" value={notes} onChange={e=>setNotes(e.target.value)} style={{...field,resize:'vertical'}} placeholder="Describe its features, permissions and intended users."/></label>
          <button disabled={busy} style={{...button,display:'flex',justifyContent:'center',alignItems:'center',gap:8}}><UploadCloud size={17}/>{busy?'Submitting…':'Send for review'}</button>
        </form>
        <div style={{borderTop:'1px solid #eceaf3',paddingTop:12}}>
          <h3 style={{margin:'0 0 10px'}}>Your submissions</h3>
          {submissions.length===0?<p style={{fontSize:13,color:'#777'}}>No submissions yet.</p>:submissions.map(item=><div key={item.id} style={{padding:'10px 0',borderBottom:'1px solid #eee',display:'flex',justifyContent:'space-between',gap:12}}><span><b>{item.app_name}</b><small style={{display:'block',color:'#777'}}>{item.category} · {new Date(item.created_at).toLocaleDateString()}</small>{item.reviewer_notes&&<small style={{display:'block',color:'#777'}}>{item.reviewer_notes}</small>}</span><span style={{fontSize:12,fontWeight:700,color:'#6656a8'}}>{item.status.replace('_',' ')}</span></div>)}
        </div>
      </div>}
      {message&&<p role="status" style={{marginTop:14,padding:12,borderRadius:10,background:'#f1effb',color:'#332a72',fontSize:13,lineHeight:1.45}}>{message}</p>}
      <p style={{display:'flex',gap:7,alignItems:'center',fontSize:11,color:'#777',marginTop:18}}><ShieldCheck size={15}/> Submissions are private to your account until reviewed. Upload files and public releases are not enabled yet.</p>
    </section>
  </div>;
}
