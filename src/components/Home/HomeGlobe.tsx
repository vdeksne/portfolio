"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const EARTH_NORMAL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_normal_2048.jpg";
/** R=bump G=roughness B=cloud mask; same encoding as three.js `webgpu_tsl_earth` (4096², sharp clouds). */
const EARTH_BUMP_ROUGHNESS_CLOUDS =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_bump_roughness_clouds_4096.jpg";
const EARTH_CLOUDS_FALLBACK =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_clouds_1024.png";

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function configureTexture(
  tex: THREE.Texture,
  maxAniso: number,
  colorSpace: THREE.ColorSpace,
) {
  tex.colorSpace = colorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
}

/** Linear data map (packed channels); strong aniso keeps grazing angles cleaner without huge blur. */
function configureDataTexture(tex: THREE.Texture, maxAniso: number) {
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  maxAniso: number,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        configureTexture(tex, maxAniso, colorSpace);
        resolve(tex);
      },
      undefined,
      () => reject(new Error(`texture failed: ${url}`)),
    );
  });
}

function loadDataTexture(
  loader: THREE.TextureLoader,
  url: string,
  maxAniso: number,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        configureDataTexture(tex, maxAniso);
        resolve(tex);
      },
      undefined,
      () => reject(new Error(`texture failed: ${url}`)),
    );
  });
}

function getGlobePixelRatio(reduceMotion: boolean): number {
  const dpr = window.devicePixelRatio || 1;
  if (reduceMotion) return Math.min(dpr, 1.25);
  if (window.matchMedia("(pointer: coarse)").matches) return Math.min(dpr, 1.5);
  /* Desktops / trackpads: cap at 2x to keep fill-rate bounded on high-DPI displays. */
  return Math.min(dpr, 2);
}

