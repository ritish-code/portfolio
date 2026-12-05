import{c as e,d as t,n,o as r,t as i}from"./index-CHSSSHLk.js";import{t as a}from"./Lab-CrqfiR_C.js";import{t as o}from"./useInView-CvNDID1N.js";var s=t(e(),1),c=r(),l=[{v:`7`,year:`2018`,title:`NgModules everywhere`,code:`@NgModule({
  declarations: [DashboardComponent],
  imports: [CommonModule, HttpModule],
})
export class DashboardModule {}

this.http.get(url).map(res => res.json())`,unlocked:[`View Engine renderer`,`RxJS 6 pipeable migration pending`]},{v:`9`,year:`2020`,title:`Ivy arrives`,code:`// Ivy renderer: smaller, faster builds
this.http.get<User[]>(url).pipe(
  map(users => users.filter(u => u.active)),
  catchError(this.handle),
)`,unlocked:[`Ivy compiler & renderer`,`Typed HttpClient`,`Better tree shaking`]},{v:`12`,year:`2021`,title:`Strict by default`,code:`"strict": true,
"strictTemplates": true

user$!: Observable<User | null>;`,unlocked:[`Strict templates catch bugs at build time`,`Webpack 5`,`Nullish coalescing in templates`]},{v:`14`,year:`2022`,title:`Typed forms & standalone (preview)`,code:`form = new FormGroup({
  email: new FormControl<string>('', { nonNullable: true }),
});

@Component({ standalone: true, imports: [NgIf] })`,unlocked:[`Typed reactive forms`,`inject() function`,`Standalone components (preview)`]},{v:`15`,year:`2022`,title:`Standalone, stable`,code:`bootstrapApplication(AppComponent, {
  providers: [provideRouter(routes), provideHttpClient()],
});

export const authGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn();`,unlocked:[`Standalone APIs stable`,`Functional guards`,`Directive composition`]}],u=3600;function d({reduced:e}){let[t,r]=o(.5),[d,f]=(0,s.useState)(0),[p,m]=(0,s.useState)(!e),h=l[d],g=p&&r;(0,s.useEffect)(()=>{if(!g)return;let e=window.setTimeout(()=>f(e=>(e+1)%l.length),u);return()=>window.clearTimeout(e)},[g,d]);let _=e=>{m(!1),f(e)},v=d/(l.length-1)*100;return(0,c.jsx)(a,{id:`timemachine`,title:`Angular 7 → 15 time machine`,children:(0,c.jsxs)(`div`,{ref:t,className:`tm`,children:[(0,c.jsxs)(`div`,{className:`tm-controls`,children:[(0,c.jsx)(`button`,{className:`btn tm-play`,onClick:()=>m(e=>!e),"aria-pressed":p,children:p?`❚❚ Pause`:`▶ Play`}),(0,c.jsx)(`span`,{className:`dim mono tm-hint`,children:p?`Auto-playing · tap a version`:`Paused · drag or tap a version`})]}),(0,c.jsxs)(`div`,{className:`tm-rail`,children:[(0,c.jsx)(`div`,{className:`tm-track`,"aria-hidden":`true`,children:(0,c.jsx)(i.div,{className:`tm-fill`,animate:{width:`${v}%`},transition:{type:`spring`,stiffness:120,damping:20}})}),(0,c.jsx)(`input`,{type:`range`,min:0,max:l.length-1,step:1,value:d,onChange:e=>_(Number(e.target.value)),"aria-label":`Angular version`,"aria-valuetext":`Angular ${h.v}`}),(0,c.jsx)(`div`,{className:`tm-ticks mono`,children:l.map((e,t)=>(0,c.jsxs)(`button`,{className:t===d?`now`:t<d?`on`:``,onClick:()=>_(t),"aria-label":`Angular ${e.v}`,children:[`v`,e.v]},e.v))}),g&&(0,c.jsx)(`div`,{className:`tm-timer`,"aria-hidden":`true`,children:(0,c.jsx)(`span`,{style:{animationDuration:`${u}ms`}},d)})]}),(0,c.jsx)(n,{mode:`wait`,children:(0,c.jsxs)(i.div,{className:`tm-card`,initial:{opacity:0,x:24,filter:`blur(6px)`},animate:{opacity:1,x:0,filter:`blur(0px)`},exit:{opacity:0,x:-24,filter:`blur(6px)`},transition:{duration:.35},children:[(0,c.jsxs)(`div`,{className:`tm-title`,children:[(0,c.jsxs)(`span`,{className:`tm-v`,children:[`v`,h.v]}),(0,c.jsxs)(`span`,{children:[h.title,` `,(0,c.jsxs)(`span`,{className:`dim mono`,children:[`· `,h.year]})]})]}),(0,c.jsx)(`pre`,{className:`code`,children:(0,c.jsx)(`code`,{children:h.code})}),(0,c.jsx)(`ul`,{className:`chips`,children:h.unlocked.map(e=>(0,c.jsx)(`li`,{children:e},e))})]},h.v)})]})})}export{d as default};