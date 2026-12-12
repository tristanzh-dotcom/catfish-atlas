// Rendering, camera, WebGL and reader utilities from the f04360a7 production build.
var we=[1376,768],je=new Set(["amazon","negro","orinoco","tapajos","xingu","tocantins"]),Xe={amazon:[-63.8,-4.5],negro:[-62,-.85],orinoco:[-65.1,6.6],tapajos:[-57.5,-6.3],xingu:[-53.9,-5.1],tocantins:[-47.7,-13.7],araguaia:[-51,-11.5],iriri:[-55.1,-7.8],ucayali:[-76,-10.8],cupari:[-55.4,-4.5],curua_una:[-54.1,-3.5],guapore:[-64,-14.2],para:[-48.6,-.6],meta:[-70.4,5.8],caqueta:[-73.5,.3],ventuari:[-65.6,4.4],guaviare:[-70.5,3.1],guama:[-47.5,-1.25],oiapoque:[-52.2,3.8],araguari:[-51.1,1.1],parnaiba:[-42.8,-5.1],sao_francisco:[-42.5,-12.5],paraguay:[-57.8,-21.8],uruguay:[-53.8,-27.4],paraiba:[-35.8,-7.1]},He={l014:[-52.15,-5.45],l046:[-52.13,-3.24],l114:[-63.05,-1.25],l128:[-67,5.6],l204:[-74.1,-8.4],l519:[-63.5,-12.5],l190:[-73.54,4.14],l191:[-74.42,1.05],l330:[-73.716,3.48],l007:[-47.112,-1.558],l091:[-65.118,2.209],l018:[-52.2,-3.23],l239:[-66.893,4.076],l142:[-55.997,-4.288],l264:[-55.997,-4.288],l039:[-52.32,3.55],l056:[-51.18,1.02],l077:[-42.82,-5.08],l310:[-42.85,-11.95],l144:[-57.6,-24.5],"hypostomus-luteus":[-51.8,-27.8],lda25:[-35.6,-7.1]};function qe([i,n],[r,f,a,g]){return[(i-r)/(a-r)*we[0],(g-n)/(g-f)*we[1]]}function et(i){let n=f=>f.map(a=>a.toFixed(2)).join(" "),r=[];for(let f=0;f<i.length-1;f++){let a=i[Math.max(0,f-1)],g=i[f],h=i[f+1],I=i[Math.min(i.length-1,f+2)],E=g.map((o,t)=>o+(h[t]-a[t])/7),S=h.map((o,t)=>o-(I[t]-g[t])/7);r.push(`C ${n(E)} ${n(S)} ${n(h)}`)}return{points:i,commands:r,format:n}}var[tt,at]=we,me=(i,n,r)=>Math.min(r,Math.max(n,i));function nt({stage:i,camera:n,tray:r,genusBar:f,title:a,books:g,locator:h,paths:I,specimens:E,geography:S}){let o="ALL",t,y,R,G=[S[0]+94,15-S[3],S[2]-S[0],S[3]-S[1]];function P(){let b=i.offsetWidth,M=i.offsetHeight;return{width:b,height:M,left:(innerWidth-b)/2,top:(innerHeight-M)/2}}function Y(){let b=Math.ceil(Math.max(a.getBoundingClientRect().bottom,g.getBoundingClientRect().bottom))+8,M=Number.parseFloat(getComputedStyle(r).bottom)||84,x=r.offsetHeight||234,$=Math.min(innerHeight-M-x-8,f.getBoundingClientRect().top);return{top:Math.min(b,$-48),bottom:$}}function K(){let b=E.filter(T=>T.groupId===o),x=[...new Set(b.flatMap(T=>T.origin.riverIds))].flatMap(T=>(I.get(T)||[]).map(N=>N.getBBox())),$=b.flatMap(T=>T.map.points);return x.length?{left:Math.min(...x.map(T=>T.x),...$.map(T=>T.x)),right:Math.max(...x.map(T=>T.x+T.width),...$.map(T=>T.x)),top:Math.min(...x.map(T=>T.y),...$.map(T=>T.y)),bottom:Math.max(...x.map(T=>T.y+T.height),...$.map(T=>T.y))}:null}function Q(){R=void 0;let b=P();if(!b.width||!b.height)return;let M=o==="ALL"?null:K(),x=o==="ALL"?{top:0,bottom:innerHeight}:Y(),$={x:0,y:0,scale:1};if(M){let H=(M.right-M.left)*b.width/tt,_=(M.bottom-M.top)*b.height/at,z=Math.max(120,x.bottom-x.top),ae=Math.min(56,innerWidth*.08),ve=Math.min(40,z*.14),ye=Math.min((innerWidth-ae*2)/Math.max(1,H),(z-ve*2)/Math.max(1,_)),ne=me(ye,1,1.68),Se=(M.left+M.right)/2/tt*b.width,Ee=(M.top+M.bottom)/2/at*b.height,Me=innerWidth/2-b.left-Se*ne,be=(x.top+x.bottom)/2-b.top-Ee*ne,Fe=b.width*ne,Pe=b.height*ne,se=Math.min(0,innerWidth-b.left-Fe),le=Math.max(0,-b.left),xe=Math.min(0,x.bottom-b.top-Pe),Le=Math.max(0,x.top-b.top);$={x:me(Me,se-24,le+24),y:me(be,xe-24,Le+24),scale:ne}}if(y&&Math.abs(y.x-$.x)<.25&&Math.abs(y.y-$.y)<.25&&Math.abs(y.scale-$.scale)<.004){t||X(b,x);return}y=$,n.style.transform=`translate3d(${$.x.toFixed(2)}px, ${$.y.toFixed(2)}px, 0) scale(${$.scale.toFixed(4)})`,i.style.setProperty("--map-detail-scale",(1/Math.sqrt(Math.max(1,$.scale))).toFixed(4)),cancelAnimationFrame(t);let T=parseFloat(getComputedStyle(n).transitionDuration)*1e3;if(!T){X(b,x);return}let N=performance.now();function U(H){X(b,x),t=H-N<T+32?requestAnimationFrame(U):void 0}t=requestAnimationFrame(U)}function X(b,M){if(!h)return;let x=new DOMMatrix(getComputedStyle(n).transform),$=x.a||1,[T,N,U,H]=G,_=b.left+x.e,z=b.top+x.f,ae=me(-_/(b.width*$),0,1),ve=me((innerWidth-_)/(b.width*$),0,1),ye=me((M.top-z)/(b.height*$),0,1),ne=me((M.bottom-z)/(b.height*$),0,1),Se={x:T+ae*U,y:N+ye*H,width:Math.max(0,(ve-ae)*U),height:Math.max(0,(ne-ye)*H)};for(let[Ee,Me]of Object.entries(Se))h.setAttribute(Ee,Me.toFixed(3))}function O(){R===void 0&&(R=requestAnimationFrame(Q))}let w=new ResizeObserver(O);return[i,f,a].forEach(b=>w.observe(b)),window.addEventListener("resize",O),{focus(b){o=b,O()}}}var Ge=i=>Array.isArray(i)&&i.length===2&&i.every(Number.isFinite)&&i[0]<=i[1];function st(i){let n=i?.match(/\d+(?:\.\d+)?/g)?.map(Number);return n?.length?[n[0],n[1]??n[0]]:null}function it(i,n={careNotes:[],substrateAndDecor:{}}){let r=[];function f(o,t,y){return y(t)?t:(r.push(o),n[o])}let a=i.water??{},g=f("minTankLength",i.minTankLength??st(i.minTankCm),Ge),h=f("dietRatio",i.dietRatio,o=>o&&[o.carnivore,o.herbivore].every(t=>Number.isFinite(t)&&t>=0)&&o.carnivore+o.herbivore===100),I=f("flowLevel",i.flowLevel??a.flowLevel,o=>Number.isInteger(o)&&o>=1&&o<=4),E=i.substrateAndDecor??i.environment??{},S=[...new Set(i.careNotes?.filter(o=>typeof o=="string"&&o.trim())??[])];return S.length<3&&r.push("careNotes"),(!E.substrate||!E.hardscape)&&r.push("substrateAndDecor"),{adultSize:f("adultSize",i.adultSize??st(i.sizeCm),Ge),minTankLength:g,minTankPlus:!r.includes("minTankLength")&&i.minTankCm?.includes("+"),tempRange:f("tempRange",i.tempRange??[a.tempMin,a.tempMax],Ge),phRange:f("phRange",i.phRange??[a.phMin,a.phMax],Ge),flowLevel:I,flowDescription:r.includes("flowLevel")?n.flowDescription:i.flowDescription||a.flow||["\u7F13\u6D41","\u4E2D\u7B49\u6C34\u6D41","\u4E2D\u5F3A\u6C34\u6D41","\u5F3A\u6C34\u6D41"][I-1],dietRatio:h,careNotes:[...new Set([...S,...n.careNotes])].slice(0,3),substrateAndDecor:{substrate:E.substrate||n.substrateAndDecor.substrate,hardscape:E.hardscape||n.substrateAndDecor.hardscape},inherited:r}}
function displayScientificName(fish) {
  const name = fish.scientificName?.replace(/\s*\([^()]*\b\d{4}\b[^()]*\)\s*$/, '').trim();
  return !name || name.toLowerCase() === fish.genus.toLowerCase() ? `${fish.genus} sp.` : name;
}
// Apply the same style to hover and detail without changing the resting pose.
function setSwimStyle(ctx, fish) {
  const length = fish.care?.adultSize?.[1] ?? 0;
  const heavy = length >= 30 || ['Panaque', 'Pseudacanthicus'].includes(fish.genus);
  const agile = fish.genus === 'Hypancistrus' || (length > 0 && length <= 12);
  const steady = fish.genus === 'Scobinancistrus';
  ctx.tempo = steady ? .87 : heavy ? .76 : agile ? 1.18 : 1;
  ctx.sweep = steady ? .65 : heavy ? .82 : agile ? .9 : 1;
  const slender = fish.h > 0 && fish.w / fish.h >= 3;
  ctx.gl.uniform1f(ctx.uniforms.uTailLag, slender ? .72 : 0);
}

