import React from 'react';
import { getStatDeficitReport } from '../engine/rpg';
import type { AppState } from '../engine/types';

interface HexRadarProps {
  state: AppState;
  selectedStatId: string;
  onSelectStat: (statId: string) => void;
  size?: 'compact' | 'large';
}

export const HexRadar: React.FC<HexRadarProps> = ({ state, selectedStatId, onSelectStat, size = 'large' }) => {
  const { items, targetLevel, maxLv, weakest } = getStatDeficitReport(state);
  const n = items.length;
  const cx = 180;
  const cy = 152;
  const maxR = size === 'large' ? 104 : 88;
  const scaleMax = Math.max(5, targetLevel + 1, maxLv);

  const pt = (i: number, ratio: number): [number, number] => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const ringLevels = [0.25, 0.5, 0.75, 1];
  const targetRatio = Math.min(1, targetLevel / scaleMax);
  const targetPts = items.map((_, i) => pt(i, targetRatio).join(',')).join(' ');
  const dataPts = items.map((it, i) => pt(i, Math.max(0.14, it.level / scaleMax)).join(',')).join(' ');

  return (
    <div className="hex-radar-wrap">
      <svg viewBox="0 0 360 304" className="hex-radar-svg" role="img" aria-label="6축 스탯 육각형 레이더">
        <defs>
          <radialGradient id="hexFillGrad" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.42)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.08)" />
          </radialGradient>
        </defs>

        {/* Grid Rings */}
        {ringLevels.map((r, idx) => (
          <polygon
            key={idx}
            points={items.map((_, i) => pt(i, r).join(',')).join(' ')}
            fill={idx % 2 === 0 ? 'rgba(148, 163, 184, 0.03)' : 'none'}
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth={idx === 3 ? 1.4 : 1}
          />
        ))}

        {/* Axes */}
        {items.map((it, i) => {
          const [x, y] = pt(i, 1);
          const isSelected = selectedStatId === it.cat.id;
          return (
            <line
              key={it.cat.id}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke={it.isDeficit ? 'rgba(239, 68, 68, 0.42)' : isSelected ? it.cat.color : 'rgba(148, 163, 184, 0.18)'}
              strokeWidth={it.isDeficit || isSelected ? 1.6 : 1}
            />
          );
        })}

        {/* Target Benchmark Dashed Ring */}
        <polygon
          points={targetPts}
          fill="none"
          stroke="rgba(245, 185, 66, 0.65)"
          strokeWidth="1.4"
          strokeDasharray="5 4"
        />

        {/* Deficit Gap Lines (from actual vertex out to target ring) */}
        {items.map((it, i) => {
          if (!it.isDeficit) return null;
          const [x1, y1] = pt(i, Math.max(0.14, it.level / scaleMax));
          const [x2, y2] = pt(i, targetRatio);
          return (
            <line
              key={`gap-${it.cat.id}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#EF4444"
              strokeWidth="2.8"
              strokeDasharray="4 3"
              opacity="0.9"
            />
          );
        })}

        {/* Actual Stat Polygon */}
        <polygon
          points={dataPts}
          fill="url(#hexFillGrad)"
          stroke="#38BDF8"
          strokeWidth="2.2"
        />

        {/* Vertex Nodes */}
        {items.map((it, i) => {
          const ratio = Math.max(0.14, it.level / scaleMax);
          const [vx, vy] = pt(i, ratio);
          return (
            <g key={`node-${it.cat.id}`}>
              {it.isDeficit && (
                <circle cx={vx} cy={vy} r="10" fill="rgba(239, 68, 68, 0.22)" className="deficit-pulse" />
              )}
              <circle
                cx={vx}
                cy={vy}
                r={it.isDeficit ? 5 : 4}
                fill={it.isDeficit ? '#EF4444' : it.cat.color}
                stroke="#050811"
                strokeWidth="1.6"
              />
            </g>
          );
        })}

        {/* Clickable Axis Labels with Deficit Callout */}
        {items.map((it, i) => {
          const [lx, ly] = pt(i, 1.31);
          const isSelected = selectedStatId === it.cat.id;
          return (
            <g
              key={`lbl-${it.cat.id}`}
              transform={`translate(${lx}, ${ly})`}
              className="hex-axis-btn"
              onClick={() => onSelectStat(selectedStatId === it.cat.id ? 'all' : it.cat.id)}
            >
              <rect
                x="-36"
                y="-20"
                width="72"
                height="40"
                rx="4"
                fill={isSelected ? 'rgba(56, 189, 248, 0.16)' : it.isDeficit ? 'rgba(239, 68, 68, 0.12)' : 'rgba(10, 17, 34, 0.72)'}
                stroke={isSelected ? '#38BDF8' : it.isDeficit ? 'rgba(239, 68, 68, 0.65)' : 'rgba(148, 163, 184, 0.22)'}
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="-4"
                textAnchor="middle"
                fill={it.isDeficit ? '#FCA5A5' : '#E2E8F0'}
                fontFamily="JetBrains Mono, monospace"
                fontSize="10.5"
                fontWeight="800"
              >
                {it.cat.code} · {it.cat.name}
              </text>
              <text
                x="0"
                y="12"
                textAnchor="middle"
                fill={it.isDeficit ? '#EF4444' : it.cat.color}
                fontFamily="JetBrains Mono, monospace"
                fontSize="10.5"
                fontWeight="700"
              >
                LV.{it.level}{it.isDeficit ? ` (-${it.gap})` : ' OK'}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Bottom Legend / Deficit Alert */}
      <div className="hex-legend-bar">
        <div className="hex-legend-items">
          <span><i className="lg-line target" />목표 LV.{targetLevel}</span>
          <span><i className="lg-line deficit" />부족 경고</span>
        </div>
        {weakest && weakest.isDeficit && (
          <button
            type="button"
            className="deficit-alert-btn"
            onClick={() => onSelectStat(weakest.cat.id)}
          >
            보완 필요: {weakest.cat.code} {weakest.cat.name} (-{weakest.gap} LV)
          </button>
        )}
      </div>
    </div>
  );
};
