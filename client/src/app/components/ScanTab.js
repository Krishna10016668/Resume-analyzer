"use client";
import { useState, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { getRoadmapPreview, normalizeReport } from "../lib/reportUtils";

const DAY_PRESETS = [7, 14, 30, 60, 90];

export default function ScanTab({ onResult }) {
  const { isSignedIn, getToken } = useAuth();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [roadmapDays, setRoadmapDays] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (!f) return;
    if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
      setError("");
      setFile(f);
    } else {
      setError("Only PDF resumes are supported.");
    }
  };

  const handleDaysChange = (value) => {
    // Allow empty string (default 30-60-90) or digits only
    if (value === "" || /^\d+$/.test(value)) {
      setRoadmapDays(value);
    }
  };

  const handleAnalyze = async () => {
    if (!isSignedIn) { setError("Authentication required. Please sign in to analyze resumes."); return; }
    if (!file) { setError("Please upload a PDF resume first."); return; }
    if (!(file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))) {
      setError("Only PDF resumes are supported.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Resume file is too large. Maximum allowed size is 10MB.");
      return;
    }
    if (!jobDescription.trim()) { setError("Please paste a job description."); return; }

    const trimmedDays = roadmapDays.trim();
    if (trimmedDays !== "") {
      const parsedDays = Number.parseInt(trimmedDays, 10);
      if (!Number.isFinite(parsedDays) || parsedDays < 1) {
        setError("Roadmap duration must be at least 1 day.");
        return;
      }
      if (parsedDays > 365) {
        setError("Roadmap duration cannot exceed 365 days.");
        return;
      }
    }

    setError(""); setLoading(true);
    const formData = new FormData();
    formData.append("resume", file);
    formData.append("jobDescription", jobDescription);
    if (trimmedDays !== "") {
      formData.append("roadmapDays", trimmedDays);
    }

    try {
      const token = await getToken();
      if (!token) {
        setError("Authentication required. Please sign in again.");
        return;
      }
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
      const response = await fetch(`${API_URL}/analyze`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await response.json();
      if (data.error) { setError(`SERVER ERROR: ${data.error}`); }
      else {
        const analysis = data.analysis;
        if (!analysis || typeof analysis !== "object") {
          setError("SERVER ERROR: Received an invalid analysis format.");
          return;
        }
        onResult(normalizeReport(analysis));
      }
    } catch { setError("Could not connect to backend. Is the server running?"); }
    finally { setLoading(false); }
  };

  return (
    <div className="animate-fade-in-up stagger-children" style={{paddingTop:8}}>
      <h1 style={{fontSize:32,fontWeight:800,margin:'0 0 8px'}}>New Assessment</h1>
      <p style={{color:'var(--text-secondary)',fontSize:14,margin:'0 0 28px',lineHeight:1.6}}>
        Upload candidate documents, target profile, and an optional custom roadmap duration.
      </p>

      {/* Source Document */}
      <div style={{marginBottom:24}}>
        <h3 className="section-label">Source Document</h3>
        <div
          className={`upload-zone ${dragOver ? 'drag-over' : ''} ${file ? 'has-file' : ''}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <input ref={fileRef} type="file" accept=".pdf,application/pdf" onChange={e => {
            const f = e.target.files[0];
            if (!f) return;
            if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
              setError("");
              setFile(f);
            } else {
              setError("Only PDF resumes are supported.");
              e.target.value = "";
            }
          }} style={{display:'none'}} />
          {file ? (
            <>
              <svg width="32" height="32" fill="none" stroke="var(--accent-green)" strokeWidth="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <p style={{fontWeight:600,marginTop:8,marginBottom:4,color:'var(--accent-green)'}}>{file.name}</p>
              <p style={{color:'var(--text-muted)',fontSize:12,margin:0}}>Tap to change file</p>
            </>
          ) : (
            <>
              <svg width="32" height="32" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <p style={{fontWeight:600,marginTop:12,marginBottom:4}}>Drag & drop resume here</p>
              <p style={{color:'var(--text-muted)',fontSize:13,margin:'0 0 8px'}}>or tap to browse local files</p>
              <span className="badge badge-cyan" style={{fontSize:10}}>PDF (Max 10MB)</span>
            </>
          )}
        </div>
      </div>

      {/* Progress indicator when loading */}
      {loading && (
        <div className="progress-container" style={{marginBottom:24}}>
          <svg width="20" height="20" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" viewBox="0 0 24 24" style={{animation:'spin-slow 2s linear infinite',flexShrink:0}}>
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
          <div style={{flex:1}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}>
              <span style={{fontSize:13,fontWeight:600}}>Analyzing resume...</span>
              <span style={{fontSize:13,color:'var(--text-muted)'}}>Processing</span>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill" style={{width:'100%',animation:'shimmer 1.5s infinite',background:'linear-gradient(90deg,var(--accent-cyan),var(--accent-purple),var(--accent-cyan))',backgroundSize:'200% 100%'}}/>
            </div>
          </div>
        </div>
      )}

      {/* Target Requisition */}
      <div style={{marginBottom:24}}>
        <h3 className="section-label">Target Requisition</h3>
        <div className="glass-card-static" style={{padding:20}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <span style={{fontSize:11,fontWeight:700,letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--text-muted)'}}>Job Description</span>
            <button className="btn-secondary" style={{padding:'4px 10px',fontSize:11}} onClick={() => navigator.clipboard.readText().then(t => setJobDescription(t)).catch(() => {})}>
              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              Paste text
            </button>
          </div>
          <textarea
            className="input-dark"
            rows="8"
            placeholder="Paste the complete job description, requirements, and responsibilities here. Our AI will extract key parameters automatically..."
            value={jobDescription}
            onChange={e => setJobDescription(e.target.value)}
            style={{background:'var(--bg-primary)',border:'1px solid var(--border-subtle)'}}
          />
        </div>
      </div>

      {/* Custom Roadmap Duration (Optional) */}
      <div style={{marginBottom:28}}>
        <h3 className="section-label">Roadmap Duration (Optional)</h3>
        <div className="glass-card-static" style={{padding:20}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10,gap:8,flexWrap:'wrap'}}>
            <label htmlFor="roadmap-days-input" style={{fontSize:12,fontWeight:600,color:'var(--text-secondary)'}}>
              Target preparation days (min: 1, max: 365)
            </label>
            {roadmapDays !== "" && (
              <button
                type="button"
                onClick={() => setRoadmapDays("")}
                style={{background:'none',border:'none',color:'var(--accent-cyan)',fontSize:11,fontWeight:600,cursor:'pointer',padding:0}}
              >
                Reset to 30-60-90 default
              </button>
            )}
          </div>
          <input
            id="roadmap-days-input"
            type="number"
            min="1"
            max="365"
            step="1"
            inputMode="numeric"
            className="input-dark"
            placeholder="Leave empty for default 30-60-90 day roadmap"
            value={roadmapDays}
            onChange={e => handleDaysChange(e.target.value)}
            style={{background:'var(--bg-primary)',border:'1px solid var(--border-subtle)'}}
          />
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}>
            {DAY_PRESETS.map(preset => {
              const isSelected = roadmapDays === String(preset) || (roadmapDays === "" && preset === 90);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRoadmapDays(preset === 90 ? "" : String(preset))}
                  className={`preset-pill ${isSelected ? 'active' : ''}`}
                >
                  {preset === 90 ? "90d (Default)" : `${preset}d`}
                </button>
              );
            })}
          </div>
          <p style={{color:'var(--text-muted)',fontSize:12,margin:'10px 0 0',lineHeight:1.5}}>
            {getRoadmapPreview(roadmapDays)}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)',borderRadius:12,padding:14,marginBottom:20}}>
          <p style={{color:'var(--accent-red)',fontSize:13,fontWeight:600,margin:0}}>{error}</p>
        </div>
      )}

      {/* Analyze Button */}
      <button className="btn-primary" onClick={handleAnalyze} disabled={loading} style={{width:'100%',padding:'16px 24px',fontSize:16,marginBottom:32}}>
        {loading ? (
          <>
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{animation:'spin-slow 1s linear infinite'}}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/></svg>
            Analyzing Match...
          </>
        ) : (
          <>
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8M8 12h8"/></svg>
            Analyze Match
          </>
        )}
      </button>
    </div>
  );
}
