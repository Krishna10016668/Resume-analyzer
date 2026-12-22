"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  downloadReportFile,
  getOrCreateShareUrl,
  normalizeReport,
} from "../lib/reportUtils";

const IMPORTANCE_CLASS = {
  Critical: "badge-red",
  Important: "badge-orange",
  "Nice to Have": "badge-purple",
};

export default function HistoryTab() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [toast, setToast] = useState(null);
  const [sharingId, setSharingId] = useState(null);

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
        if (!cancelled) setError("Could not connect to database. Is the backend running?");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchHistory();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, getToken]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleShareRecord = async (record) => {
    const report = normalizeReport(record);
    if (!report || sharingId) return;
    setSharingId(record.id);
    try {
      const shareUrl = await getOrCreateShareUrl({ report, getToken });
      const shareData = { url: shareUrl };

      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        try {
          await navigator.share(shareData);
          showToast("Link shared! ✓");
        } catch (err) {
          if (err.name !== "AbortError") {
            await navigator.clipboard.writeText(shareUrl);
            showToast("Share link copied! ✓");
          }
        }
      } else {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Share link copied! ✓");
      }

      if (shareUrl) {
        const shareId = shareUrl.split("/share/")[1];
        setHistory(prev => prev.map(item =>
          item.id === record.id ? { ...item, shareId, isShared: true } : item
        ));
      }
    } catch (err) {
      showToast(err.message || "Could not share report.");
    } finally {
      setSharingId(null);
    }
  };

  const handleDownloadRecord = (record) => {
    const report = normalizeReport(record);
    if (!report) return;
    downloadReportFile(report);
    showToast("Report downloaded! ✓");
  };

  const showLoading = !isLoaded || (isSignedIn && loading);
  const displayError = isLoaded && !isSignedIn ? "Please log in to view your scan history." : error;

  const filtered = history.filter(r =>
    r.jobDescription.toLowerCase().includes(search.toLowerCase()) ||
    r.summary.toLowerCase().includes(search.toLowerCase())
  );

  const ScoreRing = ({ score, size = 44 }) => {
    const r = (size - 8) / 2;
    const c = 2 * Math.PI * r;
    const color = score >= 80 ? "var(--accent-cyan)" : score >= 50 ? "var(--accent-orange)" : "var(--accent-red)";
    return (
      <div className="score-ring-container" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.06)" strokeWidth="3" fill="none"/>
          <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="3" fill="none" strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} strokeLinecap="round"/>
        </svg>
        <span className="score-ring-text" style={{ fontSize: 11, fontWeight: 800 }}>{score}%</span>
      </div>
    );
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="animate-fade-in-up stagger-children" style={{ paddingTop: 8 }}>
      {toast && (
        <div style={{ position: 'fixed', top: 20, right: 20, background: 'var(--bg-card)', padding: '10px 20px', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.35)', zIndex: 1000, fontSize: 13, fontWeight: 600, color: 'var(--accent-cyan)', border: '1px solid var(--accent-cyan)' }}>
          {toast}
        </div>
      )}

      <h1 style={{ fontSize: 32, fontWeight: 800, margin: '0 0 8px' }}>Scan History</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '0 0 24px', lineHeight: 1.6 }}>
        Review your past resume scans, alignment scores, and expert recommendations.
      </p>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 12 }}>
        <svg width="16" height="16" fill="none" stroke="var(--text-muted)" strokeWidth="2" viewBox="0 0 24 24" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input className="search-bar" placeholder="Search by role or company..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* States */}
      {showLoading && <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>Loading history...</div>}
      {displayError && <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, padding: 14 }}><p style={{ color: 'var(--accent-red)', fontSize: 13, fontWeight: 600, margin: 0 }}>{displayError}</p></div>}
      {!showLoading && !displayError && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          <svg width="48" height="48" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ marginBottom: 12, opacity: 0.5 }}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <p style={{ fontWeight: 600 }}>No analysis found</p>
          <p style={{ fontSize: 13 }}>Run your first scan to see results here.</p>
        </div>
      )}

      {/* History Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filtered.map((record, i) => {
          const report = normalizeReport(record);
          return (
            <div key={record.id} className="history-card animate-fade-in-up" style={{ animationDelay: `${i * 0.05}s` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    {new Date(record.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}
                  </span>
                  <h3 style={{ fontSize: 18, fontWeight: 700, margin: '8px 0 4px', lineHeight: 1.3 }}>
                    {record.jobDescription.substring(0, 45)}{record.jobDescription.length > 45 ? '...' : ''}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', color: 'var(--text-muted)', fontSize: 12, marginTop: 8 }}>
                    <span className="badge badge-green" style={{ fontSize: 10, padding: '2px 8px' }}>● Analyzed</span>
                    <span className="badge badge-cyan" style={{ fontSize: 10, padding: '2px 8px' }}>
                      {report.roadmapDays === 90 ? "30-60-90 Plan" : `${report.roadmapDays}-Day Plan`}
                    </span>
                    {report.isShared && (
                      <span className="badge badge-purple" style={{ fontSize: 10, padding: '2px 8px' }}>Shared</span>
                    )}
                  </div>
                </div>
                <ScoreRing score={report.score} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                <button onClick={() => toggleExpand(record.id)} style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}>
                  {expandedId === record.id ? 'HIDE REPORT' : 'VIEW REPORT'} <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d={expandedId === record.id ? "M18 15l-6-6-6 6" : "M5 12h14M12 5l7 7-7 7"}/></svg>
                </button>
              </div>

              {/* Expanded Report */}
              {expandedId === record.id && (
                <div className="animate-fade-in" style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-card)' }}>
                  {/* Quick Actions */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                    <button
                      className="btn-secondary"
                      disabled={sharingId === record.id}
                      onClick={() => handleShareRecord(record)}
                      style={{ fontSize: 11, padding: '6px 12px' }}
                    >
                      {sharingId === record.id ? "Creating link..." : "Share Link"}
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => handleDownloadRecord(record)}
                      style={{ fontSize: 11, padding: '6px 12px', background: 'rgba(52,211,153,0.1)', color: 'var(--accent-green)', borderColor: 'rgba(52,211,153,0.25)' }}
                    >
                      Download (.md)
                    </button>
                  </div>

                  {/* Summary */}
                  <div style={{ marginBottom: 16 }}>
                    <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Summary</h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.7, margin: 0 }}>{report.summary}</p>
                  </div>

                  {/* Matched Strengths */}
                  {report.matchedSkills.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                      <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-green)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Matched Strengths</h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {report.matchedSkills.map((skill, si) => (
                          <span key={si} className="badge badge-green" style={{ textTransform: 'none', fontSize: 11, fontWeight: 600, letterSpacing: 0 }}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Missing Skills */}
                  <div style={{ marginBottom: 16 }}>
                    <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-orange)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Missing Skills</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {report.missingSkills.map((item, mi) => (
                        <div key={mi} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: '10px 12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{item.skill}</span>
                            {item.reason && (
                              <span className={`badge ${IMPORTANCE_CLASS[item.importance] || 'badge-orange'}`} style={{ fontSize: 9, padding: '2px 7px' }}>
                                {item.importance}
                              </span>
                            )}
                          </div>
                          {item.reason && (
                            <p style={{ color: 'var(--text-secondary)', fontSize: 12, lineHeight: 1.55, margin: '6px 0 0' }}>{item.reason}</p>
                          )}
                          {item.action && (
                            <p style={{ color: 'var(--accent-cyan)', fontSize: 12, lineHeight: 1.55, margin: '4px 0 0' }}>
                              <strong>Next step:</strong> {item.action}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Roadmap */}
                  <div>
                    <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-purple)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {report.roadmapDays === 90 ? "30-60-90 Day Roadmap" : `${report.roadmapDays}-Day Roadmap`}
                    </h4>
                    <div className="timeline">
                      {report.roadmapPhases.map((phase, pi) => {
                        const color = pi === 0 ? "var(--accent-cyan)" : pi === 1 ? "var(--accent-purple)" : "var(--accent-green)";
                        return (
                          <div className="timeline-item" key={pi}>
                            <span style={{ fontSize: 12, fontWeight: 700, color }}>
                              {phase.dayRange}{phase.title ? ` — ${phase.title}` : ""}
                            </span>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6, margin: '4px 0 0' }}>
                              {phase.description}
                            </p>
                            {phase.deliverables && phase.deliverables.length > 0 && (
                              <ul className="roadmap-deliverables">
                                {phase.deliverables.map((d, di) => (
                                  <li key={di}>{d}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ height: 32 }}/>
    </div>
  );
}
