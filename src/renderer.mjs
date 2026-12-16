import * as T from '../vendor/three.module.min.js';
import { clamp, randomFrom } from './course.mjs';
import { makeRider } from './models.mjs';
import { rivals, teams } from './physics.mjs';
import { makeScenery } from './scenery.mjs';

export const presets = {
  low: { pixel: .85, shadows: 0, foliage: 14, range: 235, detail: 15, dust: 42 },
  medium: { pixel: 1, shadows: 0, foliage: 29, range: 330, detail: 10, dust: 74 },
  high: { pixel: 1.35, shadows: 1024, foliage: 42, range: 420, detail: 7, dust: 115 },
  ultra: { pixel: 1.7, shadows: 1536, foliage: 58, range: 525, detail: 5, dust: 175 }
};
export const cameras = ['chase', 'helmet', 'side', 'drone', 'cinematic', 'broadcast', 'finish'];
const target = new T.Vector3(), position = new T.Vector3();

function cloudField(seed) {
  const size = 96, gridSize = 16;
  const grid = new Float32Array(gridSize ** 2);
  const random = randomFrom(seed + 88);
  for (let i = 0; i < grid.length; i++) grid[i] = random();
  const at = (x, y) => grid[(y % gridSize) * gridSize + (x % gridSize)];
  const soften = value => value * value * (3 - 2 * value);
  function value(u, v) {
    const x = Math.floor(u), y = Math.floor(v);
    const a = soften(u - x), b = soften(v - y);
    const top = at(x, y) * (1 - a) + at(x + 1, y) * a;
    const bottom = at(x, y + 1) * (1 - a) + at(x + 1, y + 1) * a;
    return top * (1 - b) + bottom * b;
  }
  const pixels = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size * gridSize, v = y / size * gridSize;
      pixels[y * size + x] = Math.round(255 * (.68 * value(u, v) + .23 * value(u * 2, v * 2) + .09 * value(u * 4, v * 4)));
    }
  }
  const texture = new T.DataTexture(pixels, size, size, T.RedFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function skyGeometry(course) {
  const sky = new T.Mesh(new T.SphereGeometry(630, 28, 15), new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new T.Color(course.sky) },
      clouds: { value: cloudField(course.seed) },
      horizon: { value: new T.Color(course.landscape?.horizon ?? (course.zone === 'drylands' ? '#f9d5a5' : '#d9ece4')) }
    },
    vertexShader: 'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `
      varying vec3 p;
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform sampler2D clouds;
      void main(){
        vec3 v = normalize(p);
        float h = max(0.0,v.y);
        float sun = max(0.0,dot(v, normalize(vec3(-.53,.23,-.80))));
        float haze = pow(sun,12.0)*0.23 + pow(sun,160.0)*.83;
        vec2 uv = v.xz * .16 / (h + .26) + vec2(.41,.68);
        float field = texture2D(clouds, uv).r;
        float cloud = smoothstep(.47,.66,field)*smoothstep(.01,.18,h);
        vec3 c=mix(horizon,zenith,smoothstep(0.0,.47,h));
        c = mix(c, mix(vec3(.74,.79,.80),vec3(1.0,.97,.91),smoothstep(.60,.77,field)),cloud*.89);
        gl_FragColor=vec4(c+vec3(haze,haze*.82,haze*.54),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

function createParticles(scene, count, course) {
  const random = randomFrom(course.seed + 373);
  const positions = new Float32Array(count * 3);
  const geometry = new T.BufferGeometry();
  const attribute = new T.BufferAttribute(positions, 3);
  attribute.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', attribute);
  const particles = new T.Points(geometry, new T.PointsMaterial({
    color: '#d5a77b', size: .18, transparent: true, opacity: .37, depthWrite: false
  }));
  particles.frustumCulled = false;
  scene.add(particles);
  const seeds = Array.from({ length: count }, () => [random(), random(), random()]);
  return {
    render(athletes, time, rain, speed, camera) {
      const visible = rain || speed > 3 && course.surface !== 'asphalt';
      particles.visible = visible;
      if (!visible) return;
      particles.material.color.set(rain ? '#b4daec' : '#d5a584');
      particles.material.size = rain ? .057 : .21;
      for (let i = 0; i < count; i++) {
        const [x, y, z] = seeds[i], age = (y + time * .9) % 1;
        const a = athletes[i % athletes.length];
        if (rain) {
          positions.set([camera.position.x + (x - .5) * 29, camera.position.y + 6 - age * 12, camera.position.z - z * 40], i * 3);
        } else {
          positions.set([
            course.path(a.distance) + a.lateral + (x - .5) * (1 + age * 3),
            course.roadY(a.distance) + .15 + z * age * .91,
            -a.distance + .6 + age * (1 + a.speed * .61)
          ], i * 3);
        }
      }
      attribute.needsUpdate = true;
    }
  };
}

function frameCamera(camera, mode, course, a, t, snap) {
  const d = a.distance;
  const x = course.path(d) + a.lateral;
  const y = course.roadY(d);
  const z = -d;
  const forward = course.path(d + 15), forwardY = course.roadY(d + 15);
  const moving = Math.sin(t * .85);
  const adjust = {
    chase: [x + 2.2, y + 2.72, z + 6.5, forward, forwardY + 1.55, z - 13],
    helmet: [x, y + 1.56, z - .34, forward, forwardY + 1.65, z - 16],
    side: [x + 8.3, y + 2.8, z + 1.8, x, y + 1.25, z - 3],
    drone: [x + 15 + moving * 7, y + 15.5, z + 16, forward + 4, forwardY + 1, z - 31],
    cinematic: [x + moving * 5.3, y + 1.04, z - 9.8, x, y + 1.30, z + 2],
    broadcast: [x - 15.7, y + 7.7, z - 13, x + 1, y + 1.25, z - 3],
    finish: [course.path(course.length) - 8, course.roadY(course.length) + 3.4, -course.length - 4.0, x, y + 1.35, z]
  };
  const [px, py, pz, tx, ty, tz] = adjust[mode];
  position.set(px, py, pz);
  target.set(tx, ty, tz);
  camera.position.lerp(position, snap ? 1 : .23);
  camera.lookAt(target);
}

export function createRenderer(canvas, course, config) {
  // Creating the context explicitly also avoids renderer warnings on browsers without WebGL 2.
  const preset = presets[config.quality];
  const context = canvas.getContext('webgl2', {
    alpha: false, antialias: config.quality !== 'low', powerPreference: config.quality === 'low' ? 'low-power' : 'high-performance'
  });
  if (!context) throw new Error('WebGL 2');
  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, preset.pixel));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = course.landscape ? 1.05 : 1.17;
  renderer.shadowMap.enabled = preset.shadows > 0;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const sky = skyGeometry(course);
  scene.add(sky);
  scene.fog = new T.FogExp2(course.sky, .0033);
  const camera = new T.PerspectiveCamera(59, 1, .07, 700);
  const hemi = new T.HemisphereLight('#d3e9ff', '#85634e', course.landscape ? 1.63 : 2.0);
  const sunColor = course.landscape?.sun ?? (course.zone === 'drylands' ? '#ffc188' : '#fff1cd');
  const key = new T.DirectionalLight(sunColor, 2.7);
  scene.add(hemi, key, key.target);
  if (preset.shadows) {
    key.castShadow = true;
    key.shadow.mapSize.setScalar(preset.shadows);
    key.shadow.camera.left = -28;
    key.shadow.camera.right = 28;
    key.shadow.camera.top = 36;
    key.shadow.camera.bottom = -26;
    key.shadow.camera.near = .8;
    key.shadow.camera.far = 160;
    key.shadow.bias = -.00025;
    key.shadow.normalBias = .027;
  }
  const landscape = makeScenery(scene, course, preset, config.language);
  const cyclists = [makeRider(config.bike, teams[config.team].color, 0, config.quality !== 'low'), ...rivals.map((r, i) =>
    makeRider('mtb', r.color, i + 1, config.quality === 'ultra'))];
  cyclists.forEach(r => scene.add(r.object));
  const shadowTexture = (() => {
    const width = 32;
    const pixels = new Uint8Array(width * width * 4);
    for (let i = 0; i < width * width; i++) {
      const x = (i % width + .5) / width * 2 - 1, y = (Math.floor(i / width) + .5) / width * 2 - 1;
      pixels[i * 4 + 3] = clamp((1 - x ** 2 - y ** 2) * 100, 0, 100);
    }
    const texture = new T.DataTexture(pixels, width, width);
    texture.magFilter = T.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  })();
  const contact = new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const shadowPlane = new T.PlaneGeometry(1.2, 2.5);
  const groundShadows = cyclists.map(() => {
    const shadow = new T.Mesh(shadowPlane, contact);
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);
    return shadow;
  });
  const dust = createParticles(scene, preset.dust, course);
  let previousMode = '';
  let rendered = false;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    if (rendered) renderer.render(scene, camera);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return {
    draw(athletes, time, dt, mode, rain) {
      const a = athletes[0];
      cyclists.forEach((bike, i) => {
        const v = athletes[i], d = v.distance;
        const near = i === 0 || Math.abs(d - a.distance) < (config.quality === 'low' ? 41 : 90);
        if (near) {
          const pitch = course.grade(d);
          const heading = Math.atan2(course.path(d + 4) - course.path(d - 4) + (v.sideSpeed ?? 0) * .30, 8);
          const urgency = Math.min(1, v.speed / 6);
          const lean = clamp((course.curvature(d) * v.speed ** 2 * .11 + (v.sideSpeed ?? 0) * .045) * urgency, -.28, .28);
          bike.object.position.set(course.path(d) + v.lateral, course.roadY(d) + .034, -d);
          bike.object.rotation.y = -heading;
          bike.update(v, pitch, rain ? 1.25 : course.surface === 'asphalt' ? .16 : .8, i === 0 && mode === 'helmet', lean);
        } else {
          bike.object.visible = false;
        }
        const shadow = groundShadows[i];
        shadow.visible = near;
        shadow.position.set(bike.object.position.x, course.roadY(d) + .042, -d);
        shadow.rotation.x = -Math.PI / 2 + course.grade(d);
        shadow.rotation.z = bike.object.rotation.y;
      });
      frameCamera(camera, mode, course, a, time, previousMode !== mode || dt === 0);
      previousMode = mode;
      sky.position.copy(camera.position);
      const focus = -camera.position.z;
      for (const section of landscape.sections) section.visible = Math.abs(section.userData.distance - focus) < preset.range;
      for (const turbine of landscape.turbines) turbine.rotation.z = time * .8;
      key.position.set(a.lateral + course.path(a.distance) - 32, course.roadY(a.distance) + 34, -a.distance - 39);
      key.target.position.set(course.path(a.distance), course.roadY(a.distance), -a.distance);
      key.intensity = rain ? 1.17 : 2.7;
      scene.fog.density = rain ? .0048 : .0033;
      if (landscape.water) landscape.water.offset.set(time * .021, -time * .009);
      landscape.road.roughness = rain ? .48 : .95;
      dust.render(athletes, time, rain, a.speed, camera);
      renderer.render(scene, camera);
      rendered = true;
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, width: canvas.width, height: canvas.height };
    },
    dispose() {
      observer.disconnect();
      const resources = new Set();
      scene.traverse(obj => {
        if (obj.geometry) resources.add(obj.geometry);
        if (obj.skeleton) resources.add(obj.skeleton);
        if (obj.material) {
          if (obj.material.map) resources.add(obj.material.map);
          resources.add(obj.material);
        }
      });
      resources.add(sky.material.uniforms.clouds.value);
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
