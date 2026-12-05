import{c as e,d as t,o as n}from"./index-CHSSSHLk.js";import{a as r,i,n as a,r as o,t as s}from"./react-three-fiber.esm-BDtCLk4o.js";var c=t(e(),1),l=n(),u=`
  attribute vec3 aTarget;
  attribute vec3 aScatter;
  attribute float aSeed;
  uniform float uForm;      // 0 = scattered, 1 = forms the name
  uniform float uPixel;
  varying float vSeed;
  varying float vMix;

  void main() {
    // particles arrive slightly staggered so the name "draws in" rather than pops
    float f = clamp(uForm * 1.25 - aSeed * 0.25, 0.0, 1.0);
    vec3 p = mix(aScatter, aTarget, f);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * mix(1.6, 1.0, f) * (10.0 / -mv.z);
    vSeed = aSeed;
    vMix = f;
  }
`,d=`
  varying float vSeed;
  varying float vMix;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.15, length(c));
    vec3 lime = vec3(0.78, 0.94, 0.24);
    vec3 warm = vec3(1.0, 0.42, 0.24);
    vec3 paper = vec3(0.95, 0.94, 0.9);
    vec3 col = mix(mix(lime, warm, step(0.86, vSeed)), paper, 0.45 + (1.0 - vMix) * 0.4);
    gl_FragColor = vec4(col, a * (0.45 + 0.55 * vMix));
  }
`;function f(e,t,n){let r=1600,i=document.createElement(`canvas`);i.width=r,i.height=300;let a=i.getContext(`2d`,{willReadFrequently:!0});if(!a)return new Float32Array;a.fillStyle=`#fff`,a.textAlign=`center`,a.textBaseline=`middle`,a.font=`800 200px "Bricolage Grotesque", system-ui, sans-serif`,a.fillText(e,r/2,150);let o=a.getImageData(0,0,r,300).data,s=(e,t)=>o[(t*r+e)*4+3]>140,c=0;for(let e=0;e<300;e+=2)for(let t=0;t<r;t+=2)s(t,e)&&c++;let l=Math.max(2,Math.round(2*Math.sqrt(c/t))),u=[];for(let e=0;e<300;e+=l)for(let t=e/l%2?l/2:0;t<r;t+=l){let n=Math.floor(t);s(n,e)&&u.push(n,e)}let d=n/r,f=u.length/2,p=new Float32Array(f*3);for(let e=0;e<f;e++)p[e*3]=(u[e*2]-r/2)*d,p[e*3+1]=-(u[e*2+1]-150)*d+.9,p[e*3+2]=0;return p}function p({count:e,reduced:t,formed:n}){let{viewport:s}=o(),p=(0,c.useRef)(null),m=(0,c.useRef)(0),[g,_]=(0,c.useState)(!1);(0,c.useEffect)(()=>{let e=!0;return document.fonts.load(`800 200px "Bricolage Grotesque"`).catch(()=>void 0).finally(()=>e&&_(!0)),()=>{e=!1}},[]);let v=Math.round(s.width*4)/4,y=(0,c.useMemo)(()=>{let t=f(`RITISH SHARMA`,e,Math.min(v*.88,15)),n=t.length/3,a=new Float32Array(n*3),o=new Float32Array(n);for(let e=0;e<n;e++){let n=t[e*3],r=t[e*3+1],i=2+Math.random()*6;a[e*3]=n*i+(Math.random()-.5)*6,a[e*3+1]=r*i+(Math.random()-.5)*6,a[e*3+2]=-6-Math.random()*30,o[e]=Math.random()}let s=new r;return s.setAttribute(`position`,new i(t,3)),s.setAttribute(`aTarget`,new i(t,3)),s.setAttribute(`aScatter`,new i(a,3)),s.setAttribute(`aSeed`,new i(o,1)),s},[e,v,g]);(0,c.useEffect)(()=>()=>y.dispose(),[y]);let b=(0,c.useMemo)(()=>({uForm:{value:m.current},uPixel:{value:Math.min(window.devicePixelRatio,2)*2.4}}),[]);return a((e,r)=>{let i=p.current;if(i){if(t)m.current=+!!n;else{let t=n?h(Math.min(e.clock.elapsedTime/2,1)):0;m.current+=(t-m.current)*Math.min(r*(n?4:2.2),1)}i.uniforms.uForm.value=m.current}}),(0,l.jsx)(`points`,{geometry:y,children:(0,l.jsx)(`shaderMaterial`,{ref:p,vertexShader:u,fragmentShader:d,uniforms:b,transparent:!0,depthWrite:!1,blending:2})})}function m({count:e,reduced:t}){let n=(0,c.useRef)(null),o=(0,c.useMemo)(()=>{let t=new Float32Array(e*3);for(let n=0;n<e;n++)t[n*3]=(Math.random()-.5)*80,t[n*3+1]=(Math.random()-.5)*80,t[n*3+2]=-Math.random()*60-5;let n=new r;return n.setAttribute(`position`,new i(t,3)),n},[e]);return a(e=>{let r=n.current;r&&!t&&(r.rotation.z=e.clock.elapsedTime*.006,r.position.y=Math.sin(e.clock.elapsedTime*.05)*.6)}),(0,l.jsx)(`points`,{ref:n,geometry:o,children:(0,l.jsx)(`pointsMaterial`,{size:.06,color:`#e9e4d7`,transparent:!0,opacity:.7,sizeAttenuation:!0,depthWrite:!1})})}function h(e){return e<.5?4*e*e*e:1-(-2*e+2)**3/2}function g({reduced:e,lite:t,formed:n}){return(0,l.jsxs)(s,{className:`bg-canvas`,style:{position:`fixed`,inset:0,width:`100vw`,height:`100lvh`},dpr:[1,t?1.5:2],camera:{position:[0,0,10],fov:55},gl:{antialias:!1,powerPreference:`high-performance`},"aria-hidden":`true`,children:[(0,l.jsx)(m,{count:t?700:1800,reduced:e}),(0,l.jsx)(p,{count:t?4500:9e3,reduced:e,formed:n})]})}export{g as default};