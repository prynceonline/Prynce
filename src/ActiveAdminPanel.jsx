import React, { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, CheckCircle2, XCircle, Clock3 } from 'lucide-react';

export default function ActiveAdminPanel({ supabase, onClose }) {
  const [data, setData] = useState({ submissions: [], uploads: [], audit: [], verifications: [] });
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setMessage('');
    try {
      const { data: result, error } = await supabase.functions.invoke('active-admin-review', { method: 'GET' });
      if (error) throw error;
      if (!result || !Array.isArray(result.submissions) || !Array.isArray(result.uploads) || !Array.isArray(result.audit) || !Array.isArray(result.verifications)) {
        throw new Error('Administrator service returned an unexpected response. Please retry.');
      }
      setData(result);
    } catch (error) {
      setMessage(error?.message || 'Could not load administrator data. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const review = async (submission, status) => {
    setBusyId(submission.id); setMessage('');
    try {
      const { error } = await supabase.functions.invoke('active-admin-review', {
        body: {
          action: 'review_submission',
          submission_id: submission.id,
          status,
          reviewer_notes: notes[submission.id] || ''
        }
      });
      if (error) throw error;
      setMessage('Review status saved and recorded in the audit trail.');
      await load();
    } catch (error) {
      setMessage(error?.message || 'Review action failed. Please retry.');
    } finally {
      setBusyId(null);
    }
  };

  const panel = { border:'1px solid #dcd7f2', borderRadius:14, padding:14, background:'#fbfaff', display:'grid', gap:12 };
  const button = { border:0, borderRadius:8, padding:'8px 11px', fontWeight:700, cursor:'pointer', font:'inherit', fontSize:12 };

  return <section style={panel} aria-label="ACTIVE administrator review">
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
      <span style={{display:'flex',alignItems:'center',gap:8,fontWeight:800}}><ShieldCheck size={18}/> Administrator review</span>
      <span style={{display:'flex',gap:7}}>
        <button type="button" onClick={load} disabled={loading} aria-label="Refresh administrator queue" style={{...button,background:'#eeeaff',color:'#30276f',opacity:loading ? 0.6 : 1,cursor:loading ? 'wait' : 'pointer'}}><RefreshCw size={13}/> {loading?'Refreshing…':'Refresh'}</button>
        <button type="button" onClick={onClose} style={{...button,background:'#fff',color:'#514b65',border:'1px solid #ddd'}}>Close</button>
      </span>
    </header>
    {loading ? <p style={{fontSize:13,color:'#666'}}>Loading moderation queue…</p> : <>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',fontSize:12}}>
        <b>{data.submissions.length} submissions</b><b>{data.uploads.length} private uploads</b><b>{data.audit.length} recent audit events</b>
      </div>
      {data.submissions.length===0 ? <p style={{fontSize:13,color:'#777'}}>No submissions are waiting in the queue.</p> : data.submissions.map(item=><article key={item.id} style={{background:'#fff',border:'1px solid #e8e5f0',borderRadius:11,padding:12,display:'grid',gap:8}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><b>{item.app_name}</b><span style={{fontSize:11,fontWeight:700,color:'#5c4b9a'}}>{item.status.replace('_',' ')}</span></div>
        <small style={{color:'#777'}}>Developer {item.developer_id} · {item.category} · {new Date(item.created_at).toLocaleString()}</small>
        {item.summary&&<p style={{margin:0,fontSize:13,fontWeight:650,lineHeight:1.5}}>{item.summary}</p>}<p style={{margin:0,fontSize:13,lineHeight:1.5}}>{item.notes}</p>
        {item.package_id&&<small>Package: {item.package_id}</small>}
        {item.source_repository&&<a href={item.source_repository} target="_blank" rel="noreferrer" style={{fontSize:12}}>Source repository</a>}
        {item.website_url&&<a href={item.website_url} target="_blank" rel="noreferrer" style={{fontSize:12}}>Developer website</a>}
        <textarea rows="2" maxLength="4000" value={notes[item.id]??item.reviewer_notes??''} onChange={e=>setNotes(v=>({...v,[item.id]:e.target.value}))} placeholder="Reviewer notes for the developer" style={{width:'100%',boxSizing:'border-box',border:'1px solid #ddd',borderRadius:8,padding:9,font:'inherit',fontSize:12}}/>
        <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
          <button type="button" disabled={busyId===item.id} onClick={()=>review(item,'under_review')} style={{...button,background:'#eeeaff',color:'#42347d'}}><Clock3 size={13}/> Mark reviewing</button>
          <button type="button" disabled={busyId===item.id} onClick={()=>review(item,'approved')} style={{...button,background:'#e5f5eb',color:'#17643a'}}><CheckCircle2 size={13}/> Approve listing</button>
          <button type="button" disabled={busyId===item.id} onClick={()=>review(item,'rejected')} style={{...button,background:'#fff0ef',color:'#a3332d'}}><XCircle size={13}/> Reject</button>
        </div>
      </article>)}
      <div style={{borderTop:'1px solid #e5e1ef',paddingTop:10}}>
        <b style={{fontSize:13}}>Private uploads</b>
        {data.uploads.length===0?<p style={{fontSize:12,color:'#777'}}>No uploaded packages.</p>:data.uploads.map(file=><p key={file.id} style={{fontSize:12,margin:'7px 0',color:'#5d586d'}}>{file.original_file_name} · {(file.file_size_bytes/1048576).toFixed(1)} MB · {file.status}{file.sha256?' · SHA-256 recorded':''}</p>)}
        <div style={{marginTop:10}}>
          <b style={{fontSize:12}}>Automated verification evidence</b>
          {data.verifications.length===0?<p style={{fontSize:12,color:'#777'}}>No verification reports recorded yet. Automated checks do not approve or publish releases.</p>:data.verifications.slice(0,12).map(run=><p key={run.id} style={{fontSize:11,color:'#625d73',margin:'7px 0',lineHeight:1.5}}>
            <b>{run.result.replace('_',' ')}</b> · Upload {run.upload_id.slice(0,8)} · {new Date(run.created_at).toLocaleString()}
            {run.package_id?<> · {run.package_id}</>:null}
            {run.sha256?<> · SHA-256 {run.sha256.slice(0,12)}…</>:null}
            {run.signer_certificate_sha256?<> · Signer {run.signer_certificate_sha256.slice(0,12)}…</>:null}
          </p>)}
        </div>
        <small style={{color:'#777'}}>Automated evidence is not a complete security guarantee or administrator approval. APKs remain private; public release publishing is not enabled.</small>
      </div>
      <div style={{borderTop:'1px solid #e5e1ef',paddingTop:10}}>
        <b style={{fontSize:13}}>Recent audit trail</b>
        {data.audit.slice(0,8).map(entry=><p key={entry.id} style={{fontSize:11,color:'#777',margin:'6px 0'}}>{entry.action.replace('_',' ')} · {new Date(entry.created_at).toLocaleString()}</p>)}
      </div>
    </>}
    {message&&<p role="alert" aria-live="polite" style={{margin:0,padding:9,borderRadius:8,background:'#f1effb',color:'#332a72',fontSize:12}}>{message}</p>}
  </section>;
}
