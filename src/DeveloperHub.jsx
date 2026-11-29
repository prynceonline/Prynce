import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { X, UserRound, UploadCloud, ShieldCheck } from 'lucide-react';
import ActiveAdminPanel from './ActiveAdminPanel.jsx';

const supabase = createClient(
  'https://hgpiiwigenzggopznpwk.supabase.co',
  'sb_publishable_8W01g_xTbZJa4yw9VsFBMQ_UnW4OtDh'
);

export default function DeveloperHub({ onClose }) {
  const [session, setSession] = useState(null);
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [publisherName, setPublisherName] = useState('');
  const [publisherEmail, setPublisherEmail] = useState('');
  const [publisherWebsite, setPublisherWebsite] = useState('');
  const [supportUrl, setSupportUrl] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [website, setWebsite] = useState('');
  const [appName, setAppName] = useState('');
  const [summary, setSummary] = useState('');
  const [packageId, setPackageId] = useState('');
  const [category, setCategory] = useState('Productivity');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [apkFiles, setApkFiles] = useState({});
  const [uploads, setUploads] = useState([]);
  const [uploadingId, setUploadingId] = useState(null);
  const [adminAccess, setAdminAccess] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    (async () => {
      const { data: profile } = await supabase.from('active_developer_profiles')
        .select('user_id,display_name,website_url,public_contact_email,support_url')
        .eq('user_id', session.user.id).maybeSingle();
      if (!profile) {
        setPublisherWebsite('');
        setPublisherEmail('');
        setSupportUrl('');
        const displayName = session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || 'Developer';
        const { error } = await supabase.from('active_developer_profiles')
          .insert({ user_id: session.user.id, display_name: displayName });
        if (error) setMessage(error.message);
        setPublisherName(displayName);
      } else {
        setPublisherName(profile.display_name || '');
        setPublisherWebsite(profile.website_url || '');
        setPublisherEmail(profile.public_contact_email || '');
        setSupportUrl(profile.support_url || '');
      }
      const { data, error } = await supabase.from('active_app_submissions')
        .select('id,app_name,summary,category,status,created_at,reviewer_notes')
        .order('created_at', { ascending: false });
      if (error) setMessage(error.message);
      else setSubmissions(data || []);
      const { data: uploadRows, error: uploadError } = await supabase.from('active_app_uploads')
        .select('id,submission_id,original_file_name,file_size_bytes,status,created_at,sha256')
        .order('created_at', { ascending: false });
      if (uploadError) setMessage(uploadError.message);
      else setUploads(uploadRows || []);
    })();
  }, [session]);

  useEffect(() => {
    if (!session?.user) { setAdminAccess(false); setAdminOpen(false); return; }
    let active = true;
    supabase.functions.invoke('active-admin-review', { method: 'GET' })
      .then(({ data, error }) => { if (active) setAdminAccess(!error && !!data?.role); })
      .catch(() => { if (active) setAdminAccess(false); });
    return () => { active = false; };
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

  const savePublisherProfile = async (event) => {
    event.preventDefault();
    if (!session?.user) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.from('active_developer_profiles').upsert({
        user_id: session.user.id,
        display_name: publisherName.trim(),
        website_url: publisherWebsite.trim() || null,
        public_contact_email: publisherEmail.trim() || null,
        support_url: supportUrl.trim() || null
      }, { onConflict: 'user_id' });
      if (error) throw error;
      const { data: approvedApps, error: appsError } = await supabase.from('active_apps')
        .select('id').eq('developer_id', session.user.id).eq('status', 'approved');
      if (appsError) throw appsError;
      if (approvedApps?.length) {
        const contacts = approvedApps.map(app => ({
          app_id: app.id,
          developer_id: session.user.id,
          publisher_name: publisherName.trim(),
          public_contact_email: publisherEmail.trim() || null,
          developer_website: publisherWebsite.trim() || null,
          support_url: supportUrl.trim() || null
        }));
        const { error: contactsError } = await supabase.from('active_app_publisher_contacts')
          .upsert(contacts, { onConflict: 'app_id' });
        if (contactsError) throw contactsError;
        setMessage('Publisher profile saved and applied to your approved app listings.');
      } else {
        setMessage('Publisher profile saved. It will appear publicly when you have an approved app listing.');
      }
    } catch (error) { setMessage(error.message || 'Could not save publisher details.'); }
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
        summary: summary.trim(),
        package_id: packageId.trim() || null,
        category,
        source_repository: source.trim() || null,
        website_url: website.trim() || null,
        notes: notes.trim()
      });
      if (error) throw error;
      setMessage('Submission received. It is pending review and is not published or downloadable yet.');
      setAppName(''); setSummary(''); setPackageId(''); setSource(''); setWebsite(''); setNotes('');
      const { data } = await supabase.from('active_app_submissions')
        .select('id,app_name,summary,category,status,created_at,reviewer_notes')
        .order('created_at', { ascending: false });
      setSubmissions(data || []);
    } catch (error) { setMessage(error.message || 'Could not submit this app.'); }
    finally { setBusy(false); }
  };

  const uploadApk = async (submission) => {
    const file = apkFiles[submission.id];
    if (!file || !session?.user) return;
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setMessage('Please choose an Android APK file.');
      return;
    }
    if (file.size <= 0 || file.size > 100 * 1024 * 1024) {
      setMessage('APK files must be smaller than 100 MB.');
      return;
    }
    setUploadingId(submission.id); setMessage('');
    const storagePath = `${session.user.id}/${submission.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.apk`;
    try {
      const { error: storageError } = await supabase.storage.from('active-app-releases')
        .upload(storagePath, file, { contentType: 'application/vnd.android.package-archive', upsert: false });
      if (storageError) throw storageError;
      const { data: uploadRow, error: recordError } = await supabase.from('active_app_uploads').insert({
        submission_id: submission.id,
        developer_id: session.user.id,
        storage_path: storagePath,
        original_file_name: file.name.slice(0, 255),
        file_size_bytes: file.size,
        mime_type: 'application/vnd.android.package-archive'
      }).select('id,submission_id,original_file_name,file_size_bytes,status,created_at,sha256').single();
      if (recordError) {
        await supabase.storage.from('active-app-releases').remove([storagePath]);
        throw recordError;
      }
      setUploads(current => [uploadRow, ...current]);
      setApkFiles(current => ({ ...current, [submission.id]: null }));
      setMessage('APK uploaded privately. It is awaiting file verification and administrator review; it is not publicly downloadable.');
    } catch (error) {
      setMessage(error.message || 'APK upload failed. Please try again.');
    } finally { setUploadingId(null); }
  };

  const deleteDeveloperAccount = async () => {
    if (deleteConfirmation !== 'DELETE' || !session?.user) return;
    setDeletingAccount(true); setMessage('');
    try {
      const { error } = await supabase.functions.invoke('active-delete-account', { body: { confirm: 'DELETE' } });
      if (error) throw error;
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      setSession(null); setAdminAccess(false); setAdminOpen(false);
      setDeleteOpen(false); setDeleteConfirmation('');
      setMode('signin'); setPassword('');
      setMessage('Your ACTIVE developer account and associated submissions and private uploads have been deleted.');
    } catch (error) { setMessage(error.message || 'Account deletion failed. Please try again.'); }
    finally { setDeletingAccount(false); }
  };

  const field = { width:'100%', padding:'12px 13px', border:'1px solid #d9d8e8', borderRadius:10, font:'inherit', boxSizing:'border-box', background:'#fff', color:'#211b59' };
  const label = { display:'grid', gap:6, fontSize:13, fontWeight:650, color:'#35324d' };
  const button = { border:0, borderRadius:10, padding:'12px 16px', background:'#30276f', color:'#fff', fontWeight:700, cursor:'pointer', font:'inherit' };

  return <div role="dialog" aria-modal="true" aria-label="ACTIVE Developer Hub" onClick={onClose}
    style={{position:'fixed',inset:0,zIndex:1000,background:'rgba(14,12,36,.62)',display:'grid',placeItems:'center',padding:16}}>
    <section onClick={e=>e.stopPropagation()} style={{width:'min(100%,620px)',maxHeight:'90vh',overflow:'auto',background:'#fff',borderRadius:20,padding:22,boxShadow:'0 24px 80px #0004',color:'#211b59'}}>
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,marginBottom:18}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}><span style={{width:42,height:42,borderRadius:12,display:'grid',placeItems:'center',background:'#eeeaff'}}><UserRound/></span><div><b style={{fontSize:19}}>ACTIVE Developer Hub</b><div style={{fontSize:12,color:'#777'}}>Account · submissions · review status · private releases</div></div></div>
        <button onClick={onClose} aria-label="Close developer hub" style={{border:0,background:'transparent',cursor:'pointer'}}><X/></button>
      </header>
      {!session ? <form onSubmit={submitAuth} style={{display:'grid',gap:13}}>
        <div style={{padding:13,borderRadius:12,background:'#f4f0ff',color:'#403477',fontSize:12,lineHeight:1.6}}><b>Developer workflow</b><div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:7,marginTop:8}}><span>1. Free account</span><span>2. Submit app details</span><span>3. Track review status</span><span>4. Upload private APK</span></div></div><p style={{fontSize:14,lineHeight:1.5,color:'#5f5c73'}}>Create a free developer account or sign in. Your submissions and private APK upload status will appear here. Email confirmation may be required.</p>
        {mode==='signup'&&<label style={label}>Developer or studio name<input required minLength="2" maxLength="80" value={name} onChange={e=>setName(e.target.value)} style={field} placeholder="Your name or studio"/></label>}
        <label style={label}>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} style={field} placeholder="you@example.com"/></label>
        <label style={label}>Password<input required type="password" minLength="8" value={password} onChange={e=>setPassword(e.target.value)} style={field} placeholder="At least 8 characters"/></label>
        <button disabled={busy} style={button}>{busy?'Please wait…':mode==='signup'?'Create developer account':'Sign in'}</button>
        <button type="button" onClick={()=>setMode(mode==='signup'?'signin':'signup')} style={{border:0,background:'transparent',color:'#5145a5',fontWeight:700,cursor:'pointer'}}>{mode==='signup'?'Already registered? Sign in':'New to ACTIVE? Create an account'}</button>
      </form> : <div style={{display:'grid',gap:16}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><span style={{fontSize:13,color:'#5f5c73'}}>Signed in as <b>{session.user.email}</b></span><span style={{display:'flex',gap:7,flexWrap:'wrap'}}>{adminAccess&&<button onClick={()=>setAdminOpen(v=>!v)} style={{border:0,background:'#eeeaff',color:'#30276f',borderRadius:9,padding:'8px 12px',fontWeight:700,cursor:'pointer'}}> {adminOpen?'Hide admin review':'Admin review'} </button>}<button onClick={()=>setDeleteOpen(v=>!v)} style={{border:'1px solid #efc8c5',background:'#fff',color:'#a3332d',borderRadius:9,padding:'8px 12px',cursor:'pointer'}}>Delete account</button><button onClick={()=>supabase.auth.signOut()} style={{border:'1px solid #dedbea',background:'#fff',borderRadius:9,padding:'8px 12px',cursor:'pointer'}}>Sign out</button></span></div>
        <form onSubmit={savePublisherProfile} style={{display:'grid',gap:10,padding:14,border:'1px solid #e8e4f1',borderRadius:13,background:'#fcfbfe'}}>
          <div><h3 style={{margin:'0 0 4px'}}>Public developer profile</h3><p style={{margin:0,fontSize:12,lineHeight:1.5,color:'#6b6677'}}>These details help users identify and contact the publisher. They are shown publicly only beside an approved app listing.</p></div>
          <label style={label}>Developer or studio name<input required minLength="2" maxLength="80" value={publisherName} onChange={e=>setPublisherName(e.target.value)} style={field} placeholder="Your public publisher name"/></label>
          <label style={label}>Public contact email<input type="email" maxLength="254" value={publisherEmail} onChange={e=>setPublisherEmail(e.target.value)} style={field} placeholder="support@example.com"/></label>
          <label style={label}>Developer website<input type="url" maxLength="500" value={publisherWebsite} onChange={e=>setPublisherWebsite(e.target.value)} style={field} placeholder="https://example.com"/></label>
          <label style={label}>Support website (optional)<input type="url" maxLength="500" value={supportUrl} onChange={e=>setSupportUrl(e.target.value)} style={field} placeholder="https://example.com/support"/></label>
          <button type="submit" disabled={busy} style={{...button,width:'fit-content'}}>{busy?'Saving…':'Save public publisher profile'}</button>
        </form>
        {deleteOpen&&<section style={{border:'1px solid #efc8c5',background:'#fff8f7',borderRadius:12,padding:14,display:'grid',gap:9}}><b style={{color:'#9c302a'}}>Permanently delete your developer account?</b><p style={{margin:0,fontSize:12,lineHeight:1.6,color:'#6c4a47'}}>This removes your account, app submissions, developer profile and private uploaded APK files. This cannot be undone. Moderation audit records are retained with the account identifier detached.</p><label style={{display:'grid',gap:5,fontSize:12,fontWeight:700}}>Type DELETE to confirm<input value={deleteConfirmation} onChange={e=>setDeleteConfirmation(e.target.value)} style={field} autoComplete="off" /></label><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" disabled={deleteConfirmation!=='DELETE'||deletingAccount} onClick={deleteDeveloperAccount} style={{...button,background:'#a3332d',opacity:deleteConfirmation==='DELETE'&&!deletingAccount?1:.55}}>{deletingAccount?'Deleting…':'Permanently delete account'}</button><button type="button" onClick={()=>{setDeleteOpen(false);setDeleteConfirmation('')}} style={{...button,background:'#fff',color:'#514b65',border:'1px solid #ddd'}}>Cancel</button></div></section>}
        {adminOpen&&adminAccess&&<ActiveAdminPanel supabase={supabase} onClose={()=>setAdminOpen(false)}/>}
        <form onSubmit={submitApp} style={{display:'grid',gap:12}}>
          <div style={{padding:13,borderRadius:12,background:'#f4f0ff',fontSize:12,lineHeight:1.6}}><b>Developer dashboard</b><div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:8}}><span style={{padding:'5px 9px',background:'#fff',borderRadius:20}}>Apps submitted: {submissions.length}</span><span style={{padding:'5px 9px',background:'#fff',borderRadius:20}}>Private uploads: {uploads.length}</span><span style={{padding:'5px 9px',background:'#fff',borderRadius:20}}>Awaiting review: {submissions.filter(x=>x.status==='submitted'||x.status==='under_review').length}</span></div></div><h3 style={{margin:'2px 0'}}>1. Submit an app</h3>
          <label style={label}>App name<input required minLength="2" maxLength="100" value={appName} onChange={e=>setAppName(e.target.value)} style={field}/></label>
          <label style={label}>Short public description<input required minLength="10" maxLength="280" value={summary} onChange={e=>setSummary(e.target.value)} style={field} placeholder="A clear one-sentence description of your app"/></label>
          <label style={label}>Category<select value={category} onChange={e=>setCategory(e.target.value)} style={field}>{['Productivity','Education','Entertainment','News','Shopping','Games','Social','Music','Tools','Lifestyle','Utilities','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label style={label}>Android package ID (optional)<input value={packageId} onChange={e=>setPackageId(e.target.value)} style={field} placeholder="com.example.app"/></label>
          <label style={label}>Website URL (optional)<input type="url" value={website} onChange={e=>setWebsite(e.target.value)} style={field} placeholder="https://example.com"/></label>
          <label style={label}>Public source repository (optional)<input type="url" value={source} onChange={e=>setSource(e.target.value)} style={field} placeholder="https://github.com/owner/repository"/></label>
          <label style={label}>What does your app do?<textarea required minLength="10" rows="3" value={notes} onChange={e=>setNotes(e.target.value)} style={{...field,resize:'vertical'}} placeholder="Describe its features, permissions and intended users."/></label>
          <button disabled={busy} style={{...button,display:'flex',justifyContent:'center',alignItems:'center',gap:8}}><UploadCloud size={17}/>{busy?'Submitting…':'Send for review'}</button>
        </form>
        <div style={{borderTop:'1px solid #eceaf3',paddingTop:12}}>
          <h3 style={{margin:'0 0 10px'}}>2. Your submissions and review progress</h3>
          {submissions.length===0?<p style={{fontSize:13,color:'#777'}}>No submissions yet.</p>:submissions.map(item=><div key={item.id} style={{padding:'10px 0',borderBottom:'1px solid #eee',display:'flex',justifyContent:'space-between',gap:12}}><span><b>{item.app_name}</b>{item.summary&&<small style={{display:'block',color:'#555'}}>{item.summary}</small>}<small style={{display:'block',color:'#777'}}>{item.category} · {new Date(item.created_at).toLocaleDateString()}</small>{item.reviewer_notes&&<small style={{display:'block',color:'#777'}}>{item.reviewer_notes}</small>}
            <div style={{display:'grid',gap:7,marginTop:9}}>
              <label style={{fontSize:12,color:'#555'}}>Android APK (max 100 MB)
                <input type="file" accept=".apk,application/vnd.android.package-archive" disabled={item.status==='rejected'||uploadingId===item.id}
                  onChange={e=>setApkFiles(current=>({...current,[item.id]:e.target.files?.[0]||null}))}
                  style={{display:'block',marginTop:5,maxWidth:'100%',fontSize:12}}/>
              </label>
              <button type="button" disabled={!apkFiles[item.id]||uploadingId===item.id||item.status==='rejected'}
                onClick={()=>uploadApk(item)} style={{...button,padding:'8px 12px',fontSize:12,width:'fit-content'}}>
                {uploadingId===item.id?'Uploading…':'Upload APK privately'}
              </button>
              {uploads.filter(upload=>upload.submission_id===item.id).map(upload=><small key={upload.id} style={{color:'#69647c'}}>
                {upload.original_file_name} · {(upload.file_size_bytes/1048576).toFixed(1)} MB · {upload.status}
              </small>)}
            </div>
          </span><span style={{fontSize:12,fontWeight:700,color:'#6656a8'}}>{item.status.replace('_',' ')}</span></div>)}
        </div>
      </div>}
      {message&&<p role="status" style={{marginTop:14,padding:12,borderRadius:10,background:'#f1effb',color:'#332a72',fontSize:13,lineHeight:1.45}}>{message}</p>}
      <p style={{display:'flex',gap:7,alignItems:'center',fontSize:11,color:'#777',marginTop:18}}><ShieldCheck size={15}/> Your submissions are private to your account. Private APK upload is enabled; files remain inaccessible to the public until server-side verification and administrator approval are complete. Public release publishing is not enabled yet.</p>
    </section>
  </div>;
}
