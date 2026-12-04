import React from 'react';
import type { ArchitectureEstimateResult } from '../engines/architectureConfigurator';
import type { Locale } from '../engines/types';

interface ArchitectureBlueprintSvgProps {
  result: ArchitectureEstimateResult;
  locale: Locale;
  printFriendly?: boolean;
}

const LAYER_COLUMNS: Array<{
  layer: 'edge' | 'gateway' | 'compute' | 'data';
  x: number;
  labelVi: string;
  labelEn: string;
}> = [
  { layer: 'edge', x: 24, labelVi: '01 · EDGE & UI', labelEn: '01 · EDGE & UI' },
  { layer: 'gateway', x: 208, labelVi: '02 · ZERO-TRUST', labelEn: '02 · ZERO-TRUST' },
  { layer: 'compute', x: 392, labelVi: '03 · COMPUTE', labelEn: '03 · COMPUTE' },
  { layer: 'data', x: 576, labelVi: '04 · DATA & PAY', labelEn: '04 · DATA & PAY' },
];

export const ArchitectureBlueprintSvg: React.FC<ArchitectureBlueprintSvgProps> = ({
  result,
  locale,
  printFriendly = false,
}) => {
  const toneStroke = (tone: 'accent' | 'cyan' | 'emerald' | 'neutral', active: boolean) => {
    if (printFriendly) {
      if (!active) return '#cbd5e1';
      if (tone === 'accent') return '#d44115';
      if (tone === 'cyan') return '#0369a1';
      if (tone === 'emerald') return '#15803d';
      return '#64748b';
    }
    if (!active) return 'var(--border-hairline)';
    if (tone === 'accent') return 'var(--accent)';
    if (tone === 'cyan') return 'var(--cyan)';
    if (tone === 'emerald') return 'var(--emerald)';
    return 'var(--border-strong)';
  };

  const toneFill = (tone: 'accent' | 'cyan' | 'emerald' | 'neutral', active: boolean) => {
    if (printFriendly) {
      if (!active) return '#f8fafc';
      if (tone === 'accent') return '#fff7ed';
      if (tone === 'cyan') return '#f0f9ff';
      if (tone === 'emerald') return '#f0fdf4';
      return '#f8fafc';
    }
    if (!active) return 'var(--bg-canvas)';
    if (tone === 'accent') return 'var(--accent-soft)';
    if (tone === 'cyan') return 'var(--cyan-soft)';
    if (tone === 'emerald') return 'var(--emerald-soft)';
    return 'var(--bg-elevated)';
  };

  const bgFill = printFriendly ? '#ffffff' : 'var(--bg-canvas)';
  const gridStroke = printFriendly ? '#e2e8f0' : 'var(--border-hairline)';
  const titleInk = printFriendly ? '#0f172a' : 'var(--ink-primary)';
  const subInk = printFriendly ? '#475569' : 'var(--ink-secondary)';
  const mutedInk = printFriendly ? '#64748b' : 'var(--ink-muted)';
  const lineAccent = printFriendly ? '#d44115' : 'var(--accent)';
  const lineCyan = printFriendly ? '#0369a1' : 'var(--cyan)';

  return (
    <svg
      viewBox="0 0 760 328"
      className="h-auto w-full select-none"
      role="img"
      aria-label={
        locale === 'vi'
          ? `Sơ đồ kiến trúc trực tiếp ${result.backendCore.label.vi} cho ${result.vertical.label.vi}`
          : `Live architecture blueprint for ${result.backendCore.label.en} ${result.vertical.label.en}`
      }
      data-testid={printFriendly ? 'a4-blueprint-svg' : 'live-blueprint-svg'}
    >
      <defs>
        <pattern id={printFriendly ? 'bp-grid-print' : 'bp-grid-live'} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke={gridStroke} strokeWidth="0.6" opacity="0.45" />
        </pattern>
        <marker
          id={printFriendly ? 'arrow-print' : 'arrow-live'}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={lineCyan} />
        </marker>
      </defs>

      {/* Backdrop Canvas */}
      <rect x="0" y="0" width="760" height="328" rx="14" fill={bgFill} />
      <rect
        x="0"
        y="0"
        width="760"
        height="328"
        rx="14"
        fill={`url(#${printFriendly ? 'bp-grid-print' : 'bp-grid-live'})`}
      />

      {/* Top Header Strip */}
      <text
        x="24"
        y="26"
        fill={lineAccent}
        fontSize="10"
        fontWeight="700"
        fontFamily="'JetBrains Mono', monospace"
        letterSpacing="1.2"
      >
        TVT LIVE ARCHITECTURE TOPOLOGY · {result.backendCore.shortTag.toUpperCase()}
      </text>
      <text
        x="736"
        y="26"
        textAnchor="end"
        fill={mutedInk}
        fontSize="10"
        fontWeight="700"
        fontFamily="'JetBrains Mono', monospace"
      >
        {result.targetRps.toLocaleString('en-US')}+ RPS · p99 &lt;= {result.p99LatencyMs}ms · {result.availabilitySla}
      </text>
      <line x1="24" y1="36" x2="736" y2="36" stroke={gridStroke} strokeWidth="1" />

      {/* Horizontal Flow Connectors Between Layers */}
      {[184, 368, 552].map((xStart, idx) => (
        <g key={xStart}>
          <line
            x1={xStart}
            y1="112"
            x2={xStart + 22}
            y2="112"
            stroke={idx === 1 ? lineAccent : lineCyan}
            strokeWidth="1.75"
            markerEnd={`url(#${printFriendly ? 'arrow-print' : 'arrow-live'})`}
          />
          <line
            x1={xStart}
            y1="210"
            x2={xStart + 22}
            y2="210"
            stroke={lineCyan}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            markerEnd={`url(#${printFriendly ? 'arrow-print' : 'arrow-live'})`}
          />
          {/* Cross-layer diagonal bus */}
          <line
            x1={xStart}
            y1="126"
            x2={xStart + 22}
            y2="196"
            stroke={gridStroke}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        </g>
      ))}

      {/* 4 Architectural Tier Columns */}
      {LAYER_COLUMNS.map((col) => {
        const colNodes = result.blueprintNodes.filter((n) => n.layer === col.layer);
        return (
          <g key={col.layer}>
            <text
              x={col.x + 80}
              y="58"
              textAnchor="middle"
              fill={mutedInk}
              fontSize="9.5"
              fontWeight="700"
              fontFamily="'JetBrains Mono', monospace"
              letterSpacing="0.8"
            >
              {locale === 'vi' ? col.labelVi : col.labelEn}
            </text>

            {colNodes.map((node, rowIdx) => {
              const y = rowIdx === 0 ? 72 : 170;
              const stroke = toneStroke(node.tone, node.active);
              const fill = toneFill(node.tone, node.active);
              return (
                <g key={node.id}>
                  <rect
                    x={col.x}
                    y={y}
                    width="160"
                    height="78"
                    rx="11"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={node.active ? '1.6' : '1'}
                    strokeDasharray={node.active ? undefined : '4 3'}
                  />
                  {/* Status Dot */}
                  <circle
                    cx={col.x + 14}
                    cy={y + 18}
                    r="3.5"
                    fill={node.active ? stroke : mutedInk}
                  />
                  <text
                    x={col.x + 24}
                    y={y + 21}
                    fill={node.active ? stroke : mutedInk}
                    fontSize="8.5"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {node.active ? 'ENABLED' : 'STANDARD'}
                  </text>
                  <text
                    x={col.x + 12}
                    y={y + 44}
                    fill={titleInk}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="'Be Vietnam Pro', sans-serif"
                  >
                    {node.title}
                  </text>
                  <text
                    x={col.x + 12}
                    y={y + 62}
                    fill={subInk}
                    fontSize="9.5"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {node.subtitle}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Bottom Telemetry Status Ribbon */}
      <rect
        x="24"
        y="268"
        width="712"
        height="42"
        rx="10"
        fill={printFriendly ? '#f8fafc' : 'var(--bg-surface)'}
        stroke={gridStroke}
        strokeWidth="1"
      />
      <text
        x="40"
        y="293"
        fill={titleInk}
        fontSize="10.5"
        fontWeight="700"
        fontFamily="'JetBrains Mono', monospace"
      >
        STACK: {result.backendCore.stackSummary}
      </text>
      <text
        x="720"
        y="293"
        textAnchor="end"
        fill={lineAccent}
        fontSize="10.5"
        fontWeight="700"
        fontFamily="'JetBrains Mono', monospace"
      >
        SPRINT: {result.sprintDays}D · CI &gt;= {result.ciTargetTests} TESTS
      </text>
    </svg>
  );
};
