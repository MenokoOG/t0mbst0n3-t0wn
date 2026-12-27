/* Smoke, drawn by the graphics card on one hidden canvas and copied into a scene:
   the drifting haze, and the human figure that forms from it and leaves with it. */
{
  const TT = window.TT, S = (TT.smoke = { ok: false });
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768;
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: true, powerPreference: 'high-performance' });

  const HAZE_V = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const HAZE_F = `precision highp float;varying vec2 v;uniform vec2 uS;uniform float uT,uA,uSeed;uniform vec3 uB;uniform vec3 uL[3];
  float h(vec2 p){p=fract(p*vec2(.1031,.1030)+vec2(uSeed*.0137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*17.3);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
  void main(){vec2 px=vec2(v.x,1.-v.y)*uS;vec2 p=px/520.;p.y*=1.5;float t=uT*.045;
    vec2 q=vec2(fb(p*1.5+vec2(-t*1.6,t)),fb(p*1.5+vec2(5.2-t,1.3+t*.7)));
    vec2 r=vec2(fb(p*1.7+3.*q+vec2(1.7-t*2.2,9.2)),fb(p*1.7+3.*q+vec2(8.3,2.8+t*1.3)));
    float f=fb(p*1.6+2.6*r-vec2(t*2.,0.));
    float d=smoothstep(.36,.78,f+.22*(r.x-.5));d=mix(d,pow(abs(sin(f*13.+r.y*5.)),7.)*d,.22);
    float up=(uB.x-px.y)/uB.y,dn=(px.y-uB.x)/uB.z;float b=up>0.?exp(-up*up):exp(-dn*dn);
    vec3 c=mix(vec3(.17,.21,.28),vec3(.62,.67,.74),smoothstep(.3,.8,f));
    c=mix(c,vec3(.24,.36,.58),.55*smoothstep(.45,.75,q.x));c=mix(c,vec3(.48,.13,.11),.5*smoothstep(.55,.78,r.y)*smoothstep(.4,.6,q.y));
    float g=0.;for(int i=0;i<3;i++){float k=length((px-uL[i].xy)/max(1.,uL[i].z));g+=exp(-k*k*2.4)*step(1.,uL[i].z);}
    c=mix(c,vec3(1.,.74,.40),clamp(g*.75,0.,.85));
    float a=clamp(d*b*uA*(1.+g*.7),0.,.95);gl_FragColor=vec4(c*a,a);}`;

  /* p place, n normal, b bones, r chance, m kind; g where it goes: x, y, leaves, lands */
  const FIG_V = `precision highp float;attribute vec3 p,n,b,r;attribute vec2 m;attribute vec4 g;
  uniform mat4 uM[15];uniform vec2 uO,uS,uP;uniform float uH,uT,uE,uD,uPass,uDpr,uFade,uGrow,uTall,uWhole,uKeep;uniform vec3 uTrail[7];uniform vec3 uGold;
  varying vec4 c;
  vec2 flow(vec2 q,float t){return vec2(sin(q.y*3.1+t*.9)+.55*sin(q.y*6.7-t*1.3+q.x*2.3)+.3*sin(q.y*13.1+q.x*5.+t),cos(q.x*2.7-t*.7)+.5*sin(q.x*5.9+t*1.1+q.y*3.1)+.28*cos(q.x*12.3-t*1.4));}
  vec3 trail(float a){float k=a*6.;vec3 o=uTrail[6];for(int i=0;i<6;i++){float f=float(i);if(k>=f&&k<f+1.)o=mix(uTrail[i],uTrail[i+1],k-f);}return o;}
  void main(){
    mat4 A=uM[int(b.x+.5)],B=uM[int(b.y+.5)];vec4 w=mix(A*vec4(p,1.),B*vec4(p,1.),b.z);vec3 N=normalize(mix((A*vec4(n,0.)).xyz,(B*vec4(n,0.)).xyz,b.z));
    float kind=m.x,s=uH/430.;vec2 q=vec2(w.x,-w.y+w.z*.07);float z=w.z;
    float grain=sin(p.x*41.+uT*.6+sin(p.y*23.-uT*.8)*1.7)*sin(p.y*31.-uT*.9+sin(p.z*37.)*1.6)*.5+.5;
    vec2 fl=flow(p.xy*vec2(5.,3.)+r.x*.25,uT);
    float hem=kind>2.5&&kind<3.5?m.y*m.y:smoothstep(.2,.02,p.y)*.35;
    q+=fl*(.0022+.012*hem);
    float loose=step(.86,r.y);q+=N.xy*vec2(1.,-1.)*loose*r.z*.02+fl*loose*.012;
    vec2 at=uO+q*uH;float al=1.,sz=1.;
    /* light: silver moon behind the left shoulder, gold from the lanterns, blue in the shade, an ember of red */
    float moon=pow(max(0.,dot(N,normalize(vec3(-.72,.6,.2)))),1.3),gold=pow(max(0.,dot(N,normalize(vec3(.86,.16,.4)))),1.5),rim=pow(1.-abs(N.z),2.2),low=max(0.,dot(N,normalize(vec3(-.35,-.55,.5))));
    vec3 col=vec3(.050,.066,.094)+vec3(.80,.88,.98)*(moon*.80+rim*.20)+vec3(1.,.70,.34)*gold*gold*1.0+vec3(.50,.10,.07)*low*low*.5+vec3(.07,.12,.21)*max(0.,N.z)*.6;
    if(kind<.5||kind>2.5){float face=smoothstep(-.12,.2,N.z);al=face*mix(.45,1.,smoothstep(.0,.9,grain))*.17*mix(.35,1.,smoothstep(.02,.34,p.y));sz=mix(6.,13.,r.x*r.x);if(p.y>.86){sz*=.42;al=face*.42;float hair=max(smoothstep(.955,.972,p.y+n.z*-.012),smoothstep(.02,-.25,n.z)*smoothstep(.9,.925,p.y));col*=mix(1.,.42,hair);at+=fl*uH*.002*hair;}
      if(kind>2.5&&kind<3.5){col=col*.82+vec3(.02,.03,.05);al*=mix(1.,.5,m.y*r.z);at+=fl*uH*.016*hem;}
      if(kind>3.5){col=mix(col,vec3(.86,.20,.15),.62)*1.15;al*=uGrow*(.55+.45*sin(uT*9.+r.x*30.));}
      if(loose>.5){al*=.55;}}
    else if(kind<1.5){sz=mix(26.,64.,r.x);at+=fl*uH*.02+vec2(-.03,0.)*uH*r.z;al=.02;col=mix(vec3(.24,.29,.37),vec3(.62,.67,.74),r.y)*(.55+.6*moon)+vec3(.9,.6,.3)*gold*.3;}
    else{float a=m.y;vec3 T=trail(a);float e=uT-a*2.6;at=mix(uO,uO+T.xy,1.)+q*uH*T.z;
      vec2 f=flow(p.xy*vec2(4.,2.4)+vec2(0.,a*1.1),e*.8);
      at+=uH*(f*vec2(.085,.05)*a*(.5+a)+vec2(-.05*a-.06*a*a,-.10*a-.30*a*a));at+=(r.x-.5)*uH*.012*a;
      al=smoothstep(0.,.05,a)*pow(1.-a,1.4)*.17;sz=mix(4.5,15.,a);
      col=mix(vec3(.72,.77,.84),vec3(.40,.50,.66),a);if(r.y>.84)col=mix(col,vec3(1.,.72,.36),.75);else if(r.y<.1)col=mix(col,vec3(.72,.17,.13),.8);al*=uWhole;}
    if(kind<.5||kind>2.5){sz*=sqrt(uKeep);al*=mix(1.,1.25,step(1.5,uKeep));}
    /* leaving for the stone, or coming back out of it */
    float k=uD>0.?(uE-g.z)/(g.w-g.z):1.-(uE-g.z)/(g.w-g.z);
    if(kind<1.5||kind>2.5){ if(k>=1.){al=0.;}
      else if(k>0.){float e=pow(k,1.5)*(1.+.9*(1.-k)*k),v=1.-e,l=floor(r.z*6.),bell=sin(3.1416*e);
        vec2 c1=at+uTall*vec2(-.12+.03*l,-(.26+.10*l)-r.y*.1),c2=g.xy+uTall*vec2(-(.42-.07*l),-(.42+.08*l));
        vec2 f=flow(vec2(e*1.5+l*.7,l*1.3+r.x*.16),uT*.7+l);
        at=v*v*v*at+3.*v*v*e*c1+3.*v*e*e*c2+e*e*e*g.xy+f*bell*uTall*.085+(r.xy-.5)*bell*uTall*.07;
        float o=smoothstep(0.,.25,k);vec3 sm=l<1.?vec3(.80,.60,.34):l<2.?vec3(.46,.15,.13):l<3.?vec3(.32,.42,.60):vec3(.70,.75,.82);
        col=mix(col,mix(sm,vec3(.52,.55,.6),smoothstep(.5,1.,k)),o);al=mix(al,kind>.5&&kind<1.5?.045:(r.x>.93?.4:.085),o);if(kind<.5||kind>2.5)sz=mix(sz,r.x>.93?2.4:7.+15.*bell*r.x,o);z=mix(z,.5,o);} }
    if(uPass<.5){if(k>0.||loose>.5||(kind>3.5)||N.z<-.3)al=0.;else{sz=6.4;al=al>0.?1.:0.;at+=-N.xy*vec2(1.,-1.)*uH*.004;al*=smoothstep(-.1,.4,p.y);sz*=sqrt(uKeep);if(p.y>.86)sz*=.7;col=vec3(.040,.050,.068)+col*.08;}}
    al*=uFade;
    vec2 px=(at-uP)*uDpr;gl_Position=al<=.002?vec4(3.,3.,3.,1.):vec4(px.x/uS.x*2.-1.,1.-px.y/uS.y*2.,-z*.6+(uPass<.5?.045:0.),1.);
    gl_PointSize=max(kind>.5&&kind<2.5?1.:1.25,sz*s*uDpr);c=vec4(col,al);}`;
  const FIG_F = 'precision highp float;varying vec4 c;uniform float uPass;void main(){float d=length(gl_PointCoord-.5)*2.;if(uPass<.5){if(d>.92)discard;float q=.62*smoothstep(.95,.5,d)*c.a;gl_FragColor=vec4(c.rgb*q,q);return;}float a=1.-d;if(a<=0.)discard;a=a*a*(3.-2.*a)*c.a;gl_FragColor=vec4(c.rgb*a,a*.82);}';

  const make = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); const U = {}, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(P, i).name; U[k.replace('[0]', '')] = gl.getUniformLocation(P, k); } return { P, U, a: (k) => gl.getAttribLocation(P, k) }; };
  let haze, fig, quad, body, info;
  const setup = () => {
    haze = make(HAZE_V, HAZE_F); fig = make(FIG_V, FIG_F);
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    info = TT.figure(); body = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, body); gl.bufferData(gl.ARRAY_BUFFER, info.data, gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); S.ok = true;
  };
  S.age = 0;
  if (gl) {
    try { setup(); } catch (e) { console.warn('Smoke is off:', e.message); }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.ok = false; });
    cv.addEventListener('webglcontextrestored', () => { S.age++; try { setup(); } catch (e) { S.ok = false; } });
  }
  const room = (w, h) => { if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } gl.viewport(0, cv.height - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - h, w, h); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  const only = (n) => { for (let i = 0; i < 8; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); };

  /* Haze over a scene. band: [line, reach up, reach down]; lights: [x, y, reach]. */
  S.haze = (ctx, W, H, time, band, amount, lights = [], seed = 1) => {
    if (!S.ok) return;
    const k = Math.min(0.42, 620 / Math.max(W, H)), w = Math.ceil(W * k), h = Math.ceil(H * k); room(w, h);
    const { P, U, a } = haze; gl.useProgram(P); gl.disable(gl.DEPTH_TEST); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(a('a')); gl.vertexAttribPointer(a('a'), 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(U.uS, W, H); gl.uniform1f(U.uT, time); gl.uniform1f(U.uA, amount); gl.uniform1f(U.uSeed, seed); gl.uniform3f(U.uB, ...band);
    const l = new Float32Array(9); lights.slice(0, 3).forEach((q, i) => l.set(q, i * 3)); gl.uniform3fv(U.uL, l);
    gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(cv, 0, 0, w, h, 0, 0, W, H);
  };

  /* Where every point goes when the figure leaves: four numbers each. */
  S.goals = (list) => ({ list, buf: null, age: -1 });
  S.total = () => { const i = TT.figure(); return i.solid + i.mist + i.wisp; };

  /* o: pose, poseAt(seconds ago), time, clock, dir, goals, box [x, y, w, h], tall, whole, fade, dpr, keep */
  S.figure = (ctx, o) => {
    const p = o.pose; if (!S.ok) return plain(ctx, o);
    const { P, U, a } = fig, [bx, by, bw, bh] = o.box, w = Math.ceil(bw * o.dpr), h = Math.ceil(bh * o.dpr); if (w < 2 || h < 2) return;
    if (o.goals.age !== S.age) { o.goals.buf = gl.createBuffer(); o.goals.age = S.age; gl.bindBuffer(gl.ARRAY_BUFFER, o.goals.buf); gl.bufferData(gl.ARRAY_BUFFER, o.goals.list, gl.STATIC_DRAW); }
    room(w, h); gl.useProgram(P); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, body); [['p', 3, 0], ['n', 3, 3], ['b', 3, 6], ['r', 3, 9], ['m', 2, 12]].forEach(([k, n, at]) => { const i = a(k); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, at * 4); });
    gl.bindBuffer(gl.ARRAY_BUFFER, o.goals.buf); gl.enableVertexAttribArray(a('g')); gl.vertexAttribPointer(a('g'), 4, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(U.uM, false, TT.bones(p, o.time)); gl.uniform2f(U.uO, p.x, p.y); gl.uniform2f(U.uS, w, h); gl.uniform2f(U.uP, bx, by);
    const tr = new Float32Array(21); for (let i = 0; i < 7; i++) { const q = o.poseAt ? o.poseAt(i / 6 * 1.1) : p; tr.set([q.x - p.x, q.y - p.y, q.h / p.h], i * 3); } gl.uniform3fv(U.uTrail, tr);
    for (const [k, v] of [['uH', p.h], ['uT', o.time], ['uE', o.clock], ['uD', o.dir], ['uDpr', o.dpr], ['uFade', o.fade], ['uGrow', p.grow || 0], ['uTall', o.tall], ['uWhole', o.whole], ['uKeep', o.keep || 1]]) if (U[k]) gl.uniform1f(U[k], v);
    const solid = Math.floor(info.solid / (o.keep || 1));
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    if (o.whole > 0) { gl.disable(gl.DEPTH_TEST); gl.uniform1f(U.uPass, 1); gl.drawArrays(gl.POINTS, info.solid + info.mist, info.wisp); gl.enable(gl.DEPTH_TEST); }
    if (o.fade > 0.55) { gl.uniform1f(U.uPass, 0); gl.uniform1f(U.uFade, 1); gl.drawArrays(gl.POINTS, 0, solid); gl.uniform1f(U.uFade, o.fade); }
    gl.uniform1f(U.uPass, 1); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.POINTS, info.solid, info.mist); gl.enable(gl.DEPTH_TEST);
    gl.drawArrays(gl.POINTS, 0, solid); gl.disable(gl.DEPTH_TEST);
    if (o.whole > 0) { gl.uniform1f(U.uFade, o.fade * 0.55); gl.drawArrays(gl.POINTS, info.solid + info.mist, info.wisp * 0.3 | 0); }
    ctx.drawImage(cv, 0, 0, w, h, bx, by, bw, bh);
  };

  /* Without a graphics card: the same body, fewer points, no wisps. */
  const plain = (ctx, o) => {
    const { data, solid } = TT.figure(), M = TT.bones(o.pose, o.time), p = o.pose, g = o.goals.list, s = Math.max(1, p.h / 230);
    for (let i = 0; i < solid; i += 9) {
      const d = i * 14; if (data[d + 12] > 3.5) continue; const A = data[d + 6] * 16, B = data[d + 7] * 16, w = data[d + 8], v = (r, n) => { const q = (m) => M[m + r] * data[d + n] + M[m + 4 + r] * data[d + n + 1] + M[m + 8 + r] * data[d + n + 2] + (n ? 0 : M[m + 12 + r]); return q(A) * (1 - w) + q(B) * w; };
      const nz = v(2, 3); if (nz < 0) continue; let k = (o.clock - g[i * 4 + 2]) / (g[i * 4 + 3] - g[i * 4 + 2]); if (o.dir < 0) k = 1 - k; if (k >= 1) continue; k = TT.smooth(0, 1, k);
      const l = 90 + 130 * Math.max(0, -v(0, 3) * 0.7 + v(1, 3) * 0.6), y = 120 * Math.max(0, v(0, 3)); ctx.globalAlpha = 0.6 * o.fade; ctx.fillStyle = `rgb(${l + y | 0},${l + y * 0.7 | 0},${l + 12 | 0})`;
      ctx.fillRect(TT.lerp(p.x + v(0, 0) * p.h, g[i * 4], k), TT.lerp(p.y - v(1, 0) * p.h, g[i * 4 + 1], k) - Math.sin(k * 3.14) * o.tall * 0.3, s, s);
    }
    ctx.globalAlpha = 1;
  };
}