export function HomeGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number>(0);
  const reduceMotionRef = useRef(false);
  const [globeReady, setGlobeReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setGlobeReady(false);
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotionRef.current = motionPreference.matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100,
    );
    camera.position.z = 3.65;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    const resizeRenderer = () => {
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      renderer.setPixelRatio(getGlobePixelRatio(reduceMotionRef.current));
      renderer.setSize(w, h);
    };

    resizeRenderer();
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.background = "transparent";
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.zIndex = "0";
    container.prepend(canvas);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const unmaskedRenderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? "")
      : "";
    const isSoftwareRenderer =
      /swiftshader|llvmpipe|software|microsoft basic render/i.test(unmaskedRenderer);

    // Lazy-create environment map only when light mode is active.
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;
    const ensureLightEnvironment = () => {
      if (envTex) {
        scene.environment = envTex;
        return;
      }
      pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
    };

    const ambient = new THREE.AmbientLight(0xffffff, 0.22);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xfff5e8, 1.05);
    key.position.set(4, 2.2, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xa8c8ff, 0.36);
    rim.position.set(-3.5, -1.2, -4);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0x456090, 0.14);
    fill.position.set(0, -2, 6);
    scene.add(fill);

    const group = new THREE.Group();
    group.scale.setScalar(0.88);
    scene.add(group);

    const geometry = new THREE.SphereGeometry(1, 64, 64);
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    let disposed = false;

    const material = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.52,
      metalness: 0.06,
      clearcoat: 0.28,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0,
      normalScale: new THREE.Vector2(0.32, 0.32),
    });

    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        {
          vec3 alb = diffuseColor.rgb;
          float ocean = smoothstep(0.035, 0.2, alb.b - alb.r)
            * smoothstep(-0.02, 0.14, alb.b - alb.g * 0.92);
          vec3 waterTone = vec3(0.62, 0.7, 0.8);
          outgoingLight *= mix(vec3(1.0), waterTone, ocean * 0.78);
        }
        #include <opaque_fragment>`,
      );

    };
    material.customProgramCacheKey = () => "globe-ocean-darken";

    const whiteMetal = new THREE.MeshPhysicalMaterial({
      color: 0xf7f9fc, roughness: 0.42, metalness: 0.87, envMapIntensity: 1.12,
      clearcoat: 0.22, clearcoatRoughness: 0.25,
      normalScale: new THREE.Vector2(1.25, 1.25),
    });
    const rimGlow = { value: 0.12 };
    whiteMetal.onBeforeCompile = shader => {
      shader.uniforms.uRimGlow = rimGlow;
      shader.fragmentShader = `
        uniform float uRimGlow;
      ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
        float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.8);
        outgoingLight += vec3(0.95, 0.98, 1.) * rim * uRimGlow;
        #include <opaque_fragment>
      `);
    };

    const earth = new THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>(geometry, material);
    group.add(earth);

    const cloudGeo = new THREE.SphereGeometry(1.012, 64, 64);
    const sunDir = new THREE.Vector3(4, 2.2, 5).normalize();
    const cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        cloudMap: { value: null as THREE.Texture | null },
        uOpacity: { value: 0.72 },
        uUsePacked: { value: 1 },
        sunDirection: { value: sunDir.clone() },
      },
      transparent: true,
      depthWrite: false,
      toneMapped: true,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        void main() {
          vUv = uv;
          vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D cloudMap;
        uniform float uOpacity;
        uniform float uUsePacked;
        uniform vec3 sunDirection;
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        void main() {
          vec4 samp = texture2D(cloudMap, vUv);
          float lum = dot(samp.rgb, vec3(0.299, 0.587, 0.114));
          float mask = uUsePacked > 0.5
            ? smoothstep(0.17, 0.94, samp.b)
            : smoothstep(0.03, 0.92, max(lum, samp.a));
          if (mask < 0.008) discard;
          float lit = max(0.42, dot(vNormalWorld, normalize(sunDirection)));
          vec3 base = vec3(0.94, 0.97, 1.0) * lit;
          gl_FragColor = vec4(base, mask * uOpacity);
        }
      `,
    });
    const clouds = new THREE.Mesh(cloudGeo, cloudMat);
    group.add(clouds);

    const atmosphereInnerGeo = new THREE.SphereGeometry(1.03, 32, 32);
    const atmosphereInnerMat = new THREE.MeshBasicMaterial({
      color: 0x5a9fe8,
      transparent: true,
      opacity: 0.08,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const atmosphereInner = new THREE.Mesh(atmosphereInnerGeo, atmosphereInnerMat);
    group.add(atmosphereInner);

    const atmosphereOuterGeo = new THREE.SphereGeometry(1.06, 32, 32);
    const atmosphereOuterMat = new THREE.MeshBasicMaterial({
      color: 0x6ca8ff,
      transparent: true,
      opacity: 0.045,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const atmosphereOuter = new THREE.Mesh(atmosphereOuterGeo, atmosphereOuterMat);
    group.add(atmosphereOuter);

    const textureDisposables: THREE.Texture[] = [];

    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const saveData = Boolean(
      (navigator as { connection?: { saveData?: boolean } }).connection?.saveData,
    );

    const boot = async () => {
      try {
        if (!saveData) {
          try {
            const normal = await loadTexture(
              loader,
              EARTH_NORMAL,
              maxAniso,
              THREE.NoColorSpace,
            );
            if (disposed) {
              normal.dispose();
              return;
            }
            textureDisposables.push(normal);
            material.normalMap = normal;
            material.needsUpdate = true;
            whiteMetal.normalMap = normal;
            whiteMetal.needsUpdate = true;
          } catch {
            /* optional */
          }
        }

        const loadFallbackClouds = async () => {
          try {
            const cloudTex = await loadTexture(
              loader,
              EARTH_CLOUDS_FALLBACK,
              maxAniso,
              THREE.SRGBColorSpace,
            );
            if (disposed) {
              cloudTex.dispose();
              return;
            }
            textureDisposables.push(cloudTex);
            cloudMat.uniforms.cloudMap.value = cloudTex;
            cloudMat.uniforms.uUsePacked.value = 0;
          } catch {
            /* optional */
          }
        };

        if (isCoarsePointer) {
          await loadFallbackClouds();
        } else {
          try {
            const cloudTex = await loadDataTexture(
              loader,
              EARTH_BUMP_ROUGHNESS_CLOUDS,
              maxAniso,
            );
            if (disposed) {
              cloudTex.dispose();
              return;
            }
            textureDisposables.push(cloudTex);
            cloudMat.uniforms.cloudMap.value = cloudTex;
            cloudMat.uniforms.uUsePacked.value = 1;

            // Dark mode: use the same packed map for metallic surface detail.
            material.bumpMap = cloudTex;
            material.bumpScale = 0.06;
            material.roughnessMap = cloudTex;
            material.needsUpdate = true;
            whiteMetal.roughnessMap = cloudTex;
            whiteMetal.displacementMap = cloudTex;
            whiteMetal.displacementScale = 0.036;
            whiteMetal.needsUpdate = true;
          } catch {
            await loadFallbackClouds();
          }
        }
      } finally {
        if (disposed) return;
        /* Two passes so GPU uploads are sampled before fade-in (avoids grey flash). */
        renderer.render(scene, camera);
        requestAnimationFrame(() => {
          if (disposed) return;
          // Shader uniforms exist after the first render; re-apply theme so light mode takes effect.
          applyThemeTuning(isLightTheme());
          renderer.render(scene, camera);
          setGlobeReady(true);
        });
      }
    };

    void boot();

    const starsGeo = new THREE.BufferGeometry();
    const starCount = 1200;
    const positions = new Float32Array(starCount * 3);
    const magnitudes = new Float32Array(starCount);
    const colors = new Float32Array(starCount * 3);
    const starColor = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 32;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      magnitudes[i] = Math.random() ** 3;
      const tint = Math.random();
      starColor.set(tint < 0.18 ? 0xffdfba : tint > 0.65 ? 0xcadfff : 0xfaf8f3);
      starColor.toArray(colors, i * 3);
    }
    starsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    starsGeo.setAttribute("magnitude", new THREE.BufferAttribute(magnitudes, 1));
    starsGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const starsMat = new THREE.ShaderMaterial({
      uniforms: { pixelRatio: { value: renderer.getPixelRatio() } },
      vertexColors: true,
      vertexShader: `
        uniform float pixelRatio;
        attribute float magnitude;
        varying vec3 tint;
        varying float brightness;
        varying float edge;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec2 ndc = abs(gl_Position.xy / gl_Position.w);
          edge = 1.0 - smoothstep(0.83, 1.0, max(ndc.x, ndc.y));
          gl_PointSize = (2.0 + 6.0 * magnitude) * pixelRatio;
          tint = color;
          brightness = 0.45 + 0.55 * magnitude;
        }
      `,
      fragmentShader: `
        varying vec3 tint;
        varying float brightness;
        varying float edge;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r2 = dot(p, p);
          float light = exp(-9.0 * r2) + 0.18 * exp(-3.0 * r2);
          gl_FragColor = vec4(tint, min(light, 1.0) * brightness * edge);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    const stars = new THREE.Points(starsGeo, starsMat);
    scene.add(stars);

    const isLightTheme = () => document.documentElement.classList.contains("light");
    const applyThemeTuning = (light: boolean) => {
      // Dark is the current baseline; light mode needs more contrast and fewer "space" cues.
      renderer.toneMappingExposure = light ? 1.04 : 0.88;

      if (light) {
        ensureLightEnvironment();
      } else {
        scene.environment = null;
      }

      ambient.intensity = light ? 0.75 : 0.22;
      if (light) key.position.set(-4.5, 3.2, 2.2);
      else key.position.set(4, 2.2, 5);
      key.color.set(light ? 0xffe8cb : 0xfff5e8);
      key.intensity = light ? 2.6 : 1.05;
      if (light) rim.position.set(3.5, 0.8, -2);
      else rim.position.set(-3.5, -1.2, -4);
      rim.color.set(light ? 0xc1edff : 0xa8c8ff);
      rim.intensity = light ? 1.1 : 0.36;
      fill.intensity = light ? 0.09 : 0.14;

      atmosphereInnerMat.color.set(light ? 0xe9eef5 : 0x5a9fe8);
      atmosphereOuterMat.color.set(light ? 0xf4f6fb : 0x6ca8ff);
      atmosphereInnerMat.opacity = light ? 0.035 : 0.08;
      atmosphereOuterMat.opacity = light ? 0.02 : 0.045;

      cloudMat.uniforms.uOpacity.value = light ? 0.16 : 0.72;

      // Dark mode: black metallic product globe using direct lights without PMREM.
      if (!light) {
        material.color.set(0x0b0b10);
        material.metalness = 0.92;
        material.roughness = 0.28;
        material.clearcoat = 0.5;
        material.clearcoatRoughness = 0.24;
        material.envMapIntensity = 0.25;
        material.normalScale.setScalar(0.42);
        material.needsUpdate = true;
      }

      earth.material = light ? whiteMetal : material;
      clouds.visible = !light;
      atmosphereInner.visible = !light;
      atmosphereOuter.visible = !light;
      stars.visible = !light;
    };

    applyThemeTuning(isLightTheme());
    const themeObserver = new MutationObserver(() => {
      applyThemeTuning(isLightTheme());
      if (animationPaused && !disposed) {
        renderer.render(scene, camera);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };

    const onMove = (clientX: number, clientY: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Light mode should still “follow” the mouse like before; just slightly smoother.
      const sx = 1.15;
      const sy = 0.85;
      target.x = (clientX / w - 0.5) * sx;
      target.y = (clientY / h - 0.5) * sy;
    };

    const mouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const touchMove = (e: TouchEvent) => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener("mousemove", mouseMove, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: true });
    window.addEventListener("touchstart", touchMove, { passive: true });

    /** Below `md`: page scroll adds extra Y rotation (rad/s), with inertia decay. */
    const mqMobileGlobe = window.matchMedia("(max-width: 767px)");
    let scrollSpinVel = 0;
    let lastScrollY = window.scrollY;

    const syncScrollBaseline = () => {
      lastScrollY = window.scrollY;
      scrollSpinVel = 0;
    };

    const onScrollForGlobe = () => {
      if (reduceMotionRef.current || !mqMobileGlobe.matches) return;
      const y = window.scrollY;
      const dy = y - lastScrollY;
      lastScrollY = y;
      scrollSpinVel += dy * 0.00135;
    };

    const onMobileGlobeMq = () => {
      syncScrollBaseline();
    };

    window.addEventListener("scroll", onScrollForGlobe, { passive: true });
    mqMobileGlobe.addEventListener("change", onMobileGlobeMq);

    const onResize = () => {
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      resizeRenderer();
      starsMat.uniforms.pixelRatio.value = renderer.getPixelRatio();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let animationPaused = isSoftwareRenderer;
    let slowFrameCount = 0;
    let t0 = performance.now();
    let visible = false;

    const animate = (now: number) => {
      const delta = Math.min((now - t0) / 1000, 0.05);
      t0 = now;

      const damp = 0.065;
      pointer.x = lerp(pointer.x, target.x, damp);
      pointer.y = lerp(pointer.y, target.y, damp);

      const slow = reduceMotionRef.current ? 0 : 1;
      if (earth.material === whiteMetal) {
        rimGlow.value = 0.12 + (motionPreference.matches ? 0 : 0.035 * Math.sin(now * 0.001));
      }
      group.rotation.y += delta * 0.15 * slow;
      group.rotation.x = lerp(group.rotation.x, pointer.y * 0.38, 0.08);
      group.rotation.y += pointer.x * delta * 0.38 * slow;
      group.rotation.z = lerp(group.rotation.z, pointer.x * 0.12, 0.06);

      if (reduceMotionRef.current) {
        scrollSpinVel = 0;
      } else if (mqMobileGlobe.matches) {
        scrollSpinVel *= Math.exp(-3.2 * delta);
        group.rotation.y += scrollSpinVel * delta;
      } else {
        scrollSpinVel = 0;
      }

      /* Slightly faster cloud drift vs solid Earth */
      clouds.rotation.y += delta * 0.029 * slow;

      stars.rotation.y += delta * 0.018 * slow;

      const renderStart = performance.now();
      renderer.render(scene, camera);
      const renderMs = performance.now() - renderStart;

      if (renderMs > 35) {
        slowFrameCount += 1;
      } else {
        slowFrameCount = 0;
      }

      if (isSoftwareRenderer || slowFrameCount >= 2) {
        animationPaused = true;
        frameRef.current = 0;
        return;
      }

      if (visible && !document.hidden && !disposed) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        frameRef.current = 0;
      }
    };

    const syncAnimation = () => {
      if (visible && !document.hidden && !animationPaused) {
        if (!frameRef.current) {
          t0 = performance.now();
          frameRef.current = requestAnimationFrame(animate);
        }
      } else {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncAnimation();
    });
    visibilityObserver.observe(container);
    document.addEventListener("visibilitychange", syncAnimation);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", syncAnimation);
      window.removeEventListener("mousemove", mouseMove);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchstart", touchMove);
      window.removeEventListener("scroll", onScrollForGlobe);
      mqMobileGlobe.removeEventListener("change", onMobileGlobeMq);
      ro.disconnect();
      themeObserver.disconnect();
      geometry.dispose();
      whiteMetal.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmosphereInnerGeo.dispose();
      atmosphereInnerMat.dispose();
      atmosphereOuterGeo.dispose();
      atmosphereOuterMat.dispose();
      starsGeo.dispose();
      starsMat.dispose();
      for (const t of textureDisposables) t.dispose();
      material.dispose();
      renderer.dispose();
      envTex?.dispose();
      pmrem?.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative isolate h-full min-h-[min(90vw,30rem)] w-full md:min-h-[min(76vh,44rem)]"
      aria-hidden
    >
      <div
        className={`pointer-events-none absolute inset-0 z-3 bg-(--ui-bg) transition-opacity duration-850 ease-in-out motion-reduce:duration-150 motion-reduce:ease-out ${globeReady ? "opacity-0" : "opacity-100"}`}
        aria-hidden
      />
    </div>
  );
}
