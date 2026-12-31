import React from 'react';
import { todayKey } from '../engine/rpg';
import type { LogEntry } from '../engine/types';

export const Heatmap: React.FC<{ logs: LogEntry[] }> = ({ logs }) => {
  const xpByDay: Record<string, number> = {};
  logs.forEach((l) => {
    xpByDay[l.dateKey] = (xpByDay[l.dateKey] || 0) + l.earnedXp;
  });

  // 12 weeks = 84 days
  const days: { dk: string; xp: number; isToday: boolean }[] = [];
  const tk = todayKey();
  for (let i = 83; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dk = todayKey(d);
    days.push({ dk, xp: xpByDay[dk] || 0, isToday: dk === tk });
  }

  const levelOf = (xp: number) => {
    if (xp <= 0) return 0;
    if (xp < 35) return 1;
    if (xp < 75) return 2;
    if (xp < 130) return 3;
    return 4;
  };

  return (
    <div className="heatmap-wrap">
      <div className="heatmap-grid" role="img" aria-label="최근 12주 활동 히트맵">
        {days.map((d) => (
          <div
            key={d.dk}
            className={`hm-cell lv-${levelOf(d.xp)} ${d.isToday ? 'today' : ''}`}
            title={`${d.dk}: ${d.xp} XP`}
          />
        ))}
      </div>
      <div className="heatmap-scale">
        <span>12주 전</span>
        <div className="hm-legend">
          <span>LESS</span>
          <i className="hm-cell lv-0" />
          <i className="hm-cell lv-1" />
          <i className="hm-cell lv-2" />
          <i className="hm-cell lv-3" />
          <i className="hm-cell lv-4" />
          <span>MORE</span>
        </div>
        <span>오늘</span>
      </div>
    </div>
  );
};
