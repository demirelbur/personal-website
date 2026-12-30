import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";
import type { SharePage } from "@/lib/site-metadata";

export function renderSocialImage(page: SharePage) {
  const description = page.description.length > 200
    ? `${page.description.slice(0, 197).replace(/\s+\S*$/, "")}…`
    : page.description;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: 56, background: "#0B0B0C", color: "#FFFFFF", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 52, height: 52, border: "2px solid #A78BFA", borderRadius: 12, fontSize: 24, fontWeight: 700 }}>
            {profile.initials}
          </div>
          <div style={{ display: "flex", fontSize: 24 }}>{profile.name}</div>
          <div style={{ display: "flex", marginLeft: "auto", fontSize: 20, color: "#A78BFA" }}>burakdemirel.dev</div>
        </div>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center" }}>
          <div style={{ display: "flex", color: "#A78BFA", fontSize: 18, letterSpacing: 3, textTransform: "uppercase", marginBottom: 18 }}>
            {page.category}
          </div>
          <div style={{ display: "flex", fontSize: page.title.length > 85 ? 48 : page.title.length > 45 ? 58 : 76, fontWeight: 700, lineHeight: 1.12, letterSpacing: -2 }}>
            {page.title}
          </div>
          <div style={{ display: "flex", marginTop: 24, maxWidth: 1020, fontSize: 25, lineHeight: 1.4, color: "#B3B3B8" }}>
            {description}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", borderTop: "1px solid #33333A", paddingTop: 22, fontSize: 18, color: "#94949E" }}>
          Distributed RL · Agentic AI · ML Systems
          <div style={{ display: "flex", marginLeft: "auto", width: 120, height: 4, background: "linear-gradient(90deg, #4F8CFF, #A78BFA)" }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
