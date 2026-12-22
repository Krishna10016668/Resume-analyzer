"use client";
import { useAuth } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function HistoryPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;
    const fetchHistory = async () => {
      try {
        const token = await getToken();
        if (!token) {
          if (!cancelled) setError("Authentication required. Please sign in.");
          return;
        }
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
        const res = await fetch(`${API_URL}/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          if (!cancelled) setError("Authentication required. Please sign in.");
          return;
        }
        if (!res.ok) throw new Error("Network error");
        const data = await res.json();
        if (!cancelled) setHistory(data);
      } catch {
        if (!cancelled) setError("Could not connect to the database. Is the backend running?");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchHistory();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, getToken]);

  const showLoading = !isLoaded || (isSignedIn && loading);
  const displayError = isLoaded && !isSignedIn ? "Please sign in to view your analysis history." : error;

  const getScoreColor = (s) => s >= 80 ? "var(--accent-cyan)" : s >= 50 ? "var(--accent-orange)" : "var(--accent-red)";

  return (
    <div style={{minHeight:'100vh',background:'var(--bg-primary)',padding:'40px 20px'}}>
      <div style={{maxWidth:800,margin:'0 auto'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:32}}>
          <div>
            <h1 style={{fontSize:28,fontWeight:800,margin:'0 0 4px'}}>Your Analysis History</h1>
            <p style={{color:'var(--text-secondary)',fontSize:14,margin:0}}>Only showing your personal analyses.</p>
          </div>
          <Link href="/" className="btn-secondary" style={{textDecoration:'none'}}>← Back</Link>
        </div>

        {showLoading && <div style={{textAlign:'center',padding:60,color:'var(--text-muted)'}}>Loading...</div>}
        {displayError && <div style={{background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)',borderRadius:12,padding:14,marginBottom:20}}><p style={{color:'var(--accent-red)',margin:0,fontWeight:600}}>{displayError}</p></div>}
        {!showLoading && !displayError && history.length === 0 && <div style={{textAlign:'center',padding:60,color:'var(--text-muted)'}}>No analyses yet.</div>}

        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          {history.map(r => (
            <div key={r.id} className="glass-card" style={{padding:20}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
                <span style={{fontSize:11,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.05em'}}>
                  {new Date(r.createdAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                </span>
                <span style={{fontSize:28,fontWeight:800,color:getScoreColor(r.gapScore)}}>{r.gapScore}%</span>
              </div>
              <h3 style={{fontSize:16,fontWeight:700,margin:'0 0 8px'}}>{r.jobDescription.substring(0,80)}{r.jobDescription.length > 80 ? '...' : ''}</h3>
              <p style={{color:'var(--text-secondary)',fontSize:13,margin:'0 0 8px',lineHeight:1.6}}>{r.summary?.substring(0,120)}...</p>
              <div style={{fontSize:12,color:'var(--text-muted)'}}>
                <strong>Missing:</strong> {(r.missingSkillsText || (Array.isArray(r.missingSkills) ? r.missingSkills.map(s => typeof s === 'object' ? s.skill : s).join(', ') : String(r.missingSkills || ''))).substring(0,120)}...
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}