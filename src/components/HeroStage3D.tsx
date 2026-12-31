import React, { useEffect, useRef, useState, Suspense } from 'react';
import * as THREE from 'three';
import { HERO_SKINS, getRank } from '../engine/rpg';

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
  onOpenSettings?: () => void;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 960 : false));
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 960px)');
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return isMobile;
}

function ProceduralHero3D({ level, skinId, pulseKey }: { level: number; skinId: string; pulseKey: number }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pulseRef = useRef(0);

  useEffect(() => {
    pulseRef.current = 1.0;
  }, [pulseKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const skin = HERO_SKINS.find((s) => s.id === skinId) || HERO_SKINS[0];
    const width = container.clientWidth || 380;
    const height = container.clientHeight || 420;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 6.2);

    // Lighting
    const ambient = new THREE.AmbientLight(0x9fb8d8, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(new THREE.Color(skin.core), 4.2, 16);
    rimLight.position.set(-2.5, 2.2, 2.5);
    scene.add(rimLight);

    const backLight = new THREE.PointLight(new THREE.Color(skin.accent), 3.0, 14);
    backLight.position.set(2.5, 0.6, -2.5);
    scene.add(backLight);

    // Materials
    const armorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.armor),
      metalness: 0.78,
      roughness: 0.28
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(skin.core),
      transparent: true,
      opacity: 0.75
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.core),
      emissive: new THREE.Color(skin.core),
      emissiveIntensity: 1.5,
      roughness: 0.15,
      metalness: 0.2
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.accent),
      emissive: new THREE.Color(skin.accent),
      emissiveIntensity: 2.0,
      roughness: 0.1
    });

    const hero = new THREE.Group();
    scene.add(hero);

    // Torso (faceted armored prism)
    const torsoGeo = new THREE.CylinderGeometry(0.68, 0.42, 1.35, 6);
    const torso = new THREE.Mesh(torsoGeo, armorMat);
    torso.position.y = 1.05;
    hero.add(torso);
    torso.add(new THREE.LineSegments(new THREE.EdgesGeometry(torsoGeo), edgeMat));

    // Glowing Chest Core
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), coreMat);
    chestCore.position.set(0, 1.18, 0.52);
    hero.add(chestCore);

    // Head / Helm
    const headGeo = new THREE.OctahedronGeometry(0.46, 0);
    const head = new THREE.Mesh(headGeo, armorMat);
    head.scale.set(0.95, 1.12, 0.98);
    head.position.y = 2.2;
    hero.add(head);
    head.add(new THREE.LineSegments(new THREE.EdgesGeometry(headGeo), edgeMat));

    // Glowing Visor Slit
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.085, 0.26), visorMat);
    visor.position.set(0, 2.2, 0.34);
    hero.add(visor);

    // Floating Pauldrons (Shoulders)
    const shoulderGeo = new THREE.OctahedronGeometry(0.32, 0);
    const leftShoulder = new THREE.Mesh(shoulderGeo, armorMat);
    leftShoulder.scale.set(1.25, 0.72, 0.95);
    leftShoulder.position.set(-0.98, 1.56, 0);
    leftShoulder.rotation.z = 0.35;
    leftShoulder.add(new THREE.LineSegments(new THREE.EdgesGeometry(shoulderGeo), edgeMat));
    hero.add(leftShoulder);

    const rightShoulder = new THREE.Mesh(shoulderGeo, armorMat);
    rightShoulder.scale.set(1.25, 0.72, 0.95);
    rightShoulder.position.set(0.98, 1.56, 0);
    rightShoulder.rotation.z = -0.35;
    rightShoulder.add(new THREE.LineSegments(new THREE.EdgesGeometry(shoulderGeo), edgeMat));
    hero.add(rightShoulder);

    // Floating Blade/Wing Shards (scale count with level!)
    const wingGroup = new THREE.Group();
    const wingPairs = level >= 20 ? 3 : level >= 5 ? 2 : 1;
    const shardGeo = new THREE.ConeGeometry(0.16, 1.25, 4);
    for (let i = 0; i < wingPairs; i++) {
      const yOff = 1.65 - i * 0.42;
      const xOff = 1.38 + i * 0.28;
      const lShard = new THREE.Mesh(shardGeo, i === 0 ? coreMat : armorMat);
      lShard.position.set(-xOff, yOff, -0.35);
      lShard.rotation.z = 0.55 + i * 0.22;
      lShard.add(new THREE.LineSegments(new THREE.EdgesGeometry(shardGeo), edgeMat));
      wingGroup.add(lShard);

      const rShard = new THREE.Mesh(shardGeo, i === 0 ? coreMat : armorMat);
      rShard.position.set(xOff, yOff, -0.35);
      rShard.rotation.z = -0.55 - i * 0.22;
      rShard.add(new THREE.LineSegments(new THREE.EdgesGeometry(shardGeo), edgeMat));
      wingGroup.add(rShard);
    }
    hero.add(wingGroup);

    // Lower Tapered Waist & Hover Pedestal Ring
    const waistGeo = new THREE.ConeGeometry(0.4, 0.72, 6);
    const waist = new THREE.Mesh(waistGeo, armorMat);
    waist.rotation.x = Math.PI;
    waist.position.y = 0.08;
    waist.add(new THREE.LineSegments(new THREE.EdgesGeometry(waistGeo), edgeMat));
    hero.add(waist);

    // Orbiting Tactical Rings
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.02, 8, 64),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(skin.core), transparent: true, opacity: 0.65 })
    );
    ring1.rotation.x = Math.PI / 2 - 0.18;
    ring1.position.y = 0.1;
    scene.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.014, 6, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(skin.accent), transparent: true, opacity: 0.45 })
    );
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = -0.35;
    scene.add(ring2);

    // Floating energy dust particles
    const pCount = 46;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.1 + Math.random() * 1.4;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = -0.5 + Math.random() * 3.4;
      pPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: new THREE.Color(skin.core), size: 0.06, transparent: true, opacity: 0.8 })
    );
    scene.add(particles);

    // Pointer parallax
    const mouse = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouse.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      const nw = container.clientWidth || 380;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (pulseRef.current > 0.01) {
        pulseRef.current *= 0.92;
      } else {
        pulseRef.current = 0;
      }
      const boost = pulseRef.current;

      // Smooth hover & mouse follow
      hero.position.y = Math.sin(t * 1.9) * 0.14 + boost * 0.35;
      hero.rotation.y += (mouse.x * 0.45 + Math.sin(t * 0.4) * 0.18 - hero.rotation.y) * 0.05;
      hero.rotation.y += boost * 0.25;
      hero.rotation.x += (-mouse.y * 0.14 - hero.rotation.x) * 0.05;

      chestCore.rotation.y = t * 1.6 + boost * 4;
      chestCore.scale.setScalar(1 + Math.sin(t * 3.5) * 0.08 + boost * 0.42);
      wingGroup.rotation.z = Math.sin(t * 1.4) * 0.03;

      ring1.rotation.z = t * 0.55 + boost * 2.5;
      ring1.scale.setScalar(1 + boost * 0.18);
      ring2.rotation.z = -t * 0.28;

      particles.rotation.y = t * 0.16;
      coreMat.emissiveIntensity = 1.4 + boost * 2.4;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      pGeo.dispose();
    };
  }, [level, skinId]);

  return <div ref={mountRef} className="hero-3d-canvas" aria-label="실시간 3D 아바타" />;
}

