"use client";
import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  downloadReportFile,
  getOrCreateShareUrl,
  getScoreMeta,
  normalizeReport,
} from "../lib/reportUtils";

const IMPORTANCE_CLASS = {
  Critical: "badge-red",
  Important: "badge-orange",
  "Nice to Have": "badge-purple",
};

export default function ResultsView({ result, onBack, onSave, isSharedView = false }) {
  const { isSignedIn, getToken } = useAuth();
  const [shareToast, setShareToast] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [shareCache, setShareCache] = useState(null);

  const report = normalizeReport(result);
  if (!report) return null;

  const { score, matchedSkills, missingSkills, summary, roadmapDays, roadmapPhases } = report;
  const reportKey = report.id || "unsaved";
  const cachedShareUrl = shareCache && shareCache.key === reportKey ? shareCache.url : null;
  const circumference = 2 * Math.PI * 70;
  const offset = circumference - (circumference * score) / 100;
  const { color: scoreColor, label: scoreLabel, subtitle: scoreSubtitle } = getScoreMeta(score);

  const roadmapTitle = roadmapDays === 90
    ? "30-60-90 Day Technical Roadmap"
    : `${roadmapDays}-Day Action Roadmap`;

  const jdPreview = report.jobDescription
    ? (report.jobDescription.length > 90 && !isSharedView
        ? `${report.jobDescription.substring(0, 90)}...`
        : report.jobDescription)
    : "Resume Analysis";

  const showToast = (msg, duration = 2800) => {
    setShareToast(msg);
    setTimeout(() => setShareToast(null), duration);
  };

  const copyToClipboard = async (text, successMsg = "Copied to clipboard! ✓") => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      showToast("Unable to copy ✗");
    }
  };

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      let shareUrl = cachedShareUrl;
      if (!shareUrl) {
        if (isSharedView && typeof window !== "undefined") {
          shareUrl = window.location.href;
        } else if (report.isShared && report.shareId && typeof window !== "undefined") {
          shareUrl = `${window.location.origin}/share/${report.shareId}`;
        } else if (!isSignedIn) {
          throw new Error("Please sign in to create a share link.");
        } else {
          shareUrl = await getOrCreateShareUrl({ report, getToken });
        }
        if (shareUrl) {
          setShareCache({ key: reportKey, url: shareUrl });
        }
      }

      if (!shareUrl) {
        throw new Error("Share link unavailable because this report was not saved to the database.");
      }

      const shareData = { url: shareUrl };

      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        try {
          await navigator.share(shareData);
          showToast("Link shared! ✓");
        } catch (err) {
          if (err.name !== "AbortError") {
            await copyToClipboard(shareUrl, "Share link copied! ✓");
          }
        }
      } else {
        await copyToClipboard(shareUrl, "Share link copied! ✓");
      }
    } catch (err) {
      showToast(err.message || "Could not generate share link.", 4500);
    } finally {
      setSharing(false);
    }
  };

  const handleDownload = () => {
    downloadReportFile(report);
    showToast("Report downloaded! ✓");
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="animate-fade-in-up stagger-children print-report" style={{ paddingTop: 8 }}>
      {shareToast && (
        <div className="no-print" style={{ position: 'fixed', top: 20, right: 20, background: 'var(--bg-card)', padding: '10px 20px', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.35)', zIndex: 1000, fontSize: 13, fontWeight: 600, color: 'var(--accent-cyan)', border: '1px solid var(--accent-cyan)' }}>
          {shareToast}
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>
            {isSharedView ? "Shared Analysis Report" : "Analysis Complete"}
          </h1>
          <span className="badge badge-cyan" style={{ fontSize: 10 }}>
            {roadmapDays === 90 ? "30-60-90 Plan" : `${roadmapDays}-Day Plan`}
          </span>
        </div>
        {report.createdAt && (
          <p style={{ color: 'var(--text-muted)', fontSize: 12, margin: '0 0 6px' }}>
            Generated on {new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        )}
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0, lineHeight: 1.5, whiteSpace: isSharedView ? 'pre-wrap' : 'normal' }}>
          {jdPreview}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28, marginTop: 16 }}>
        <button className="btn-secondary" onClick={handleShare} disabled={sharing} style={{ fontSize: 12, padding: '8px 14px' }}>
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
          {sharing ? "Creating link..." : "Share Link"}
        </button>

        <button className="btn-secondary" onClick={handleDownload} style={{ fontSize: 12, padding: '8px 14px', background: 'rgba(52,211,153,0.1)', color: 'var(--accent-green)', borderColor: 'rgba(52,211,153,0.25)' }}>
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download (.md)
        </button>

        <button className="btn-secondary" onClick={handlePrintPdf} style={{ fontSize: 12, padding: '8px 14px', background: 'rgba(139,92,246,0.12)', color: 'var(--accent-purple)', borderColor: 'rgba(139,92,246,0.25)' }}>
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          Save PDF
        </button>

        {!isSharedView && onSave && (
          <button className="btn-secondary" onClick={onSave} style={{ fontSize: 12, padding: '8px 14px', background: 'rgba(249,115,22,0.1)', color: 'var(--accent-orange)', borderColor: 'rgba(249,115,22,0.2)' }}>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            View History
          </button>
        )}

        {!isSharedView && onBack && (
          <button className="btn-secondary" onClick={onBack} style={{ fontSize: 12, padding: '8px 14px' }}>
            New Scan
          </button>
        )}
      </div>

      {/* Shareable URL Banner after sharing */}
      {cachedShareUrl && (
        <div className="no-print glass-card-static" style={{ padding: '10px 14px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderColor: 'rgba(6,182,212,0.35)' }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-cyan)', marginBottom: 2 }}>
              Public Share Link Ready
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {cachedShareUrl}
            </div>
          </div>
          <button
            className="btn-secondary"
            style={{ fontSize: 11, padding: '6px 10px', flexShrink: 0 }}
            onClick={() => copyToClipboard(cachedShareUrl, "Link copied! ✓")}
          >
            Copy URL
          </button>
        </div>
      )}

      {/* Score Ring */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32 }}>
        <div className="score-ring-container" style={{ width: 160, height: 160, marginBottom: 16 }}>
          <svg width="160" height="160" viewBox="0 0 160 160">
            <circle cx="80" cy="80" r="70" stroke="rgba(255,255,255,0.06)" strokeWidth="8" fill="none"/>
            <circle cx="80" cy="80" r="70" stroke={scoreColor} strokeWidth="8" fill="none"
              strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 1.5s ease-out', filter: `drop-shadow(0 0 8px ${scoreColor}40)` }}/>
          </svg>
          <div className="score-ring-text">
            <span style={{ fontSize: 40, fontWeight: 800 }}>{score}%</span>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, fontWeight: 600 }}>Match</p>
          </div>
        </div>
        <span style={{ fontSize: 18, fontWeight: 700, color: scoreColor }}>{scoreLabel}</span>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, textAlign: 'center', maxWidth: 360, marginTop: 4 }}>
          {scoreSubtitle}
        </p>
      </div>

      {/* Semantic Match Summary */}
      <div className="glass-card-static print-card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <svg width="18" height="18" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Semantic Match Summary</h3>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.75, margin: 0 }}>{summary}</p>
      </div>

      {/* Matched Strengths */}
      {matchedSkills.length > 0 && (
        <div className="glass-card-static print-card" style={{ padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <svg width="18" height="18" fill="none" stroke="var(--accent-green)" strokeWidth="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Matched Strengths</h3>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {matchedSkills.map((skill, i) => (
              <span key={i} className="badge badge-green" style={{ textTransform: 'none', fontSize: 12, fontWeight: 600, letterSpacing: 0 }}>
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Skill Gaps */}
      <div className="glass-card-static print-card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <svg width="18" height="18" fill="none" stroke="var(--accent-orange)" strokeWidth="2" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Skill Gaps Identified</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {missingSkills.length > 0 ? missingSkills.map((item, i) => (
            <div key={i} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: item.reason || item.action ? 8 : 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{item.skill}</span>
                {item.reason && (
                  <span className={`badge ${IMPORTANCE_CLASS[item.importance] || 'badge-orange'}`} style={{ fontSize: 10, padding: '2px 8px' }}>
                    {item.importance}
                  </span>
                )}
              </div>
              {item.reason && (
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6, margin: '0 0 6px' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Why it matters:</strong> {item.reason}
                </p>
              )}
              {item.action && (
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                  <strong style={{ color: 'var(--accent-cyan)' }}>What to do:</strong> {item.action}
                </p>
              )}
            </div>
          )) : (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: 0 }}>No major skill gaps listed.</p>
          )}
        </div>
      </div>

      {/* Custom-Day Action Roadmap */}
      <div className="glass-card-static print-card" style={{ padding: 20, marginBottom: 32 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px' }}>{roadmapTitle}</h3>
        <div className="timeline">
          {roadmapPhases.map((phase, index) => {
            const badgeClass = index === 0 ? "badge-cyan" : index === 1 ? "badge-purple" : "badge-green";
            return (
              <div className="timeline-item" key={index}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className={`badge ${badgeClass}`} style={{ fontSize: 10, padding: '2px 8px' }}>
                    {phase.dayRange}
                  </span>
                  {phase.title && (
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {phase.title}
                    </span>
                  )}
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.65, margin: '4px 0 0' }}>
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
  );
}
