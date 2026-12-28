// Draws the tunnels: one full-screen shader that walks each ray through the maze,
// gathering drifting smoke as it goes, so the walls are thick places in the mist rather than surfaces.
const Render = (() => {
  const FRAG = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uRes, uPos, uFwd, uShift, uHer;
uniform vec3 uTint;
uniform float uT, uTan, uPitch, uEye, uFade, uJit, uRise, uGone, uDash, uTwitch, uHerOn, uScare, uZoom, uJaw, uShake, uScareAsp, uDark;
// Spirit cut-out aspect, and the catch jump-scare (flash / glitch / cold face).
uniform float uHerAsp, uSpiritScare, uFlash;
uniform sampler2D uMap, uN, uHerT, uFace;
const float H = 1.22;
float trail(vec2 p){ return texture(uMap, p/vec2(textureSize(uMap,0))).g; }
float ridge(float a,float k){ return pow(1.-abs(2.*a-1.),k); }
// wispy filaments: warped noise turned into thin bright strands
// smoke in space: x = body, y = bright filaments. They run up the walls and across the floor.
vec2 smoke(vec3 p, float lod){
  vec2 u = vec2(p.x+p.y+p.z*.12, p.z*.55+(p.x-p.y)*.16-uRise*.22); // rising as the world lets go
  vec2 w = textureLod(uN,u*.13+vec2(uT*.007,-uT*.012),lod).rg-.5;
  vec4 a = textureLod(uN,u*vec2(.42,.17)+w*(.55+uFade*.9)+vec2(0,-uT*.014),lod);
  vec4 b = textureLod(uN,u*vec2(1.3,.32)+w*(1.1+uFade*1.1)+(a.ga-.5)*.3-vec2(0,uT*.022),lod);
  float body = smoothstep(.22,.8,a.r);
  return vec2(body, body*(ridge(a.b,3.)*.45+ridge(b.a,4.)*.75+ridge(b.g,5.)*.45));
}
void main(){
  vec2 scr = gl_FragCoord.xy/uRes;
  // losing the spirit world: everything sways as if under water, then comes apart
  vec2 sway = textureLod(uN,scr*.10+vec2(uT*.018,-uT*.025),0.).rg-.5;
  scr += sway*.16*uFade*uJit*(1.-uScare);
  vec2 q = (scr*2.-1.)*vec2(uRes.x/uRes.y,1.);
  vec3 tint = mix(uTint, vec3(.62,.66,.70), uFade*.8);
  vec3 col = vec3(0);

  if(uScare<1.){
    vec2 s = (q+uShift)*uTan;
    vec2 right = vec2(-uFwd.y,uFwd.x);
    vec2 wob = textureLod(uN,q*.14+vec2(uT*.02,-uT*.015),0.).rg-.5;
    vec2 rd = uFwd+right*(s.x+wob.x*.05); float rz = s.y+uPitch+wob.y*.05;
    vec2 ms = vec2(textureSize(uMap,0));

    // It, worked out first and slotted into the smoke at its own depth. Only a shape:
    // the outline of a head and shoulders, blurred out and filled with moving smoke.
    vec4 her = vec4(0); vec3 glow = vec3(0);
    float tg = dot(uHer-uPos,uFwd);
    if(uHerOn>0. && tg>.12){
      float lat = s.x*tg-dot(uHer-uPos,right), z=uEye+(s.y+uPitch)*tg;
      // Spirit cut-out sits in the same billboard slot as his figure, fitted by aspect.
      float figH=.62, figW=figH*max(.42,uHerAsp);
      vec2 u = vec2(lat/figW+.5, 1.-(z-.40-sin(uT*1.3)*.015)/figH);
      vec2 n1 = textureLod(uN,vec2(lat*.55,z*.35-uT*.055),0.).rg-.5, n2 = textureLod(uN,vec2(lat*1.7,z*.8-uT*.10),0.).ba-.5;
      float low = smoothstep(.35,1.1,u.y);
      float an = uTwitch*smoothstep(.66,.42,u.y); vec2 pv=vec2(.55,.60); u = pv+mat2(cos(an),-sin(an),sin(an),cos(an))*(u-pv);
      u += n1*(.16+.30*low+.5*uDash)+n2*(.07+.14*low+.12*uDash);
      float a = 0.; vec3 pig = vec3(0);
      for(int i=0;i<5;i++){ vec2 v=u+vec2(float(i-2)*(.028+.11*uDash),0); if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.){ vec4 sm=textureLod(uHerT,v,1.); a+=sm.a*.2; pig+=sm.rgb*sm.a*.2; } }
      pig /= max(a,.001);
      // Ethereal: translucent flicker, cold tint, pale halo. Smoke trail is unchanged below.
      float flick = mix(.55,.75,.5+.5*sin(uT*8.4+lat*3.));
      vec3 cold = mix(pig, pig*vec3(.70,.84,.92)+vec3(.04,.06,.07), .38);
      float k = smoothstep(.06,.48,a)*flick;
      glow = vec3(.78,.88,.86)*k*(.22+a*.35)*exp(-tg*.07)*(1.-.3*uDash);
      her = vec4(cold, k*.92*(1.-.5*uDash));
      float part = textureLod(uN,vec2(lat,z)*.5,0.).r, hold = 1.-smoothstep(part-.1,part+.35,uFade*.95);
      glow *= uHerOn*mix(.25,1.,hold); her.a *= uHerOn*hold;
    } else tg=99.;

    // Step cell by cell. Open cells are clear; each wall is three hanging veils of smoke with
    // gaps between the strands, so the tunnels beyond show through it.
    float T = 1., thin = 1.-.25*uFade; bool put=false;
    vec2 inv = 1./(abs(rd)+1e-5); ivec2 c = ivec2(floor(uPos)), st = ivec2(sign(rd)), sz = textureSize(uMap,0);
    vec2 side = (vec2(st)*(vec2(c)-uPos)+vec2(st)*.5+.5)*inv;
    float tf = rz<0. ? -uEye/rz : (H-uEye)/max(rz,1e-4), t0=0.; int veils=0;
    bool was=false; float near=1.; // 1 for the wall in front of you, less for anything glimpsed through it
    #define HER if(!put && tg<9e1){ put=true; float v=T*T*T; col=mix(col,her.rgb,her.a*v); col+=v*glow; T*=1.-her.a*v; }
    for(int i=0;i<40;i++){
      float t1 = min(min(side.x,side.y),tf);
      bool solid = c.x<0||c.y<0||c.x>=sz.x||c.y>=sz.y||texelFetch(uMap,c,0).r>.5;
      if(was && !solid && near>.9){ near=.55; T*=.62; }
      was=solid;
      if(solid && veils<12){
        for(int k=0;k<3;k++){
          float t = t0+(k==0?.03:k==1?.17:.40); if(t>t1) break;
          if(t>tg) HER
          vec3 p = vec3(uPos+rd*t,uEye+rz*t);
          float w = textureLod(uMap,p.xy/ms,0.).r;
          vec2 m = smoke(p+vec3(0,0,float(k)*.37),log2(1.+t*.45));
          float dn = (near>.9?smoothstep(.28,.52,w+(m.x-.5)*.20):smoothstep(.34,.62,w+(m.x-.5)*.42))*smoothstep(-.02,near>.9?.15:.30,min(p.z,H-p.z)+(m.x-.5)*(near>.9?.12:.22))*smoothstep(.05,.9,t+.15);
          // walls evaporate in patches, each hole rimmed with light
          float hole = textureLod(uN,vec2(p.x+p.y,p.z*.8-uRise*.12)*.19+vec2(float(k)*.13),0.).g;
          float gone = smoothstep(hole-.10,hole+.16,uFade*.80), rimlit = gone*(1.-gone)*4.*uFade;
          dn *= 1.-.86*gone;
          float lip = 1.-smoothstep(.45,.72,w); // free edges, where a tunnel mouth opens, catch the light
          vec2 dh=p.xy-uHer; float hl=uHerOn*exp(-dot(dh,dh)*1.3)*(1.-uFade);
          col += T*tint*dn*near*(rimlit*.30+m.y*(.88+lip*1.1)+(near>.9?.050+m.x*.06+lip*.07:m.x*.035))*(1.+hl*1.5)*exp(-t*.19)*thin*(k==0?1.:.7);
          T *= 1.-dn*((near>.9?.20:.10)+.24*m.x+.55*min(m.y,1.))*thin;
          veils++;
        }
      }
      if(t1>tg) HER
      if(tf<=t1){
        for(int k=0;k<3;k++){ // floor and ceiling: the same veils, lying flat
          float t=tf*(1.+float(k)*.13); vec3 p=vec3(uPos+rd*t,uEye+rz*t);
          vec2 m=smoke(vec3(p.xy*1.15,p.z*.6+(p.x-p.y)*.9+float(k)*.6),log2(1.+t*.45));
          vec2 dh=p.xy-uHer; float hl=uHerOn*exp(-dot(dh,dh)*1.3)*(1.-uFade);
          col += T*tint*(m.y*.62+m.x*.025)*(1.+hl*1.5)*exp(-t*.21)*thin*(k==0?1.:.6);
          T *= 1.-(.12+.5*min(m.y,1.))*thin;
        }
        break;
      }
      t0=t1; if(T<.03||t0>16.) break;
      if(side.x<side.y){ side.x+=inv.x; c.x+=st.x; } else { side.y+=inv.y; c.y+=st.y; }
    }
    // loose wisps in the air, and her trail
    float mx=min(tf,7.), air=0., tr=0., jit=fract(sin(dot(gl_FragCoord.xy+fract(uT)*37.,vec2(12.9898,78.233)))*43758.5453);
    for(int i=0;i<12;i++){
      float t=mx*(float(i)+.38+.24*jit)/12.; vec3 p=vec3(uPos+rd*t,uEye+rz*t);
      float n=textureLod(uN,p.xy*.22+vec2(p.z*.4+uT*.012,-p.z*.3+uT*.008),0.).g, open=1.-smoothstep(.3,.6,textureLod(uMap,p.xy/ms,0.).r);
      air+=ridge(n,8.)*smoothstep(0.,1.2,t)*exp(-t*.3);
      tr+=trail(p.xy)*open*exp(-(p.z-.5)*(p.z-.5)*5.76)*(.3+ridge(n,3.))*exp(-t*.15);
    }
    col += (tint*air*.033*thin + vec3(.95,.66,.20)*tr*.10*(1.-.5*uFade))*mx/3.;
    col = col/(1.+col*.35);
    col*=1.-uDark;
  }
  if(uScare>0. && uSpiritScare>0.){
    // Catch scare: the spirit's own face, cropped tight, slammed full-screen.
    // Face textures upload top-row first, so flip Y the same way his original scare does.
    float asp=uRes.x/uRes.y;
    vec2 jit = (vec2(texture(uN,vec2(uT*9.7,.2)).r,texture(uN,vec2(.6,uT*11.3)).g)-.5)*(.045+uShake);
    float band = floor(scr.y*36.+uT*48.);
    float glitch = step(.78, fract(sin(band*12.9898+uT*3.1)*43758.5453));
    vec2 u = vec2(scr.x, 1.-scr.y) + jit + vec2(glitch*.055*(fract(uT*19.)-.5), glitch*.012);
    // Cover-fit the cropped face so the face, not the body, fills the screen.
    vec2 sc = asp>uScareAsp ? vec2(1., uScareAsp/asp) : vec2(asp/uScareAsp, 1.);
    u = vec2(.5)+(u-.5)*sc;
    vec3 f = texture(uFace, clamp(u,0.,1.)).rgb;
    // Darkened ghostly eyes and a cold tint.
    float eyeL = exp(-dot((u-vec2(.38,.40))*vec2(uScareAsp,1.15), (u-vec2(.38,.40))*vec2(uScareAsp,1.15))*90.);
    float eyeR = exp(-dot((u-vec2(.62,.40))*vec2(uScareAsp,1.15), (u-vec2(.62,.40))*vec2(uScareAsp,1.15))*90.);
    f *= 1. - .78*max(eyeL, eyeR);
    f *= vec3(.70,.84,.94);
    f += vec3(1.15,1.18,1.22)*uFlash;
    col = f;
  } else if(uScare>0.){
    // the scare: her face, lunging, the mouth dragged open
    float asp=uRes.x/uRes.y; vec2 p=scr-.5, fc=vec2(.50,.40);
    vec2 sc = asp>uScareAsp?vec2(1.,uScareAsp/asp):vec2(asp/uScareAsp,1.);
    vec2 jit = (vec2(texture(uN,vec2(uT*3.7,.2)).r,texture(uN,vec2(.6,uT*4.1)).g)-.5)*uShake;
    vec2 ctr = clamp(fc,sc*.5,1.-sc*.5); ctr=mix(ctr,fc,1.-1./uZoom);
    vec2 u = ctr+vec2(p.x,-p.y)*sc/uZoom+jit;
    float d=length((u-fc)*vec2(uScareAsp,1.));
    u += (textureLod(uN,scr*.5+vec2(0,-uT*.05),0.).rg-.5)*(.05*smoothstep(.22,.7,d)+.16*uFade);
    vec2 mu=(u-vec2(.532,.454))*vec2(uScareAsp,1.); float ma=dot(mu,vec2(.93,-.36)), mb=dot(mu,vec2(.36,.93));
    float gape=.115*uJaw*exp(-ma*ma/.0058), lipd=.021;
    if(mb>0.){ lipd=mix(lipd,.013,uJaw); float e=lipd+gape; mb = mb<e ? mb*lipd/e : mb-gape*exp(-(mb-e)/.26); }
    else { float g2=gape*.22, e=lipd+g2; mb = -mb<e ? mb*lipd/e : mb+g2*exp((mb+e)/.10); }
    u = vec2(.532,.454)+(ma*vec2(.93,-.36)+mb*vec2(.36,.93))/vec2(uScareAsp,1.);
    vec3 f=texture(uFace,u).rgb*1.75; f*=mix(1.,smoothstep(.05,.30,dot(f,vec3(.33))),.7*uJaw);
    f*=1.-.9*smoothstep(.28,.62,d)*uJaw;
    float m=textureLod(uN,scr*.35+uT*.02,0.).r;
    f+=vec3(.5,.56,.52)*smoke(vec3(scr*vec2(asp,1.)*1.6,0.),0.).y*.3*smoothstep(.2,.8,d);
    col=mix(col,f,smoothstep(m*.7,m*.7+.3,uScare*1.05));
  }
  if(uFade>0.){
    vec2 v0=gl_FragCoord.xy/uRes, v=(v0-.5)*vec2(uRes.x/uRes.y,1.);
    // pale mist gathers from the edges and closes over the tunnel
    vec2 mw = textureLod(uN,v*.22+vec2(uT*.010,-uRise*.10),0.).rg-.5;
    float m1 = textureLod(uN,v*.30+mw*.7+vec2(0,-uRise*.16),0.).b, m2 = textureLod(uN,v*.75+mw*1.3-vec2(uT*.01,uRise*.30),0.).a;
    float shut = smoothstep(1.02-uFade*.95,1.55-uFade*.95,length(v0-.5)*1.35+(m1-.5)*.75);
    vec3 pearl = mix(vec3(.50,.58,.60),vec3(.78,.84,.82),smoothstep(.2,.9,m1*.65+m2*.35))*(.50+.42*m1+.22*m2)+vec3(.8,.88,.86)*smoke(vec3(v.x*1.2,uT*.02,v.y*1.5-uRise*.2),1.).y*.16;
    col = mix(col,pearl*.78,shut*smoothstep(0.,.25,uFade)*.90);
    // motes of light lifting away
    for(int k=0;k<2;k++){
      float fk=float(k), sc=2.2+fk*1.5; vec2 g=v*sc+vec2(mw.x*1.5+fk*3.7,-uRise*(1.1+fk*.5)*sc*.16), id=floor(g);
      float h=fract(sin(dot(id+fk*17.,vec2(127.1,311.7)))*43758.5), h2=fract(h*91.7);
      vec2 o=fract(g)-vec2(.25+.5*h,.25+.5*h2); float on=step(h2,.34*uFade)*(.55+.45*sin(uT*(1.+h)+h*40.));
      col += vec3(.86,.93,.88)*on*(exp(-dot(o,o)*190.)*.20+exp(-dot(o,o)*38.)*.13)*smoothstep(0.,.3,uFade);
    }
    col *= 1.+.13*uFade*sin(uT*1.9)*uJit; // a slow breath
  }
  col += (fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.025;
  vec2 vg=gl_FragCoord.xy/uRes-.5; col*=1.-1.1*dot(vg,vg);
  O=vec4(max(col,0.)*(1.-uGone),1.);
}`;
  const cv = document.getElementById('view');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  gl.bindVertexArray(gl.createVertexArray());
  const U = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(pr, i); U[a.name] = gl.getUniformLocation(pr, a.name); }
  ['uMap', 'uN', 'uHerT', 'uFace'].forEach((n, i) => gl.uniform1i(U[n], i));

  const tex = (unit, wrap, min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const mapT = tex(0, gl.CLAMP_TO_EDGE, gl.LINEAR);

  // tiling cloud noise, four independent channels
  { const S = 256, d = new Uint8Array(S * S * 4);
    for (let ch = 0; ch < 4; ch++) {
      const f = new Float32Array(S * S); let amp = 1;
      for (let o = 4; o <= 64; o *= 2) {
        const g = Float32Array.from({ length: o * o }, Math.random);
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const u = x / S * o, v = y / S * o, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
          const I = (i + 1) % o, J = (j + 1) % o;
          f[y * S + x] += amp * ((g[j * o + i] * (1 - a) + g[j * o + I] * a) * (1 - b) + (g[J * o + i] * (1 - a) + g[J * o + I] * a) * b);
        }
        amp *= .52;
      }
      let lo = 1e9, hi = -1e9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; }
      for (let i = 0; i < f.length; i++) d[i * 4 + ch] = 255 * (f[i] - lo) / (hi - lo);
    }
    tex(1, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  }
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const put = (unit, img) => { const t = tex(unit, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); return t; };
  // Cultivation passes the seance spirit: cut-out for the chase, photo cropped to the face for the catch scare.
  const Q = new URLSearchParams(location.search);
  const cutoutSrc = Q.get('cutout');
  const photoSrc = Q.get('photo');
  const faceCrop = (Q.get('face') || '').split(',').map(Number);
  const cropFace = (img) => {
    if (!(faceCrop.length === 4 && faceCrop.every(n => Number.isFinite(n)))) return img;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    // Square crop around the detected face so the face fills the screen without stretching.
    const cx = (faceCrop[0] + faceCrop[2] / 2) * img.width, cy = (faceCrop[1] + faceCrop[3] / 2) * img.height;
    const side = Math.max(faceCrop[2] * img.width, faceCrop[3] * img.height) * 1.18;
    let sx = cx - side / 2, sy = cy - side / 2;
    sx = Math.max(0, Math.min(img.width - side, sx)); sy = Math.max(0, Math.min(img.height - side, sy));
    const sw = Math.min(side, img.width - sx), sh = Math.min(side, img.height - sy);
    g.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 512);
    return c;
  };
  let face = 1, herAsp = .90;
  const ready = Promise.all([
    load(cutoutSrc || ART.her).catch(() => load(ART.her)),
    photoSrc ? load(photoSrc).catch(() => load(ART.herFace)) : load(ART.herFace),
  ]).then(([a, b]) => {
    put(2, a); herAsp = a.width / Math.max(1, a.height);
    const faceImg = photoSrc ? cropFace(b) : b;
    put(3, faceImg); face = (faceImg.width || b.width) / Math.max(1, faceImg.height || b.height);
  });

  let map = null, scale = 1, slow = 0;
  const size = () => {
    const w = innerWidth, h = innerHeight, want = Math.min(devicePixelRatio || 1, 1.6) * scale;
    const k = Math.min(want, Math.sqrt(1.1e6 / (w * h)) * scale);
    const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  };
  return {
    ready, gl,
    setMap(w, h, walls) { map = { w, h, d: new Uint8Array(w * h * 4) }; walls.forEach((v, i) => map.d[i * 4] = v ? 255 : 0); },
    // drop resolution if the device can't keep up
    pace(dt) { slow = slow * .95 + dt * .05; if (slow > .027 && scale > .35) { scale *= .85; slow = .016; } },
    draw(s) {
      size();
      for (let i = 0; i < s.trail.length; i++) map.d[i * 4 + 1] = 255 * s.trail[i];
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mapT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, map.w, map.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, map.d);
      gl.viewport(0, 0, cv.width, cv.height);
      const asp = cv.width / cv.height, f1 = (n, v) => gl.uniform1f(U[n], v), f2 = (n, a, b) => gl.uniform2f(U[n], a, b);
      f2('uRes', cv.width, cv.height); f2('uPos', s.x, s.y); f2('uFwd', Math.cos(s.yaw), Math.sin(s.yaw)); f2('uShift', s.shiftX || 0, s.shiftY || 0);
      f2('uHer', s.hx, s.hy); gl.uniform3fv(U.uTint, s.tint);
      f1('uT', s.t % 1000); f1('uTan', Math.min(1.05, Math.max(.72, .58 / asp))); f1('uPitch', s.pitch); f1('uEye', s.eye);
      f1('uFade', s.fade); f1('uJit', s.jit); f1('uRise', s.rise); f1('uGone', s.gone); f1('uScareAsp', face); f1('uDash', s.dash); f1('uTwitch', s.twitch); f1('uHerOn', s.herOn);
      f1('uScare', s.scare); f1('uZoom', s.zoom); f1('uJaw', s.jaw); f1('uShake', s.shake); f1('uDark', s.dark);
      f1('uHerAsp', herAsp); f1('uSpiritScare', s.spiritScare || 0); f1('uFlash', s.flash || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
