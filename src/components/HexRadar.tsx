import React from 'react';
import { getStatDeficitReport } from '../engine/rpg';
import type { AppState } from '../engine/types';

interface HexRadarProps {
  state: AppState;
  selectedStatId: string;
  onSelectStat: (statId: string) => void;
}

export const HexRadar: React.FC<HexRadarProps> = ({ state, selectedStatId, onSelectStat }) => {
  const { items, targetLevel, maxLv, hasImbalance, balanceScore, weakest } = getStatDeficitReport(state);
  const n = items.length;
  const cx = 180;
  const cy = 152;
  const maxR = 100;
  const scaleMax = Math.max(4, targetLevel + 1, maxLv);

  const pt = (i: number, ratio: number): [number, number] => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const targetRatio = Math.min(1, targetLevel / scaleMax);
  const targetPts = items.map((_, i) => pt(i, targetRatio).join(',')).join(' ');
  const dataPts = items
    .map((it, i) => {
      // Show subtle partial-level extension so even Lv.1 XP feels alive on the hexagon!
      const smoothLv = it.level + it.percent / 100;
      const ratio = Math.max(0.18, Math.min(1, smoothLv / scaleMax));
      return pt(i, ratio).join(',');
    })
    .join(' ');

  return (
    <div className="hex-card">
      <div className="hex-card-head">
        <div>
          <div className="hex-title-row">
            <span className="hex-title">밸런스 레이더</span>
            <span className={`hex-score-chip tabular ${hasImbalance ? 'warn' : 'ok'}`}>
              {balanceScore}점
            </span>
          </div>
          <div className="hex-sub">
            {hasImbalance
              ? `목표 Lv.${targetLevel} 대비 ${weakest?.cat.name} 영역이 낮아요`
              : '육각형이 고르게 유지되고 있어요'}
          </div>
        </div>
        {hasImbalance && weakest?.isDeficit && (
          <button
            type="button"
            className="hex-weak-pill"
            onClick={() => onSelectStat(weakest.cat.id)}
          >
            {weakest.cat.name} -{weakest.gap} Lv
          </button>
        )}
      </div>

      <svg viewBox="0 0 360 304" className="hex-radar-svg" role="img" aria-label="6축 스탯 육각형 차트">
        <defs>
          <radialGradient id="softHexFill" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="rgba(139, 108, 246, 0.42)" />
            <stop offset="100%" stopColor="rgba(59, 168, 234, 0.14)" />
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
          const isSelected = selectedStatId === it.cat.id;
          return (
            <line
              key={it.cat.id}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke={
                isSelected
                  ? it.cat.color
                  : it.isDeficit
                    ? 'rgba(255, 90, 101, 0.42)'
                    : 'rgba(255,255,255,0.08)'
              }
              strokeWidth={isSelected ? 1.8 : it.isDeficit ? 1.3 : 1}
              opacity={isSelected ? 0.9 : 1}
            />
          );
        })}

        {/* Target ring only when real imbalance exists */}
        {hasImbalance && (
          <polygon
            points={targetPts}
            fill="none"
            stroke="rgba(199, 242, 56, 0.58)"
            strokeWidth="1.4"
            strokeDasharray="4 4"
          />
        )}

        {/* Coral deficit gap segments */}
        {hasImbalance &&
          items.map((it, i) => {
            if (!it.isDeficit) return null;
            const smoothLv = it.level + it.percent / 100;
            const [x1, y1] = pt(i, Math.max(0.18, Math.min(1, smoothLv / scaleMax)));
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

        {/* Vertex dots colored by each stat's signature hue */}
        {items.map((it, i) => {
          const smoothLv = it.level + it.percent / 100;
          const [vx, vy] = pt(i, Math.max(0.18, Math.min(1, smoothLv / scaleMax)));
          const isSelected = selectedStatId === it.cat.id;
          const dotColor = it.isDeficit ? '#FF5A65' : it.cat.color;
          return (
            <g key={`dot-${it.cat.id}`}>
              {(it.isDeficit || isSelected) && (
                <circle
                  cx={vx}
                  cy={vy}
                  r={isSelected ? 12 : 10}
                  fill={it.isDeficit ? 'rgba(255, 90, 101, 0.22)' : `${it.cat.color}33`}
                  className={it.isDeficit ? 'soft-pulse' : undefined}
                />
              )}
              <circle
                cx={vx}
                cy={vy}
                r={isSelected ? 6 : it.isDeficit ? 5 : 4.2}
                fill={dotColor}
                stroke="#161922"
                strokeWidth="2"
              />
            </g>
          );
        })}

        {/* Interactive pill labels */}
        {items.map((it, i) => {
          const [lx, ly] = pt(i, 1.32);
          const isSelected = selectedStatId === it.cat.id;
          const accent = it.isDeficit ? '#FF5A65' : it.cat.color;
          return (
            <g
              key={`lbl-${it.cat.id}`}
              transform={`translate(${lx}, ${ly})`}
              className="hex-label-tap"
              onClick={() => onSelectStat(it.cat.id)}
            >
              <rect
                x="-34"
                y="-19"
                width="68"
                height="38"
                rx="13"
                fill={isSelected ? `${accent}24` : it.isDeficit ? 'rgba(255, 90, 101, 0.12)' : '#1C202B'}
                stroke={isSelected ? accent : it.isDeficit ? 'rgba(255, 90, 101, 0.45)' : 'rgba(255,255,255,0.07)'}
                strokeWidth={isSelected ? 1.5 : 1}
              />
              <text
                x="0"
                y="-3"
                textAnchor="middle"
                fill={isSelected ? '#FFFFFF' : it.isDeficit ? '#FFC4C8' : '#E8EAF0'}
                fontSize="11.5"
                fontWeight="700"
              >
                {it.cat.name}
              </text>
              <text
                x="0"
                y="12"
                textAnchor="middle"
                fill={it.isDeficit ? '#FF707A' : accent}
                fontSize="10.5"
                fontWeight="700"
              >
                Lv.{it.level}{it.isDeficit ? ` (-${it.gap})` : ''}
              </text>
            </g>
          );
        })}
      </svg>

      {hasImbalance ? (
        <div className="hex-legend">
          <span><i className="dot-target" />목표선</span>
          <span><i className="dot-deficit" />부족한 영역</span>
          <span><i className="dot-now" />현재 레벨</span>
        </div>
      ) : (
        <div className="hex-legend subtle">
          각 꼭짓점을 눌러 영역별 진행 상태를 볼 수 있어요
        </div>
      )}
    </div>
  );
};
