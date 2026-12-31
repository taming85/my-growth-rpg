import React, { useState } from 'react';
import { Plus, X, Check } from 'lucide-react';
import { HexRadar } from './HexRadar';
import { QuestIcon } from './QuestIcon';
import { computeEffectiveXP, getStatDeficitReport, getTierMeta } from '../engine/rpg';
import type { AppState } from '../engine/types';

interface StatsViewProps {
  state: AppState;
  selectedStatId: string;
  calcStreak: number;
  todayCats: Set<string>;
  onSelectStat: (statId: string) => void;
  onLogQuest: (activityId: string) => void;
  onDeleteQuest: (activityId: string) => void;
  onOpenAddQuest: (presetCatId?: string) => void;
}

const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

export const StatsView: React.FC<StatsViewProps> = ({
  state,
  selectedStatId,
  calcStreak,
  todayCats,
  onSelectStat,
  onLogQuest,
  onDeleteQuest,
  onOpenAddQuest
}) => {
  const [manageMode, setManageMode] = useState(false);
  const report = getStatDeficitReport(state);

  // Pick a concrete focused stat for the Spotlight Tray (default to selected or weakest/first)
  const focusedId =
    selectedStatId !== 'all' && report.items.some((x) => x.cat.id === selectedStatId)
      ? selectedStatId
      : report.weakest?.cat.id || report.items[0]?.cat.id;

  const focused = report.items.find((x) => x.cat.id === focusedId) || report.items[0];
  const focusedActivities = state.activities.filter((a) => a.categoryId === focused?.cat.id);

  // Count how many activities were logged today per stat (for tiny active dot on ring)
  const todayCountByStat: Record<string, number> = {};
  const todayStr = new Date();
  const tk = `${todayStr.getFullYear()}-${String(todayStr.getMonth() + 1).padStart(2, '0')}-${String(todayStr.getDate()).padStart(2, '0')}`;
  state.logs
    .filter((l) => l.dateKey === tk)
    .forEach((l) => {
      todayCountByStat[l.categoryId] = (todayCountByStat[l.categoryId] || 0) + 1;
    });

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <h1 className="page-title">내 스탯</h1>
          <p className="page-sub">링을 탭해 진행률을 확인하고 바로 채울 수 있어요</p>
        </div>
        <button type="button" className="soft-btn lime" onClick={() => onOpenAddQuest(focused?.cat.id)}>
          <Plus size={15} /> 활동 추가
        </button>
      </div>

      {/* Top Layout: Hexagon Radar + 2x3 Tactile Radial Ring Grid */}
      <div className="stats-showcase">
        <HexRadar
          state={state}
          selectedStatId={focused?.cat.id || 'all'}
          onSelectStat={(id) => onSelectStat(id)}
        />

        <div className="stats-right-stack">
          {/* 2x3 Sculptural Radial Ring Tiles */}
          <div className="ring-grid" role="tablist" aria-label="6대 스탯 링">
            {report.items.map((it) => {
              const isSelected = it.cat.id === focused?.cat.id;
              const ringColor = it.isDeficit ? '#FF5A65' : it.cat.color;
              const dashOffset = RING_C - (Math.max(it.percent, it.xp > 0 ? 6 : 0) / 100) * RING_C;
              const doneToday = todayCountByStat[it.cat.id] || 0;

              return (
                <button
                  key={it.cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`ring-tile ${isSelected ? 'selected' : ''} ${it.isDeficit ? 'deficit' : ''}`}
                  style={{ ['--tile-color' as string]: ringColor }}
                  onClick={() => onSelectStat(it.cat.id)}
                >
                  {doneToday > 0 && (
                    <span className="ring-done-dot" title={`오늘 ${doneToday}회 완료`}>
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                  <div className="ring-svg-wrap">
                    <svg viewBox="0 0 64 64" className="stat-ring-svg" aria-hidden="true">
                      <circle
                        cx="32"
                        cy="32"
                        r={RING_R}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r={RING_R}
                        fill="none"
                        stroke={ringColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={RING_C}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 32 32)"
                        className="stat-ring-arc"
                      />
                    </svg>
                    <span className="ring-center-icon">
                      <QuestIcon name={it.cat.icon} size={20} color={isSelected || it.xp > 0 || it.isDeficit ? ringColor : '#8B92A5'} />
                    </span>
                  </div>

                  <div className="ring-label-group">
                    <span className="ring-name">{it.cat.name}</span>
                    <span className={`ring-lv tabular ${it.isDeficit ? 'deficit' : ''}`}>
                      Lv.{it.level}
                      {it.isDeficit && <em> -{it.gap}</em>}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Slim Segmented XP Distribution Bar */}
          {report.totalXp > 0 && (
            <div className="dist-strip">
              <div className="dist-head">
                <span>성장 비중</span>
                <span className="tabular">누적 {report.totalXp.toLocaleString('ko-KR')} XP</span>
              </div>
              <div className="dist-bar" role="img" aria-label="영역별 경험치 비중">
                {report.items
                  .filter((it) => it.xp > 0)
                  .map((it) => (
                    <button
                      key={it.cat.id}
                      type="button"
                      className="dist-seg"
                      style={{
                        flexGrow: it.xp,
                        background: it.cat.color
                      }}
                      title={`${it.cat.name} ${it.sharePct}%`}
                      onClick={() => onSelectStat(it.cat.id)}
                    />
                  ))}
              </div>
              <div className="dist-chips">
                {report.items
                  .filter((it) => it.xp > 0)
                  .sort((a, b) => b.xp - a.xp)
                  .slice(0, 4)
                  .map((it) => (
                    <span key={it.cat.id} className="dist-chip tabular">
                      <i style={{ background: it.cat.color }} />
                      {it.cat.name} {it.sharePct}%
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Spotlight Action Tray for Selected Stat */}
      {focused && (
        <section
          className="spotlight-tray"
          style={{ ['--spot-color' as string]: focused.isDeficit ? '#FF5A65' : focused.cat.color }}
        >
          <div className="spot-head">
            <div className="spot-identity">
              <span className="spot-icon-orb">
                <QuestIcon
                  name={focused.cat.icon}
                  size={20}
                  color={focused.isDeficit ? '#FF5A65' : focused.cat.color}
                />
              </span>
              <div>
                <div className="spot-title-row">
                  <span className="spot-title">{focused.cat.name}</span>
                  <span className="spot-lv tabular">Lv.{focused.level}</span>
                  {focused.isDeficit && (
                    <span className="spot-deficit-tag tabular">목표 대비 -{focused.gap}</span>
                  )}
                </div>
                <div className="spot-sub tabular">
                  다음 레벨까지 {Math.max(0, focused.needXp - focused.currentXp)} XP · 누적 {focused.xp.toLocaleString('ko-KR')} XP
                </div>
              </div>
            </div>

            <div className="spot-actions">
              <button
                type="button"
                className={`spot-manage-btn ${manageMode ? 'active' : ''}`}
                onClick={() => setManageMode((v) => !v)}
              >
                {manageMode ? '완료' : '관리'}
              </button>
            </div>
          </div>

          <div className="spot-track">
            <div className="spot-fill" style={{ width: `${focused.percent}%` }} />
          </div>

          <div className="spot-quest-grid">
            {focusedActivities.map((act) => {
              const afterCats = new Set(todayCats);
              afterCats.add(act.categoryId);
              const { earnedXp } = computeEffectiveXP(act.baseXp, calcStreak, afterCats.size);
              return (
                <div key={act.id} className="spot-quest-wrap">
                  <button
                    type="button"
                    className="spot-quest-chip"
                    onClick={() => onLogQuest(act.id)}
                  >
                    <div className="sq-left">
                      <span className="sq-title">{act.title}</span>
                      <span className="sq-tier">{getTierMeta(act.tier).label}</span>
                    </div>
                    <span className="sq-xp tabular">+{earnedXp}</span>
                  </button>
                  {manageMode && (
                    <button
                      type="button"
                      className="sq-del-btn"
                      aria-label={`${act.title} 삭제`}
                      onClick={() => onDeleteQuest(act.id)}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              className="spot-add-chip"
              onClick={() => onOpenAddQuest(focused.cat.id)}
            >
              <Plus size={16} />
              <span>{focused.cat.name} 활동 추가</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
