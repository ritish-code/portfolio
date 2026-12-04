import{i as e,n as t,s as n,t as r}from"./index-CVN8fmW0.js";import{a as i,i as a,n as o,r as s,t as c}from"./react-three-fiber.esm-Cvn4Dthm.js";var l=n(e(),1),u=r(),d=`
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
`,f=`
  varying float vSeed;
  varying float vMix;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.15, length(c));
    vec3 teal = vec3(0.37, 0.95, 0.84);
    vec3 violet = vec3(0.61, 0.48, 1.0);
    vec3 white = vec3(0.95, 0.95, 1.0);
    vec3 col = mix(mix(teal, violet, vSeed), white, 0.35 + (1.0 - vMix) * 0.4);
    gl_FragColor = vec4(col, a * (0.45 + 0.55 * vMix));
  }
`;function p(e,t,n){let r=1600,i=document.createElement(`canvas`);i.width=r,i.height=300;let a=i.getContext(`2d`,{willReadFrequently:!0});if(!a)return new Float32Array;a.fillStyle=`#fff`,a.textAlign=`center`,a.textBaseline=`middle`,a.font=`700 200px "Space Grotesk", system-ui, sans-serif`,a.fillText(e,r/2,150);let o=a.getImageData(0,0,r,300).data,s=(e,t)=>o[(t*r+e)*4+3]>140,c=0;for(let e=0;e<300;e+=2)for(let t=0;t<r;t+=2)s(t,e)&&c++;let l=Math.max(2,Math.round(2*Math.sqrt(c/t))),u=[];for(let e=0;e<300;e+=l)for(let t=e/l%2?l/2:0;t<r;t+=l){let n=Math.floor(t);s(n,e)&&u.push(n,e)}let d=n/r,f=u.length/2,p=new Float32Array(f*3);for(let e=0;e<f;e++)p[e*3]=(u[e*2]-r/2)*d,p[e*3+1]=-(u[e*2+1]-150)*d+.9,p[e*3+2]=0;return p}function m({count:e,reduced:n}){let{viewport:r}=s(),c=(0,l.useRef)(null),m=(0,l.useRef)(+!!n),[h,_]=(0,l.useState)(!1);(0,l.useEffect)(()=>{let e=!0;return document.fonts.load(`700 200px "Space Grotesk"`).catch(()=>void 0).finally(()=>e&&_(!0)),()=>{e=!1}},[]);let v=Math.round(r.width*4)/4,y=(0,l.useMemo)(()=>{let t=p(`RITISH SHARMA`,e,Math.min(v*.88,15)),n=t.length/3,r=new Float32Array(n*3),o=new Float32Array(n);for(let e=0;e<n;e++){let n=t[e*3],i=t[e*3+1],a=2+Math.random()*6;r[e*3]=n*a+(Math.random()-.5)*6,r[e*3+1]=i*a+(Math.random()-.5)*6,r[e*3+2]=-6-Math.random()*30,o[e]=Math.random()}let s=new i;return s.setAttribute(`position`,new a(t,3)),s.setAttribute(`aTarget`,new a(t,3)),s.setAttribute(`aScatter`,new a(r,3)),s.setAttribute(`aSeed`,new a(o,1)),s},[e,v,h]);(0,l.useEffect)(()=>()=>y.dispose(),[y]);let b=(0,l.useMemo)(()=>({uForm:{value:m.current},uPixel:{value:Math.min(window.devicePixelRatio,2)*2.4}}),[]);return o((e,r)=>{let i=c.current;if(!i)return;let a=n?1:Math.min(e.clock.elapsedTime/2,1),o=1-Math.min(t.progress/.1,1),s=g(a)*o;m.current+=(s-m.current)*Math.min(r*4,1),i.uniforms.uForm.value=m.current}),(0,u.jsx)(`points`,{geometry:y,children:(0,u.jsx)(`shaderMaterial`,{ref:c,vertexShader:d,fragmentShader:f,uniforms:b,transparent:!0,depthWrite:!1,blending:2})})}function h({count:e}){let n=(0,l.useRef)(null),r=(0,l.useMemo)(()=>{let t=new Float32Array(e*3);for(let n=0;n<e;n++)t[n*3]=(Math.random()-.5)*80,t[n*3+1]=(Math.random()-.5)*80,t[n*3+2]=-Math.random()*60-5;let n=new i;return n.setAttribute(`position`,new a(t,3)),n},[e]);return o(()=>{let e=n.current;e&&(e.position.z=t.progress*40)}),(0,u.jsx)(`points`,{ref:n,geometry:r,children:(0,u.jsx)(`pointsMaterial`,{size:.06,color:`#cfd2ff`,transparent:!0,opacity:.7,sizeAttenuation:!0,depthWrite:!1})})}function g(e){return e<.5?4*e*e*e:1-(-2*e+2)**3/2}function _({reduced:e,lite:t}){return(0,u.jsxs)(c,{className:`bg-canvas`,style:{position:`fixed`,inset:0,width:`100vw`,height:`100lvh`},dpr:[1,t?1.5:2],camera:{position:[0,0,10],fov:55},gl:{antialias:!1,powerPreference:`high-performance`},"aria-hidden":`true`,children:[(0,u.jsx)(h,{count:t?700:1800}),(0,u.jsx)(m,{count:t?4500:9e3,reduced:e})]})}export{_ as default};