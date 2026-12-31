import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  BarChart3,
  Gift,
  Clock,
  Volume2,
  VolumeX,
  Plus,
  Trash2,
  Undo2
} from 'lucide-react';
import { HeroStage3D } from './components/HeroStage3D';
import { HexRadar } from './components/HexRadar';
import { Heatmap } from './components/Heatmap';
import { QuestIcon } from './components/QuestIcon';
import { StorageAdapter } from './engine/storage';
import { SoundFX, setSoundEnabled } from './engine/audio';
import {
  DIFFICULTY_TIERS,
  HERO_SKINS,
  categoryNeedXP,
  computeEffectiveXP,
  formatTime,
  getCategoryXP,
  getLevelProgress,
  getRank,
  getStatDeficitReport,
  getStreakBonusPct,
  getStreakDays,
  getTierMeta,
  getTodayCategorySet,
  getTotalEarnedXP,
  overallNeedXP,
  todayKey,
  uid
} from './engine/rpg';
import type { AppState, DifficultyTier } from './engine/types';

type TabKey = 'quests' | 'stats' | 'rewards' | 'log';
type RewardSub = 'milestones' | 'shop' | 'skins';

export default function App() {
  const [state, setState] = useState<AppState>(() => StorageAdapter.load());
  const [tab, setTab] = useState<TabKey>('quests');
  const [rewardSub, setRewardSub] = useState<RewardSub>('milestones');
  const [filterStat, setFilterStat] = useState<string>('all');
  const [pulseKey, setPulseKey] = useState(0);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [rankUpModal, setRankUpModal] = useState<{ title: string; sub: string; bonusCoins: number; lv: number } | null>(null);
  const [showAddQuest, setShowAddQuest] = useState(false);
  const [showAddMs, setShowAddMs] = useState(false);
  const [showAddShop, setShowAddShop] = useState(false);
  const [splineDraft, setSplineDraft] = useState(state.profile.splineUrl || '');

  // Form drafts
  const [qTitle, setQTitle] = useState('');
  const [qCat, setQCat] = useState(state.categories[0]?.id || 'stat_int');
  const [qTier, setQTier] = useState<DifficultyTier>('medium');
  const [qXp, setQXp] = useState(25);

  const [msTitle, setMsTitle] = useState('');
  const [msScope, setMsScope] = useState('overall');
  const [msLv, setMsLv] = useState(10);

  const [shopTitle, setShopTitle] = useState('');
  const [shopPrice, setShopPrice] = useState(300);

  useEffect(() => {
    StorageAdapter.save(state);
    setSoundEnabled(state.profile.soundOn);
  }, [state]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const totalXp = useMemo(() => getTotalEarnedXP(state), [state]);
  const overallProg = useMemo(() => getLevelProgress(totalXp, overallNeedXP), [totalXp]);
  const rank = useMemo(() => getRank(overallProg.level), [overallProg.level]);
  const streak = useMemo(() => getStreakDays(state.logs), [state.logs]);
  const streakPct = getStreakBonusPct(streak);
  const tk = todayKey();
  const todayLogs = useMemo(() => state.logs.filter((l) => l.dateKey === tk), [state.logs, tk]);
  const todayXp = useMemo(() => todayLogs.reduce((s, l) => s + l.earnedXp, 0), [todayLogs]);
  const todayCats = useMemo(() => getTodayCategorySet(state.logs), [state.logs]);
  const deficitReport = useMemo(() => getStatDeficitReport(state), [state]);
  const calcStreak = todayLogs.length > 0 ? streak : streak + 1;

  const dailyPct = Math.min(100, Math.round((todayXp / Math.max(20, state.profile.dailyXpGoal)) * 100));
  const ringR = 58;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (dailyPct / 100) * ringC;

  const claimableCount = useMemo(
    () =>
      state.milestones.filter((m) => {
        if (m.claimed) return false;
        if (m.scope === 'overall') return overallProg.level >= m.targetLevel;
        return getLevelProgress(getCategoryXP(state, m.categoryId || ''), categoryNeedXP).level >= m.targetLevel;
      }).length,
    [state, overallProg.level]
  );

  const doneCountByAct = useMemo(() => {
    const m: Record<string, number> = {};
    todayLogs.forEach((l) => {
      m[l.activityId] = (m[l.activityId] || 0) + 1;
    });
    return m;
  }, [todayLogs]);

  const filteredActivities =
    filterStat === 'all' ? state.activities : state.activities.filter((a) => a.categoryId === filterStat);

  const handleLogQuest = (activityId: string) => {
    const act = state.activities.find((a) => a.id === activityId);
    if (!act) return;
    const cat = state.categories.find((c) => c.id === act.categoryId);

    const prevOv = overallProg.level;
    const prevCat = getLevelProgress(getCategoryXP(state, act.categoryId), categoryNeedXP).level;

    const afterCats = new Set(todayCats);
    afterCats.add(act.categoryId);
    const { earnedXp, streakPct: sp, balancePct: bp } = computeEffectiveXP(act.baseXp, calcStreak, afterCats.size);

    const nextTotalXp = totalXp + earnedXp;
    const nextOv = getLevelProgress(nextTotalXp, overallNeedXP).level;
    const nextCat = getLevelProgress(getCategoryXP(state, act.categoryId) + earnedXp, categoryNeedXP).level;

    let bonusCoins = 0;
    if (nextOv > prevOv) {
      for (let lv = prevOv + 1; lv <= nextOv; lv++) bonusCoins += 50 + lv * 10;
    }
    if (nextCat > prevCat) {
      for (let lv = prevCat + 1; lv <= nextCat; lv++) bonusCoins += 25 + lv * 5;
    }

    const entry = {
      id: uid('log'),
      activityId: act.id,
      categoryId: act.categoryId,
      title: act.title,
      baseXp: act.baseXp,
      earnedXp,
      streakPct: sp,
      balancePct: bp,
      bonusCoins,
      dateKey: tk,
      createdAt: new Date().toISOString()
    };

    setState((prev) => ({
      ...prev,
      coins: prev.coins + earnedXp + bonusCoins,
      logs: [entry, ...prev.logs]
    }));

    setPulseKey((k) => k + 1);
    setFlashId(act.id);
    setTimeout(() => setFlashId(null), 420);

    if (nextOv > prevOv || nextCat > prevCat) {
      SoundFX.rankUp();
      setRankUpModal({
        title: nextOv > prevOv ? `LV.${nextOv} AWAKENED` : `${cat?.code || 'STAT'} LV.${nextCat}`,
        sub: nextOv > prevOv && nextCat > prevCat ? `${cat?.name} 스탯 LV.${nextCat} 동시 상승` : '누적 경험치 목표 돌파',
        bonusCoins,
        lv: nextOv
      });
    } else if (todayCats.size < 3 && afterCats.size >= 3) {
      SoundFX.balance();
      notify(`BALANCE BONUS ACTIVE (+20%) // +${earnedXp} XP`);
    } else {
      SoundFX.quest();
      notify(`+${earnedXp} XP // ${act.title}`);
    }
  };

  const handleUndo = (logId: string) => {
    setState((prev) => {
      const target = prev.logs.find((l) => l.id === logId);
      if (!target) return prev;
      return {
        ...prev,
        coins: Math.max(0, prev.coins - target.earnedXp - (target.bonusCoins || 0)),
        logs: prev.logs.filter((l) => l.id !== logId)
      };
    });
    notify('기록 취소 완료');
  };

  const handleClaimMs = (id: string) => {
    setState((prev) => ({
      ...prev,
      coins: prev.coins + 50,
      milestones: prev.milestones.map((m) => (m.id === id ? { ...m, claimed: true } : m))
    }));
    SoundFX.rankUp();
    setPulseKey((k) => k + 1);
    notify('REWARD CLAIMED // +50 BONUS COINS');
  };

  const handleBuyShop = (id: string) => {
    const item = state.shopItems.find((s) => s.id === id);
    if (!item || state.coins < item.price) return notify('코인이 부족합니다');
    setState((prev) => ({
      ...prev,
      coins: prev.coins - item.price,
      coupons: [{ id: uid('cpn'), title: item.title, price: item.price, boughtAt: new Date().toISOString(), used: false }, ...prev.coupons]
    }));
    SoundFX.buy();
    notify(`쿠폰 발급 완료 // ${item.title}`);
  };

  const handleSkin = (skinId: string) => {
    const skin = HERO_SKINS.find((s) => s.id === skinId);
    if (!skin) return;
    if (state.ownedSkins.includes(skinId)) {
      setState((prev) => ({ ...prev, equippedSkin: skinId }));
      SoundFX.click();
      setPulseKey((k) => k + 1);
      return;
    }
    if (state.coins < skin.price) return notify('코인이 부족합니다');
    setState((prev) => ({
      ...prev,
      coins: prev.coins - skin.price,
      ownedSkins: [...prev.ownedSkins, skinId],
      equippedSkin: skinId
    }));
    SoundFX.buy();
    setPulseKey((k) => k + 1);
    notify(`${skin.name} 장착 완료`);
  };

  const handleAddQuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTitle.trim()) return;
    const cat = state.categories.find((c) => c.id === qCat);
    setState((prev) => ({
      ...prev,
      activities: [
        ...prev.activities,
        { id: uid('act'), categoryId: qCat, title: qTitle.trim(), tier: qTier, baseXp: Math.max(1, qXp), icon: cat?.icon || 'target' }
      ]
    }));
    setQTitle('');
    setShowAddQuest(false);
    notify('새 퀘스트 등록 완료');
  };

  const handleAddMs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    setState((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          id: uid('ms'),
          scope: msScope === 'overall' ? 'overall' : 'category',
          categoryId: msScope === 'overall' ? null : msScope,
          targetLevel: Math.max(2, msLv),
          title: msTitle.trim(),
          claimed: false
        }
      ]
    }));
    setMsTitle('');
    setShowAddMs(false);
    notify('마일스톤 등록 완료');
  };

  const handleAddShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopTitle.trim()) return;
    setState((prev) => ({
      ...prev,
      shopItems: [...prev.shopItems, { id: uid('shop'), title: shopTitle.trim(), price: Math.max(10, shopPrice) }]
    }));
    setShopTitle('');
    setShowAddShop(false);
    notify('상점 상품 추가 완료');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `levelup-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('JSON 백업 저장 완료');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setState(StorageAdapter.migrate(parsed));
        notify('백업 복원 완료');
      } catch {
        notify('올바른 JSON 파일이 아닙니다');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="hud-root">
      {toast && <div className="hud-toast">{toast}</div>}

      {/* Top System Bar */}
      <header className="sys-topbar">
        <div className="sys-brand">
          <img src="./icons/icon-192.png" alt="LEVELUP" className="sys-logo" />
          <div className="sys-title-stack">
            <span className="sys-kicker">SYSTEM // GROWTH RPG</span>
            <span className="sys-name">LEVELUP</span>
          </div>
        </div>

        <nav className="sys-nav-desktop" aria-label="주요 메뉴">
          {([
            ['quests', 'QUESTS', <CheckSquare key="q" size={15} />],
            ['stats', 'STATS', <BarChart3 key="s" size={15} />],
            ['rewards', 'REWARDS', <Gift key="r" size={15} />],
            ['log', 'LOG', <Clock key="l" size={15} />]
          ] as [TabKey, string, React.ReactNode][]).map(([k, label, icon]) => (
            <button key={k} type="button" className={`sys-nav-btn ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
              <span>
                {icon}
                {label}
                {k === 'rewards' && claimableCount > 0 && <strong style={{ color: 'var(--emerald)' }}>({claimableCount})</strong>}
              </span>
            </button>
          ))}
        </nav>

        <div className="sys-right-stats">
          <button type="button" className="sys-coin-chip" onClick={() => { setTab('rewards'); setRewardSub('shop'); }}>
            ◆ {state.coins.toLocaleString('ko-KR')} C
          </button>
          <button
            type="button"
            className="sys-icon-btn"
            aria-label="사운드 토글"
            onClick={() => setState((p) => ({ ...p, profile: { ...p.profile, soundOn: !p.profile.soundOn } }))}
          >
            {state.profile.soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button type="button" className="sys-icon-btn" aria-label="퀘스트 추가" onClick={() => setShowAddQuest(true)}>
            <Plus size={16} />
          </button>
        </div>
      </header>

      {/* Main Asymmetric Split: Left HUD Command + Right Floating 3D Character */}
      <div className="hud-arena">
        <main className="hud-main-col">
          {tab === 'quests' && (
            <>
              {/* Daily Ring + 6-Axis Deficit Hexagon */}
              <section className="status-viz-band">
                <div className="daily-ring-box">
                  <svg viewBox="0 0 150 150" className="daily-ring-svg" aria-label="일간 목표 진행률">
                    <circle cx="75" cy="75" r={ringR} fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="10" />
                    <circle
                      cx="75"
                      cy="75"
                      r={ringR}
                      fill="none"
                      stroke={dailyPct >= 100 ? '#10B981' : '#38BDF8'}
                      strokeWidth="10"
                      strokeLinecap="butt"
                      strokeDasharray={ringC}
                      strokeDashoffset={ringOffset}
                      transform="rotate(-90 75 75)"
                      style={{ transition: 'stroke-dashoffset 0.45s cubic-bezier(0.22,1,0.36,1)' }}
                    />
                    <text x="75" y="69" textAnchor="middle" fill="#F1F5F9" fontFamily="Rajdhani, sans-serif" fontWeight="700" fontSize="34">
                      {dailyPct}%
                    </text>
                    <text x="75" y="90" textAnchor="middle" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize="10.5">
                      {todayXp}/{state.profile.dailyXpGoal} XP
                    </text>
                  </svg>
                  <div className="ring-caption">
                    TODAY BALANCE <strong>{todayCats.size}/3</strong> {todayCats.size >= 3 ? '(+20% ON)' : ''}
                  </div>
                </div>

                <HexRadar state={state} selectedStatId={filterStat} onSelectStat={setFilterStat} />
              </section>

              {/* Visual Quest Medals */}
              <section>
                <div className="hud-sec-head" style={{ marginBottom: 12 }}>
                  <div>
                    <h2 className="hud-sec-title">DAILY QUESTS</h2>
                    <span className="hud-sec-sub">메달을 탭하면 즉시 XP · 코인이 지급됩니다</span>
                  </div>
                  <button type="button" className="hud-btn" onClick={() => setShowAddQuest(true)}>
                    + QUEST
                  </button>
                </div>

                <div className="stat-filter-strip" style={{ marginBottom: 12 }}>
                  <button type="button" className={`sf-tab ${filterStat === 'all' ? 'active' : ''}`} onClick={() => setFilterStat('all')}>
                    ALL
                  </button>
                  {deficitReport.items.map((it) => (
                    <button
                      key={it.cat.id}
                      type="button"
                      className={`sf-tab ${filterStat === it.cat.id ? 'active' : ''} ${it.isDeficit ? 'deficit-tab' : ''}`}
                      onClick={() => setFilterStat(it.cat.id)}
                    >
                      <span style={{ width: 6, height: 6, background: it.isDeficit ? '#EF4444' : it.cat.color, display: 'inline-block' }} />
                      {it.cat.code} · {it.cat.name}
                      {it.isDeficit && <span style={{ color: filterStat === it.cat.id ? '#04070E' : '#EF4444' }}>-{it.gap}</span>}
                    </button>
                  ))}
                </div>

                <div className="quest-medal-grid">
                  {filteredActivities.map((act) => {
                    const cat = state.categories.find((c) => c.id === act.categoryId);
                    const tierMeta = getTierMeta(act.tier);
                    const afterCats = new Set(todayCats);
                    afterCats.add(act.categoryId);
                    const { earnedXp, totalPct } = computeEffectiveXP(act.baseXp, calcStreak, afterCats.size);
                    const count = doneCountByAct[act.id] || 0;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        className={`quest-medal ${flashId === act.id ? 'done-flash' : ''}`}
                        style={{ ['--q-color' as string]: cat?.color || '#38BDF8' }}
                        onClick={() => handleLogQuest(act.id)}
                      >
                        {count > 0 && <span className="qm-count-pip">×{count}</span>}
                        <div className="qm-top">
                          <span className="qm-icon-orb">
                            <QuestIcon name={act.icon || cat?.icon || 'target'} size={19} color={cat?.color || '#38BDF8'} />
                          </span>
                          <span className={`qm-tier ${tierMeta.code}`}>{tierMeta.code}</span>
                        </div>
                        <div className="qm-title">{act.title}</div>
                        <div className="qm-footer">
                          <span className="qm-stat-code">{cat?.code || 'STAT'}</span>
                          <span className="qm-xp">+{earnedXp} XP{totalPct > 0 ? ' *' : ''}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Compact Today Log */}
              <section>
                <div className="hud-sec-head" style={{ marginBottom: 10 }}>
                  <h3 className="hud-sec-title" style={{ fontSize: 17 }}>TODAY LOG ({todayLogs.length})</h3>
                </div>
                {todayLogs.length === 0 ? (
                  <div className="mono" style={{ color: 'var(--ink-3)', fontSize: 12 }}>오늘 완료한 퀘스트가 없습니다.</div>
                ) : (
                  <div className="log-strip">
                    {todayLogs.slice(0, 8).map((l) => {
                      const cat = state.categories.find((c) => c.id === l.categoryId);
                      return (
                        <div key={l.id} className="log-row" style={{ ['--r-color' as string]: cat?.color || '#38BDF8' }}>
                          <div className="log-row-left">
                            <QuestIcon name={cat?.icon || 'target'} size={15} color={cat?.color || '#38BDF8'} />
                            <div>
                              <div className="log-row-title">{l.title}</div>
                              <div className="log-row-meta">{formatTime(l.createdAt)} · {cat?.code}</div>
                            </div>
                          </div>
                          <div className="log-row-right">
                            <span className="log-xp-gain">+{l.earnedXp} XP</span>
                            <button type="button" className="hud-btn-ghost" onClick={() => handleUndo(l.id)} aria-label="취소">
                              <Undo2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {tab === 'stats' && (
            <>
              <div className="hud-sec-head">
                <div>
                  <h2 className="hud-sec-title">6-AXIS STAT DIAGNOSTICS</h2>
                  <span className="hud-sec-sub">목표 기준 LV.{deficitReport.targetLevel} 대비 부족 영역 실시간 감지</span>
                </div>
              </div>

              <div className="hud-grid-2">
                {deficitReport.items.map((it) => (
                  <div key={it.cat.id} className={`hud-slot ${it.isDeficit ? 'deficit' : ''}`}>
                    <div className="hud-slot-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <QuestIcon name={it.cat.icon} size={18} color={it.isDeficit ? '#EF4444' : it.cat.color} />
                        <div>
                          <div className="hud-slot-title">{it.cat.code} · {it.cat.name}</div>
                          <div className="hud-slot-meta">{it.xp.toLocaleString('ko-KR')} XP</div>
                        </div>
                      </div>
                      <span className="mono" style={{ fontWeight: 800, color: it.isDeficit ? '#EF4444' : it.cat.color }}>
                        LV.{it.level} {it.isDeficit ? `(-${it.gap})` : ''}
                      </span>
                    </div>
                    <div className="hud-gauge">
                      <div
                        className="hud-gauge-fill"
                        style={{
                          width: `${it.percent}%`,
                          background: it.isDeficit ? '#EF4444' : it.cat.color
                        }}
                      />
                    </div>
                    <div className="hud-slot-foot">
                      <span className="mono" style={{ fontSize: 11, color: 'var(--ink-3)' }}>
                        {it.currentXp} / {it.needXp} XP
                      </span>
                      <button
                        type="button"
                        className="hud-btn-ghost"
                        onClick={() => { setFilterStat(it.cat.id); setTab('quests'); }}
                      >
                        퀘스트 보기
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <section style={{ marginTop: 8 }}>
                <div className="hud-sec-head" style={{ marginBottom: 10 }}>
                  <h3 className="hud-sec-title" style={{ fontSize: 17 }}>QUEST CATALOG ({state.activities.length})</h3>
                  <button type="button" className="hud-btn" onClick={() => setShowAddQuest(true)}>+ ADD</button>
                </div>
                <div className="log-strip">
                  {state.activities.map((a) => {
                    const cat = state.categories.find((c) => c.id === a.categoryId);
                    return (
                      <div key={a.id} className="log-row" style={{ ['--r-color' as string]: cat?.color || '#38BDF8' }}>
                        <div className="log-row-left">
                          <QuestIcon name={a.icon || cat?.icon || 'target'} size={15} color={cat?.color || '#38BDF8'} />
                          <div>
                            <div className="log-row-title">{a.title}</div>
                            <div className="log-row-meta">{cat?.code} · {getTierMeta(a.tier).code} · {a.baseXp} XP</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="hud-btn-danger"
                          onClick={() => setState((p) => ({ ...p, activities: p.activities.filter((x) => x.id !== a.id) }))}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {tab === 'rewards' && (
            <>
              <div className="stat-filter-strip">
                <button type="button" className={`sf-tab ${rewardSub === 'milestones' ? 'active' : ''}`} onClick={() => setRewardSub('milestones')}>
                  LEVEL REWARDS
                </button>
                <button type="button" className={`sf-tab ${rewardSub === 'shop' ? 'active' : ''}`} onClick={() => setRewardSub('shop')}>
                  COIN SHOP
                </button>
                <button type="button" className={`sf-tab ${rewardSub === 'skins' ? 'active' : ''}`} onClick={() => setRewardSub('skins')}>
                  3D CORE SKINS
                </button>
              </div>

              {rewardSub === 'milestones' && (
                <>
                  <div className="hud-sec-head">
                    <h2 className="hud-sec-title">LEVEL MILESTONES</h2>
                    <button type="button" className="hud-btn" onClick={() => setShowAddMs(true)}>+ ADD</button>
                  </div>
                  <div className="hud-grid-2">
                    {state.milestones.map((m) => {
                      const cat = state.categories.find((c) => c.id === m.categoryId);
                      const curLv = m.scope === 'overall' ? overallProg.level : getLevelProgress(getCategoryXP(state, m.categoryId || ''), categoryNeedXP).level;
                      const unlocked = curLv >= m.targetLevel;
                      return (
                        <div key={m.id} className={`hud-slot ${unlocked && !m.claimed ? 'ready' : ''}`} style={{ opacity: m.claimed ? 0.55 : 1 }}>
                          <div className="hud-slot-top">
                            <div>
                              <div className="hud-slot-title">{m.title}</div>
                              <div className="hud-slot-meta">
                                {m.scope === 'overall' ? `OVERALL LV.${m.targetLevel}` : `${cat?.code} LV.${m.targetLevel}`} (NOW LV.{curLv})
                              </div>
                            </div>
                          </div>
                          <div className="hud-slot-foot">
                            <button
                              type="button"
                              className="hud-btn-danger"
                              onClick={() => setState((p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }))}
                            >
                              삭제
                            </button>
                            {m.claimed ? (
                              <span className="mono" style={{ color: 'var(--emerald)', fontSize: 11.5, fontWeight: 700 }}>CLAIMED</span>
                            ) : unlocked ? (
                              <button type="button" className="hud-btn emerald" onClick={() => handleClaimMs(m.id)}>보상 수령</button>
                            ) : (
                              <span className="mono" style={{ color: 'var(--ink-3)', fontSize: 11.5 }}>-{m.targetLevel - curLv} LV</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {rewardSub === 'shop' && (
                <>
                  <div className="hud-sec-head">
                    <h2 className="hud-sec-title">COIN SHOP</h2>
                    <button type="button" className="hud-btn" onClick={() => setShowAddShop(true)}>+ ADD</button>
                  </div>
                  <div className="hud-grid-2">
                    {state.shopItems.map((s) => (
                      <div key={s.id} className="hud-slot">
                        <div className="hud-slot-top">
                          <div>
                            <div className="hud-slot-title">{s.title}</div>
                            <div className="hud-slot-meta">{s.price.toLocaleString('ko-KR')} COINS</div>
                          </div>
                        </div>
                        <div className="hud-slot-foot">
                          <button
                            type="button"
                            className="hud-btn-danger"
                            onClick={() => setState((p) => ({ ...p, shopItems: p.shopItems.filter((x) => x.id !== s.id) }))}
                          >
                            삭제
                          </button>
                          <button
                            type="button"
                            className="hud-btn gold"
                            disabled={state.coins < s.price}
                            style={{ opacity: state.coins < s.price ? 0.35 : 1 }}
                            onClick={() => handleBuyShop(s.id)}
                          >
                            구매
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hud-sec-head" style={{ marginTop: 10 }}>
                    <h3 className="hud-sec-title" style={{ fontSize: 17 }}>MY COUPONS ({state.coupons.filter((c) => !c.used).length})</h3>
                  </div>
                  <div className="log-strip">
                    {state.coupons.length === 0 ? (
                      <div className="mono" style={{ color: 'var(--ink-3)', fontSize: 12 }}>발급된 쿠폰이 없습니다.</div>
                    ) : (
                      state.coupons.map((c) => (
                        <div key={c.id} className="log-row" style={{ ['--r-color' as string]: c.used ? '#64748B' : '#F5B942', opacity: c.used ? 0.5 : 1 }}>
                          <div className="log-row-left">
                            <div>
                              <div className="log-row-title" style={{ textDecoration: c.used ? 'line-through' : 'none' }}>{c.title}</div>
                              <div className="log-row-meta">{c.price} C · {c.used ? 'USED' : 'READY'}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="hud-btn-ghost"
                            onClick={() => setState((p) => ({ ...p, coupons: p.coupons.map((x) => (x.id === c.id ? { ...x, used: !x.used } : x)) }))}
                          >
                            {c.used ? '복구' : '사용 완료'}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {rewardSub === 'skins' && (
                <>
                  <div className="hud-sec-head">
                    <div>
                      <h2 className="hud-sec-title">3D GUARDIAN CORES</h2>
                      <span className="hud-sec-sub">우측 3D 캐릭터의 아머·에너지 색상을 즉시 변경</span>
                    </div>
                  </div>
                  <div className="hud-grid-2">
                    {HERO_SKINS.map((sk) => {
                      const owned = state.ownedSkins.includes(sk.id);
                      const eq = state.equippedSkin === sk.id;
                      return (
                        <div key={sk.id} className={`hud-slot ${eq ? 'ready' : ''}`}>
                          <div className="hud-slot-top">
                            <div>
                              <div className="hud-slot-title">{sk.name}</div>
                              <div className="hud-slot-meta">{sk.desc}</div>
                            </div>
                            <span style={{ width: 18, height: 18, background: sk.core, border: '1px solid #fff' }} />
                          </div>
                          <div className="hud-slot-foot">
                            <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>
                              {eq ? 'EQUIPPED' : owned ? 'OWNED' : `${sk.price} C`}
                            </span>
                            <button type="button" className={`hud-btn ${eq ? 'emerald' : 'gold'}`} onClick={() => handleSkin(sk.id)}>
                              {eq ? '적용 중' : owned ? '장착' : '구매'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}

          {tab === 'log' && (
            <>
              <div className="hud-sec-head">
                <div>
                  <h2 className="hud-sec-title">12-WEEK HEATMAP</h2>
                  <span className="hud-sec-sub">총 누적 {totalXp.toLocaleString('ko-KR')} XP · 연속 {streak}일</span>
                </div>
              </div>
              <Heatmap logs={state.logs} />

              <div className="hud-sec-head" style={{ marginTop: 10 }}>
                <h2 className="hud-sec-title">SYSTEM CONFIG</h2>
              </div>
              <div>
                <div className="sys-setting-row">
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>Spline 3D Scene URL (@splinetool/react-spline)</div>
                    <div className="hud-slot-meta" style={{ marginTop: 3 }}>
                      비워두면 내장 실시간 3D 가디언이 표시됩니다. `.splinecode` URL을 넣으면 즉시 교체됩니다.
                    </div>
                    <input
                      className="hud-input mono"
                      style={{ marginTop: 8 }}
                      placeholder="https://prod.spline.design/.../scene.splinecode"
                      value={splineDraft}
                      onChange={(e) => setSplineDraft(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="hud-btn"
                    onClick={() => {
                      setState((p) => ({ ...p, profile: { ...p.profile, splineUrl: splineDraft.trim() } }));
                      notify('Spline 3D 씬 설정 저장');
                    }}
                  >
                    적용
                  </button>
                </div>

                <div className="sys-setting-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>모바일 3D 렌더링</div>
                    <div className="hud-slot-meta">기본 OFF (배터리·성능을 위해 가벼운 홀로그램 표시)</div>
                  </div>
                  <button
                    type="button"
                    className="hud-btn-ghost"
                    onClick={() => setState((p) => ({ ...p, profile: { ...p.profile, mobile3d: !p.profile.mobile3d } }))}
                  >
                    {state.profile.mobile3d ? '3D ON' : 'LIGHT MODE'}
                  </button>
                </div>

                <div className="sys-setting-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>데이터 백업 (JSON)</div>
                    <div className="hud-slot-meta">기기 간 이동 및 복원</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="hud-btn-ghost" onClick={handleExport}>내보내기</button>
                    <label className="hud-btn-ghost" style={{ cursor: 'pointer' }}>
                      불러오기
                      <input type="file" accept="application/json" hidden onChange={handleImport} />
                    </label>
                  </div>
                </div>

                <div className="sys-setting-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>초기화</div>
                    <div className="hud-slot-meta">모든 기록과 코인을 리셋합니다</div>
                  </div>
                  <button
                    type="button"
                    className="hud-btn-danger"
                    onClick={() => {
                      if (!confirm('모든 데이터를 초기화할까요?')) return;
                      setState(StorageAdapter.reset());
                      notify('초기화 완료');
                    }}
                  >
                    RESET
                  </button>
                </div>
              </div>
            </>
          )}
        </main>

        {/* Right Floating 3D Character Stage */}
        <aside className="hero-stage-col" aria-label="3D 캐릭터 스테이지">
          <HeroStage3D
            level={overallProg.level}
            skinId={state.equippedSkin}
            splineUrl={state.profile.splineUrl}
            pulseKey={pulseKey}
            mobile3d={state.profile.mobile3d}
            onOpenSettings={() => setTab('log')}
          />

          <div className="xp-telemetry">
            <div className="xp-top-row">
              <div className="xp-lv-big">
                LV.<span>{String(overallProg.level).padStart(2, '0')}</span>
              </div>
              <div className="xp-ratio">
                {overallProg.currentXp} / {overallProg.needXp} XP
              </div>
            </div>
            <div className="hud-gauge">
              <div className="hud-gauge-fill" style={{ width: `${overallProg.percent}%` }} />
            </div>
            <div className="mini-metrics-row">
              <span>STREAK <strong>{streak}D</strong> {streakPct > 0 ? `(+${streakPct}%)` : ''}</span>
              <span>RANK <strong style={{ color: rank.color }}>{rank.code}</strong></span>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="sys-nav-mobile" aria-label="모바일 하단 메뉴">
        {([
          ['quests', 'QUESTS', <CheckSquare key="mq" size={18} />],
          ['stats', 'STATS', <BarChart3 key="ms" size={18} />],
          ['rewards', 'REWARDS', <Gift key="mr" size={18} />],
          ['log', 'LOG', <Clock key="ml" size={18} />]
        ] as [TabKey, string, React.ReactNode][]).map(([k, label, icon]) => (
          <button key={k} type="button" className={`sys-mob-btn ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {icon}
            <span>{label}</span>
            {k === 'rewards' && claimableCount > 0 && <span className="nav-badge-dot" />}
          </button>
        ))}
      </nav>

      {/* Rank Up Cinematic Modal */}
      {rankUpModal && (
        <div className="hud-modal-bg" onClick={() => setRankUpModal(null)}>
          <div className="hud-modal rankup-banner" onClick={(e) => e.stopPropagation()}>
            <div className="rankup-kicker">SYSTEM // LEVEL UP</div>
            <div className="rankup-lv">{rankUpModal.title}</div>
            <div className="mono" style={{ fontSize: 13, color: 'var(--ink-2)' }}>{rankUpModal.sub}</div>
            <div className="rankup-bonus">BONUS +{rankUpModal.bonusCoins} COINS</div>
            <div>
              <button type="button" className="hud-btn" style={{ width: '100%', padding: 12 }} onClick={() => setRankUpModal(null)}>
                CONFIRM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Quest Modal */}
      {showAddQuest && (
        <div className="hud-modal-bg" onClick={() => setShowAddQuest(false)}>
          <div className="hud-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="hud-modal-title">NEW QUEST</h2>
            <form onSubmit={handleAddQuest}>
              <div className="form-row">
                <label>퀘스트 이름</label>
                <input className="hud-input" required value={qTitle} onChange={(e) => setQTitle(e.target.value)} placeholder="예: 영단어 30개 암기" />
              </div>
              <div className="form-row">
                <label>6축 영역</label>
                <select className="hud-select" value={qCat} onChange={(e) => setQCat(e.target.value)}>
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>난이도 등급</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 }}>
                  {DIFFICULTY_TIERS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`sf-tab ${qTier === t.id ? 'active' : ''}`}
                      onClick={() => { setQTier(t.id); setQXp(t.xp); }}
                    >
                      {t.code} ({t.xp})
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-row">
                <label>기본 XP</label>
                <input className="hud-input mono" type="number" min={1} max={500} value={qXp} onChange={(e) => setQXp(Number(e.target.value))} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                <button type="button" className="hud-btn-ghost" onClick={() => setShowAddQuest(false)}>취소</button>
                <button type="submit" className="hud-btn">등록</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Milestone Modal */}
      {showAddMs && (
        <div className="hud-modal-bg" onClick={() => setShowAddMs(false)}>
          <div className="hud-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="hud-modal-title">NEW MILESTONE</h2>
            <form onSubmit={handleAddMs}>
              <div className="form-row">
                <label>보상 내용</label>
                <input className="hud-input" required value={msTitle} onChange={(e) => setMsTitle(e.target.value)} placeholder="예: 갖고 싶던 장비 구매" />
              </div>
              <div className="form-row">
                <label>기준 레벨</label>
                <select className="hud-select" value={msScope} onChange={(e) => setMsScope(e.target.value)}>
                  <option value="overall">OVERALL (종합)</option>
                  {state.categories.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>목표 레벨</label>
                <input className="hud-input mono" type="number" min={2} max={100} value={msLv} onChange={(e) => setMsLv(Number(e.target.value))} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                <button type="button" className="hud-btn-ghost" onClick={() => setShowAddMs(false)}>취소</button>
                <button type="submit" className="hud-btn">등록</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Shop Item Modal */}
      {showAddShop && (
        <div className="hud-modal-bg" onClick={() => setShowAddShop(false)}>
          <div className="hud-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="hud-modal-title">NEW SHOP ITEM</h2>
            <form onSubmit={handleAddShop}>
              <div className="form-row">
                <label>쿠폰 이름</label>
                <input className="hud-input" required value={shopTitle} onChange={(e) => setShopTitle(e.target.value)} placeholder="예: 주말 호캉스" />
              </div>
              <div className="form-row">
                <label>가격 (COINS)</label>
                <input className="hud-input mono" type="number" min={10} max={50000} value={shopPrice} onChange={(e) => setShopPrice(Number(e.target.value))} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                <button type="button" className="hud-btn-ghost" onClick={() => setShowAddShop(false)}>취소</button>
                <button type="submit" className="hud-btn gold">등록</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