var Lt="oss-v2/";function isCrossOrigin(i){if(!/^https?:\/\//.test(i))return!1;if(typeof location=="undefined")return!0;try{return new URL(i,location.href).origin!==location.origin}catch{return!0}}function ee(i,{cors:n=!1}={}){if(!i)return"";let r=/^https?:\/\//.test(i)?i:`${Lt}${i.replace(/^\.?\//,"")}`;return n&&isCrossOrigin(r)?r.includes("?")?`${r}&cors=1`:`${r}?cors=1`:r}var _e=new Map,rt=new Set,preloadTimer=0;function oe(i,n="low",{cors:r=!1}={}){if(!i)return Promise.resolve();let c=r&&isCrossOrigin(i),f=`${c?"C:":"N:"}${i}`;if(_e.has(f))return _e.get(f);let a=new Promise(g=>{let h=new Image;c&&(h.crossOrigin="anonymous"),h.decoding="async","fetchPriority"in h&&(h.fetchPriority=n),h.onload=()=>{typeof h.decode=="function"?h.decode().catch(()=>{}).finally(()=>g(h)):g(h)},h.onerror=()=>{_e.delete(f),g(null)},h.src=i});if(_e.size>=64){let oldest=_e.keys().next().value;oldest&&_e.delete(oldest)}return _e.set(f,a),a}function re(i){if(!i?.full)return;let n=ee(i.full,{cors:!0});rt.has(n)||(rt.add(n),oe(n,"low",{cors:!0}))}function scheduleDetailArtPreload(i,n=180){clearTimeout(preloadTimer),i?.full&&(preloadTimer=setTimeout(()=>{preloadTimer=0,re(i)},n))}function cancelDetailArtPreload(){clearTimeout(preloadTimer),preloadTimer=0}function wt(i,n){i.addEventListener("error",()=>{let r=document.createElement("span");r.className="art-fallback",r.textContent=n.code||"\u6807\u672C\u56FE\u6682\u7F3A",i.replaceWith(r)},{once:!0})}function $e(i,n="arch-fish-img",{highRes:r=!1,priority:f="auto"}={}){let a=ee(i.thumb||i.image),g=ee(i.full||i.image),h=document.createElement("img");h.className=n,h.alt=`${i.code} ${i.nameZh}`,h.draggable=!1,h.decoding="async",i.w&&i.h&&(h.width=i.w,h.height=i.h),"fetchPriority"in h&&f!=="auto"&&(h.fetchPriority=f);let I=()=>{h.classList.add("is-loaded"),h.dataset.artReady="true"};return r&&g&&g!==a?(h.src=a,h.complete&&h.naturalWidth?I():h.addEventListener("load",I,{once:!0}),oe(g,"high").then(E=>{E&&h.isConnected&&(h.src=g,I())})):(h.src=r?g:a,h.complete&&h.naturalWidth?I():h.addEventListener("load",I,{once:!0})),wt(h,i),h}var Ce=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,ce=.09,It=`
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    vUv.y = 1.0 - vUv.y;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`,St=`
  precision mediump float;
  uniform sampler2D uTex;
  uniform float uPhase;
  uniform float uTailLag;
  uniform float uAmp;
  uniform float uPad;
  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - uPad) / (1.0 - 2.0 * uPad);
    float u = clamp(uv.x, 0.0, 1.0);

    // Real subcarangiform fish spine envelope: head steady, posterior body & tail sweep
    float tailEnv = pow(smoothstep(0.10, 1.0, u), 1.55);
    float headNudge = (1.0 - smoothstep(0.0, 0.30, u)) * 0.0035;

    // Continuous traveling S-wave from head to tail (zero jerky reversal)
    float phase = u * 4.8 + uTailLag * smoothstep(0.52, 1.0, u) - uPhase;
    float primaryWave = sin(phase);
    float finLag = sin(u * 8.4 - uPhase * 1.25) * 0.16;
    float wave = primaryWave + finLag;

    // Fluid vertical body sweep + realistic perspective foreshortening as tail bends in depth
    float dy = (wave * tailEnv * 0.056 + sin(uPhase + 0.5) * headNudge) * uAmp;
    float dx = (0.5 - 0.5 * cos(phase)) * tailEnv * 0.020 * uAmp;

    // Dorsal & caudal fin-tip softness
    float finEdge = abs(uv.y - 0.5) * 2.0;
    dy += sin(phase - 0.5) * finEdge * tailEnv * 0.009 * uAmp;

    vec2 sampleUv = vec2(uv.x + dx, uv.y + dy);
    if (sampleUv.x < 0.0 || sampleUv.x > 1.0 || sampleUv.y < 0.0 || sampleUv.y > 1.0) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec4 color = texture2D(uTex, sampleUv);
    // Subtle water sheen gliding along the curved flank
    float sheen = clamp(cos(phase) * tailEnv * uAmp, 0.0, 1.0) * 0.045;
    color.rgb += sheen * color.a;

    gl_FragColor = color;
  }
