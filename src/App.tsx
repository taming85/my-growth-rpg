import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  BarChart2,
  Gift,
  Clock,
  Settings,
  Bell,
  Headphones,
  VolumeX,
  Play,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Plus,
  Trash2,
  Undo2,
  X,
  Flame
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

type TabKey = 'home' | 'stats' | 'rewards' | 'log' | 'profile';
type RewardSub = 'milestones' | 'shop' | 'themes';

export default function App() {
  const [state, setState] = useState<AppState>(() => StorageAdapter.load());
  const [tab, setTab] = useState<TabKey>('home');
  const [rewardSub, setRewardSub] = useState<RewardSub>('milestones');
  const [filterStat, setFilterStat] = useState<string>('all');
  const [pulseKey, setPulseKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [levelUpModal, setLevelUpModal] = useState<{ title: string; sub: string; bonusCoins: number } | null>(null);
  const [showAddQuest, setShowAddQuest] = useState(false);
  const [showAddMs, setShowAddMs] = useState(false);
  const [showAddShop, setShowAddShop] = useState(false);
  const [splineDraft, setSplineDraft] = useState(state.profile.splineUrl || '');

  // Form states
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
  const remainingToNextLv = Math.max(0, overallProg.needXp - overallProg.currentXp);

  const claimableCount = useMemo(
    () =>
      state.milestones.filter((m) => {
        if (m.claimed) return false;
        if (m.scope === 'overall') return overallProg.level >= m.targetLevel;
        return getLevelProgress(getCategoryXP(state, m.categoryId || ''), categoryNeedXP).level >= m.targetLevel;
      }).length,
    [state, overallProg.level]
  );

  // Next unclaimed milestone
  const nextMilestone = useMemo(() => {
    const list = state.milestones
      .filter((m) => !m.claimed)
      .map((m) => {
        const curLv =
          m.scope === 'overall'
            ? overallProg.level
            : getLevelProgress(getCategoryXP(state, m.categoryId || ''), categoryNeedXP).level;
        return { ...m, curLv, diff: m.targetLevel - curLv };
      })
      .sort((a, b) => a.diff - b.diff);
    return list[0] || null;
  }, [state, overallProg.level]);

  // Mission speech copy (smart & calm Korean)
  const weakest = deficitReport.weakest;
  const dailyGoal = Math.max(20, state.profile.dailyXpGoal || 120);
  const dailyLeft = Math.max(0, dailyGoal - todayXp);
  const dailyPct = Math.min(100, Math.round((todayXp / dailyGoal) * 100));
  const balancePctDone = Math.min(100, Math.round((todayCats.size / 3) * 100));

  const heroSpeech = useMemo(() => {
    if (dailyLeft > 0) {
      return {
        kicker: '오늘의 미션',
        headline: `오늘 목표까지\n${dailyLeft} XP 남았어요`,
        desc: `달성하면 코인 보너스, ${streak >= 2 ? `연속 ${streak + 1}일 유지!` : '꾸준함 시작!'}`
      };
    }
    if (weakest && weakest.isDeficit) {
      return {
        kicker: '밸런스 알림',
        headline: `${weakest.cat.name} 영역이\n${weakest.gap}레벨 부족해요`,
        desc: '아래 활동 기록에서 바로 채울 수 있어요'
      };
    }
    return {
      kicker: '미션 완료',
      headline: '오늘 목표를\n멋지게 채웠어요',
      desc: `누적 ${totalXp.toLocaleString('ko-KR')} XP · 멋진 페이스예요`
    };
  }, [dailyLeft, streak, weakest, totalXp]);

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

    if (nextOv > prevOv || nextCat > prevCat) {
      SoundFX.rankUp();
      setLogSheetOpen(false);
      setLevelUpModal({
        title: nextOv > prevOv ? `Lv.${nextOv} 달성` : `${cat?.name} Lv.${nextCat}`,
        sub:
          nextOv > prevOv && nextCat > prevCat
            ? `${cat?.name} 레벨도 Lv.${nextCat}로 함께 올랐어요`
            : '꾸준한 기록으로 한 단계 성장했어요',
        bonusCoins
      });
    } else if (todayCats.size < 3 && afterCats.size >= 3) {
      SoundFX.balance();
      notify(`오늘 3영역 밸런스 +20%! (+${earnedXp} XP)`);
    } else {
      SoundFX.quest();
      notify(`${act.title} 완료 · +${earnedXp} XP`);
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
    notify('기록을 취소했어요');
  };

  const handleClaimMs = (id: string) => {
    setState((prev) => ({
      ...prev,
      coins: prev.coins + 50,
      milestones: prev.milestones.map((m) => (m.id === id ? { ...m, claimed: true } : m))
    }));
    SoundFX.rankUp();
    setPulseKey((k) => k + 1);
    notify('보상 수령 완료 · 축하 코인 +50');
  };

  const handleBuyShop = (id: string) => {
    const item = state.shopItems.find((s) => s.id === id);
    if (!item || state.coins < item.price) return notify('코인이 부족해요');
    setState((prev) => ({
      ...prev,
      coins: prev.coins - item.price,
      coupons: [{ id: uid('cpn'), title: item.title, price: item.price, boughtAt: new Date().toISOString(), used: false }, ...prev.coupons]
    }));
    SoundFX.buy();
    notify(`'${item.title}' 쿠폰을 받았어요`);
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
    if (state.coins < skin.price) return notify('코인이 부족해요');
    setState((prev) => ({
      ...prev,
      coins: prev.coins - skin.price,
      ownedSkins: [...prev.ownedSkins, skinId],
      equippedSkin: skinId
    }));
    SoundFX.buy();
    setPulseKey((k) => k + 1);
    notify(`'${skin.name}' 테마 적용`);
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
    notify('새 활동을 추가했어요');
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
    notify('보상을 등록했어요');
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
    notify('상점 상품을 추가했어요');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `levelup-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('백업 파일을 저장했어요');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setState(StorageAdapter.migrate(parsed));
        notify('백업을 복원했어요');
      } catch {
        notify('올바른 JSON 파일이 아니에요');
      }
    };
    reader.readAsText(file);
  };

  const openQuickLog = (statId = 'all') => {
    setFilterStat(statId);
    setLogSheetOpen(true);
  };

  const avatarInitial = (state.profile.name || 'P').trim().charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      {toast && <div className="toast-pill">{toast}</div>}

      {/* Top Navigation Bar */}
      <header className="topbar">
        <div className="topbar-left">
          <button type="button" className="brand-wordmark" onClick={() => setTab('home')}>
            LEVELUP
          </button>
          <div className="page-dots" aria-hidden="true">
            {(['home', 'stats', 'rewards'] as TabKey[]).map((k) => (
              <span key={k} className={`page-dot ${tab === k ? 'active' : ''}`} />
            ))}
          </div>
          <nav className="desktop-tabs" aria-label="주요 메뉴">
            {([
              ['home', '홈'],
              ['stats', '내 스탯'],
              ['rewards', '보상'],
              ['log', '기록'],
              ['profile', '설정']
            ] as [TabKey, string][]).map(([k, label]) => (
              <button key={k} type="button" className={`d-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className={`circle-btn ${state.profile.soundOn ? 'light' : ''}`}
            aria-label="효과음 켜기/끄기"
            onClick={() => setState((p) => ({ ...p, profile: { ...p.profile, soundOn: !p.profile.soundOn } }))}
          >
            {state.profile.soundOn ? <Headphones size={17} /> : <VolumeX size={17} />}
          </button>
          <button type="button" className="circle-btn" aria-label="설정" onClick={() => setTab('profile')}>
            <Settings size={17} />
          </button>
          <button type="button" className="circle-btn" aria-label="보상 알림" onClick={() => { setTab('rewards'); setRewardSub('milestones'); }}>
            <Bell size={17} />
            {claimableCount > 0 && <span className="notif-badge">{claimableCount}</span>}
          </button>
        </div>
      </header>

      {/* ==================== HOME ==================== */}
      {tab === 'home' && (
        <>
          {/* Slim Top Gift Banner */}
          <button
            type="button"
            className="slim-banner"
            onClick={() => { setTab('rewards'); setRewardSub('milestones'); }}
          >
            <div className="banner-left">
              <span className="banner-pill">
                {nextMilestone ? (nextMilestone.diff <= 0 ? '달성!' : `Lv.${nextMilestone.targetLevel}`) : '보상'}
              </span>
              <span className="banner-text">
                {nextMilestone
                  ? nextMilestone.diff <= 0
                    ? `'${nextMilestone.title}' 수령할 수 있어요`
                    : `${nextMilestone.title.replace(/\s*보상$/, '')} 보상까지 ${nextMilestone.diff}레벨`
                  : '나만의 다음 목표 보상을 등록해보세요'}
              </span>
            </div>
            <span className="banner-gift">
              <Gift size={19} color="#FDE68A" />
              <ChevronRight size={17} />
            </span>
          </button>

          <div className="home-layout">
            {/* Left Side (All Home Controls) */}
            <div className="home-left">
              {/* Status Header Row */}
              <div className="status-row">
                <div className="level-block">
                  <div className="level-top">
                    <span className="level-num tabular">Lv.{overallProg.level}</span>
                    <ChevronDown size={15} color="#A4A9B8" />
                    <span className="tier-chip">
                      <span className="tier-dot" style={{ background: rank.color }} />
                      {rank.kr}
                    </span>
                  </div>
                  <div className="mini-xp-track">
                    <div className="mini-xp-fill" style={{ width: `${overallProg.percent}%` }} />
                  </div>
                  <div className="xp-caption tabular">
                    다음 레벨까지 <strong>XP {remainingToNextLv}</strong>
                  </div>
                  <button
                    type="button"
                    className="coin-chip tabular"
                    onClick={() => { setTab('rewards'); setRewardSub('shop'); }}
                  >
                    <span className="coin-circle" />
                    {state.coins.toLocaleString('ko-KR')}
                    <ChevronRight size={14} color="#8B92A5" />
                  </button>
                </div>

                <div className="context-right">
                  <div className="streak-big tabular">
                    <Flame size={20} color="#F5C443" fill="#F5C443" />
                    {streak}일
                  </div>
                  <div className="context-sub">
                    오늘 {todayXp} XP · {todayLogs.length}건
                  </div>
                  <div className="context-sub-dim">
                    {streakPct > 0 ? `스트릭 보너스 +${streakPct}%` : '3일 연속 +10% 보너스'}
                  </div>
                </div>
              </div>

              {/* Mobile: 3D Robot Left + Mission Copy Right | Desktop: Copy Left (Robot Right) */}
              <div className="hero-pair-mobile">
                <div className="robot-col-mobile">
                  <HeroStage3D
                    level={overallProg.level}
                    skinId={state.equippedSkin}
                    splineUrl={state.profile.splineUrl}
                    pulseKey={pulseKey}
                    mobile3d={state.profile.mobile3d}
                    compact
                    onTap={() => setPulseKey((k) => k + 1)}
                  />
                </div>

                <div className="mission-speech">
                  <span className="speech-kicker">
                    <Sparkles size={13} />
                    {heroSpeech.kicker}
                  </span>
                  <h1 className="speech-headline">
                    {heroSpeech.headline.split('\n').map((line, i) => (
                      <React.Fragment key={i}>
                        {line}
                        {i === 0 && <br />}
                      </React.Fragment>
                    ))}
                  </h1>
                  <p className="speech-desc">{heroSpeech.desc}</p>
                  <button
                    type="button"
                    className="speech-pill-btn"
                    onClick={() => (dailyLeft > 0 ? openQuickLog('all') : setTab('stats'))}
                  >
                    {dailyLeft > 0 ? '미션 보기' : '밸런스 보기'}
                  </button>
                </div>
              </div>

              {/* Swipeable Mission Progress Cards */}
              <div className="mission-carousel" aria-label="진행 중인 미션">
                <button type="button" className="mission-card" onClick={() => openQuickLog('all')}>
                  <div className="mc-top">
                    <div className="mc-title-group">
                      <span className="mc-title">오늘의 목표</span>
                      <span className="mc-pill tabular">{todayLogs.length}건 완료</span>
                    </div>
                    <span className="mc-date">오늘까지</span>
                  </div>
                  <div className="mc-mid">
                    <span className="mc-desc">하루 성장 경험치 채우기</span>
                    <span className="mc-frac tabular">{todayXp} / {dailyGoal} XP</span>
                  </div>
                  <div className="mc-bar-track">
                    <div className="mc-bar-fill" style={{ width: `${dailyPct}%` }} />
                  </div>
                </button>

                <button
                  type="button"
                  className={`mission-card ${weakest?.isDeficit ? 'warn' : ''}`}
                  onClick={() => {
                    if (weakest?.isDeficit) openQuickLog(weakest.cat.id);
                    else setTab('stats');
                  }}
                >
                  <div className="mc-top">
                    <div className="mc-title-group">
                      <span className="mc-title">
                        {weakest?.isDeficit ? `${weakest.cat.name} 보완하기` : '밸런스 미션'}
                      </span>
                      <span className={`mc-pill tabular ${weakest?.isDeficit ? 'coral' : ''}`}>
                        {weakest?.isDeficit ? `-${weakest.gap} Lv` : `${todayCats.size}/3 영역`}
                      </span>
                    </div>
                    <span className="mc-date">{todayCats.size >= 3 ? '+20% 활성' : '보너스'}</span>
                  </div>
                  <div className="mc-mid">
                    <span className="mc-desc">
                      {weakest?.isDeficit
                        ? `목표 Lv.${deficitReport.targetLevel}까지 채우기`
                        : '하루 3영역 달성 시 +20%'}
                    </span>
                    <span className="mc-frac tabular">
                      {weakest?.isDeficit ? `Lv.${weakest.level} / ${deficitReport.targetLevel}` : `${todayCats.size} / 3`}
                    </span>
                  </div>
                  <div className="mc-bar-track">
                    <div
                      className={`mc-bar-fill ${weakest?.isDeficit ? 'coral' : ''}`}
                      style={{
                        width: `${weakest?.isDeficit ? Math.max(12, Math.round((weakest.level / deficitReport.targetLevel) * 100)) : balancePctDone}%`
                      }}
                    />
                  </div>
                </button>
              </div>

              {/* Signature Dual Rounded CTA Buttons */}
              <div className="cta-row">
                <button type="button" className="cta-btn lime" onClick={() => openQuickLog('all')}>
                  <Play size={17} fill="#111318" />
                  활동 기록
                </button>
                <button type="button" className="cta-btn sky" onClick={() => setTab('stats')}>
                  <BarChart2 size={18} />
                  내 스탯
                </button>
              </div>
            </div>

            {/* Desktop Right Floating 3D Character Stage */}
            <div className="hero-right-desktop">
              <HeroStage3D
                level={overallProg.level}
                skinId={state.equippedSkin}
                splineUrl={state.profile.splineUrl}
                pulseKey={pulseKey}
                mobile3d={state.profile.mobile3d}
                mirror
                onTap={() => setPulseKey((k) => k + 1)}
              />
            </div>
          </div>
        </>
      )}

      {/* ==================== STATS (6-AXIS DEFICIT HEXAGON) ==================== */}
      {tab === 'stats' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <h1 className="page-title">내 스탯</h1>
              <p className="page-sub">육각형에서 부족한 영역을 확인하고 바로 채울 수 있어요</p>
            </div>
            <button type="button" className="soft-btn lime" onClick={() => openQuickLog(filterStat)}>
              + 기록하기
            </button>
          </div>

          <div className="stats-top-grid">
            <HexRadar state={state} selectedStatId={filterStat} onSelectStat={setFilterStat} />

            <div className="page-stack" style={{ gap: 10 }}>
              {deficitReport.items.map((it) => (
                <div key={it.cat.id} className={`stat-bar-row ${it.isDeficit ? 'deficit' : ''}`}>
                  <div className="sb-head">
                    <div className="sb-left">
                      <span className="sb-icon">
                        <QuestIcon name={it.cat.icon} size={18} color={it.isDeficit ? '#FF5A65' : it.cat.color} />
                      </span>
                      <div>
                        <div className="sb-name">{it.cat.name}</div>
                        <div className="sb-xp tabular">누적 {it.xp.toLocaleString('ko-KR')} XP</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={`sb-lv tabular ${it.isDeficit ? 'deficit' : ''}`}>
                        Lv.{it.level}{it.isDeficit ? ` (-${it.gap})` : ''}
                      </span>
                      <button type="button" className="soft-btn" onClick={() => openQuickLog(it.cat.id)}>
                        채우기
                      </button>
                    </div>
                  </div>
                  <div className="mc-bar-track">
                    <div
                      className={`mc-bar-fill ${it.isDeficit ? 'coral' : ''}`}
                      style={{ width: `${it.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="page-head" style={{ marginTop: 8 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>등록된 활동 ({state.activities.length})</h2>
            <button type="button" className="soft-btn" onClick={() => setShowAddQuest(true)}>
              <Plus size={15} /> 활동 추가
            </button>
          </div>
          <div className="log-list">
            {state.activities.map((a) => {
              const cat = state.categories.find((c) => c.id === a.categoryId);
              return (
                <div key={a.id} className="log-item">
                  <div className="log-item-left">
                    <span className="qr-icon" style={{ width: 34, height: 34 }}>
                      <QuestIcon name={a.icon || cat?.icon || 'target'} size={16} color={cat?.color || '#A78BFA'} />
                    </span>
                    <div>
                      <div className="log-title">{a.title}</div>
                      <div className="log-meta tabular">{cat?.name} · 기본 {a.baseXp} XP</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="soft-btn danger"
                    onClick={() => setState((p) => ({ ...p, activities: p.activities.filter((x) => x.id !== a.id) }))}
                    aria-label="삭제"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== REWARDS ==================== */}
      {tab === 'rewards' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <h1 className="page-title">보상</h1>
              <p className="page-sub tabular">보유 코인 {state.coins.toLocaleString('ko-KR')}개</p>
            </div>
            {rewardSub === 'milestones' && (
              <button type="button" className="soft-btn violet" onClick={() => setShowAddMs(true)}>+ 보상 추가</button>
            )}
            {rewardSub === 'shop' && (
              <button type="button" className="soft-btn lime" onClick={() => setShowAddShop(true)}>+ 상품 추가</button>
            )}
          </div>

          <div className="seg-row">
            <button type="button" className={`seg-pill ${rewardSub === 'milestones' ? 'active' : ''}`} onClick={() => setRewardSub('milestones')}>레벨 보상</button>
            <button type="button" className={`seg-pill ${rewardSub === 'shop' ? 'active' : ''}`} onClick={() => setRewardSub('shop')}>코인 상점</button>
            <button type="button" className={`seg-pill ${rewardSub === 'themes' ? 'active' : ''}`} onClick={() => setRewardSub('themes')}>캐릭터 조명</button>
          </div>

          {rewardSub === 'milestones' && (
            <div className="grid-2">
              {state.milestones.map((m) => {
                const cat = state.categories.find((c) => c.id === m.categoryId);
                const curLv = m.scope === 'overall' ? overallProg.level : getLevelProgress(getCategoryXP(state, m.categoryId || ''), categoryNeedXP).level;
                const unlocked = curLv >= m.targetLevel;
                return (
                  <div key={m.id} className="surface-card" style={{ opacity: m.claimed ? 0.55 : 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="sb-head">
                      <div>
                        <div className="sb-name">{m.title}</div>
                        <div className="sb-xp tabular">
                          {m.scope === 'overall' ? `종합 Lv.${m.targetLevel}` : `${cat?.name} Lv.${m.targetLevel}`} · 현재 Lv.{curLv}
                        </div>
                      </div>
                      <Gift size={20} color={unlocked && !m.claimed ? '#C7F238' : '#6D7385'} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                      <button
                        type="button"
                        className="soft-btn danger"
                        onClick={() => setState((p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }))}
                      >
                        삭제
                      </button>
                      {m.claimed ? (
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: '#34D399' }}>수령 완료</span>
                      ) : unlocked ? (
                        <button type="button" className="soft-btn lime" onClick={() => handleClaimMs(m.id)}>보상 받기</button>
                      ) : (
                        <span className="tabular" style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>{m.targetLevel - curLv}레벨 남음</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {rewardSub === 'shop' && (
            <>
              <div className="grid-2">
                {state.shopItems.map((s) => {
                  const canBuy = state.coins >= s.price;
                  return (
                    <div key={s.id} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div className="sb-head">
                        <div>
                          <div className="sb-name">{s.title}</div>
                          <div className="sb-xp tabular">{s.price.toLocaleString('ko-KR')} 코인</div>
                        </div>
                        <span className="coin-circle" />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                        <button
                          type="button"
                          className="soft-btn danger"
                          onClick={() => setState((p) => ({ ...p, shopItems: p.shopItems.filter((x) => x.id !== s.id) }))}
                        >
                          삭제
                        </button>
                        <button
                          type="button"
                          className={`soft-btn ${canBuy ? 'lime' : ''}`}
                          disabled={!canBuy}
                          style={{ opacity: canBuy ? 1 : 0.45 }}
                          onClick={() => handleBuyShop(s.id)}
                        >
                          {canBuy ? '쿠폰 구매' : '코인 부족'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="page-head" style={{ marginTop: 8 }}>
                <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>내 쿠폰함 ({state.coupons.filter((c) => !c.used).length})</h2>
              </div>
              <div className="log-list">
                {state.coupons.length === 0 ? (
                  <div className="surface-card" style={{ color: 'var(--ink-3)', textAlign: 'center', fontSize: 13.5 }}>아직 구매한 쿠폰이 없어요</div>
                ) : (
                  state.coupons.map((c) => (
                    <div key={c.id} className="log-item" style={{ opacity: c.used ? 0.5 : 1 }}>
                      <div>
                        <div className="log-title" style={{ textDecoration: c.used ? 'line-through' : 'none' }}>{c.title}</div>
                        <div className="log-meta tabular">{c.price} 코인 · {c.used ? '사용 완료' : '사용 가능'}</div>
                      </div>
                      <button
                        type="button"
                        className="soft-btn"
                        onClick={() => setState((p) => ({ ...p, coupons: p.coupons.map((x) => (x.id === c.id ? { ...x, used: !x.used } : x)) }))}
                      >
                        {c.used ? '복구' : '사용'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {rewardSub === 'themes' && (
            <div className="grid-2">
              {HERO_SKINS.map((sk) => {
                const owned = state.ownedSkins.includes(sk.id);
                const eq = state.equippedSkin === sk.id;
                return (
                  <div key={sk.id} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="sb-head">
                      <div>
                        <div className="sb-name">{sk.name}</div>
                        <div className="sb-xp">{sk.desc}</div>
                      </div>
                      <span style={{ width: 22, height: 22, borderRadius: '50%', background: sk.core }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                      <span className="tabular" style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
                        {eq ? '적용 중' : owned ? '보유 중' : `${sk.price} 코인`}
                      </span>
                      <button type="button" className={`soft-btn ${eq ? 'sky' : 'lime'}`} onClick={() => handleSkin(sk.id)}>
                        {eq ? '적용됨' : owned ? '적용' : '구매'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== LOG / HEATMAP ==================== */}
      {tab === 'log' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <h1 className="page-title">기록</h1>
              <p className="page-sub tabular">총 누적 {totalXp.toLocaleString('ko-KR')} XP · 연속 {streak}일</p>
            </div>
          </div>

          <div className="surface-card">
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>최근 12주 잔디</div>
            <Heatmap logs={state.logs} />
          </div>

          <div className="page-head" style={{ marginTop: 4 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>최근 활동 내역</h2>
          </div>
          <div className="log-list">
            {state.logs.length === 0 ? (
              <div className="surface-card" style={{ color: 'var(--ink-3)', textAlign: 'center', fontSize: 13.5 }}>아직 기록이 없어요</div>
            ) : (
              state.logs.slice(0, 25).map((l) => {
                const cat = state.categories.find((c) => c.id === l.categoryId);
                return (
                  <div key={l.id} className="log-item">
                    <div className="log-item-left">
                      <span className="qr-icon" style={{ width: 34, height: 34 }}>
                        <QuestIcon name={cat?.icon || 'target'} size={16} color={cat?.color || '#A78BFA'} />
                      </span>
                      <div>
                        <div className="log-title">{l.title}</div>
                        <div className="log-meta tabular">{l.dateKey} {formatTime(l.createdAt)} · {cat?.name}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="log-gain tabular">+{l.earnedXp} XP</span>
                      <button type="button" className="soft-btn" onClick={() => handleUndo(l.id)} aria-label="취소">
                        <Undo2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ==================== PROFILE / SETTINGS ==================== */}
      {tab === 'profile' && (
        <div className="page-stack">
          <div className="page-head">
            <div>
              <h1 className="page-title">설정</h1>
              <p className="page-sub">3D 캐릭터 연동, 사운드 및 백업을 관리해요</p>
            </div>
          </div>

          <div className="surface-card">
            <div className="setting-row">
              <div>
                <div className="setting-title">닉네임</div>
                <div className="setting-desc">현재: {state.profile.name}</div>
              </div>
              <button
                type="button"
                className="soft-btn"
                onClick={() => {
                  const next = prompt('새 닉네임을 입력하세요', state.profile.name);
                  if (next && next.trim()) setState((p) => ({ ...p, profile: { ...p.profile, name: next.trim().slice(0, 14) } }));
                }}
              >
                변경
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-title">하루 목표 XP</div>
                <div className="setting-desc tabular">현재 {state.profile.dailyXpGoal} XP</div>
              </div>
              <button
                type="button"
                className="soft-btn"
                onClick={() => {
                  const next = prompt('하루 목표 XP를 입력하세요 (예: 100, 120, 150)', String(state.profile.dailyXpGoal));
                  const num = Number(next);
                  if (num >= 20 && num <= 2000) setState((p) => ({ ...p, profile: { ...p.profile, dailyXpGoal: Math.round(num) } }));
                }}
              >
                수정
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-title">효과음</div>
                <div className="setting-desc">활동 기록 및 레벨업 사운드</div>
              </div>
              <button
                type="button"
                className={`soft-btn ${state.profile.soundOn ? 'sky' : ''}`}
                onClick={() => setState((p) => ({ ...p, profile: { ...p.profile, soundOn: !p.profile.soundOn } }))}
              >
                {state.profile.soundOn ? '켜짐' : '꺼짐'}
              </button>
            </div>

            <div className="setting-row">
              <div style={{ flex: 1, minWidth: 220 }}>
                <div className="setting-title">Spline 3D 씬 URL 연결</div>
                <div className="setting-desc">비워두면 내장 3D 미니 로봇이 표시돼요. `.splinecode` 주소를 넣으면 실시간 3D로 교체됩니다.</div>
                <input
                  className="field-input"
                  style={{ marginTop: 8 }}
                  placeholder="https://prod.spline.design/.../scene.splinecode"
                  value={splineDraft}
                  onChange={(e) => setSplineDraft(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="soft-btn violet"
                onClick={() => {
                  setState((p) => ({ ...p, profile: { ...p.profile, splineUrl: splineDraft.trim() } }));
                  notify('Spline URL을 저장했어요');
                }}
              >
                적용
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-title">모바일 실시간 Spline 3D</div>
                <div className="setting-desc">기본 꺼짐 (배터리와 속도를 위해 가벼운 3D 렌더 사용)</div>
              </div>
              <button
                type="button"
                className="soft-btn"
                onClick={() => setState((p) => ({ ...p, profile: { ...p.profile, mobile3d: !p.profile.mobile3d } }))}
              >
                {state.profile.mobile3d ? '켜짐' : '꺼짐'}
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-title">데이터 백업 (JSON)</div>
                <div className="setting-desc">폰 ↔ PC 기록 이동 및 보관</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="soft-btn" onClick={handleExport}>내보내기</button>
                <label className="soft-btn" style={{ cursor: 'pointer' }}>
                  불러오기
                  <input type="file" accept="application/json" hidden onChange={handleImport} />
                </label>
              </div>
            </div>

            <div className="setting-row">
              <div>
                <div className="setting-title">초기화</div>
                <div className="setting-desc">모든 기록과 코인을 처음으로 되돌립니다</div>
              </div>
              <button
                type="button"
                className="soft-btn danger"
                onClick={() => {
                  if (!confirm('정말 초기화할까요?')) return;
                  setState(StorageAdapter.reset());
                  notify('초기화했어요');
                }}
              >
                초기화
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FLOATING PILL BOTTOM NAV (MOBILE) ==================== */}
      <div className="floating-nav-wrap">
        <nav className="floating-nav" aria-label="하단 메뉴">
          <button type="button" className={`fnav-btn ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
            <Home size={19} />
            {tab === 'home' && <span>홈</span>}
          </button>
          <button type="button" className={`fnav-btn ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>
            <BarChart2 size={19} />
            {tab === 'stats' && <span>스탯</span>}
          </button>
          <button type="button" className={`fnav-btn ${tab === 'rewards' ? 'active' : ''}`} onClick={() => setTab('rewards')}>
            <Gift size={19} />
            {claimableCount > 0 && <span className="fnav-dot" />}
          </button>
          <button type="button" className={`fnav-btn ${tab === 'log' ? 'active' : ''}`} onClick={() => setTab('log')}>
            <Clock size={19} />
          </button>
          <button type="button" className={`fnav-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')} aria-label="설정">
            <span className="avatar-p">{avatarInitial}</span>
          </button>
        </nav>
      </div>

      {/* ==================== ONE-TAP ACTIVITY BOTTOM SHEET ==================== */}
      {logSheetOpen && (
        <div className="modal-bg" onClick={() => setLogSheetOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h2 className="sheet-title">어떤 활동을 완료했나요?</h2>
              <button type="button" className="circle-btn" style={{ width: 32, height: 32 }} onClick={() => setLogSheetOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="seg-row" style={{ marginBottom: 14 }}>
              <button type="button" className={`seg-pill ${filterStat === 'all' ? 'active' : ''}`} onClick={() => setFilterStat('all')}>전체</button>
              {deficitReport.items.map((it) => (
                <button
                  key={it.cat.id}
                  type="button"
                  className={`seg-pill ${filterStat === it.cat.id ? 'active' : ''} ${it.isDeficit ? 'coral' : ''}`}
                  onClick={() => setFilterStat(it.cat.id)}
                >
                  {it.cat.name}{it.isDeficit ? ` -${it.gap}` : ''}
                </button>
              ))}
            </div>

            <div className="quest-sheet-grid">
              {filteredActivities.map((act) => {
                const cat = state.categories.find((c) => c.id === act.categoryId);
                const afterCats = new Set(todayCats);
                afterCats.add(act.categoryId);
                const { earnedXp } = computeEffectiveXP(act.baseXp, calcStreak, afterCats.size);
                return (
                  <button key={act.id} type="button" className="quest-row-btn" onClick={() => handleLogQuest(act.id)}>
                    <div className="qr-left">
                      <span className="qr-icon">
                        <QuestIcon name={act.icon || cat?.icon || 'target'} size={18} color={cat?.color || '#A78BFA'} />
                      </span>
                      <div>
                        <div className="qr-title">{act.title}</div>
                        <div className="qr-meta">{cat?.name} · {getTierMeta(act.tier).label}</div>
                      </div>
                    </div>
                    <span className="qr-xp tabular">+{earnedXp} XP</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="soft-btn"
              style={{ width: '100%', marginTop: 14, padding: '12px' }}
              onClick={() => { setLogSheetOpen(false); setShowAddQuest(true); }}
            >
              <Plus size={15} /> 새 활동 추가하기
            </button>
          </div>
        </div>
      )}

      {/* ==================== LEVEL UP MODAL ==================== */}
      {levelUpModal && (
        <div className="modal-bg" onClick={() => setLevelUpModal(null)}>
          <div className="modal-sheet levelup-modal" onClick={(e) => e.stopPropagation()}>
            <span className="lvup-badge">LEVEL UP</span>
            <h2 className="lvup-big tabular">{levelUpModal.title}</h2>
            <p style={{ color: 'var(--ink-2)', margin: 0 }}>{levelUpModal.sub}</p>
            <div className="lvup-coins tabular">
              <span className="coin-circle" /> +{levelUpModal.bonusCoins} 코인
            </div>
            <div>
              <button type="button" className="cta-btn lime" style={{ width: '100%' }} onClick={() => setLevelUpModal(null)}>
                계속하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Quest / Milestone / Shop Modals */}
      {showAddQuest && (
        <div className="modal-bg" onClick={() => setShowAddQuest(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h2 className="sheet-title">새 활동 추가</h2>
              <button type="button" className="circle-btn" style={{ width: 32, height: 32 }} onClick={() => setShowAddQuest(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddQuest}>
              <div className="field">
                <label>활동 이름</label>
                <input className="field-input" required value={qTitle} onChange={(e) => setQTitle(e.target.value)} placeholder="예: 영어 단어 30개" />
              </div>
              <div className="field">
                <label>영역</label>
                <select className="field-select" value={qCat} onChange={(e) => setQCat(e.target.value)}>
                  {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>난이도</label>
                <div className="seg-row">
                  {DIFFICULTY_TIERS.map((t) => (
                    <button key={t.id} type="button" className={`seg-pill ${qTier === t.id ? 'active' : ''}`} onClick={() => { setQTier(t.id); setQXp(t.xp); }}>
                      {t.label} ({t.xp})
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>기본 XP</label>
                <input className="field-input tabular" type="number" min={1} max={500} value={qXp} onChange={(e) => setQXp(Number(e.target.value))} />
              </div>
              <button type="submit" className="cta-btn lime" style={{ width: '100%', height: 50, marginTop: 6 }}>추가하기</button>
            </form>
          </div>
        </div>
      )}

      {showAddMs && (
        <div className="modal-bg" onClick={() => setShowAddMs(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h2 className="sheet-title">레벨 보상 추가</h2>
              <button type="button" className="circle-btn" style={{ width: 32, height: 32 }} onClick={() => setShowAddMs(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddMs}>
              <div className="field">
                <label>보상 내용</label>
                <input className="field-input" required value={msTitle} onChange={(e) => setMsTitle(e.target.value)} placeholder="예: 갖고 싶던 운동화" />
              </div>
              <div className="field">
                <label>기준</label>
                <select className="field-select" value={msScope} onChange={(e) => setMsScope(e.target.value)}>
                  <option value="overall">종합 레벨</option>
                  {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name} 레벨</option>)}
                </select>
              </div>
              <div className="field">
                <label>목표 레벨</label>
                <input className="field-input tabular" type="number" min={2} max={100} value={msLv} onChange={(e) => setMsLv(Number(e.target.value))} />
              </div>
              <button type="submit" className="cta-btn lime" style={{ width: '100%', height: 50, marginTop: 6 }}>추가하기</button>
            </form>
          </div>
        </div>
      )}

      {showAddShop && (
        <div className="modal-bg" onClick={() => setShowAddShop(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h2 className="sheet-title">상점 쿠폰 추가</h2>
              <button type="button" className="circle-btn" style={{ width: 32, height: 32 }} onClick={() => setShowAddShop(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddShop}>
              <div className="field">
                <label>쿠폰 이름</label>
                <input className="field-input" required value={shopTitle} onChange={(e) => setShopTitle(e.target.value)} placeholder="예: 좋아하는 케이크" />
              </div>
              <div className="field">
                <label>가격 (코인)</label>
                <input className="field-input tabular" type="number" min={10} max={50000} value={shopPrice} onChange={(e) => setShopPrice(Number(e.target.value))} />
              </div>
              <button type="submit" className="cta-btn lime" style={{ width: '100%', height: 50, marginTop: 6 }}>추가하기</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
