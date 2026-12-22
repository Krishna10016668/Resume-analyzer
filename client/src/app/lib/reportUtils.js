export function getRoadmapPreview(rawDays) {
  const trimmed = String(rawDays ?? "").trim();
  if (!trimmed) {
    return "Default: 30-60-90 day roadmap (3 phases across 90 days).";
  }
  if (!/^\d+$/.test(trimmed)) {
    return "Enter a whole number of days (minimum 1).";
  }
  const days = Number.parseInt(trimmed, 10);
  if (days < 1) return "Minimum duration is 1 day.";
  if (days > 365) return "Maximum duration is 365 days.";
  if (days === 1) return "1-day rapid triage plan (Day 1).";
  if (days === 2) return "2-day sprint plan (Day 1, Day 2).";
  if (days === 90) return "Standard 30-60-90 day roadmap (Days 1–30, Days 31–60, Days 61–90).";
  const p1 = Math.max(1, Math.round(days / 3));
  const p2 = Math.max(p1 + 1, Math.round((days * 2) / 3));
  const fmt = (s, e) => (s === e ? `Day ${s}` : `Days ${s}–${e}`);
  return `${days}-day custom plan: ${fmt(1, p1)}, ${fmt(p1 + 1, p2)}, ${fmt(p2 + 1, days)}.`;
}

export function normalizeReport(raw) {
  if (!raw) return null;

  const roadmapDays = Number(raw.roadmapDays) > 0 ? Number(raw.roadmapDays) : 90;
  const score = typeof raw.gapScore === "number"
    ? raw.gapScore
    : typeof raw.score === "number"
      ? raw.score
      : 0;

  const rawMissing = raw.missingSkills ?? raw.skills ?? [];
  const missingSkills = Array.isArray(rawMissing)
    ? rawMissing.map((item) => {
        if (item && typeof item === "object") {
          return {
            skill: String(item.skill || "").trim(),
            importance: item.importance || "Important",
            reason: String(item.reason || "").trim(),
            action: String(item.action || "").trim(),
          };
        }
        return {
          skill: String(item || "").trim(),
          importance: "Important",
          reason: "",
          action: "",
        };
      }).filter((item) => item.skill)
    : String(rawMissing)
        .split(/\n|,|•|·|-(?=\s)|\d+\.\s/)
        .map((s) => s.trim())
        .filter((s) => s.length > 3)
        .map((skill) => ({ skill, importance: "Important", reason: "", action: "" }));

  const matchedSkills = Array.isArray(raw.matchedSkills)
    ? raw.matchedSkills.map((s) => String(s).trim()).filter(Boolean)
    : [];

  let roadmapPhases = [];
  if (Array.isArray(raw.roadmapPhases) && raw.roadmapPhases.length > 0) {
    roadmapPhases = raw.roadmapPhases.map((p) => ({
      dayRange: String(p.dayRange || "").trim(),
      title: String(p.title || "").trim(),
      description: String(p.description || "").trim(),
      deliverables: Array.isArray(p.deliverables)
        ? p.deliverables.map((d) => String(d).trim()).filter(Boolean)
        : [],
    })).filter((p) => p.description || p.title);
  } else {
    const legacy = [
      { dayRange: "Days 1–30", title: "The Foundation", description: raw.roadmap30 },
      { dayRange: "Days 31–60", title: "Integration & Practice", description: raw.roadmap60 },
      { dayRange: "Days 61–90", title: "Strategic Impact & Interviews", description: raw.roadmap90 },
    ].filter((p) => p.description);
    roadmapPhases = legacy.map((p) => ({ ...p, deliverables: [] }));
  }

  return {
    id: raw.id || null,
    shareId: raw.shareId || null,
    isShared: Boolean(raw.isShared),
    jobDescription: raw.jobDescription || "",
    score,
    matchedSkills,
    missingSkills,
    missingSkillsText: raw.missingSkillsText || "",
    summary: raw.summary || "No summary provided.",
    roadmapDays,
    roadmapPhases,
    createdAt: raw.createdAt || null,
  };
}

export function getScoreMeta(score) {
  if (score >= 80) {
    return {
      color: "var(--accent-cyan)",
      label: "Highly Compatible",
      subtitle: "Your resume shows strong alignment with the key requirements for this role.",
    };
  }
  if (score >= 50) {
    return {
      color: "var(--accent-orange)",
      label: "Moderate Match",
      subtitle: "Solid foundation with a few skill gaps to address before applying.",
    };
  }
  return {
    color: "var(--accent-red)",
    label: "Needs Improvement",
    subtitle: "Significant skill gaps detected. Focus on the roadmap below to improve your match.",
  };
}

export function buildReportMarkdown(report) {
  const { label } = getScoreMeta(report.score);
  const dateStr = report.createdAt
    ? new Date(report.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

  const roadmapTitle = report.roadmapDays === 90
    ? "30-60-90 Day Technical Roadmap"
    : `${report.roadmapDays}-Day Action Roadmap`;

  const lines = [
    `# Expert Analyzer — Resume Match Report`,
    ``,
    `- **Date:** ${dateStr}`,
    `- **Match Score:** ${report.score}% (${label})`,
    `- **Roadmap Duration:** ${report.roadmapDays} ${report.roadmapDays === 1 ? "day" : "days"}`,
    ``,
    `## Target Job Description`,
    report.jobDescription ? report.jobDescription : "_Not provided_",
    ``,
    `## Semantic Match Summary`,
    report.summary,
    ``,
  ];

  if (report.matchedSkills.length > 0) {
    lines.push(`## Matched Strengths`);
    report.matchedSkills.forEach((skill) => {
      lines.push(`- ${skill}`);
    });
    lines.push(``);
  }

  lines.push(`## Skill Gaps Identified`);
  if (report.missingSkills.length > 0) {
    report.missingSkills.forEach((item, idx) => {
      lines.push(`### ${idx + 1}. ${item.skill} (${item.importance})`);
      if (item.reason) lines.push(`- **Why it matters:** ${item.reason}`);
      if (item.action) lines.push(`- **What to do:** ${item.action}`);
      lines.push(``);
    });
  } else {
    lines.push(`_No major skill gaps listed._`, ``);
  }

  lines.push(`## ${roadmapTitle}`);
  report.roadmapPhases.forEach((phase) => {
    lines.push(`### ${phase.dayRange}${phase.title ? ` — ${phase.title}` : ""}`);
    if (phase.description) lines.push(phase.description);
    if (phase.deliverables && phase.deliverables.length > 0) {
      lines.push(`**Deliverables:**`);
      phase.deliverables.forEach((d) => lines.push(`- ${d}`));
    }
    lines.push(``);
  });

  lines.push(`---`);
  lines.push(`Generated with Expert Analyzer`);
  return lines.join("\n");
}

export function downloadReportFile(report) {
  const markdown = buildReportMarkdown(report);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const datePart = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `resume-analysis-${report.roadmapDays}d-${report.score}pct-${datePart}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function getOrCreateShareUrl({ report, getToken }) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  if (report.isShared && report.shareId) {
    return `${origin}/share/${report.shareId}`;
  }

  if (!report.id) {
    throw new Error("Share link unavailable because this report was not saved to the database.");
  }

  if (!getToken) {
    throw new Error("Please sign in to create a share link.");
  }

  const token = await getToken();
  if (!token) {
    throw new Error("Please sign in to create a share link.");
  }

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
  const res = await fetch(`${API_URL}/analyses/${encodeURIComponent(report.id)}/share`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok || !data.shareId) {
    throw new Error(data.error || "Could not create share link.");
  }
  return `${origin}/share/${data.shareId}`;
}
