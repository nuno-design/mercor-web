import { useEffect, useRef } from "react";
import {
  ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute,
  Group, Mesh, MeshPhysicalMaterial, OrthographicCamera, PMREMGenerator, Scene, WebGLRenderer,
} from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mercorPaths } from "./mercorPaths";

export default function RotatingLogo() {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const frame = host.closest(".footer-wordmark");
    let renderer;
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      // Leave the vector logo visible when WebGL is unavailable.
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.setClearColor(0, 0);
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    // Bake studio softboxes once, so the metal reflects light as it turns
    // without downloading an environment image or rendering extra scenes.
    const studio = new RoomEnvironment();
    const pmrem = new PMREMGenerator(renderer);
    const reflections = pmrem.fromScene(studio, 0.02);
    scene.environment = reflections.texture;
    studio.dispose();
    pmrem.dispose();
    const camera = new OrthographicCamera(-20, 20, 15, -15, 0.1, 150);
    camera.position.set(0, 0, 60);
    const logo = new Group();
    scene.add(logo);
    scene.add(new AmbientLight(0xffffff, 0.5));
    const key = new DirectionalLight(0xffffff, 2.4);
    key.position.set(-20, 30, 40);
    scene.add(key);
    const rim = new DirectionalLight(0xffffff, 1.8);
    rim.position.set(25, 10, -35);
    scene.add(rim);

    const face = new MeshPhysicalMaterial({
      vertexColors: true, metalness: 0.95, roughness: 0.17,
      clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.25,
    });
    const edge = new MeshPhysicalMaterial({
      metalness: 1, roughness: 0.14,
      clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.4,
    });
    const source = `<svg xmlns="http://www.w3.org/2000/svg">${mercorPaths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
    const geometries = new SVGLoader().parse(source).paths.map((path) => {
      const geometry = new ExtrudeGeometry(SVGLoader.createShapes(path), {
        depth: 1.8, bevelEnabled: true, bevelThickness: 0.13,
        bevelSize: 0.13, bevelSegments: 3, curveSegments: 16, steps: 1,
      });
      const mesh = new Mesh(geometry, [face, edge]);
      mesh.position.set(-32.5859 / 2, 23.3958 / 2, -0.9);
      mesh.scale.y = -1;
      logo.add(mesh);
      return geometry;
    });
    logo.rotation.y = -0.22;
    const draw = () => renderer.render(scene, camera);

    function updateTheme() {
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--primary-cta").trim();
      const base = new Color(accent);
      // Match the persona gradient's sRGB stops before lighting the solid.
      const rgb = base.clone().convertLinearToSRGB();
      const light = rgb.clone().lerp(new Color(1, 1, 1), 0.62).convertSRGBToLinear();
      const deep = rgb.clone().multiplyScalar(0.76).convertSRGBToLinear();
      edge.color.copy(deep);
      for (const geometry of geometries) {
        const positions = geometry.attributes.position;
        const colors = [];
        for (let i = 0; i < positions.count; i++) {
          const t = Math.max(0, Math.min(1, (positions.getX(i) / 32.5859 + positions.getY(i) / 23.3958) / 2));
          const color = t <= 0.52
            ? light.clone().lerp(base, t / 0.52)
            : base.clone().lerp(deep, (t - 0.52) / 0.48);
          colors.push(color.r, color.g, color.b);
        }
        geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
      }
      draw();
    }
    function resize() {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      const aspect = width / height;
      const halfHeight = Math.max(14, 18 / aspect);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      draw();
    }
    updateTheme();
    resize();
    frame.classList.add("has-3d-renderer");

    let animationFrame = 0;
    let lastTime = 0;
    let visible = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function tick(time) {
      if (lastTime) logo.rotation.y += Math.min((time - lastTime) / 1000, 0.1) * Math.PI * 2 / 24;
      lastTime = time;
      draw();
      animationFrame = requestAnimationFrame(tick);
    }
    function updatePlayback() {
      cancelAnimationFrame(animationFrame);
      lastTime = 0;
      if (visible && !document.hidden && !reducedMotion.matches) {
        animationFrame = requestAnimationFrame(tick);
      } else {
        draw();
      }
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    });
    intersection.observe(host);
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(host);
    const themeObserver = new MutationObserver(updateTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    reducedMotion.addEventListener("change", updatePlayback);
    document.addEventListener("visibilitychange", updatePlayback);

    return () => {
      cancelAnimationFrame(animationFrame);
      intersection.disconnect();
      sizeObserver.disconnect();
      themeObserver.disconnect();
      reducedMotion.removeEventListener("change", updatePlayback);
      document.removeEventListener("visibilitychange", updatePlayback);
      frame.classList.remove("has-3d-renderer");
      geometries.forEach((geometry) => geometry.dispose());
      face.dispose();
      edge.dispose();
      reflections.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="footer-logo-3d" aria-hidden="true" />;
}
