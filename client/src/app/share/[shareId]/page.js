"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ResultsView from "../../components/ResultsView";

export default function SharedReportPage() {
  const params = useParams();
  const shareId = params?.shareId;
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!shareId) return;
    let cancelled = false;
    const loadSharedReport = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
        const res = await fetch(`${API_URL}/share/${encodeURIComponent(shareId)}`);
        const data = await res.json();
        if (!res.ok) {
          if (!cancelled) setError(data.error || "This shared report could not be found.");
          return;
        }
        if (!cancelled) setReport(data);
      } catch {
        if (!cancelled) setError("Could not connect to the server to load this report.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadSharedReport();
    return () => { cancelled = true; };
  }, [shareId]);

  return (
    <div className="app-shell" style={{ minHeight: '100vh', padding: '0 20px 48px' }}>
      <div className="top-bar no-print">
        <Link href="/" className="top-bar-title" style={{ textDecoration: 'none' }}>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#070b14',
            fontWeight: 800,
            fontSize: 14,
          }}>
            EA
          </div>
          <span style={{ fontWeight: 700, fontSize: 16 }}>Expert Analyzer</span>
        </Link>
        <Link href="/" className="btn-primary" style={{ padding: '8px 16px', fontSize: 12, textDecoration: 'none' }}>
          Analyze Your Resume
        </Link>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
          <p style={{ fontSize: 14 }}>Loading shared report...</p>
        </div>
      )}

      {!loading && error && (
        <div className="glass-card-static" style={{ padding: 32, marginTop: 40, textAlign: 'center' }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 8px' }}>Report Unavailable</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '0 0 24px' }}>{error}</p>
          <Link href="/" className="btn-primary" style={{ textDecoration: 'none', padding: '10px 20px', fontSize: 13 }}>
            Go to Expert Analyzer
          </Link>
        </div>
      )}

      {!loading && !error && report && (
        <ResultsView result={report} isSharedView={true} />
      )}
    </div>
  );
}
