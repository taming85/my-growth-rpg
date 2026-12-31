import React, { useEffect, useState, Suspense } from 'react';
import { HERO_SKINS } from '../engine/rpg';

const SplineScene = React.lazy(() => import('@splinetool/react-spline'));

class SplineErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface HeroStage3DProps {
  level: number;
  skinId: string;
  splineUrl: string;
  pulseKey: number;
  mobile3d: boolean;
  mirror?: boolean;
  compact?: boolean;
  onTap?: () => void;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 960 : false));
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 959px)');
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return isMobile;
}

export const HeroStage3D: React.FC<HeroStage3DProps> = ({
  skinId,
  splineUrl,
  pulseKey,
  mobile3d,
  mirror = false,
  compact = false,
  onTap
}) => {
  const isMobile = useIsMobile();
  const skin = HERO_SKINS.find((s) => s.id === skinId) || HERO_SKINS[0];
  const [splineError, setSplineError] = useState(false);
  const [bouncing, setBouncing] = useState(false);

  useEffect(() => {
    setSplineError(false);
  }, [splineUrl]);

  useEffect(() => {
    if (pulseKey === 0) return;
    setBouncing(true);
    const t = setTimeout(() => setBouncing(false), 520);
    return () => clearTimeout(t);
  }, [pulseKey]);

  const useSpline = splineUrl.trim().endsWith('.splinecode') && !splineError && (!isMobile || mobile3d);

  const robotFallback = (
    <div
      className={`robot-stage-inner ${compact ? 'compact' : ''} ${bouncing ? 'bounce' : ''}`}
      onClick={onTap}
      role={onTap ? 'button' : undefined}
      tabIndex={onTap ? 0 : undefined}
      aria-label="내 3D 캐릭터"
      style={{ ['--aura-color' as string]: skin.core }}
    >
      <div className="robot-aura" aria-hidden="true" />
      <img
        src="./robot-hero.png"
        alt="3D 미니 로봇 캐릭터"
        className={`robot-img ${mirror ? 'mirror' : ''}`}
        draggable={false}
      />
      <div className="robot-floor-shadow" aria-hidden="true" />
    </div>
  );

  if (useSpline) {
    return (
      <div className={`robot-stage-spline ${compact ? 'compact' : ''}`}>
        <SplineErrorBoundary onError={() => setSplineError(true)} fallback={robotFallback}>
          <Suspense fallback={robotFallback}>
            <SplineScene scene={splineUrl.trim()} />
          </Suspense>
        </SplineErrorBoundary>
      </div>
    );
  }

  return robotFallback;
};
