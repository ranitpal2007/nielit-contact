import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Expand, Minimize2, RotateCcw } from 'lucide-react';
import {
  CAMPUS_HOTSPOTS,
  buildNielitCampusModel,
  type CampusHotspotInfo,
} from './campusModelBuilder';

interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front',
    label: 'Front Gate',
    position: [0, 5.2, 19.5],
    target: [0, 3.2, 0.5],
  },
  {
    id: 'aerial',
    label: 'Aerial Campus',
    position: [17, 13.5, 17],
    target: [0, 2.5, -0.5],
  },
  {
    id: 'solar',
    label: 'Solar Roof',
    position: [-9.5, 11.5, 8.5],
    target: [1.5, 7.2, -1.0],
  },
  {
    id: 'portico',
    label: 'Portico & Sign',
    position: [2.8, 3.8, 10.6],
    target: [0, 3.9, 4.6],
  },
];

// Pre-allocated module-scope scratch objects for zero-GC animation frames
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _mouse = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

interface Campus3DSceneProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function Campus3DScene({
  isFullscreen,
  onToggleFullscreen,
}: Campus3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activePresetRef = useRef<CameraPreset | null>(CAMERA_PRESETS[0]);
  const [selectedPreset, setSelectedPreset] = useState<string>('front');
  const [hotspot, setHotspot] = useState<CampusHotspotInfo>(CAMPUS_HOTSPOTS.signboard);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const triggerRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const horizonColor = 0xc9dfeb;
    scene.background = new THREE.Color(horizonColor);
    scene.fog = new THREE.FogExp2(horizonColor, 0.015);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 160);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm sun directional key light + cool HemisphereLight sky fill
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
    keyLight.position.set(16, 22, 14);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xaad4f5, 0x6b7054, 0.85);
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xcde5ff, 0.55);
    rimLight.position.set(-14, 12, -16);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const built = buildNielitCampusModel(maxAniso, isSoftwareGl);
    scene.add(built.root);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 6;
    controls.maxDistance = 38;
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const preset = activePresetRef.current;
        let moving = false;
        if (preset) {
          const factor = 1 - Math.exp(-6.5 * dt);
          _targetPos.set(...preset.position);
          _targetLook.set(...preset.target);
          camera.position.lerp(_targetPos, factor);
          controls.target.lerp(_targetLook, factor);
          if (
            camera.position.distanceToSquared(_targetPos) < 0.004 &&
            controls.target.distanceToSquared(_targetLook) < 0.004
          ) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            activePresetRef.current = null;
          } else {
            moving = true;
          }
        }

        controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
        controls.autoRotateSpeed = 1.2;
        const damped = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || moving || damped || (autoRotateRef.current && !isSoftwareGl)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    triggerRenderRef.current = requestRender;

    const handleControlStart = () => {
      activePresetRef.current = null;
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', requestRender);

    const handleCanvasClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(built.clickables, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.hotspotId as string | undefined;
        if (id && CAMPUS_HOTSPOTS[id]) {
          setHotspot(CAMPUS_HOTSPOTS[id]);
        }
      }
    };
    renderer.domElement.addEventListener('click', handleCanvasClick);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const nextW = Math.max(200, Math.floor(entry.contentRect.width));
      const nextH = Math.max(200, Math.floor(entry.contentRect.height));
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('click', handleCanvasClick);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      built.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleSelectPreset = (preset: CameraPreset) => {
    setSelectedPreset(preset.id);
    activePresetRef.current = preset;
    triggerRenderRef.current();
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#C9DFEB]'
          : 'relative h-[68vh] min-h-[440px] w-full overflow-hidden rounded-3xl border border-[#E2E2D9] bg-[#C9DFEB]'
      }
    >
      {/* Dedicated stable WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Minimal top-left title badge */}
      <div className="pointer-events-none absolute top-4 left-4 max-w-xs rounded-2xl border border-[#E2E2D9] bg-[#F8F7F1]/95 px-4 py-2.5 shadow-sm">
        <div className="font-display text-sm font-bold text-[#12344E]">
          {hotspot.title}
        </div>
        <div className="mt-0.5 text-[11px] font-semibold text-[#176A75]">
          {hotspot.subtitle}
        </div>
        <p className="mt-1 text-[11px] leading-snug text-[#46575D]">
          {hotspot.details}
        </p>
      </div>

      {/* Top-right fullscreen toggle */}
      <button
        type="button"
        onClick={onToggleFullscreen}
        className="absolute top-4 right-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E2D9] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#12344E] shadow-sm hover:bg-[#F8F7F1]"
      >
        {isFullscreen ? (
          <>
            <Minimize2 className="h-3.5 w-3.5" />
            Exit Fullscreen
          </>
        ) : (
          <>
            <Expand className="h-3.5 w-3.5" />
            Fullscreen 3D
          </>
        )}
      </button>

      {/* Collapsible compact bottom control dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div
        className={`absolute left-1/2 w-[min(860px,94vw)] -translate-x-1/2 transition-transform duration-300 ${
          dockCollapsed ? 'bottom-0 translate-y-[calc(100%-34px)]' : 'bottom-4 translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 rounded-t-xl border border-b-0 border-[#E2E2D9] bg-white/95 px-3.5 py-1 text-[11px] font-semibold text-[#12344E]"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Show Controls
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> Hide Controls
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2E2D9] bg-white/95 px-4 py-2.5 shadow-lg">
          <div className="flex flex-wrap items-center gap-1.5">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedPreset === preset.id
                    ? 'bg-[#12344E] text-white'
                    : 'bg-[#F8F7F1] text-[#1B2A31] hover:bg-[#EAF2F5]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAutoRotate((v) => !v);
                triggerRenderRef.current();
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                autoRotate
                  ? 'border-[#176A75] bg-[#176A75] text-white'
                  : 'border-[#E2E2D9] bg-[#F8F7F1] text-[#12344E]'
              }`}
            >
              {autoRotate ? 'Orbiting On' : 'Auto Orbit'}
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset(CAMERA_PRESETS[0])}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E2D9] bg-[#F8F7F1] px-2.5 py-1.5 text-xs font-semibold text-[#12344E]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
