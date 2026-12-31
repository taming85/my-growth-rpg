import React from 'react';
import { getStatDeficitReport } from '../engine/rpg';
import type { AppState } from '../engine/types';

interface HexRadarProps {
  state: AppState;
  selectedStatId: string;
  onSelectStat: (statId: string) => void;
}

export const HexRadar: React.FC<HexRadarProps> = ({ state, selectedStatId, onSelectStat }) => {
  const { items, targetLevel, maxLv, weakest } = getStatDeficitReport(state);
  const n = items.length;
  const cx = 180;
  const cy = 152;
  const maxR = 100;
  const scaleMax = Math.max(5, targetLevel + 1, maxLv);

  const pt = (i: number, ratio: number): [number, number] => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const targetRatio = Math.min(1, targetLevel / scaleMax);
  const targetPts = items.map((_, i) => pt(i, targetRatio).join(',')).join(' ');
  const dataPts = items.map((it, i) => pt(i, Math.max(0.14, it.level / scaleMax)).join(',')).join(' ');

  return (
    <div className="hex-card">
      <div className="hex-card-head">
        <div>
          <div className="hex-title">6대 밸런스 레이더</div>
          <div className="hex-sub">목표 Lv.{targetLevel} 기준으로 부족한 영역을 표시해요</div>
        </div>
        {weakest && weakest.isDeficit && (
          <button type="button" className="hex-weak-pill" onClick={() => onSelectStat(weakest.cat.id)}>
            {weakest.cat.name} -{weakest.gap} Lv
          </button>
        )}
      </div>

      <svg viewBox="0 0 360 304" className="hex-radar-svg" role="img" aria-label="6축 스탯 육각형 차트">
        <defs>
          <radialGradient id="softHexFill" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="rgba(139, 108, 246, 0.36)" />
            <stop offset="100%" stopColor="rgba(59, 168, 234, 0.12)" />
          </radialGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((r, idx) => (
          <polygon
            key={idx}
            points={items.map((_, i) => pt(i, r).join(',')).join(' ')}
            fill={idx === 3 ? 'rgba(255,255,255,0.015)' : 'none'}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />
        ))}

        {items.map((it, i) => {
          const [x, y] = pt(i, 1);
          return (
            <line
              key={it.cat.id}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke={it.isDeficit ? 'rgba(255, 90, 101, 0.4)' : 'rgba(255,255,255,0.07)'}
              strokeWidth={it.isDeficit ? 1.4 : 1}
            />
          );
        })}

        {/* Target reference ring */}
        <polygon
          points={targetPts}
          fill="none"
          stroke="rgba(199, 242, 56, 0.55)"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />

        {/* Coral deficit gap segments */}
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
              stroke="#FF5A65"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="3 4"
            />
          );
        })}

        {/* Actual polygon */}
        <polygon
          points={dataPts}
          fill="url(#softHexFill)"
          stroke="#9B7CFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Dots */}
        {items.map((it, i) => {
          const [vx, vy] = pt(i, Math.max(0.14, it.level / scaleMax));
          return (
            <g key={`dot-${it.cat.id}`}>
              {it.isDeficit && (
                <circle cx={vx} cy={vy} r="10" fill="rgba(255, 90, 101, 0.2)" className="soft-pulse" />
              )}
              <circle
                cx={vx}
                cy={vy}
                r={it.isDeficit ? 5 : 4}
                fill={it.isDeficit ? '#FF5A65' : '#A78BFA'}
                stroke="#161922"
                strokeWidth="2"
              />
            </g>
          );
        })}

        {/* Labels */}
        {items.map((it, i) => {
          const [lx, ly] = pt(i, 1.32);
          const isSelected = selectedStatId === it.cat.id;
          return (
            <g
              key={`lbl-${it.cat.id}`}
              transform={`translate(${lx}, ${ly})`}
              className="hex-label-tap"
              onClick={() => onSelectStat(isSelected ? 'all' : it.cat.id)}
            >
              <rect
                x="-34"
                y="-19"
                width="68"
                height="38"
                rx="12"
                fill={isSelected ? '#2B2845' : it.isDeficit ? 'rgba(255, 90, 101, 0.14)' : '#1E222E'}
                stroke={isSelected ? '#9B7CFF' : it.isDeficit ? 'rgba(255, 90, 101, 0.45)' : 'rgba(255,255,255,0.06)'}
                strokeWidth="1"
              />
              <text
                x="0"
                y="-3"
                textAnchor="middle"
                fill={it.isDeficit ? '#FFC2C6' : '#F3F4F6'}
                fontSize="11.5"
                fontWeight="700"
              >
                {it.cat.name}
              </text>
              <text
                x="0"
                y="12"
                textAnchor="middle"
                fill={it.isDeficit ? '#FF6B74' : '#A7A9B8'}
                fontSize="10.5"
                fontWeight="700"
              >
                Lv.{it.level}{it.isDeficit ? ` (-${it.gap})` : ''}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="hex-legend">
        <span><i className="dot-target" />목표선</span>
        <span><i className="dot-deficit" />부족한 영역</span>
        <span><i className="dot-now" />현재 레벨</span>
      </div>
    </div>
  );
};