function MobileLightEmblem({ level, skinId }: { level: number; skinId: string }) {
  const skin = HERO_SKINS.find((s) => s.id === skinId) || HERO_SKINS[0];
  const rank = getRank(level);
  return (
    <div className="mobile-light-stage">
      <svg viewBox="0 0 120 120" className="mobile-holo-svg" role="img" aria-label={`랭크 ${rank.code} 홀로그램`}>
        <polygon points="60,6 108,33 108,87 60,114 12,87 12,33" fill="rgba(10,17,34,0.7)" stroke={skin.core} strokeWidth="2" />
        <polygon points="60,16 98,38 98,82 60,104 22,82 22,38" fill="none" stroke={skin.accent} strokeWidth="1" strokeDasharray="6 4" opacity="0.7" />
        <polygon points="60,28 74,56 60,84 46,56" fill={skin.core} opacity="0.22" stroke={skin.core} strokeWidth="1.6" />
        <path d="M44 68 L60 54 L76 68" fill="none" stroke={skin.accent} strokeWidth="3.5" />
        <path d="M49 78 L60 68 L71 78" fill="none" stroke={skin.core} strokeWidth="2.5" opacity="0.8" />
        <text x="60" y="55" textAnchor="middle" fill="#FFFFFF" fontFamily="Rajdhani, sans-serif" fontWeight="700" fontSize="22">
          {rank.code}
        </text>
      </svg>
    </div>
  );
}

export const HeroStage3D: React.FC<HeroStage3DProps> = ({
  level,
  skinId,
  splineUrl,
  pulseKey,
  mobile3d,
  onOpenSettings
}) => {
  const isMobile = useIsMobile();
  const rank = getRank(level);
  const skin = HERO_SKINS.find((s) => s.id === skinId) || HERO_SKINS[0];
  const [splineError, setSplineError] = useState(false);

  useEffect(() => {
    setSplineError(false);
  }, [splineUrl]);

  const useHeavy3D = !isMobile || mobile3d;
  const hasValidSpline = splineUrl && splineUrl.trim().endsWith('.splinecode') && !splineError;

  return (
    <div className="hero-stage-3d" style={{ ['--stage-accent' as string]: skin.core }}>
      <div className="stage-hud-top">
        <span className="stage-tag">
          <span className="stage-live-dot" />
          {hasValidSpline ? 'SPLINE 3D LIVE' : useHeavy3D ? 'GUARDIAN 3D CORE' : 'LIGHTWEIGHT MODE'}
        </span>
        <span className="stage-rank-pill" style={{ color: rank.color, borderColor: rank.color }}>
          RANK {rank.code}
        </span>
      </div>

      <div className="stage-viewport">
        <div className="stage-glow" />
        {!useHeavy3D ? (
          <MobileLightEmblem level={level} skinId={skinId} />
        ) : hasValidSpline ? (
          <SplineErrorBoundary onError={() => setSplineError(true)} fallback={<ProceduralHero3D level={level} skinId={skinId} pulseKey={pulseKey} />}>
            <Suspense fallback={<ProceduralHero3D level={level} skinId={skinId} pulseKey={pulseKey} />}>
              <div className="spline-wrap">
                <SplineScene scene={splineUrl.trim()} />
              </div>
            </Suspense>
          </SplineErrorBoundary>
        ) : (
          <ProceduralHero3D level={level} skinId={skinId} pulseKey={pulseKey} />
        )}
      </div>

      <div className="stage-hud-bottom">
        <div>
          <div className="stage-bottom-label">AVATAR TIER</div>
          <div className="stage-bottom-val">{rank.label} // LV.{String(level).padStart(2, '0')}</div>
        </div>
        {onOpenSettings && (
          <button type="button" className="stage-spline-btn" onClick={onOpenSettings}>
            {hasValidSpline ? 'Spline 변경' : 'Spline URL 연결'}
          </button>
        )}
      </div>
    </div>
  );
};
