import { GraphScroll } from "./GraphScroll";

// Lightweight radial relation graph rendered as pure SVG (works in SSR and client).

export type GNode = { id: string; label: string; group: string; href?: string };

const PALETTE = ["#8b9cff", "#3ecf8e", "#f5b84b", "#ff6b6b", "#b18cff", "#4cc9f0", "#f78fb3", "#9ad06b", "#ffa94d", "#63e6be", "#a5b4fc", "#e599f7"];

export function groupColors(groups: string[]) {
  const m: Record<string, string> = {};
  [...new Set(groups)].forEach((g, i) => (m[g] = PALETTE[i % PALETTE.length]!));
  return m;
}

function trunc(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export function RelationGraph({ center, nodes, max = 48, title }: { center: string; nodes: GNode[]; max?: number; title?: string }) {
  const W = 860;
  const H = 520;
  const cx = W / 2;
  const cy = H / 2;
  const shown = nodes.slice(0, max);
  const colors = groupColors(shown.map((n) => n.group));
  // two rings when crowded
  const inner = shown.length > 18 ? Math.ceil(shown.length * 0.4) : shown.length;
  const pts = shown.map((n, i) => {
    const ring = i < inner ? 0 : 1;
    const count = ring === 0 ? inner : shown.length - inner;
    const idx = ring === 0 ? i : i - inner;
    const a = (idx / Math.max(count, 1)) * Math.PI * 2 - Math.PI / 2 + (ring ? Math.PI / Math.max(count, 1) : 0);
    const rx = ring === 0 ? 170 : 310;
    const ry = ring === 0 ? 135 : 215;
    return { n, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, c: Math.cos(a), s: Math.sin(a) };
  });

  return (
    <div className="graph-wrap">
      <GraphScroll>
      <svg className="graph" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title || `Relation graph for ${center}`}>
        {pts.map((p) => (
          <line key={`e-${p.n.id}`} className="edge" x1={cx} y1={cy} x2={p.x} y2={p.y} strokeWidth={1} opacity={0.7} />
        ))}
        {pts.map((p) => {
          const body = (
            <g>
              <circle cx={p.x} cy={p.y} r={7} fill={colors[p.n.group]} stroke="var(--surface)" strokeWidth={2} />
              <text
                x={p.x + p.c * 12}
                y={p.y + p.s * 12 + 4}
                textAnchor={Math.abs(p.c) < 0.25 ? "middle" : p.c > 0 ? "start" : "end"}
                dy={Math.abs(p.c) < 0.25 ? (p.s < 0 ? -4 : 8) : 0}
                fontSize={11.5}
              >
                {trunc(p.n.label, 16)}
              </text>
            </g>
          );
          return p.n.href ? (
            <a key={p.n.id} href={p.n.href} target="_blank" rel="noopener noreferrer">
              <title>{`${p.n.label} (${p.n.group})`}</title>
              {body}
            </a>
          ) : (
            <g key={p.n.id}>
              <title>{`${p.n.label} (${p.n.group})`}</title>
              {body}
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={34} fill="var(--accent)" opacity={0.18} />
        <circle cx={cx} cy={cy} r={22} fill="var(--accent)" />
        <text x={cx} y={cy + 52} textAnchor="middle" fontSize={14} fontWeight={650}>
          {trunc(center, 32)}
        </text>
        {shown.length === 0 && (
          <text x={cx} y={cy - 50} textAnchor="middle" fontSize={13} style={{ fill: "var(--muted)" }}>
            No linked entities yet
          </text>
        )}
      </svg>
      </GraphScroll>
      <div className="legend">
        {Object.entries(colors).map(([g, c]) => (
          <span key={g}>
            <i style={{ background: c }} />
            {g}
          </span>
        ))}
        {nodes.length > max && <span>+{nodes.length - max} more not shown</span>}
      </div>
    </div>
  );
}
