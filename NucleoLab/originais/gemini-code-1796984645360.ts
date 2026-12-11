// src/components/xr/NuclearXRViewer.tsx
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Box, Eye, Glasses, Layers, Pause, Play, RotateCcw } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';

export type XRSceneMode = 'atom' | 'fusion' | 'fission' | 'power_plant';

interface SceneMeta {
  id: XRSceneMode;
  title: string;
  badge: string;
  description2D: string;
  keyTakeaway: string;
}

const SCENE_CATALOG: Record<XRSceneMode, SceneMeta> = {
  atom: {
    id: 'atom',
    title: 'Átomo, Núcleo e Partículas Subatômicas',
    badge: 'Estrutura Atômica 3D',
    description2D:
      'Núcleo central composto por prótons e nêutrons ligados pela interação forte, cercado por camadas eletrônicas em movimento.',
    keyTakeaway:
      'O número atômico (Z) define o elemento químico pela quantidade de prótons; o número de massa (A) soma prótons e nêutrons.',
  },
  fusion: {
    id: 'fusion',
    title: 'Fusão Nuclear: ²H + ³H → ⁴He + n (17,6 MeV)',
    badge: 'Fusão Controlada 3D',
    description2D:
      'Núcleos de deutério (²H) e trítio (³H) aproximam-se vencendo a repulsão eletrostática e formam um núcleo de hélio-4 (⁴He, 3,5 MeV) mais um nêutron livre (14,1 MeV).',
    keyTakeaway:
      'A energia cinética dos produtos é transferida ao meio como calor, podendo acionar ciclos térmicos de geração elétrica.',
  },
  fission: {
    id: 'fission',
    title: 'Fissão Nuclear: ¹n + ²³⁵U → Fragmentos + Nêutrons (~200 MeV)',
    badge: 'Fissão Nuclear 3D',
    description2D:
      'Um nêutron interage com o núcleo de urânio-235, gerando instabilidade e divisão em dois núcleos menores com liberação de nêutrons e ~200 MeV médios.',
    keyTakeaway:
      'Em reatores, o fator de multiplicação efetivo é mantido próximo de 1 para regime estável e controlado.',
  },
  power_plant: {
    id: 'power_plant',
    title: 'Usina Nuclear Virtual, Circuito e Sala de Controle',
    badge: 'Visita Virtual & Controle 3D',
    description2D:
      'Representação volumétrica do vaso do reator, gerador de vapor, turbina e gerador elétrico, ilustrando a conversão de energia nuclear em térmica, mecânica e elétrica.',
    keyTakeaway:
      'A eletricidade provém do acionamento eletromagnético do gerador pela turbina, com distribuição posterior à rede.',
  },
};

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export const NuclearXRViewer: React.FC = () => {
  const { prefs, announce } = useAccessibility();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef<boolean>(prefs.neuro.reducedMotion);

  const [sceneMode, setSceneMode] = useState<XRSceneMode>('atom');
  const [force2D, setForce2D] = useState<boolean>(() => !hasWebGLSupport());
  const [isPaused, setIsPaused] = useState<boolean>(prefs.neuro.reducedMotion);
  const [xrStatus, setXrStatus] = useState<string>('Modo 3D interativo pronto');
  const [resetTick, setResetTick] = useState<number>(0);

  useEffect(() => {
    setIsPaused(prefs.neuro.reducedMotion);
  }, [prefs.neuro.reducedMotion]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const handleEnterVR = async () => {
    const nav = navigator as Navigator & {
      xr?: {
        isSessionSupported: (mode: string) => Promise<boolean>;
        requestSession: (mode: string, options?: Record<string, unknown>) => Promise<{ end: () => Promise<void> }>;
      };
    };

    if (!nav.xr) {
      setXrStatus('WebXR não disponível neste dispositivo; usando visualização 3D/2D compatível.');
      announce('WebXR não disponível neste dispositivo.');
      return;
    }

    try {
      const supported = await nav.xr.isSessionSupported('immersive-vr');
      if (!supported) {
        setXrStatus('Sessão VR imersiva não suportada neste navegador/dispositivo.');
        announce('Sessão VR imersiva não suportada neste dispositivo.');
        return;
      }
      await nav.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor'],
      });
      setXrStatus('Sessão WebXR imersiva iniciada.');
      announce('Sessão WebXR imersiva iniciada.');
    } catch {
      setXrStatus('Não foi possível iniciar WebXR; mantenha o modo 3D ou a alternativa 2D.');
    }
  };

  useEffect(() => {
    if (force2D || !containerRef.current) return;

    const mountEl = containerRef.current;
    const width = mountEl.clientWidth || 720;
    const height = mountEl.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071326');

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 3.2, 8.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    // Iluminação científica
    const ambientLight = new THREE.AmbientLight('#bae6fd', 0.85);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#ffffff', 1.3);
    dirLight.position.set(6, 9, 7);
    scene.add(dirLight);

    const accentLight = new THREE.PointLight('#f97316', 1.4, 20);
    accentLight.position.set(-5, 3, 4);
    scene.add(accentLight);

    const disposables: { dispose: () => void }[] = [];
    const registerGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const registerMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const protonMat = registerMat(new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35, metalness: 0.2 }));
    const neutronMat = registerMat(new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.4, metalness: 0.15 }));
    const electronMat = registerMat(new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#ca8a04', emissiveIntensity: 0.35 }));
    const reactorMat = registerMat(new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45, metalness: 0.3 }));
    const turbineMat = registerMat(new THREE.MeshStandardMaterial({ color: '#06b6d4', roughness: 0.3, metalness: 0.5 }));
    const generatorMat = registerMat(new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35, metalness: 0.45 }));

    const animatedGroup = new THREE.Group();
    scene.add(animatedGroup);

    const sphereGeo = registerGeo(new THREE.SphereGeometry(0.24, 20, 20));
    const electronGeo = registerGeo(new THREE.SphereGeometry(0.11, 16, 16));

    const addNucleonCluster = (parent: THREE.Object3D, count: number, radius: number) => {
      for (let i = 0; i < count; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = radius * (0.45 + 0.55 * ((i % 3) / 2));
        const mesh = new THREE.Mesh(sphereGeo, i % 2 === 0 ? protonMat : neutronMat);
        mesh.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi),
          r * Math.sin(phi) * Math.sin(theta)
        );
        parent.add(mesh);
      }
    };

    const electrons: { mesh: THREE.Mesh; radius: number; speed: number; tilt: number; phase: number }[] = [];
    const fusionLeft = new THREE.Group();
    const fusionRight = new THREE.Group();
    const fissionFragments: THREE.Mesh[] = [];
    const turbineRotor = new THREE.Group();

    if (sceneMode === 'atom') {
      const nucleus = new THREE.Group();
      addNucleonCluster(nucleus, 12, 0.9);
      animatedGroup.add(nucleus);

      [2.1, 3.0, 3.9].forEach((radius, idx) => {
        const ringGeo = registerGeo(new THREE.TorusGeometry(radius, 0.015, 10, 64));
        const ringMat = registerMat(new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.35 }));
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2 + idx * 0.45;
        ring.rotation.y = idx * 0.35;
        animatedGroup.add(ring);

        const eMesh = new THREE.Mesh(electronGeo, electronMat);
        animatedGroup.add(eMesh);
        electrons.push({
          mesh: eMesh,
          radius,
          speed: 1.4 - idx * 0.25,
          tilt: idx * 0.45,
          phase: idx * 1.9,
        });
      });
    } else if (sceneMode === 'fusion') {
      fusionLeft.position.set(-2.4, 0, 0);
      fusionRight.position.set(2.4, 0, 0);
      addNucleonCluster(fusionLeft, 4, 0.55);
      addNucleonCluster(fusionRight, 5, 0.65);
      animatedGroup.add(fusionLeft, fusionRight);
    } else if (sceneMode === 'fission') {
      const fragA = new THREE.Mesh(registerGeo(new THREE.SphereGeometry(0.95, 24, 24)), reactorMat);
      const fragB = new THREE.Mesh(registerGeo(new THREE.SphereGeometry(0.8, 24, 24)), turbineMat);
      fragA.position.set(-1.7, 0.2, 0);
      fragB.position.set(1.7, -0.2, 0);
      fissionFragments.push(fragA, fragB);
      animatedGroup.add(fragA, fragB);

      for (let i = 0; i < 3; i++) {
        const nMesh = new THREE.Mesh(sphereGeo, neutronMat);
        nMesh.position.set((i - 1) * 1.4, 1.4, 0.4);
        fissionFragments.push(nMesh);
        animatedGroup.add(nMesh);
      }
    } else if (sceneMode === 'power_plant') {
      // Vaso do reator
      const vessel = new THREE.Mesh(registerGeo(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 24)), reactorMat);
      vessel.position.set(-3.2, 1.3, 0);
      animatedGroup.add(vessel);

      // Gerador de vapor
      const steamGen = new THREE.Mesh(registerGeo(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 20)), turbineMat);
      steamGen.position.set(-0.6, 1.1, 0);
      animatedGroup.add(steamGen);

      // Turbina
      turbineRotor.position.set(1.8, 1.1, 0);
      const bladeGeo = registerGeo(new THREE.BoxGeometry(0.14, 1.3, 0.35));
      for (let i = 0; i < 6; i++) {
        const blade = new THREE.Mesh(bladeGeo, turbineMat);
        blade.rotation.x = (i * Math.PI) / 3;
        turbineRotor.add(blade);
      }
      animatedGroup.add(turbineRotor);

      // Gerador elétrico
      const generator = new THREE.Mesh(registerGeo(new THREE.BoxGeometry(1.5, 1.4, 1.4)), generatorMat);
      generator.position.set(4.1, 0.7, 0);
      animatedGroup.add(generator);
    }

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth || width;
      const h = containerRef.current.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (!pausedRef.current) {
        if (sceneMode === 'atom') {
          animatedGroup.rotation.y += 0.004;
          electrons.forEach((e) => {
            const angle = elapsed * e.speed + e.phase;
            e.mesh.position.set(
              Math.cos(angle) * e.radius,
              Math.sin(angle) * Math.sin(e.tilt) * e.radius,
              Math.sin(angle) * Math.cos(e.tilt) * e.radius
            );
          });
        } else if (sceneMode === 'fusion') {
          const oscillation = Math.sin(elapsed * 2.2) * 1.15;
          fusionLeft.position.x = -1.6 + oscillation;
          fusionRight.position.x = 1.6 - oscillation;
          fusionLeft.rotation.z += 0.015;
          fusionRight.rotation.z -= 0.015;
        } else if (sceneMode === 'fission') {
          const spread = 0.35 + Math.abs(Math.sin(elapsed * 1.6)) * 1.1;
          if (fissionFragments[0]) fissionFragments[0].position.x = -1.2 - spread;
          if (fissionFragments[1]) fissionFragments[1].position.x = 1.2 + spread;
          for (let i = 2; i < fissionFragments.length; i++) {
            fissionFragments[i].position.y = 1.1 + Math.sin(elapsed * 2.5 + i) * 0.7;
          }
        } else if (sceneMode === 'power_plant') {
          turbineRotor.rotation.x += 0.08;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
    };
  }, [sceneMode, force2D, resetTick]);

  const currentMeta = SCENE_CATALOG[sceneMode];

  return (
    <section
      aria-labelledby="xr-viewer-title"
      className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-400/20 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
            <Layers className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            {currentMeta.badge} • Three.js / WebXR + Alternativa 2D
          </span>
          <h2 id="xr-viewer-title" className="mt-2 text-2xl font-bold text-white">
            {currentMeta.title}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !force2D;
              setForce2D(next);
              announce(next ? 'Alternativa 2D acessível ativada.' : 'Visualização 3D ativada.');
            }}
            className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-cyan-200 hover:border-orange-400"
          >
            <Eye className="h-4 w-4 text-orange-400" aria-hidden="true" />
            {force2D ? 'Ver em 3D (Three.js)' : 'Alternativa 2D Acessível'}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPaused((p) => !p);
              announce(!isPaused ? 'Animação pausada.' : 'Animação retomada.');
            }}
            className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-slate-400/40 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-white hover:border-cyan-300"
          >
            {isPaused ? <Play className="h-4 w-4 text-emerald-300" aria-hidden="true" /> : <Pause className="h-4 w-4 text-orange-300" aria-hidden="true" />}
            {isPaused ? 'Retomar' : 'Pausar'}
          </button>

          <button
            type="button"
            onClick={() => {
              setResetTick((t) => t + 1);
              announce('Cena reiniciada.');
            }}
            className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-slate-400/40 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-white hover:border-cyan-300"
          >
            <RotateCcw className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            Reiniciar
          </button>

          <button
            type="button"
            onClick={handleEnterVR}
            className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-orange-400"
          >
            <Glasses className="h-4 w-4" aria-hidden="true" />
            Modo WebXR
          </button>
        </div>
      </header>

      {/* Seletor de Cena */}
      <div role="tablist" aria-label="Cenas interativas 3D e 2D" className="flex flex-wrap gap-2">
        {(Object.keys(SCENE_CATALOG) as XRSceneMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            role="tab"
            aria-selected={sceneMode === mode}
            onClick={() => {
              setSceneMode(mode);
              announce(`Cena alterada para ${SCENE_CATALOG[mode].title}.`);
            }}
            className={`nl-btn-min rounded-xl px-4 py-2 text-xs font-bold border ${
              sceneMode === mode
                ? 'bg-blue-600 border-cyan-300 text-white'
                : 'bg-[#132d54] border-slate-500/40 text-slate-200 hover:border-cyan-300'
            }`}
          >
            {SCENE_CATALOG[mode].badge}
          </button>
        ))}
      </div>

      {/* Área 3D ou Alternativa 2D Acessível */}
      {force2D ? (
        <div
          role="region"
          aria-label="Alternativa 2D acessível"
          className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-cyan-300">
            <Box className="h-4 w-4 text-orange-400" aria-hidden="true" />
            Modo 2D Estruturado e Acessível
          </div>
          <p className="text-base text-white">{currentMeta.description2D}</p>
          <div className="rounded-xl border border-orange-400/30 bg-[#0d203d] p-4 text-sm text-orange-100">
            <strong>Síntese conceitual:</strong> {currentMeta.keyTakeaway}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            ref={containerRef}
            role="application"
            aria-label={`Cena 3D interativa: ${currentMeta.title}. Arraste para girar, role para zoom.`}
            className="h-[400px] w-full overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#071326]"
          />
          <p className="text-xs text-slate-300">
            <strong>Status XR:</strong> {xrStatus} • Dica: arraste para rotacionar, use o scroll para ampliar ou alterne para a <strong>Alternativa 2D Acessível</strong>.
          </p>
        </div>
      )}
    </section>
  );
};