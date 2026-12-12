// 浦江归帆 · 1911 — Pure Three.js Procedural 3D Scene (Ultra-lightweight 60fps)
window.createPujiang3D = function createPujiang3D(canvas, stageEl, infoEl, isTouch) {
  const T = window.THREE;
  const dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 1.75);

  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.background = new T.Color(0xead9be);
  scene.fog = new T.FogExp2(0xe6d2b5, 0.0052);

  const camera = new T.PerspectiveCamera(42, 1, 0.05, 650);

  // ---------- Lights ----------
  const hemi = new T.HemisphereLight(0xfff1d6, 0x4b5c6e, 1.05);
  scene.add(hemi);

  const sun = new T.DirectionalLight(0xffd79e, 2.55);
  sun.position.set(-68, 34, -46);
  sun.castShadow = true;
  const sm = isTouch ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 50, bottom: -45, near: 10, far: 190 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const fill = new T.DirectionalLight(0x8bb0cc, 0.55);
  fill.position.set(45, 22, 50);
  scene.add(fill);

  // ---------- Procedural CanvasTexture helpers ----------
  function makeTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    return tex;
  }

  // Wood plank texture (pier & desk)
  const woodTex = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7b4c28';
    ctx.fillRect(0, 0, w, h);
    const planks = 8;
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const shade = 0.86 + ((i * 37) % 10) * 0.028;
      ctx.fillStyle = `rgb(${Math.round(126 * shade)},${Math.round(78 * shade)},${Math.round(42 * shade)})`;
      ctx.fillRect(0, i * ph + 2, w, ph - 3);
      ctx.strokeStyle = 'rgba(42,22,10,0.35)';
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const y0 = i * ph + 8 + g * ((ph - 12) / 6);
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(w * 0.33, y0 + (g % 2 ? 3 : -3), w * 0.66, y0 + (g % 2 ? -2 : 2), w, y0);
        ctx.stroke();
      }
      ctx.fillStyle = '#2d180a';
      ctx.fillRect(0, i * ph, w, 2.5);
    }
  }, 4, 3);

  const deskWoodTex = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8b542a';
    ctx.fillRect(0, 0, w, h);
    const planks = 6;
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const shade = 0.9 + ((i * 29) % 7) * 0.03;
      ctx.fillStyle = `rgb(${Math.round(145 * shade)},${Math.round(88 * shade)},${Math.round(44 * shade)})`;
      ctx.fillRect(0, i * ph + 3, w, ph - 4);
      ctx.fillStyle = 'rgba(45,22,8,0.65)';
      ctx.fillRect(0, i * ph, w, 3.5);
      ctx.strokeStyle = 'rgba(65,30,10,0.22)';
      for (let k = 0; k < 8; k++) {
        ctx.beginPath();
        const y = i * ph + 6 + k * (ph / 8);
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + ((k % 3) - 1) * 4);
        ctx.stroke();
      }
    }
  });

  // Cargo crate texture (SHANGHAI / TEA / 上海)
  const crateTex = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b98849';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, i * (h / 6), w, h / 6 - 2);
      ctx.fillStyle = '#6f4820';
      ctx.fillRect(0, i * (h / 6), w, 2);
    }
    ctx.strokeStyle = '#8d612d';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.strokeStyle = '#5c3b18';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.fillStyle = '#2e2014';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('SHANGHAI', w / 2, 108);
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('N° 633  •  TEA', w / 2, 142);
    ctx.font = 'bold 34px "STKaiti", "KaiTi", serif';
    ctx.fillText('上海', w / 2, 198);
  });

  // Liner hull side texture (DEVANHA + glowing portholes)
  const hullTex = makeTex(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#182124';
    ctx.fillRect(0, 0, w, h);
    // Gold pinstripe
    ctx.fillStyle = '#d4af64';
    ctx.fillRect(0, 22, w, 6);
    // Lower dark red boot-topping
    ctx.fillStyle = '#7e2d18';
    ctx.fillRect(0, h - 54, w, 54);
    // Two rows of portholes
    for (let row = 0; row < 2; row++) {
      const y = row === 0 ? 74 : 138;
      for (let i = 0; i < 30; i++) {
        const x = 115 + i * 28.5;
        if (row === 1 && i < 4) continue;
        const lit = ((i * 7 + row * 13) % 5) !== 0;
        ctx.beginPath();
        ctx.arc(x, y, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#9c7c44';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? '#ffcf86' : '#243238';
        ctx.fill();
      }
    }
    ctx.fillStyle = '#e7c67e';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.letterSpacing = '4px';
    ctx.fillText('D E V A N H A', 135, 114);
  });

  // Cabin deck windows texture
  const cabinTex = makeTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d6d0c4';
    ctx.fillRect(0, 0, w, h);
    // Subtle plaster variation
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(120,105,88,0.08)' : 'rgba(255,250,240,0.08)';
      ctx.fillRect((i * 47) % w, (i * 23) % h, 26, 20);
    }
    const cols = 16;
    const cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const lit = (i * 5 + 1) % 3 !== 0;
      ctx.fillStyle = '#5b4734';
      ctx.fillRect(i * cw + 5, 22, cw - 10, h - 42);
      ctx.fillStyle = lit ? '#f6b86b' : '#2b3d44';
      ctx.fillRect(i * cw + 8, 25, cw - 16, h - 48);
    }
  }, 3, 1);

  // Bund building facade textures (brick & grey stone)
  function makeFacadeTex(brick) {
    return makeTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = brick ? '#9b492e' : '#858074';
      ctx.fillRect(0, 0, w, h);
      // Stone ledges
      const floors = 4;
      const fh = h / floors;
      for (let f = 0; f < floors; f++) {
        ctx.fillStyle = '#bfb49f';
        ctx.fillRect(0, f * fh, w, 12);
        const cols = 6;
        const cw = w / cols;
        for (let c = 0; c < cols; c++) {
          const x = c * cw + 16;
          const y = f * fh + 28;
          const ww = cw - 32;
          const wh = fh - 44;
          ctx.fillStyle = '#c8beaa';
          ctx.fillRect(x - 4, y - 4, ww + 8, wh + 8);
          const lit = ((f * 7 + c * 11 + (brick ? 2 : 0)) % 4) === 0;
          ctx.fillStyle = lit ? '#ffbe6d' : '#2a3c42';
          ctx.fillRect(x, y, ww, wh);
          ctx.strokeStyle = '#d3c9b5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + ww / 2, y); ctx.lineTo(x + ww / 2, y + wh);
          ctx.moveTo(x, y + wh * 0.45); ctx.lineTo(x + ww, y + wh * 0.45);
          ctx.stroke();
        }
      }
    });
  }
  const brickFacadeTex = makeFacadeTex(true);
  const stoneFacadeTex = makeFacadeTex(false);

  // Clock tower face texture
  const clockTex = makeTex(256, 256, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.46;
    ctx.fillStyle = '#25211e';
    ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e7dec9';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a241f';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 3 === 0 ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r * 0.78), cy + Math.sin(a) * (r * 0.78));
      ctx.lineTo(cx + Math.cos(a) * (r * 0.94), cy + Math.sin(a) * (r * 0.94));
      ctx.stroke();
    }
    // Hands ~ 10:10
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - r * 0.45, cy - r * 0.25); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.58, cy - r * 0.38); ctx.stroke();
    ctx.fillStyle = '#25211e';
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
  });

  // Junk sail ribbed texture
  const sailTex = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b48244';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const y = i * (h / 9);
      ctx.fillStyle = i % 2 ? 'rgba(90,52,18,0.14)' : 'rgba(255,220,160,0.08)';
      ctx.fillRect(0, y, w, h / 9);
      ctx.fillStyle = '#4e2f12';
      ctx.fillRect(0, y, w, 4);
    }
  });

  // Aged Xuan paper Letter texture (1024x1024 crisp calligraphy!)
  const letterTex = makeTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#dfd0b4';
    ctx.fillRect(0, 0, w, h);
    // Warm aged paper mottling
    for (let i = 0; i < 240; i++) {
      const rx = (i * 173) % w, ry = (i * 251) % h, rr = 30 + (i % 70);
      const grad = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
      grad.addColorStop(0, i % 2 ? 'rgba(138,104,64,0.12)' : 'rgba(255,248,232,0.12)');
      grad.addColorStop(1, 'rgba(138,104,64,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
    }
    // Vermilion vertical lines
    ctx.strokeStyle = 'rgba(155,48,32,0.68)';
    ctx.lineWidth = 3;
    const marginX = 95, marginY = 85;
    const cols = 10;
    const step = (w - marginX * 2) / cols;
    for (let i = 0; i <= cols; i++) {
      const x = marginX + i * step;
      ctx.beginPath(); ctx.moveTo(x, marginY); ctx.lineTo(x, h - marginY); ctx.stroke();
    }
    // Vertical classical text (Right-to-Left, Top-to-Bottom)
    const lines = ['每見家書一至', '亦不能置之度外', '常以此縈擾心神'];
    ctx.fillStyle = '#231b15';
    ctx.font = '50px "STKaiti", "KaiTi", "DFKai-SB", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, ci) => {
      const x = w - marginX - step * (ci + 0.5);
      [...line].forEach((ch, ri) => {
        ctx.fillText(ch, x, marginY + 78 + ri * 72);
      });
    });
  });

  // Envelope texture (鄧澤如先生 + 2 stamps)
  const envelopeTex = makeTex(512, 768, (ctx, w, h) => {
    ctx.fillStyle = '#ddd0b7';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const rx = (i * 97) % w, ry = (i * 163) % h, rr = 25 + (i % 55);
      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
      g.addColorStop(0, 'rgba(130,98,60,0.12)');
      g.addColorStop(1, 'rgba(130,98,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
    }
    // Blue "郵" stamp + Red stamp at top
    ctx.fillStyle = '#223846';
    ctx.fillRect(150, 44, 92, 92);
    ctx.strokeStyle = '#d5c7a9';
    ctx.lineWidth = 3;
    ctx.strokeRect(158, 52, 76, 76);
    ctx.fillStyle = '#e8dcc2';
    ctx.font = 'bold 46px "STKaiti", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('郵', 196, 92);

    ctx.fillStyle = '#b9361d';
    ctx.fillRect(256, 44, 92, 92);
    ctx.strokeStyle = '#e7b59a';
    ctx.strokeRect(264, 52, 76, 76);

    ctx.fillStyle = '#261d17';
    ctx.font = '46px "STKaiti", "KaiTi", "Songti SC", serif';
    ctx.fillText('鄧澤如先生', w / 2, h * 0.49);
  });

  // Pocket watch dial texture
  const watchTex = makeTex(256, 256, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.47;
    ctx.fillStyle = '#eae3d3';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a2621';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      ctx.lineWidth = major ? 4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r * (major ? 0.78 : 0.86)), cy + Math.sin(a) * (r * (major ? 0.78 : 0.86)));
      ctx.lineTo(cx + Math.cos(a) * (r * 0.95), cy + Math.sin(a) * (r * 0.95));
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - r * 0.44, cy - r * 0.14); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.25, cy - r * 0.54); ctx.stroke();
    ctx.fillStyle = '#1f1b18';
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
  });

  // Teacup blue-and-white porcelain texture
  const cupTex = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ecebe6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#274060';
    ctx.fillRect(0, 12, w, 7);
    ctx.fillRect(0, h - 18, w, 6);
    for (let i = 0; i < 16; i++) {
      const x = i * (w / 16) + 8;
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x - 6, h - 24);
      ctx.lineTo(x + 6, h - 24);
      ctx.closePath();
      ctx.fill();
    }
  });

  // ---------- Shared Materials ----------
  const matWood = new T.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
  const matDarkWood = new T.MeshStandardMaterial({ color: 0x3f2614, roughness: 0.82 });
  const matIron = new T.MeshStandardMaterial({ color: 0x1b2022, roughness: 0.45, metalness: 0.55 });
  const matBrass = new T.MeshStandardMaterial({ color: 0xc29245, roughness: 0.3, metalness: 0.75 });
  const matRoof = new T.MeshStandardMaterial({ color: 0x353c40, roughness: 0.72 });
  const matBrick = new T.MeshStandardMaterial({ color: 0x99482e, roughness: 0.85 });
  const matStone = new T.MeshStandardMaterial({ color: 0xaca290, roughness: 0.85 });
  const matWarmGlow = new T.MeshBasicMaterial({ color: 0xfff0c8 });
  const matLeather = new T.MeshStandardMaterial({ color: 0x6f3215, roughness: 0.58 });
  const matCrate = new T.MeshStandardMaterial({ map: crateTex, roughness: 0.8 });

  // ---------- 1. Sky Dome ----------
  const sky = new T.Mesh(
    new T.SphereGeometry(420, 24, 14),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vDir;
        void main(){
          vec3 v = normalize(vDir);
          vec3 sunDir = normalize(vec3(-0.72, 0.28, -0.56));
          float d = distance(v, sunDir);
          vec3 horizon = vec3(0.95, 0.86, 0.72);
          vec3 zenith  = vec3(0.35, 0.49, 0.58);
          vec3 col = mix(horizon, zenith, smoothstep(-0.02, 0.62, v.y));
          col += vec3(1.0, 0.68, 0.34) * exp(-d * 5.2) * 0.52;
          col += vec3(1.0, 0.94, 0.82) * (1.0 - smoothstep(0.022, 0.036, d)) * 0.95;
          gl_FragColor = vec4(col, 1.0);
        }`
    })
  );
  scene.add(sky);

  // ---------- 2. Animated Single-Pass Huangpu River Shader ----------
  const waterUniforms = { uTime: { value: 0 } };
  const water = new T.Mesh(
    new T.PlaneGeometry(760, 760),
    new T.ShaderMaterial({
      uniforms: waterUniforms,
      vertexShader: 'varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime; varying vec3 vPos;
        float hash(vec2 p){ vec3 t=fract(vec3(p.xyx)*0.1031); t+=dot(t,t.yzx+33.33); return fract((t.x+t.y)*t.z); }
        float noise(vec2 p){
          vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x), f.y);
        }
        void main(){
          vec3 viewDir = normalize(cameraPosition - vPos);
          vec2 p = vPos.xz * vec2(0.18, 0.42);
          float w1 = noise(p + vec2(uTime*0.18, uTime*0.08));
          float w2 = noise(p*2.6 - vec2(uTime*0.24, -uTime*0.14));
          float w3 = noise(p*6.2 + vec2(uTime*0.11, uTime*0.29));
          float wave = w1*0.52 + w2*0.32 + w3*0.16 - 0.5;
          vec3 N = normalize(vec3(wave*0.24, 1.0, (w2-0.5)*0.30));
          float fresnel = pow(1.0 - max(dot(viewDir, N), 0.0), 3.6);
          vec3 deepCol = vec3(0.06, 0.09, 0.095);
          vec3 skyRefl = mix(vec3(0.55, 0.47, 0.36), vec3(0.88, 0.75, 0.56), fresnel);
          vec3 col = mix(deepCol, skyRefl, 0.18 + 0.55 * fresnel) + wave * 0.045;
          // Sun golden shimmer
          vec3 sunDir = normalize(vec3(-0.72, 0.26, -0.56));
          float spec = pow(max(0.0, dot(reflect(-viewDir, N), sunDir)), 120.0);
          col += vec3(1.0, 0.72, 0.38) * spec * 1.45;
          // Warm red-gold glow reflection near ship & Bund
          float shipGlow = exp(-length(vPos.xz - vec2(0.0, -7.0)) * 0.045);
          col += vec3(0.22, 0.09, 0.03) * shipGlow * (0.6 + w2*0.8);
          float dist = length(cameraPosition - vPos);
          col = mix(col, vec3(0.90, 0.82, 0.71), smoothstep(75.0, 320.0, dist));
          gl_FragColor = vec4(col, 1.0);
        }`
    })
  );
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  // ---------- 3. Bund Embankment & 1893 Old Customs House Clock Tower ----------
  const bund = new T.Group();
  scene.add(bund);

  // Stone embankment wall
  const bank = new T.Mesh(new T.BoxGeometry(280, 2.4, 18), matStone);
  bank.position.set(0, 1.0, -41);
  bank.receiveShadow = true;
  bund.add(bank);

  // Embankment walkway & iron railing posts
  const railBar = new T.Mesh(new T.BoxGeometry(260, 0.1, 0.1), matIron);
  railBar.position.set(0, 2.85, -32.4);
  bund.add(railBar);

  function addStreetLamp(parent, x, y, z, scale = 1) {
    const g = new T.Group();
    const pole = new T.Mesh(new T.CylinderGeometry(0.06 * scale, 0.09 * scale, 3.3 * scale, 6), matIron);
    pole.position.y = 1.65 * scale;
    g.add(pole);
    const bar = new T.Mesh(new T.BoxGeometry(0.55 * scale, 0.06 * scale, 0.06 * scale), matIron);
    bar.position.y = 2.85 * scale;
    g.add(bar);
    const globe = new T.Mesh(new T.CylinderGeometry(0.24 * scale, 0.15 * scale, 0.45 * scale, 6), matWarmGlow);
    globe.position.y = 3.45 * scale;
    g.add(globe);
    const cap = new T.Mesh(new T.ConeGeometry(0.32 * scale, 0.28 * scale, 6), matIron);
    cap.position.y = 3.8 * scale;
    g.add(cap);
    g.position.set(x, y, z);
    parent.add(g);
  }

  for (let x = -110; x <= 110; x += 14) {
    addStreetLamp(bund, x, 2.15, -33.2, 0.92);
  }

  // 1893 Old Customs House (Red Brick Clock Tower at x = -46, z = -43)
  const customs = new T.Group();
  customs.position.set(-46, 2.2, -43);
  bund.add(customs);

  const brickFacadeMat = new T.MeshStandardMaterial({ map: brickFacadeTex, roughness: 0.82 });
  const stoneFacadeMat = new T.MeshStandardMaterial({ map: stoneFacadeTex, roughness: 0.85 });

  // Main wings
  const wing = new T.Mesh(new T.BoxGeometry(30, 11.2, 10), brickFacadeMat);
  wing.position.set(0, 5.6, 0);
  wing.castShadow = true; wing.receiveShadow = true;
  customs.add(wing);

  const wingRoofGeo = new T.ConeGeometry(1, 3.8, 4);
  wingRoofGeo.rotateY(Math.PI / 4);
  const wingRoof = new T.Mesh(wingRoofGeo, matRoof);
  wingRoof.scale.set(22.5, 1, 7.8);
  wingRoof.position.set(0, 13.0, 0);
  customs.add(wingRoof);

  // Left & Right side pavilions with pyramid roofs
  [-12.8, 12.8].forEach(px => {
    const pav = new T.Mesh(new T.BoxGeometry(6.8, 12.6, 11.2), brickFacadeMat);
    pav.position.set(px, 6.3, 0.5);
    pav.castShadow = true;
    customs.add(pav);
    const pr = new T.Mesh(new T.ConeGeometry(5.2, 3.6, 4), matRoof);
    pr.rotation.y = Math.PI / 4;
    pr.position.set(px, 14.3, 0.5);
    customs.add(pr);
  });

  // Central Tall Clock Tower
  const tower = new T.Mesh(new T.BoxGeometry(6.2, 18.8, 6.8), brickFacadeMat);
  tower.position.set(0, 9.4, 2.2);
  tower.castShadow = true;
  customs.add(tower);

  const towerCornice = new T.Mesh(new T.BoxGeometry(6.7, 0.6, 7.3), matStone);
  towerCornice.position.set(0, 18.7, 2.2);
  customs.add(towerCornice);

  const towerRoof = new T.Mesh(new T.ConeGeometry(4.8, 5.6, 4), matRoof);
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.position.set(0, 21.8, 2.2);
  customs.add(towerRoof);

  // 4 corner pinnacles + spire
  const spire = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 2.6, 5), matIron);
  spire.position.set(0, 25.4, 2.2);
  customs.add(spire);
  [[-3, -3.2], [3, -3.2], [-3, 3.2], [3, 3.2]].forEach(([cx, cz]) => {
    const pin = new T.Mesh(new T.ConeGeometry(0.35, 1.8, 4), matRoof);
    pin.position.set(cx, 19.7, 2.2 + cz);
    customs.add(pin);
  });

  // Clock faces (front, left, right)
  const clockMat = new T.MeshStandardMaterial({ map: clockTex, roughness: 0.45 });
  const cfFront = new T.Mesh(new T.CircleGeometry(1.95, 24), clockMat);
  cfFront.position.set(0, 16.0, 5.65);
  customs.add(cfFront);
  const cfRight = cfFront.clone();
  cfRight.rotation.y = Math.PI / 2;
  cfRight.position.set(3.15, 16.0, 2.2);
  customs.add(cfRight);
  const cfLeft = cfFront.clone();
  cfLeft.rotation.y = -Math.PI / 2;
  cfLeft.position.set(-3.15, 16.0, 2.2);
  customs.add(cfLeft);

  // Other Bund Buildings along the shore
  const bundSpecs = [
    [-92, 26, 11, 10, false],
    [-16, 22, 10.5, 10, false],
    [10, 26, 13.5, 11, true],
    [38, 24, 11.5, 10, false],
    [66, 28, 13.0, 11, true],
    [98, 26, 11.0, 10, false]
  ];
  bundSpecs.forEach(([bx, bw, bh, bd, isBrick]) => {
    const g = new T.Group();
    const b = new T.Mesh(new T.BoxGeometry(bw, bh, bd), isBrick ? brickFacadeMat : stoneFacadeMat);
    b.position.y = bh / 2;
    b.castShadow = true; b.receiveShadow = true;
    g.add(b);
    const rGeo = new T.ConeGeometry(1, 3.2, 4);
    rGeo.rotateY(Math.PI / 4);
    const r = new T.Mesh(rGeo, isBrick ? new T.MeshStandardMaterial({ color: 0x7b3e28, roughness: 0.8 }) : matRoof);
    r.scale.set(bw * 0.72, 1, bd * 0.72);
    r.position.y = bh + 1.55;
    g.add(r);
    g.position.set(bx, 2.2, -43.5);
    bund.add(g);
  });

  // Distant misty Pudong / background skyline silhouettes
  const bgMat = new T.MeshStandardMaterial({ color: 0xbcb09b, roughness: 0.95 });
  [[-110, 18, -72], [-65, 22, -74], [-22, 16, -70], [28, 20, -73], [78, 17, -71], [115, 12, -18], [130, 14, 10]].forEach(([x, h, z]) => {
    const blk = new T.Mesh(new T.BoxGeometry(24, h, 18), bgMat);
    blk.position.set(x, h / 2, z);
    scene.add(blk);
  });

  // ---------- 4. S.S. DEVANHA Ocean Liner ----------
  const liner = new T.Group();
  liner.position.set(0, 0, -7.5);
  scene.add(liner);

  // Streamlined Hull via ExtrudeGeometry
  const hullShape = new T.Shape();
  hullShape.moveTo(-27, 0);        // Sharp bow at -X
  hullShape.quadraticCurveTo(-18, 4.9, -4, 4.9);
  hullShape.lineTo(18, 4.7);
  hullShape.quadraticCurveTo(25.5, 4.2, 26.5, 0); // Rounded stern at +X
  hullShape.quadraticCurveTo(25.5, -4.2, 18, -4.7);
  hullShape.lineTo(-4, -4.9);
  hullShape.quadraticCurveTo(-18, -4.9, -27, 0);

  const hullGeo = new T.ExtrudeGeometry(hullShape, { depth: 6.2, bevelEnabled: false, curveSegments: 16 });
  hullGeo.rotateX(-Math.PI / 2);
  // Adjust side UV mapping for clean DEVANHA & portholes
  const posAttr = hullGeo.attributes.position;
  const uvAttr = hullGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), y = posAttr.getY(i);
    uvAttr.setXY(i, (x + 27) / 53.5, y / 6.2);
  }
  const hullMatSide = new T.MeshStandardMaterial({ map: hullTex, roughness: 0.55, metalness: 0.15 });
  const hullMatDeck = new T.MeshStandardMaterial({ color: 0x9b6d3f, roughness: 0.78 });
  const hullMesh = new T.Mesh(hullGeo, [hullMatDeck, hullMatSide]);
  hullMesh.position.y = -0.3;
  hullMesh.castShadow = true; hullMesh.receiveShadow = true;
  liner.add(hullMesh);

  // Three-tier White Superstructure
  const cabinMat = new T.MeshStandardMaterial({ map: cabinTex, roughness: 0.7 });
  const whiteMat = new T.MeshStandardMaterial({ color: 0xddd7cb, roughness: 0.72 });
  const tiers = [
    [32, 2.3, 7.8, 4, 7.0],
    [27, 2.2, 6.8, 4.5, 9.25],
    [21, 2.0, 5.8, 5, 11.35]
  ];
  tiers.forEach(([w, h, d, x, y]) => {
    const box = new T.Mesh(new T.BoxGeometry(w, h, d), cabinMat);
    box.position.set(x, y, 0);
    box.castShadow = true; box.receiveShadow = true;
    liner.add(box);
    const deck = new T.Mesh(new T.BoxGeometry(w + 1.1, 0.2, d + 1.1), whiteMat);
    deck.position.set(x, y + h / 2 + 0.08, 0);
    liner.add(deck);
  });

  // Wheelhouse / Bridge
  const bridge = new T.Mesh(new T.BoxGeometry(7.2, 1.85, 6.4), new T.MeshStandardMaterial({ color: 0xb77d3b, roughness: 0.6 }));
  bridge.position.set(-4.5, 13.3, 0);
  bridge.castShadow = true;
  liner.add(bridge);
  const bridgeWin = new T.Mesh(new T.BoxGeometry(7.3, 0.85, 6.5), new T.MeshStandardMaterial({ color: 0x20343a, roughness: 0.25, metalness: 0.4 }));
  bridgeWin.position.set(-4.5, 13.5, 0);
  liner.add(bridgeWin);
  const bridgeRoof = new T.Mesh(new T.BoxGeometry(7.8, 0.22, 6.9), whiteMat);
  bridgeRoof.position.set(-4.5, 14.3, 0);
  liner.add(bridgeRoof);

  // Tall Black Funnel
  const funnel = new T.Mesh(new T.CylinderGeometry(1.55, 1.75, 7.2, 16), matIron);
  funnel.position.set(6.5, 15.8, 0);
  funnel.rotation.z = -0.07;
  funnel.castShadow = true;
  liner.add(funnel);

  // Ventilator cowls (white stem + red mouth)
  const redCowlMat = new T.MeshStandardMaterial({ color: 0xb53422, roughness: 0.55 });
  [[2.5, 2.2], [2.5, -2.2], [10.5, 2.2], [10.5, -2.2], [13.2, 2.0], [13.2, -2.0]].forEach(([vx, vz]) => {
    const stem = new T.Mesh(new T.CylinderGeometry(0.24, 0.26, 1.5, 8), whiteMat);
    stem.position.set(vx, 13.1, vz);
    liner.add(stem);
    const mouth = new T.Mesh(new T.SphereGeometry(0.55, 10, 8, 0, Math.PI), redCowlMat);
    mouth.position.set(vx - 0.15, 13.9, vz);
    mouth.rotation.y = Math.PI / 2;
    liner.add(mouth);
  });

  // Lifeboats along both sides
  const boatGeo = new T.CapsuleGeometry(0.58, 2.6, 4, 8);
  boatGeo.rotateZ(Math.PI / 2);
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const lb = new T.Mesh(boatGeo, whiteMat);
      lb.scale.set(1, 0.72, 0.75);
      lb.position.set(2.5 + i * 4.2, 12.2, side * 3.45);
      liner.add(lb);
    }
  }

  // Forward & Aft Masts + Rigging
  const mastMat = new T.MeshStandardMaterial({ color: 0xb57c3a, roughness: 0.65 });
  function addMast(mx, height) {
    const m = new T.Mesh(new T.CylinderGeometry(0.14, 0.28, height, 8), mastMat);
    m.position.set(mx, 6.0 + height / 2, 0);
    m.rotation.z = -0.04;
    liner.add(m);
    const yard = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 7.5, 6), mastMat);
    yard.rotation.x = Math.PI / 2;
    yard.position.set(mx + 0.3, 6.0 + height * 0.72, 0);
    liner.add(yard);
  }
  addMast(-14.5, 22);
  addMast(19.5, 17);

  // Thin wire rigging (LineSegments = super lightweight!)
  const rigPts = [
    -14.2, 26.8, 0, -26.5, 6.1, 0,
    -14.2, 26.8, 0, -14.5, 6.1, 4.4,
    -14.2, 26.8, 0, -14.5, 6.1, -4.4,
    -14.2, 26.8, 0, 6.5, 18.8, 0,
    -14.2, 21.5, 0, -6.0, 14.2, 3.0,
    -14.2, 21.5, 0, -6.0, 14.2, -3.0,
    19.8, 22.0, 0, 6.5, 18.8, 0,
    19.8, 22.0, 0, 25.5, 6.1, 0,
    19.8, 22.0, 0, 19.5, 6.1, 4.1,
    19.8, 22.0, 0, 19.5, 6.1, -4.1
  ];
  const rigGeo = new T.BufferGeometry();
  rigGeo.setAttribute('position', new T.Float32BufferAttribute(rigPts, 3));
  liner.add(new T.LineSegments(rigGeo, new T.LineBasicMaterial({ color: 0x3b342b, transparent: true, opacity: 0.7 })));

  // Soft rising smoke puffs from funnel
  const smokePuffs = [];
  const smokeMat = new T.MeshBasicMaterial({ color: 0x45413b, transparent: true, opacity: 0.22, depthWrite: false });
  const smokeGeo = new T.SphereGeometry(1.1, 8, 6);
  for (let i = 0; i < 14; i++) {
    const p = new T.Mesh(smokeGeo, smokeMat.clone());
    scene.add(p);
    smokePuffs.push({ mesh: p, phase: i / 14 });
  }

  // ---------- 5. Steam Tender Launch (接驳汽艇) ----------
  const tender = new T.Group();
  tender.position.set(-5.8, 0, 4.6);
  scene.add(tender);

  const tShape = new T.Shape();
  tShape.moveTo(-6.2, 0);
  tShape.quadraticCurveTo(-3.5, 1.75, 0.5, 1.75);
  tShape.lineTo(4.8, 1.55);
  tShape.quadraticCurveTo(6.0, 1.0, 6.0, 0);
  tShape.quadraticCurveTo(6.0, -1.0, 4.8, -1.55);
  tShape.lineTo(0.5, -1.75);
  tShape.quadraticCurveTo(-3.5, -1.75, -6.2, 0);
  const tGeo = new T.ExtrudeGeometry(tShape, { depth: 1.55, bevelEnabled: false, curveSegments: 12 });
  tGeo.rotateX(-Math.PI / 2);
  const tHull = new T.Mesh(tGeo, [hullMatDeck, matIron]);
  tHull.position.y = -0.15;
  tHull.castShadow = true;
  tender.add(tHull);

  const tStripe = new T.Mesh(new T.BoxGeometry(10.5, 0.45, 3.45), new T.MeshStandardMaterial({ color: 0x7e2d18, roughness: 0.7 }));
  tStripe.position.set(0.2, 0.15, 0);
  tender.add(tStripe);

  const tCanopy = new T.Mesh(new T.BoxGeometry(7.2, 0.18, 3.2), whiteMat);
  tCanopy.position.set(0.6, 3.2, 0);
  tender.add(tCanopy);
  for (let px of [-2.7, -0.5, 1.8, 3.9]) {
    for (let pz of [-1.4, 1.4]) {
      const post = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.8, 6), mastMat);
      post.position.set(px, 2.3, pz);
      tender.add(post);
    }
  }
  const tFunnel = new T.Mesh(new T.CylinderGeometry(0.32, 0.36, 2.6, 10), matIron);
  tFunnel.position.set(0.4, 3.85, 0);
  tender.add(tFunnel);
  const tBand = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.28, 10), redCowlMat);
  tBand.position.set(0.4, 4.5, 0);
  tender.add(tBand);

  // ---------- 6. Traditional Chinese Sailing Junks (沙船) ----------
  const junks = [];
  const sailMat = new T.MeshStandardMaterial({ map: sailTex, side: T.DoubleSide, roughness: 0.85 });
  function addJunk(jx, jz, rotY, scale = 1) {
    const j = new T.Group();
    const body = new T.Mesh(new T.BoxGeometry(9.5, 1.5, 2.8), matDarkWood);
    body.position.y = 0.65;
    j.add(body);
    const cabin = new T.Mesh(new T.BoxGeometry(3.2, 1.5, 2.1), new T.MeshStandardMaterial({ color: 0x6f4320, roughness: 0.8 }));
    cabin.position.set(1.2, 2.0, 0);
    j.add(cabin);
    const m1 = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 8.8, 6), matDarkWood);
    m1.position.set(-1.2, 5.2, 0);
    j.add(m1);
    const s1 = new T.Mesh(new T.PlaneGeometry(3.8, 6.2), sailMat);
    s1.position.set(-0.2, 5.6, 0.2);
    s1.rotation.y = 0.25;
    j.add(s1);
    const m2 = new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 6.2, 6), matDarkWood);
    m2.position.set(2.5, 4.0, 0);
    j.add(m2);
    const s2 = new T.Mesh(new T.PlaneGeometry(2.6, 4.4), sailMat);
    s2.position.set(3.2, 4.3, 0.2);
    s2.rotation.y = 0.2;
    j.add(s2);
    j.position.set(jx, 0, jz);
    j.rotation.y = rotY;
    j.scale.setScalar(scale);
    scene.add(j);
    junks.push({ group: j, phase: jx * 0.2 });
  }
  addJunk(-53.5, -21.5, 0.42, 0.95); // Customs clock tower foreground left
  addJunk(34, -12, -0.3, 1.05);
  addJunk(42, -21, -0.55, 0.9);

  // ---------- 7. Customs Timber Pier (海关木码头) ----------
  const pier = new T.Group();
  scene.add(pier);

  const deck = new T.Mesh(new T.BoxGeometry(44, 0.55, 16), matWood);
  deck.position.set(2, 1.9, 18);
  deck.receiveShadow = true; deck.castShadow = true;
  pier.add(deck);

  // Timber pilings
  const pileGeo = new T.CylinderGeometry(0.28, 0.3, 3.2, 7);
  for (let px = -18; px <= 22; px += 5) {
    for (let pz of [10.6, 17.5, 25.2]) {
      const pile = new T.Mesh(pileGeo, matDarkWood);
      pile.position.set(px, 0.3, pz);
      pier.add(pile);
    }
  }

  // Pier street lamps
  for (let lx = -16; lx <= 20; lx += 7.2) {
    addStreetLamp(pier, lx, 2.15, 10.6, 1.0);
  }

  // Mooring bollards
  const bollardGeo = new T.CylinderGeometry(0.32, 0.38, 0.72, 8);
  for (let bx = -18; bx <= 20; bx += 6.2) {
    const b1 = new T.Mesh(bollardGeo, matIron);
    b1.position.set(bx, 2.5, 10.7);
    pier.add(b1);
  }

  // Wooden cargo crates & barrels
  const crateGeo = new T.BoxGeometry(1.35, 1.35, 1.35);
  const crateCoords = [
    [-13.5, 2.85, 12.2], [-13.5, 4.2, 12.2], [-12.0, 2.85, 12.4],
    [0.35, 2.85, 12.8], [0.35, 4.2, 12.8], [1.9, 2.85, 12.9], [1.9, 4.2, 12.9],
    [7.2, 2.85, 12.5], [8.7, 2.85, 12.6], [7.8, 4.2, 12.5],
    [12.5, 2.85, 17.5], [14.0, 2.85, 17.6]
  ];
  crateCoords.forEach(([x, y, z], i) => {
    const c = new T.Mesh(crateGeo, matCrate);
    c.position.set(x, y, z);
    c.rotation.y = (i % 3 - 1) * 0.08;
    c.castShadow = true; c.receiveShadow = true;
    pier.add(c);
  });

  // Barrels (LatheGeometry)
  const bPts = [new T.Vector2(0, 0), new T.Vector2(0.36, 0), new T.Vector2(0.45, 0.52), new T.Vector2(0.36, 1.04), new T.Vector2(0, 1.04)];
  const barrelGeo = new T.LatheGeometry(bPts, 12);
  const barrelMat = new T.MeshStandardMaterial({ color: 0x6f4723, roughness: 0.78 });
  const hoopGeo = new T.TorusGeometry(0.42, 0.025, 6, 14);
  hoopGeo.rotateX(Math.PI / 2);
  [[-11.2, 13.6], [0.5, 14.3], [1.55, 14.6], [6.2, 14.1], [11.3, 18.2]].forEach(([x, z]) => {
    const bg = new T.Group();
    const bm = new T.Mesh(barrelGeo, barrelMat);
    bm.castShadow = true; bm.receiveShadow = true;
    bg.add(bm);
    const h1 = new T.Mesh(hoopGeo, matIron); h1.position.y = 0.25; bg.add(h1);
    const h2 = new T.Mesh(hoopGeo, matIron); h2.position.y = 0.78; bg.add(h2);
    bg.position.set(x, 2.18, z);
    pier.add(bg);
  });

  // Timber cargo cranes on right side of pier
  for (let cx of [6.5, 13.5, 19.5]) {
    const post = new T.Mesh(new T.BoxGeometry(0.38, 6.2, 0.38), matDarkWood);
    post.position.set(cx, 5.2, 14.5);
    pier.add(post);
    const boom = new T.Mesh(new T.BoxGeometry(0.24, 5.2, 0.24), matDarkWood);
    boom.position.set(cx - 1.1, 6.4, 14.5);
    boom.rotation.z = 0.48;
    pier.add(boom);
  }

  // ---------- 8. Historical Narrative Desk & 7 Close-Up Props ----------
  const desk = new T.Group();
  desk.position.set(-2.0, 2.18, 14.2);
  scene.add(desk);

  // Desk tabletop & legs (top surface at local y = 0.76 -> world y = 2.94)
  const deskMat = new T.MeshStandardMaterial({ map: deskWoodTex, roughness: 0.65 });
  const topBoard = new T.Mesh(new T.BoxGeometry(1.56, 0.06, 0.88), deskMat);
  topBoard.position.y = 0.73;
  topBoard.castShadow = true; topBoard.receiveShadow = true;
  desk.add(topBoard);

  [[-0.68, -0.35], [0.68, -0.35], [-0.68, 0.35], [0.68, 0.35]].forEach(([lx, lz]) => {
    const leg = new T.Mesh(new T.BoxGeometry(0.07, 0.72, 0.07), matDarkWood);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    desk.add(leg);
  });

  // Spare suitcase underneath desk
  const underCase = new T.Mesh(new T.BoxGeometry(0.68, 0.28, 0.44), matLeather);
  underCase.position.set(0.15, 0.14, 0.0);
  underCase.rotation.y = 0.12;
  desk.add(underCase);

  const surfaceY = 0.76;

  // 8.1 Kerosene Lamp (left side) + Warm PointLight
  const lampGroup = new T.Group();
  lampGroup.position.set(-0.56, surfaceY, 0.02);
  desk.add(lampGroup);

  const lampBase = new T.Mesh(new T.CylinderGeometry(0.085, 0.105, 0.06, 16), matIron);
  lampBase.position.y = 0.03;
  lampGroup.add(lampBase);
  const lampTank = new T.Mesh(new T.CylinderGeometry(0.078, 0.088, 0.08, 16), matBrass);
  lampTank.position.y = 0.10;
  lampGroup.add(lampTank);
  const lampGlass = new T.Mesh(new T.CylinderGeometry(0.056, 0.074, 0.21, 16), matWarmGlow);
  lampGlass.position.y = 0.245;
  lampGroup.add(lampGlass);
  const lampHat = new T.Mesh(new T.ConeGeometry(0.095, 0.08, 16), matIron);
  lampHat.position.y = 0.38;
  lampGroup.add(lampHat);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const wire = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.24, 5), matIron);
    wire.position.set(Math.cos(a) * 0.072, 0.24, Math.sin(a) * 0.072);
    lampGroup.add(wire);
  }
  const lampLight = new T.PointLight(0xffa44c, 1.35, 3.2, 1.6);
  lampLight.position.set(-0.52, surfaceY + 0.34, 0.05);
  desk.add(lampLight);

  // 8.2 Blue-and-white Porcelain Teacup & Saucer (with half cup of tea)
  const teaGroup = new T.Group();
  teaGroup.position.set(-0.34, surfaceY, -0.11);
  desk.add(teaGroup);

  const saucer = new T.Mesh(new T.CylinderGeometry(0.088, 0.056, 0.014, 20), new T.MeshStandardMaterial({ color: 0xeae8e1, roughness: 0.25 }));
  saucer.position.y = 0.007;
  teaGroup.add(saucer);
  const cupPts = [new T.Vector2(0.032, 0.012), new T.Vector2(0.044, 0.032), new T.Vector2(0.052, 0.068), new T.Vector2(0.047, 0.068), new T.Vector2(0.039, 0.032), new T.Vector2(0.028, 0.018)];
  const cup = new T.Mesh(new T.LatheGeometry(cupPts, 18), new T.MeshStandardMaterial({ map: cupTex, roughness: 0.22 }));
  teaGroup.add(cup);
  const teaLiquid = new T.Mesh(new T.CircleGeometry(0.042, 16), new T.MeshStandardMaterial({ color: 0x351b0c, roughness: 0.12, metalness: 0.1 }));
  teaLiquid.rotation.x = -Math.PI / 2;
  teaLiquid.position.y = 0.048;
  teaGroup.add(teaLiquid);

  // 8.3 Ink Bottle
  const ink = new T.Group();
  ink.position.set(-0.08, surfaceY, -0.19);
  desk.add(ink);
  const inkBody = new T.Mesh(new T.CylinderGeometry(0.04, 0.044, 0.075, 8), new T.MeshStandardMaterial({ color: 0x162b30, roughness: 0.25, metalness: 0.2 }));
  inkBody.position.y = 0.038;
  ink.add(inkBody);
  const inkNeck = new T.Mesh(new T.CylinderGeometry(0.026, 0.032, 0.026, 8), matBrass);
  inkNeck.position.y = 0.088;
  ink.add(inkNeck);
  const inkCap = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.02, 10), matIron);
  inkCap.position.y = 0.11;
  ink.add(inkCap);

  // 8.4 Letter to Deng Zeru + Stacked Envelopes
  const letterMat = new T.MeshStandardMaterial({ map: letterTex, roughness: 0.88 });
  const paper = new T.Mesh(new T.BoxGeometry(0.33, 0.008, 0.37), letterMat);
  paper.position.set(-0.08, surfaceY + 0.005, 0.12);
  paper.rotation.y = 0.22;
  paper.receiveShadow = true;
  desk.add(paper);

  // Stacked envelopes on left of letter
  const envPlain = new T.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.88 });
  const env1 = new T.Mesh(new T.BoxGeometry(0.145, 0.005, 0.25), envPlain);
  env1.position.set(-0.26, surfaceY + 0.009, 0.13);
  env1.rotation.y = 0.10;
  desk.add(env1);
  const env2 = new T.Mesh(new T.BoxGeometry(0.145, 0.005, 0.25), envPlain);
  env2.position.set(-0.28, surfaceY + 0.013, 0.12);
  env2.rotation.y = 0.07;
  desk.add(env2);
  const envTop = new T.Mesh(new T.BoxGeometry(0.145, 0.005, 0.25), new T.MeshStandardMaterial({ map: envelopeTex, roughness: 0.86 }));
  envTop.position.set(-0.30, surfaceY + 0.017, 0.11);
  envTop.rotation.y = 0.05;
  desk.add(envTop);

  // 8.5 Fountain Pen
  const pen = new T.Group();
  pen.position.set(0.16, surfaceY + 0.012, 0.11);
  pen.rotation.y = 0.12;
  desk.add(pen);
  const penShaft = new T.Mesh(new T.CylinderGeometry(0.009, 0.01, 0.22, 10), matIron);
  penShaft.rotation.x = Math.PI / 2;
  pen.add(penShaft);
  const penNib = new T.Mesh(new T.ConeGeometry(0.009, 0.036, 10), matBrass);
  penNib.rotation.x = Math.PI / 2;
  penNib.position.z = 0.128;
  pen.add(penNib);

  // 8.6 Brass Pocket Watch & Curved Chain
  const watch = new T.Group();
  watch.position.set(0.31, surfaceY + 0.012, 0.20);
  desk.add(watch);
  const wCase = new T.Mesh(new T.CylinderGeometry(0.056, 0.056, 0.02, 22), matBrass);
  watch.add(wCase);
  const wDial = new T.Mesh(new T.CircleGeometry(0.049, 22), new T.MeshStandardMaterial({ map: watchTex, roughness: 0.35 }));
  wDial.rotation.x = -Math.PI / 2;
  wDial.position.y = 0.011;
  watch.add(wDial);
  const chainCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.0, 0.005, -0.058),
    new T.Vector3(0.03, 0.005, -0.10),
    new T.Vector3(0.11, 0.005, -0.085),
    new T.Vector3(0.17, 0.005, -0.12)
  ]);
  const chainMesh = new T.Mesh(new T.TubeGeometry(chainCurve, 20, 0.0045, 6, false), matBrass);
  watch.add(chainMesh);

  // 8.7 Vintage Leather Suitcase with Brass Corners & Straps
  const suitcase = new T.Group();
  suitcase.position.set(0.41, surfaceY, -0.16);
  suitcase.rotation.y = -0.16;
  desk.add(suitcase);

  const scBody = new T.Mesh(new T.BoxGeometry(0.56, 0.27, 0.36), matLeather);
  scBody.position.y = 0.135;
  scBody.castShadow = true; scBody.receiveShadow = true;
  suitcase.add(scBody);

  // 2 Leather straps + brass buckles
  [-0.17, 0.17].forEach(sx => {
    const strap = new T.Mesh(new T.BoxGeometry(0.045, 0.28, 0.372), new T.MeshStandardMaterial({ color: 0x9b5723, roughness: 0.6 }));
    strap.position.set(sx, 0.136, 0);
    suitcase.add(strap);
    const buckle = new T.Mesh(new T.BoxGeometry(0.056, 0.052, 0.02), matBrass);
    buckle.position.set(sx, 0.17, 0.188);
    suitcase.add(buckle);
  });
  // Brass corner protectors
  [[-0.27, 0.025, 0.17], [0.27, 0.025, 0.17], [-0.27, 0.245, 0.17], [0.27, 0.245, 0.17],
   [-0.27, 0.245, -0.17], [0.27, 0.245, -0.17]].forEach(([cx, cy, cz]) => {
    const cor = new T.Mesh(new T.BoxGeometry(0.06, 0.058, 0.06), matBrass);
    cor.position.set(cx, cy, cz);
    suitcase.add(cor);
  });
  // Front handle & brass nameplate
  const handle = new T.Mesh(new T.TorusGeometry(0.055, 0.011, 6, 12, Math.PI), matLeather);
  handle.position.set(0, 0.16, 0.19);
  handle.rotation.x = Math.PI / 2;
  suitcase.add(handle);
  const plate = new T.Mesh(new T.BoxGeometry(0.11, 0.042, 0.012), matBrass);
  plate.position.set(0, 0.095, 0.182);
  suitcase.add(plate);

  // ---------- 9. Soaring River Gulls ----------
  const birds = [];
  const birdMat = new T.MeshBasicMaterial({ color: 0x2b251f, side: T.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const bg = new T.Group();
    const lw = new T.Mesh(new T.PlaneGeometry(0.8, 0.22), birdMat);
    lw.position.x = -0.38;
    const rw = new T.Mesh(new T.PlaneGeometry(0.8, 0.22), birdMat);
    rw.position.x = 0.38;
    bg.add(lw, rw);
    scene.add(bg);
    birds.push({
      g: bg, lw, rw,
      cx: -20 + (i % 4) * 14,
      cz: -18 + Math.floor(i / 4) * 16,
      r: 12 + (i % 3) * 7,
      y: 15 + (i % 4) * 3.5,
      spd: 0.16 + (i % 3) * 0.04,
      ph: i * 1.1
    });
  }

  // ---------- 10. Seven Historical Camera Presets ----------
  const presets = [
    { pos: [-28.5, 10.2, 32.5], tgt: [-1.0, 7.2, -5.0],    fov: 43, near: 0.12 }, // 0 归航
    { pos: [-2.15, 3.65, 16.55],tgt: [-1.1, 4.1, 4.5],     fov: 46, near: 0.06 }, // 1 码头
    { pos: [-2.22, 3.74, 15.22],tgt: [-2.04, 2.95, 14.16], fov: 42, near: 0.02 }, // 2 行李
    { pos: [-24.0, 31.0, 33.5], tgt: [-1.0, 3.5, -9.0],    fov: 44, near: 0.20 }, // 3 鸟瞰
    { pos: [-47.5, 6.2, -1.0],  tgt: [-46.5, 12.2, -42.0], fov: 46, near: 0.12 }, // 4 钟楼
    { pos: [-34.5, 3.3, 5.2],   tgt: [-5.5, 6.8, -6.5],    fov: 44, near: 0.10 }, // 5 船首
    { pos: [-2.14, 3.30, 14.54],tgt: [-2.10, 2.94, 14.28], fov: 32, near: 0.01 }  // 6 信笺
  ];

  // ---------- Smooth Damped Camera & Continuous 60fps Loop ----------
  const curPos = new T.Vector3(), curTgt = new T.Vector3();
  const dstPos = new T.Vector3(), dstTgt = new T.Vector3();
  let curFov = 40, dstFov = 40, fly = null, running = false, rafId = 0, lastTs = 0, elapsed = 0;

  function resize() {
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = curFov;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function gotoPreset(i, instant = false) {
    const p = presets[i] || presets[0];
    camera.near = p.near;
    if (instant) {
      fly = null;
      curPos.set(...p.pos); dstPos.set(...p.pos);
      curTgt.set(...p.tgt); dstTgt.set(...p.tgt);
      curFov = dstFov = p.fov;
      camera.position.copy(curPos);
      camera.fov = curFov;
      camera.updateProjectionMatrix();
      camera.lookAt(curTgt);
    } else {
      fly = {
        t: 0, dur: 0.72,
        p0: curPos.clone(), t0: curTgt.clone(), f0: curFov,
        p1: new T.Vector3(...p.pos), t1: new T.Vector3(...p.tgt), f1: p.fov
      };
      dstPos.copy(fly.p1); dstTgt.copy(fly.t1); dstFov = p.fov;
    }
  }

  function animate(ts) {
    if (!running) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000));
    lastTs = ts;
    elapsed += dt;

    // Gentle living world animations
    waterUniforms.uTime.value = elapsed;
    liner.position.y = Math.sin(elapsed * 0.65) * 0.11;
    liner.rotation.z = Math.sin(elapsed * 0.45) * 0.004;
    tender.position.y = Math.sin(elapsed * 1.25 + 1.0) * 0.09;
    tender.rotation.x = Math.cos(elapsed * 1.1) * 0.012;
    junks.forEach(j => {
      j.group.position.y = Math.sin(elapsed * 0.9 + j.phase) * 0.08;
      j.group.rotation.z = Math.sin(elapsed * 0.75 + j.phase) * 0.015;
    });
    lampLight.intensity = 1.28 + Math.sin(elapsed * 4.2) * 0.07 + Math.sin(elapsed * 7.7) * 0.04;

    // Rising funnel smoke
    smokePuffs.forEach(p => {
      const a = (p.phase + elapsed * 0.085) % 1;
      p.mesh.position.set(6.5 + a * 10.5, 19.3 + a * 7.5, -7.5 + Math.sin(a * 5 + p.phase * 6) * 0.8);
      const sc = 0.8 + a * 2.5;
      p.mesh.scale.set(sc * 1.2, sc * 0.75, sc);
      p.mesh.material.opacity = Math.sin(a * Math.PI) * 0.20;
    });

    // Gliding birds
    birds.forEach(b => {
      const ang = elapsed * b.spd + b.ph;
      b.g.position.set(b.cx + Math.cos(ang) * b.r, b.y + Math.sin(ang * 2) * 0.6, b.cz + Math.sin(ang) * b.r * 0.7);
      b.g.rotation.y = -ang;
      const flap = Math.sin(elapsed * 5.2 + b.ph * 3) * 0.38;
      b.lw.rotation.z = flap;
      b.rw.rotation.z = -flap;
    });

    // Camera flight or smooth exponential damping
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.dur);
      const e = fly.t < 0.5 ? 4 * fly.t * fly.t * fly.t : 1 - Math.pow(-2 * fly.t + 2, 3) / 2;
      curPos.lerpVectors(fly.p0, fly.p1, e);
      curTgt.lerpVectors(fly.t0, fly.t1, e);
      curFov = fly.f0 + (fly.f1 - fly.f0) * e;
      if (fly.t >= 1) fly = null;
    } else {
      const k = 1 - Math.exp(-dt * 12);
      curPos.lerp(dstPos, k);
      curTgt.lerp(dstTgt, k);
      curFov += (dstFov - curFov) * k;
    }

    camera.position.copy(curPos);
    if (Math.abs(camera.fov - curFov) > 0.01) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(curTgt);
    renderer.render(scene, camera);
  }

  // ---------- Pointer + Wheel + Pinch Controls ----------
  const pts = new Map();
  let drag = null, pinchDist = 0;

  function zoomBy(factor) {
    fly = null;
    const offset = dstPos.clone().sub(dstTgt);
    offset.setLength(T.MathUtils.clamp(offset.length() * factor, 0.16, 130));
    dstPos.copy(dstTgt).add(offset);
    dstPos.y = Math.max(0.35, dstPos.y);
  }

  canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    fly = null;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.setPointerCapture(e.pointerId);
    if (pts.size === 1) drag = [e.clientX, e.clientY, e.button];
    else if (pts.size === 2) {
      drag = null;
      const [a, b] = [...pts.values()];
      pinchDist = Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  };
  const endPtr = e => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinchDist = 0;
    if (pts.size === 1) { const [x, y] = [...pts.values()][0]; drag = [x, y, 0]; }
    else drag = null;
  };
  canvas.onpointerup = canvas.onpointercancel = endPtr;
  canvas.onpointermove = e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinchDist > 0 && d > 0) zoomBy(pinchDist / d);
      pinchDist = d;
      return;
    }
    if (!drag) return;
    fly = null;
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
    drag[0] = e.clientX; drag[1] = e.clientY;
    const delta = dstPos.clone().sub(dstTgt);
    const v = new T.Spherical().setFromVector3(delta);
    if (drag[2] === 2 || e.shiftKey) {
      const shift = new T.Vector3(-dx, dy, 0)
        .multiplyScalar((v.radius / Math.max(1, stageEl.clientHeight)) * Math.tan(camera.fov * Math.PI / 360) * 2)
        .applyQuaternion(camera.quaternion);
      dstTgt.add(shift); dstPos.add(shift);
    } else {
      v.theta -= dx * 0.0052;
      const maxPhi = Math.acos(-Math.min(0.96, (dstTgt.y - 0.35) / Math.max(0.2, v.radius)));
      v.phi = T.MathUtils.clamp(v.phi - dy * 0.0046, 0.06, isNaN(maxPhi) ? 1.52 : maxPhi);
      dstPos.copy(dstTgt).add(delta.setFromSpherical(v));
    }
  };
  canvas.onwheel = e => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.001)); };

  return {
    start(idx) {
      resize();
      gotoPreset(idx, true);
      if (!running) {
        running = true;
        lastTs = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    },
    stop() {
      running = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    },
    select(idx, instant = false) {
      gotoPreset(idx, instant);
    },
    resize
  };
};