`;function dt(i){let n=i.getContext("webgl",{alpha:!0,antialias:!0,premultipliedAlpha:!0,powerPreference:"low-power"});if(!n)return null;let r=(o,t)=>{let y=n.createShader(o);return n.shaderSource(y,t),n.compileShader(y),n.getShaderParameter(y,n.COMPILE_STATUS)?y:(n.deleteShader(y),null)},f=r(n.VERTEX_SHADER,It),a=r(n.FRAGMENT_SHADER,St);if(!f||!a)return null;let g=n.createProgram();if(n.attachShader(g,f),n.attachShader(g,a),n.linkProgram(g),!n.getProgramParameter(g,n.LINK_STATUS))return null;let h=n.createBuffer();n.bindBuffer(n.ARRAY_BUFFER,h),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),n.STATIC_DRAW);let I=n.getAttribLocation(g,"aPos");n.enableVertexAttribArray(I),n.vertexAttribPointer(I,2,n.FLOAT,!1,0,0);let E=n.createTexture();n.bindTexture(n.TEXTURE_2D,E),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.useProgram(g),n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA);let S={uPhase:n.getUniformLocation(g,"uPhase"),uAmp:n.getUniformLocation(g,"uAmp"),uPad:n.getUniformLocation(g,"uPad"),uTailLag:n.getUniformLocation(g,"uTailLag")};return n.uniform1f(S.uPad,ce),{gl:n,tex:E,uniforms:S}}function Ve(i,n,r,f=1400){if(!i||!r?.naturalWidth)return!1;let{gl:a,tex:g}=i;try{let h=Math.min(window.devicePixelRatio||1,2),I=1/(1-2*ce),E=Math.min(f,Math.max(360,Math.round(r.naturalWidth*I*(r.naturalWidth<520?h:1)))),S=Math.round(E*(r.naturalHeight/r.naturalWidth));return(n.width!==E||n.height!==S)&&(n.width=E,n.height=S),a.viewport(0,0,n.width,n.height),a.bindTexture(a.TEXTURE_2D,g),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,r),!0}catch{return!1}}function We(i,n,r){let{gl:f,uniforms:a}=i;f.clearColor(0,0,0,0),f.clear(f.COLOR_BUFFER_BIT),f.uniform1f(a.uPhase,n),f.uniform1f(a.uAmp,r*i.sweep),f.drawArrays(f.TRIANGLE_STRIP,0,4)}var ze=class{constructor(){this.canvas=document.createElement("canvas"),this.canvas.className="hover-swim-canvas",this.canvas.setAttribute("aria-hidden","true"),this.ctx=dt(this.canvas),this.activeImg=null,this.rafId=0,this.seq=0,this.startTime=0,this.lastTime=0,this.phase=0,this.leaving=!1,this.leaveStart=0,this.amp=0,this.leaveFromAmp=0}attach(n,r){if(!n||!n.parentElement||Ce()||this.activeImg===n&&!this.leaving)return;this.detachImmediate();let f=++this.seq;if(!this.ctx){n.classList.add("is-swim-glide"),this.activeImg=n;return}let a=ee(r.thumb||r.image,{cors:!0});oe(a,"high",{cors:!0}).then(g=>{if(f!==this.seq||!n.isConnected)return;if(!g||!Ve(this.ctx,this.canvas,g,720)){n.classList.add("is-swim-glide"),this.activeImg=n;return}let h=n.parentElement;if(!h)return;let I=n.classList.contains("tray-image");this.canvas.style.objectPosition=I?"center 59.84%":"center center",this.activeImg=n,this.leaving=!1,this.startTime=performance.now(),this.lastTime=this.startTime,this.phase=0,this.amp=0,setSwimStyle(this.ctx,r),We(this.ctx,0,0),h.appendChild(this.canvas),n.classList.add("is-swim-proxy-hidden"),this.startLoop()})}release(n){if(n){if(n.classList.remove("is-swim-glide"),this.activeImg!==n){this.seq+=1;return}if(!this.ctx||!this.canvas.isConnected){this.detachImmediate();return}this.leaving=!0,this.leaveStart=performance.now(),this.leaveFromAmp=this.amp}}detachImmediate(){this.seq+=1,this.rafId&&(cancelAnimationFrame(this.rafId),this.rafId=0),this.activeImg&&(this.activeImg.classList.remove("is-swim-proxy-hidden","is-swim-glide"),this.activeImg=null),this.leaving=!1,this.canvas.isConnected&&this.canvas.remove()}startLoop(){this.rafId&&cancelAnimationFrame(this.rafId);let n=r=>{if(!this.activeImg||!this.activeImg.isConnected||!this.canvas.isConnected){this.detachImmediate();return}let f=Math.min(.05,Math.max(.001,(r-this.lastTime)/1e3));if(this.lastTime=r,this.leaving){let a=Math.min(1,(r-this.leaveStart)/580),g=1-Math.pow(1-a,3);if(this.phase+=f*1.65*this.ctx.tempo*(1-g),this.amp=this.leaveFromAmp*(1-g),We(this.ctx,this.phase,this.amp),a>=1){this.detachImmediate();return}}else{let a=(r-this.startTime)/1e3,g=Math.min(1,a/.34),h=g*g*(3-2*g),I=Math.exp(-Math.max(0,a-.34)*2.25),E=1.4+2.7*I;this.phase+=f*E*this.ctx.tempo,this.amp=h*(.36+.86*I),We(this.ctx,this.phase,this.amp)}this.rafId=requestAnimationFrame(n)};this.rafId=requestAnimationFrame(n)}getLiveSourceRect(n){if(this.activeImg===n&&this.canvas.isConnected){let r=this.canvas.getBoundingClientRect(),f=1-2*ce;return{left:r.left+r.width*ce,top:r.top+r.height*ce,width:r.width*f,height:r.height*f}}return n?.isConnected?n.getBoundingClientRect():null}},he=null;function pe(i,n){!i||!n||Ce()||(he||(he=new ze),he.attach(i,n))}function fe(i){he?.release(i)}function Ie(){he?.detachImmediate()}function mt(i){return he?he.getLiveSourceRect(i):i?.isConnected?i.getBoundingClientRect():null}function lt(i,n,r){if(!n||!r||!i.width||!i.height)return i;let f=i.width/i.height,a=n/r,g,h,I,E;return a>f?(g=i.width,h=g/a,I=i.left,E=i.top+(i.height-h)/2):(h=i.height,g=h*a,E=i.top,I=i.left+(i.width-g)/2),{left:I,top:E,width:g,height:h}}var ue=null,Be=null;function Ue(){Be&&(Be.cancel(),Be=null),ue&&(ue.remove(),ue=null)}function Ye({sourceRect:i,targetBoxRect:n,specimen:r,onArrived:f}){if(Ue(),Ie(),!i||!n||Ce()){f?.();return}let a=r.w||480,g=r.h||220,h=lt(i,a,g),I=1-2*ce,E={left:n.left+n.width*ce,top:n.top+n.height*ce,width:n.width*I,height:n.height*I},S=lt(E,a,g);if(S.width<20||h.width<10){f?.();return}let o=document.createElement("img");o.className="swim-flight-fish",o.alt="",o.setAttribute("aria-hidden","true"),o.decoding="async",o.src=ee(r.thumb||r.image),oe(ee(r.full,{cors:!0}),"high",{cors:!0}).then(x=>{x&&o.isConnected&&(o.src=x.src)}),o.style.left=`${S.left}px`,o.style.top=`${S.top}px`,o.style.width=`${S.width}px`,o.style.height=`${S.height}px`,document.body.appendChild(o),ue=o;let t=h.left+h.width/2,y=h.top+h.height/2,R=S.left+S.width/2,G=S.top+S.height/2,P=t-R,Y=y-G,K=h.width/S.width,Q=Math.hypot(P,Y),X=-Math.min(52,Math.max(18,Q*.11)),O=Math.max(-5.5,Math.min(5.5,Y/Math.max(200,Q)*8)),w=(x,$,T)=>x+($-x)*T,b=[{transform:`translate3d(${P.toFixed(1)}px, ${Y.toFixed(1)}px, 0) scale(${K.toFixed(4)}) rotate(0deg)`,filter:"drop-shadow(0 5px 9px rgba(0,0,0,0.60))",offset:0},{transform:`translate3d(${(P*.68).toFixed(1)}px, ${(Y*.68+X*.72).toFixed(1)}px, 0) scale(${w(K,1,.34).toFixed(4)}) rotate(${(O-1.8).toFixed(2)}deg)`,filter:"drop-shadow(0 12px 18px rgba(0,0,0,0.68))",offset:.34},{transform:`translate3d(${(P*.28).toFixed(1)}px, ${(Y*.28+X*.85).toFixed(1)}px, 0) scale(${w(K,1,.72).toFixed(4)}) rotate(${(O*.45).toFixed(2)}deg)`,filter:"drop-shadow(0 16px 24px rgba(0,0,0,0.72))",offset:.66},{transform:"translate3d(0px, 0px, 0) scale(1) rotate(0deg)",filter:"drop-shadow(0 12px 18px rgba(0,0,0,0.66))",offset:1}],M=o.animate(b,{duration:600,easing:"cubic-bezier(0.22, 1, 0.36, 1)",fill:"forwards"});Be=M,M.onfinish=()=>{if(ue!==o)return;f?.();let x=o.animate([{opacity:1},{opacity:0}],{duration:110,easing:"ease-out",fill:"forwards"});x.onfinish=()=>{ue===o&&(o.remove(),ue=null,Be=null)}}}var Ze=class{constructor(){this.canvas=document.createElement("canvas"),this.canvas.className="detail-fish detail-fish-canvas",this.canvas.setAttribute("role","img"),this.ctx=dt(this.canvas),this.rafId=0,this.startTime=0,this.lastTime=0,this.phase=0,this.textureQuality=0,this.running=!1,this.mountedSeq=0,document.addEventListener("visibilitychange",()=>{document.hidden?this.pauseLoop():this.running&&this.startLoop()})}drawFrame(n){if(!this.ctx||!this.textureQuality)return;let r=Math.min(.05,Math.max(.001,(n-this.lastTime)/1e3));this.lastTime=n;let f=Math.max(0,(n-this.startTime)/1e3),a=Ce()?0:Math.min(1,f/.75),g=a*a*(3-2*a);this.phase+=r*1.42*this.ctx.tempo,We(this.ctx,this.phase,g*.88)}startLoop(){if(this.rafId||!this.ctx||Ce())return;this.lastTime=performance.now();let n=r=>{if(!this.running||document.hidden){this.rafId=0;return}this.drawFrame(r),this.rafId=requestAnimationFrame(n)};this.rafId=requestAnimationFrame(n)}pauseLoop(){this.rafId&&(cancelAnimationFrame(this.rafId),this.rafId=0)}mount(n,r){let f=++this.mountedSeq;this.pauseLoop(),this.textureQuality=0;let a=ee(r.thumb||r.image),g=ee(r.full||r.image),h=ee(r.thumb||r.image,{cors:!0}),I=ee(r.full||r.image,{cors:!0});if(!this.ctx){let o=document.createElement("img");o.className="detail-fish detail-fish-fallback is-loaded",o.alt=`${r.code} ${r.nameZh}`,o.draggable=!1,o.src=a,oe(g,"high").then(t=>{t&&o.isConnected&&f===this.mountedSeq&&(o.src=g)}),n.replaceChildren(o);return}setSwimStyle(this.ctx,r),this.canvas.setAttribute("aria-label",`${r.code} ${r.nameZh}`),this.canvas.classList.remove("is-loaded"),delete this.canvas.dataset.artReady,n.replaceChildren(this.canvas),this.startTime=performance.now(),this.lastTime=this.startTime,this.phase=0,this.running=!0;let E=()=>{if(f!==this.mountedSeq)return;this.stop();let o=document.createElement("img");o.className="detail-fish detail-fish-fallback is-loaded",o.alt=`${r.code} ${r.nameZh}`,o.draggable=!1,o.src=g||a,o.dataset.artReady="true",n.replaceChildren(o)},S=()=>{this.canvas.classList.add("is-loaded"),this.canvas.dataset.artReady="true",this.drawFrame(performance.now()),this.startLoop()},T=h&&h!==I?oe(h,"high",{cors:!0}).then(o=>{f===this.mountedSeq&&this.textureQuality<1&&o&&Ve(this.ctx,this.canvas,o,1400)&&(this.textureQuality=1,S())}):Promise.resolve(),N=oe(I,"high",{cors:!0}).then(o=>{f===this.mountedSeq&&this.textureQuality<2&&o&&Ve(this.ctx,this.canvas,o,1400)&&(this.textureQuality=2,S())});Promise.all([T,N]).then(()=>{f===this.mountedSeq&&this.textureQuality===0&&E()})}resetWavePhase(){this.startTime=performance.now(),this.lastTime=this.startTime,this.phase=0}stop(){this.mountedSeq+=1,this.running=!1,this.pauseLoop()}},Ae=null;function ut(i,n){return Ae||(Ae=new Ze),Ae.mount(i,n),Ae}function ht(){Ae?.stop()}
var ge = (i, n, r) => Math.max(n, Math.min(i, r));
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}
function placeWithoutOverlap(box, placed, width, edge, shift, extraGap = 0) {
  const gap = 14;
  const right = width - edge - box.width;
  const preferredX = ge(box.x, edge, right);
  const offsets = [0, -shift, shift, -shift * 1.8, shift * 1.8];
  const candidates = new Set(offsets.map(offset => ge(preferredX + offset, edge, right)));
  let best;
  for (const x of candidates) {
    const neighbors = placed.filter(rect => x < rect.x + rect.width + gap && x + box.width + gap > rect.x);
    let y = box.y;
    for (const rect of neighbors.sort((a, b) => a.y - b.y)) {
      if (y < rect.y + rect.height + gap && y + box.height + gap > rect.y) {
        y = rect.y + rect.height + gap + extraGap;
      }
    }
    const score = (y - box.y) ** 2 + 1.35 * (x - preferredX) ** 2;
    if (!best || score < best.score) best = { x, y, score };
  }
  return { ...box, x: best.x, y: best.y };
}
function organicLayout(items, opts) {
  const { width, edge, hud = [], fill = .68, iters = 420, P = {} } = opts;
  const prm = {
    gapSame: 32, gapForeign: 54, gapTitleOwn: 22, gapTitleForeign: 54, gapTitleTitle: 84,
    cohesion: .0055, anchorPull: .0025, spreadR: 340, spreadK: 4.8, foreignSpread: 1.15,
    ...P,
  };
  const usable = width - 2 * edge;
  const groupsMap = new Map();
  for (const it of items) {
    if (!groupsMap.has(it.gid)) groupsMap.set(it.gid, { gid: it.gid, tier: it.tier, members: [], area: 0 });
    const g = groupsMap.get(it.gid);
    g.members.push(it);
    g.area += (it.w + prm.gapSame) * (it.h + prm.gapSame);
  }
  const groups = [...groupsMap.values()];
  const hudArea = hud.reduce((s, r) => s + r.width * r.height, 0);
  const areaT = [0, 0];
  for (const g of groups) areaT[g.tier === 1 ? 0 : 1] += g.area;
  const H1 = (areaT[0] / fill + hudArea) / usable;
  const H2 = areaT[1] / fill / usable;
  const H = H1 + H2;
  const region = t => (t === 1 ? { top: 0, bottom: H1 } : { top: H1, bottom: H });

  for (const g of groups) {
    const a = g.area / fill / Math.PI;
    g.rx = Math.min(Math.sqrt(a) * 1.28, usable * .42);
    g.ry = a / g.rx;
  }
  for (const tier of [1, 2]) {
    const list = groups.filter(g => g.tier === tier)
      .sort((a, b) => hash01(a.gid + ':ord2') - hash01(b.gid + ':ord2'));
    const { top, bottom } = region(tier);
    list.forEach((g, k) => {
      const t = (k + .5) / list.length;
      const fx = (k * .618034 + hash01(g.gid + ':x2')) % 1;
      g.x = edge + usable * (.16 + .68 * fx);
      g.y = top + (bottom - top) * (.08 + .84 * t);
    });
  }
  for (let it = 0; it < 450; it++) {
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i], b = groups[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        const sx = a.rx + b.rx, sy = a.ry + b.ry;
        let q = Math.hypot(dx / sx, dy / sy);
        if (q < .001) { dx = Math.cos(i + j); dy = Math.sin(i + j); q = .001; }
        if (q < .92) {
          const m = (.92 - q) * .5;
          const nx = (dx / sx) / q, ny = (dy / sy) / q;
          a.x += nx * m * sx * .5; b.x -= nx * m * sx * .5;
          a.y += ny * m * sy * .5; b.y -= ny * m * sy * .5;
        }
      }
    }
    for (const g of groups) {
      const { top, bottom } = region(g.tier);
      const mx = Math.min(g.rx * .65, usable / 2), my = g.ry * .55;
      g.x = ge(g.x, edge + mx, width - edge - mx);
      const lo = top + my, hi = Math.max(lo, bottom - my);
      g.y += (ge(g.y, lo, hi) - g.y) * .35;
      for (const r of hud) {
        const ex = r.x - g.rx * .45, ey = r.y - g.ry * .45;
        if (g.x > ex && g.x < r.x + r.width + g.rx * .45 && g.y < r.y + r.height + g.ry * .5 && g.y > ey) {
          g.y += (r.y + r.height + g.ry * .5 - g.y) * .18;
        }
      }
    }
  }

  const nodes = [];
  for (const g of groups) {
    const fish = g.members.filter(m => !m.isTitle);
    const title = g.members.find(m => m.isTitle);
    const order = fish.slice().sort((a, b) => hash01(a.key + ':s') - hash01(b.key + ':s'));
    const tPos = Math.floor(hash01(g.gid + ':tp2') * Math.max(1, order.length));
    if (title) order.splice(tPos, 0, title);
    const N = order.length;
    const rot = hash01(g.gid + ':rot2') * Math.PI * 2;
    order.forEach((m, i) => {
      const rr = Math.sqrt((i + .5) / N) * .92;
      const ang = rot + i * 2.399963 + (hash01(m.key + ':a2') - .5) * .7;
      nodes.push({
        ...m, g,
        cx: g.x + Math.cos(ang) * rr * g.rx,
        cy: g.y + Math.sin(ang) * rr * g.ry,
        inset: hash01(m.key + ':in2') * 28,
      });
    });
  }
  const n = nodes.length;
  const gapOf = (a, b) => {
    if (a.isTitle && b.isTitle) return prm.gapTitleTitle;
    if (a.isTitle || b.isTitle) return a.gid === b.gid ? prm.gapTitleOwn : prm.gapTitleForeign;
    return a.gid === b.gid ? prm.gapSame : prm.gapForeign;
  };
  const centroid = new Map();
  function updateCentroids() {
    for (const g of groups) centroid.set(g.gid, { x: 0, y: 0, c: 0 });
    for (const a of nodes) { const c = centroid.get(a.gid); c.x += a.cx; c.y += a.cy; c.c++; }
    for (const c of centroid.values()) { c.x /= c.c; c.y /= c.c; }
  }
  function boundsAndHud(a, strength) {
    const l = edge + a.inset + a.w / 2, r = width - edge - a.inset - a.w / 2;
    if (a.cx < l) a.cx += (l - a.cx) * strength;
    if (a.cx > r) a.cx += (r - a.cx) * strength;
    const topLim = 18 + a.inset * .5 + a.h / 2;
    if (a.cy < topLim) a.cy += (topLim - a.cy) * strength;
    const botLim = H - a.h / 2;
    if (a.cy > botLim) a.cy += (botLim - a.cy) * strength * .55;
    if (a.tier === 1 && a.cy > H1 + 24) a.cy += (H1 + 24 - a.cy) * .12;
    if (a.tier !== 1 && a.cy < H1 - 24) a.cy += (H1 - 24 - a.cy) * .12;
    for (const h of hud) {
      const ox = (a.w + h.width) / 2 + 18 - Math.abs(a.cx - (h.x + h.width / 2));
      const oy = (a.h + h.height) / 2 + 18 - Math.abs(a.cy - (h.y + h.height / 2));
      if (ox > 0 && oy > 0) {
        if (oy < ox) a.cy += oy * Math.sign(a.cy - (h.y + h.height / 2) || 1);
        else a.cx += ox * Math.sign(a.cx - (h.x + h.width / 2) || 1);
      }
    }
  }
  function separate(exact, k) {
    for (let i = 0; i < n; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < n; j++) {
        const b = nodes[j];
        const gap = exact ? 18 : gapOf(a, b);
        const dx = a.cx - b.cx, dy = a.cy - b.cy;
        const ox = (a.w + b.w) / 2 + gap - Math.abs(dx);
        const oy = (a.h + b.h) / 2 + gap - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        let vx = dx, vy = dy;
        if (Math.abs(vx) < 1 && Math.abs(vy) < 1) {
          const ang = hash01(a.key + b.key) * Math.PI * 2;
          vx = Math.cos(ang); vy = Math.sin(ang);
        }
        if (exact) {
          const d = Math.hypot(vx, vy) || 1;
          const m = Math.min(ox, oy) * .52;
          const ax = ox < oy ? Math.sign(vx || 1) : 0;
          const ay = ox < oy ? 0 : Math.sign(vy || 1);
          const ux = (vx / d) * .45 + ax * .55;
          const uy = (vy / d) * .45 + ay * .55;
          const un = Math.hypot(ux, uy) || 1;
          a.cx += (ux / un) * m; b.cx -= (ux / un) * m;
          a.cy += (uy / un) * m; b.cy -= (uy / un) * m;
        } else {
          const d = Math.hypot(vx, vy * 1.35) || 1;
          const m = Math.min(ox, oy) * k;
          a.cx += (vx / d) * m; b.cx -= (vx / d) * m;
          a.cy += (vy * 1.35 / d) * m * .78; b.cy -= (vy * 1.35 / d) * m * .78;
        }
      }
    }
  }

  for (let it = 0; it < iters; it++) {
    const alpha = 1 - it / iters;
    updateCentroids();
    for (const a of nodes) {
      const c = centroid.get(a.gid);
      const coh = a.isTitle ? prm.cohesion * 1.3 : prm.cohesion;
      a.cx += (c.x - a.cx) * coh;
      a.cy += (c.y - a.cy) * coh;
      a.cx += (a.g.x - a.cx) * prm.anchorPull;
      a.cy += (a.g.y - a.cy) * prm.anchorPull;
    }
    const R = prm.spreadR;
    for (let i = 0; i < n; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < n; j++) {
        const b = nodes[j];
        const dx = a.cx - b.cx, dy = (a.cy - b.cy) * 1.15;
        if (Math.abs(dx) >= R || Math.abs(dy) >= R) continue;
        const d = Math.hypot(dx, dy);
        if (d >= R || d < .01) continue;
        const f = (1 - d / R) ** 2 * prm.spreadK * (a.gid === b.gid ? 1 : prm.foreignSpread) * (.35 + .65 * alpha);
        a.cx += (dx / d) * f; b.cx -= (dx / d) * f;
        a.cy += (dy / d) * f * .85; b.cy -= (dy / d) * f * .85;
      }
    }
    separate(false, .32);
    for (const a of nodes) boundsAndHud(a, .55);
  }

  for (let round = 0; round < 6; round++) {
    for (let i = 0; i < n; i++) {
      const a = nodes[i];
      const at = a.cy - a.h / 2, ab = a.cy + a.h / 2;
      for (let j = i + 1; j < n; j++) {
        const b = nodes[j];
        const bt = b.cy - b.h / 2, bb = b.cy + b.h / 2;
        if (Math.abs(a.cx - b.cx) < 580 && (Math.abs(at - bt) < 10 || Math.abs(ab - bb) < 10 || Math.abs(a.cy - b.cy) < 10)) {
          const s = hash01(a.key + b.key + ':r' + round) < .5 ? -1 : 1;
          a.cy += s * 9; b.cy -= s * 9;
        }
        if (Math.abs(a.cy - b.cy) < 460 && Math.abs(a.cx - b.cx) < 10) {
          const s = hash01(a.key + b.key + ':c' + round) < .5 ? -1 : 1;
          a.cx += s * 9; b.cx -= s * 9;
        }
      }
    }
    for (let it = 0; it < 45; it++) { separate(true); for (const a of nodes) boundsAndHud(a, 1); }
  }
  for (let it = 0; it < 100; it++) { separate(true); for (const a of nodes) boundsAndHud(a, 1); }

  let bottom = 0;
  for (const a of nodes) {
    const x = ge(a.cx - a.w / 2, edge, width - edge - a.w);
    const y = Math.max(16, a.cy - a.h / 2);
    a.node.style.left = `${x.toFixed(1)}px`;
    a.node.style.top = `${y.toFixed(1)}px`;
    bottom = Math.max(bottom, y + a.h);
  }
  return bottom;
}
function layoutIndex(field) {
  const width = field.clientWidth;
  if (!width) return;
  const narrow = innerWidth <= 700;
  const edge = ge(innerWidth * .032, 18, 52);
  const usable = width - 2 * edge;
  const groups = [...field.querySelectorAll('.arch-group')];
  const placed = [];

  for (const fish of field.querySelectorAll('.arch-fish')) {
    const scale = Number(fish.style.getPropertyValue('--fish-scale')) || 1;
    const baseWidth = narrow ? Math.min(164, (usable - 14) / 2) : Math.min(172, Math.max(115, usable * .11));
    const boxWidth = Math.min(baseWidth * scale, narrow ? Math.min(168, (usable - 14) / 2) : usable);
    fish.style.width = `${Math.floor(boxWidth)}px`;
    fish.style.setProperty('--art-height', `${Math.round(boxWidth * .43)}px`);
  }

  function place(node, x, y, shift = 0, extraGap = 0) {
    const box = placeWithoutOverlap({
      x, y, width: node.offsetWidth, height: node.offsetHeight,
    }, placed, width, edge, shift, extraGap);
    node.style.left = `${box.x}px`;
    node.style.top = `${box.y}px`;
    placed.push(box);
    return box.y + box.height;
  }

  let bottom = 0;
  if (narrow) {
    for (const [groupIndex, group] of groups.entries()) {
      const tier = Number(group.dataset.archTier || 1);
      const title = group.querySelector('.arch-watermark');
      title.style.maxWidth = `${usable}px`;
      const titleX = edge + usable * (groupIndex % 2 ? .72 : .29) - title.offsetWidth / 2;
      const start = place(title, titleX, bottom) + 16;
      const laneBottoms = [start, start + 20 + groupIndex % 3 * 3];
      for (const [index, fish] of [...group.querySelectorAll('.arch-fish')].entries()) {
        const lane = index % 2;
        const center = edge + usable * (lane ? .76 : .24) + Math.sin(index * 2.1 + groupIndex) * 7;
        laneBottoms[lane] = place(fish, center - fish.offsetWidth / 2, laneBottoms[lane]) + 17;
      }
      bottom = Math.max(...laneBottoms) - 17;
      if (groupIndex < groups.length - 1) bottom += tier === 3 ? 64 : 48;
    }
  } else {
    const fieldLeft = (innerWidth - width) / 2;
    const hud = [];
    for (const selector of ['.hud-title', '#openBooksBtn']) {
      const corner = document.querySelector(selector)?.getBoundingClientRect();
      if (corner) {
        hud.push({ x: corner.left - fieldLeft - 14, y: 0, width: corner.width + 28, height: corner.bottom + 14 });
      }
    }
    const titleWidth = `${Math.min(usable * .48, 520)}px`;
    for (const title of field.querySelectorAll('.arch-watermark')) title.style.maxWidth = titleWidth;
    const items = [];
    for (const group of groups) {
      const gid = group.dataset.archGroup;
      const tier = Number(group.dataset.archTier || 1) === 1 ? 1 : 2;
      const title = group.querySelector('.arch-watermark');
      items.push({
        key: 'wm:' + gid, gid, tier, isTitle: true, node: title,
        w: title.offsetWidth, h: title.offsetHeight,
      });
      for (const fish of group.querySelectorAll('.arch-fish')) {
        items.push({
          key: fish.dataset.archId, gid, tier, isTitle: false, node: fish,
          w: fish.offsetWidth, h: fish.offsetHeight,
        });
      }
    }
    const compact = width < 1000;
    bottom = organicLayout(items, {
      width, edge, hud, fill: .68,
      P: compact
        ? { cohesion: .0055, spreadR: 300, spreadK: 4.2, gapSame: 28, gapForeign: 46 }
        : { cohesion: .0055, spreadR: 340, spreadK: 4.8, gapSame: 32, gapForeign: 54 },
    });
  }
  field.style.setProperty('--arch-packed-height', `${Math.ceil(bottom)}px`);
}
var gt=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function vt(i){let n=document.getElementById("bookReader"),r=document.getElementById("readerTitle"),f=document.getElementById("readerBody"),a=i.booksUrl||"data/books.json",g,h,I="index",E,S,o=new Map;for(let w of i.specimens)for(let b of[w.code,...w.alternateCodes??[]])o.set(b,w);let t=(w,b)=>{let M=document.createElement(w);return b!==void 0&&(M.textContent=b),M};function y(w,b,M){let x=t("button",w);return x.type="button",M&&(x.className=M),x.addEventListener("click",b),x}function R(){return g?Promise.resolve(g):(h||(h=fetch(a).then(w=>{if(!w.ok)throw new Error(`HTTP ${w.status}`);return w.json()}).then(w=>(g=w,w)).catch(w=>{throw h=null,w})),h)}function G({afterEscape:w=!1}={}){if(n.open){if(clearTimeout(S),gt()){n.classList.remove("is-open","is-closing"),n.close(),w&&i.restoreFocusAfterEscape(document.activeElement);return}n.classList.remove("is-open"),n.classList.add("is-closing"),S=setTimeout(()=>{n.classList.remove("is-closing"),n.open&&n.close(),w&&i.restoreFocusAfterEscape(document.activeElement)},220)}}async function P(w=I,b=E){if(clearTimeout(S),n.classList.remove("is-closing"),I=String(w),E=b,n.open?n.classList.add("is-open"):(n.showModal(),requestAnimationFrame(()=>n.classList.add("is-open"))),!g){let M=t("p","\u6B63\u5728\u52A0\u8F7D\u6863\u6848\u2026");M.className="reader-status",f.replaceChildren(M);try{await R()}catch{let $=t("div");$.className="reader-error-box",$.append(t("p","\u7F16\u53F7\u6863\u6848\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002"),y("\u91CD\u65B0\u52A0\u8F7D",()=>P(I,E),"hud-pill-outline")),f.replaceChildren($);return}}K()}function Y(w){f.replaceChildren(...w),f.scrollTop=0,gt()||(f.classList.remove("is-fading"),f.offsetWidth,f.classList.add("is-fading"))}function K(){if(I==="index")return Q();let w=g.books.find(b=>String(b.id)===I);w&&X(w)}function Q(){let w=t("span","L-number");w.className="atlas-latin",r.replaceChildren(w,"\u7F16\u53F7");let b=g.records.filter(N=>/^L\d/i.test(N.code)),M=["code","name","scientific","origin"],x=t("table");x.className="reader-table reader-number-table";let $=x.createTHead().insertRow();["\u7F16\u53F7","\u4E2D\u6587\u540D","\u5B66\u540D","\u4EA7\u5730"].forEach(N=>{let U=t("th",N);U.scope="col",$.append(U)});let T=x.createTBody();for(let N of b){let U=T.insertRow(),H=o.get(N.code);for(let _ of M){let z=U.insertCell();(_==="code"||_==="scientific")&&(z.className=`reader-${_}`),_==="code"&&H?z.append(y(N.code,()=>{G(),i.openSpecimen(H.id)})):z.textContent=_==="name"?(H?.nameZh??N.name).replaceAll("异形",""):_==="scientific"?(H?.scientificName??N.scientific.replace(/\s*\([^()]*\b\d{4}\b[^()]*\)\s*$/,"").replace(/\s*\bL(?:DA)?\d+[a-z]?\b/gi,"").trim()):N[_]}}Y([x])}function X(w){let b=Math.max(0,w.pages.findIndex(_=>_.number===E)),M=w.pages[b];E=M.number,r.textContent=w.title;let x=t("select");x.setAttribute("aria-label","\u9009\u62E9 PDF \u9875\u7801"),w.pages.forEach(_=>{let z=t("option",`PDF P.${String(_.number).padStart(2,"0")} ${_.label}`);z.value=_.number,x.append(z)}),x.value=E,x.addEventListener("change",()=>P(w.id,Number(x.value)));let $=y("\u4E0A\u4E00\u9875",()=>P(w.id,w.pages[b-1].number)),T=y("\u4E0B\u4E00\u9875",()=>P(w.id,w.pages[b+1].number));$.disabled=b===0,T.disabled=b===w.pages.length-1;let N=t("div");N.className="reader-pager",N.append($,x,T);let U=t("article");U.className="reader-page";let H=t("h3",`PDF P.${String(M.number).padStart(2,"0")} ${M.label}`);if(b===0&&w.intro){let _=t("details");_.append(t("summary","\u672C\u518C\u6536\u5F55\u8BF4\u660E"),O(w.intro)),U.append(_)}U.append(H,O(M.markdown)),Y([N,U])}function O(w){let b=document.createDocumentFragment(),M=w.split(`
`);for(let x=0;x<M.length;x+=1){let $=M[x].trim();if(!(!$||$==="---"))if($.startsWith("|")){let T=t("table");T.className="reader-table";let N;for(;x<M.length&&M[x].trim().startsWith("|");){let U=M[x].trim().split("|").slice(1,-1).map(H=>H.trim());if(!U.every(H=>/^:?-+:?$/.test(H))){let H=T.insertRow();U.forEach((_,z)=>{let ae=t(N?"td":"th",_);N?.[z]==="\u7F16\u53F7"&&(ae.className="reader-code"),N?.[z]==="\u5B66\u540D"&&(ae.className="reader-scientific"),H.append(ae)}),N??(N=U)}x+=1}b.append(T),x-=1}else{let T=$.match(/^#{1,6}\s+(.+)$/);b.append(t(T?"h4":"p",(T?.[1]||$).replace(/^>\s*/,"").replace(/\*\*|`/g,"")))}}return b}return document.getElementById("openBooksBtn").addEventListener("click",()=>P("index",null)),document.getElementById("closeBooksBtn").addEventListener("click",()=>G()),n.addEventListener("click",w=>{w.target===n&&G()}),n.addEventListener("cancel",w=>{w.preventDefault(),G({afterEscape:!0})}),{open:P,close:G,warm:()=>R().catch(()=>{})}}
export {we as MAP_FRAME, je as CORE_RIVERS, Xe as RIVER_LABELS, He as FEATURED_REACHES, qe as project, et as riverCurve, nt as createBasinCamera, it as resolveSpecimenCare, displayScientificName, re as preloadDetailArt, scheduleDetailArtPreload, cancelDetailArtPreload, $e as createFishImage, pe as startHoverSwim, fe as leaveHoverSwim, Ie as stopHoverSwim, mt as liveSourceRect, Ue as cancelFishFlight, Ye as flyFishToDetail, ut as mountDetailSwim, ht as stopDetailSwim, layoutIndex, vt as createBookReader, Ce as reducedMotion};
