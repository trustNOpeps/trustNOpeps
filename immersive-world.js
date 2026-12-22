
/* haammkaki Interactive World / original procedural artwork, no borrowed 3D models. */
(() => {
  'use strict';
  const chapters = [...document.querySelectorAll('[data-scene]')];
  const viewportCanvas = document.getElementById('world-canvas');
  const progress = document.getElementById('reading-progress');
  const desktopLinks = [...document.querySelectorAll('.progress-rail a, .nav-links a, .mobile-navigation nav a')];
  const mobileMenu = document.querySelector('.mobile-navigation');
  const siteHeader = document.querySelector('.site-header');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = preference.matches;
  const motionControl = document.getElementById('motion-control');
  let paused = false;
  let resume = () => {};
  function syncMotion() {
    reducedMotion = preference.matches;
    if (!reducedMotion) startDesktop();
    motionControl.hidden = reducedMotion || mobileExhibits.matches || !document.body.classList.contains('world-ready');
    motionControl.textContent = paused ? 'Resume 3D' : 'Pause 3D';
    resume();
  }
  motionControl.onclick = () => { paused = !paused; syncMotion(); };
  const mobileExhibits = window.matchMedia('(max-width: 900px), (pointer: coarse) and (max-width: 1100px)');
  let activeIndex = -1;
  let goalPosition = 0;
  let wakeDesktop = null;
  let scrollQueued = false;
  const clamp = (x,a,b) => Math.max(a, Math.min(b,x));
  const smooth = t => t*t*(3-2*t);
  // Scroll-linked reveal for the first 3D scene after the full-width galleries.
  const conceptsIndex = chapters.findIndex(chapter => chapter.id === 'concepts');
  let conceptsReveal = 0;

  function readScroll() {
    scrollQueued = false;
    const mid = window.scrollY + window.innerHeight * .48;
    // Keep each exhibit still while its chapter is being read.
    const transition = window.innerHeight * .20;
    goalPosition = 0;
    for (let i = 1; i < chapters.length; i++) {
      const distance = mid - chapters[i].offsetTop;
      if (distance <= -transition) break;
      goalPosition = i - 1 + smooth(clamp((distance + transition) / (2 * transition), 0, 1));
    }
    const nearest=clamp(Math.round(goalPosition),0,chapters.length-1);
    // Fade the exhibit before the gallery pauses rendering. Keep its camera steady.
    const remaining = (chapters[1].offsetTop - window.scrollY) / window.innerHeight;
    const heroOpacity = smooth(clamp((remaining - .52) / .42, 0, 1));
    // The copy and exhibit swap sides between long-form chapters. Fade in
    // place instead of moving the camera across the reading column.
    const phase = Math.abs(goalPosition - nearest);
    const opacity = nearest === 0 ? heroOpacity : 1 - smooth(clamp(phase * 2, 0, 1));
    viewportCanvas.style.setProperty('--exhibit-opacity', opacity.toFixed(4));
    const lift = nearest === 0 ? Math.min(0, remaining - 1) * window.innerHeight : 0;
    viewportCanvas.style.transform = lift ? 'translateY(' + lift + 'px)' : '';
    if (conceptsIndex >= 0) {
      // Start fully hidden at the Creative -> Concepts scene change.
      // Progress from 48% to 12% of viewport height as the user scrolls:
      // the scene gently appears instead of abruptly popping into place.
      const chapterTop = chapters[conceptsIndex].getBoundingClientRect().top;
      const distance = Math.max(1, window.innerHeight * .36);
      conceptsReveal = smooth(clamp((window.innerHeight * .48 - chapterTop) / distance, 0, 1));
    }
    if (nearest!==activeIndex) {
      activeIndex=nearest;
      const currentId=chapters[nearest].id;
      desktopLinks.forEach(a=>{
        if(a.hash==='#'+currentId)a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    }
    const denominator=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
    progress.style.transform='scaleX('+clamp(window.scrollY/denominator,0,1)+')';
    wakeDesktop?.();
  }
  function enqueueRead(){
    if(!scrollQueued){scrollQueued=true;requestAnimationFrame(readScroll);}
  }
  window.addEventListener('scroll',enqueueRead,{passive:true});
  window.addEventListener('resize',enqueueRead,{passive:true});
  new ResizeObserver(enqueueRead).observe(document.querySelector('main'));
  // Anchor jumps focus the actual reading content at every viewport size.
  // Natural scrolling preserves the uninterrupted 3D scene composition.
  function navigateToAnchor(hash, behavior = 'smooth') {
    if (!hash || !hash.startsWith('#')) return false;
    const target = document.getElementById(hash.slice(1));
    if (!target) return false;
    const phone = window.innerWidth <= 900;
    const destination = target.classList.contains('chapter')
      ? ((phone && window.innerWidth <= 710 && window.innerHeight >= 540 && target.querySelector('.mobile-exhibit')) || target.querySelector('.content') || target)
      : target;
    const headerHeight = siteHeader?.getBoundingClientRect().height || (phone ? 67 : 77);
    const gap = phone ? 20 : 34;
    const top = hash === '#top' ? 0
      : destination.getBoundingClientRect().top + window.scrollY - headerHeight - gap;
    const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({
      top: clamp(Math.round(top), 0, maximum),
      behavior: reducedMotion ? 'auto' : behavior
    });
    return true;
  }
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const hash = anchor.getAttribute('href');
      if (!navigateToAnchor(hash)) return;
      event.preventDefault();
      if (location.hash !== hash) history.pushState(null, '', hash);
      if (mobileMenu?.open) mobileMenu.open = false;
      const target = document.getElementById(hash.slice(1));
      const heading = document.getElementById(target.getAttribute('aria-labelledby'));
      const focusTarget = heading || target;
      if (!focusTarget.hasAttribute('tabindex')) focusTarget.tabIndex = -1;
      focusTarget.focus({ preventScroll: true });
    });
  });
  function restoreHashPosition() {
    if (location.hash) navigateToAnchor(location.hash, 'instant');
  }
  window.addEventListener('popstate', () => {
    navigateToAnchor(location.hash || '#top', 'instant');
  });
  window.addEventListener('hashchange', restoreHashPosition);
  window.addEventListener('load', restoreHashPosition, { once: true });
  if (document.readyState === 'complete') requestAnimationFrame(restoreHashPosition);
  mobileMenu?.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary')?.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (mobileMenu?.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
  });
  enqueueRead();

  mobileMenu?.addEventListener('focusout', event => {
    if (event.relatedTarget && !mobileMenu.contains(event.relatedTarget)) mobileMenu.open = false;
  });
  if (!viewportCanvas || !window.WebGLRenderingContext) return;

  let desktopStarted = false;
  function startDesktop() {
    if (desktopStarted || reducedMotion || mobileExhibits.matches) return;
    desktopStarted = true;
    import('./three.r170.js').then(THREE => {
    const spacing = 12;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0b1116,19,40);
    const camera = new THREE.PerspectiveCamera(40,1,.1,100);
    const renderer=new THREE.WebGLRenderer({canvas:viewportCanvas,antialias:true,powerPreference:'low-power',alpha:true});
    renderer.setClearColor(0x0b1116,0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.45;
    scene.add(new THREE.HemisphereLight(0xeaf8ee,0x28403a,2.25));
    const key=new THREE.DirectionalLight(0xffffff,3.45);
    key.position.set(2,8,8);scene.add(key);
    const rim=new THREE.DirectionalLight(0xbba7f0,2.2);
    rim.position.set(-6,3,-6);scene.add(rim);

    const materials={
      dark:new THREE.MeshStandardMaterial({color:0x202c2d,roughness:.42,metalness:.3}),
      steel:new THREE.MeshStandardMaterial({color:0x788b82,roughness:.35,metalness:.75}),
      pale:new THREE.MeshStandardMaterial({color:0xdee4d8,roughness:.75,metalness:.04}),
      lime:new THREE.MeshStandardMaterial({color:0xc4f06b,roughness:.55,metalness:.08}),
      lavender:new THREE.MeshStandardMaterial({color:0xb3a0e7,roughness:.5,metalness:.2}),
      copper:new THREE.MeshStandardMaterial({color:0xc28d70,roughness:.48,metalness:.54}),
      glass:new THREE.MeshStandardMaterial({color:0x8fb5a9,transparent:true,opacity:.62,roughness:.16,metalness:.26,side:THREE.DoubleSide}),
      screen:new THREE.MeshStandardMaterial({color:0x8bd2b5,emissive:0x286446,emissiveIntensity:.4,roughness:.76}),
      edge:new THREE.LineBasicMaterial({color:0x71978c,transparent:true,opacity:.37}),
      grid:new THREE.LineBasicMaterial({color:0x597067,transparent:true,opacity:.26})
    };
    const worlds=[];
    const moving=[];
    const B=(parent,material,w,h,d,x=0,y=0,z=0)=>{
      const ob=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
      ob.position.set(x,y,z);parent.add(ob);return ob;
    };
    const C=(parent,material,r,h,x=0,y=0,z=0)=>{
      const ob=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),material);
      ob.position.set(x,y,z);parent.add(ob);return ob;
    };
    const S=(parent,material,r,x=0,y=0,z=0)=>{
      const ob=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),material);
      ob.position.set(x,y,z);parent.add(ob);return ob;
    };
    const T=(parent,material,r,t,x=0,y=0,z=0)=>{
      const ob=new THREE.Mesh(new THREE.TorusGeometry(r,t,12,80),material);
      ob.position.set(x,y,z);parent.add(ob);return ob;
    };
    const E=(parent,w,h,d,x,y,z)=>{
      const mesh=B(parent,materials.dark,w,h,d,x,y,z);
      const wire=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),materials.edge);
      mesh.add(wire);return mesh;
    };
    const path=(parent,material,points,r=.022)=>{
      const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),40,r,8,false);
      const ob=new THREE.Mesh(geo,material);parent.add(ob);return ob;
    };
    const gear=(parent,r,n,material,x,y,z)=>{
      const shape=new THREE.Shape();
      for(let i=0;i<n*4;i++){
        const ang=2*Math.PI*i/(n*4);
        const out=(i%4===1||i%4===2)?1.16:1.0;
        const px=r*out*Math.cos(ang),py=r*out*Math.sin(ang);
        if(!i)shape.moveTo(px,py);else shape.lineTo(px,py);
      }
      shape.closePath();
      const hole=new THREE.Path();hole.absarc(0,0,r*.28,0,2*Math.PI,true);shape.holes.push(hole);
      const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelThickness:.024,bevelSize:.022,bevelSegments:1,steps:1}),material);
      mesh.position.set(x,y,z);parent.add(mesh);moving.push({mesh,speed:x>.4?-0.28:.2});return mesh;
    };

    function stage(i){
      const root=new THREE.Group();root.position.x=i*spacing;
      const art=new THREE.Group();root.add(art);scene.add(root);
      worlds.push({root,art});
      const ring=T(art,new THREE.MeshBasicMaterial({color:0x5c7a6b,transparent:true,opacity:.25}),3.2,.008,0,-1.7,0);ring.rotation.x=Math.PI/2;
      const plinth=C(art,materials.dark,2.35,.13,0,-1.82,0);
      plinth.material=materials.dark;
      const gridLines=new THREE.Group();art.add(gridLines);
      for(let k=-5;k<=5;k++){
        const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(k*.4,-1.72,-2.45),new THREE.Vector3(k*.4,-1.72,2.45)]);
        gridLines.add(new THREE.Line(geo,materials.grid));
      }
      for(let k=-5;k<=5;k++){
        const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.45,-1.72,k*.4),new THREE.Vector3(2.45,-1.72,k*.4)]);
        gridLines.add(new THREE.Line(geo,materials.grid));
      }
      return art;
    }

    // 00: The author's desk, deliberately constructed from geometric primitives.
    {
      const g=stage(0);
      B(g,materials.steel,5.1,.16,2.8,0,-.82,0);
      B(g,materials.dark,2.55,1.55,.18,-.8,.27,-.61);
      B(g,materials.screen,2.29,1.26,.021,-.8,.31,-.49);
      B(g,materials.dark,.12,.65,.13,-.8,-.68,-.6);
      B(g,materials.dark,.86,.06,.66,-.8,-.74,-.58);
      for(let i=0;i<6;i++)B(g,i%3===0?materials.lime:materials.pale,1.76-i*.14,.024,.024,-.86,.72-i*.17,-.46);
      const keyboard=B(g,materials.dark,1.85,.1,.7,-.8,-.68,.9);keyboard.rotation.y=.11;
      for(let r=0;r<3;r++)for(let c=0;c<8;c++)B(g,c<2&&r===0?materials.lavender:materials.pale,.16,.013,.13,-1.48+c*.195,-.612,.65+r*.21);
      gear(g,.47,11,materials.steel,1.55,.4,.4);
      gear(g,.28,9,materials.lavender,2.25,.0,.5);
      const paper=B(g,materials.pale,.63,.025,.84,1.49,-.70,1.05);paper.rotation.y=-.16;
      B(g,materials.lime,.4,.018,.018,1.49,-.67,.83);
      const cup=C(g,materials.copper,.25,.52,1.94,-.46,-.82);
      C(g,materials.dark,.19,.02,1.94,-.18,-.82);
    }
    // 01: tensile test fixture, an engineering object rather than generic floating shapes.
    {
      const g=stage(1);
      B(g,materials.dark,3.5,.35,2.1,0,-1.52,0);
      B(g,materials.steel,3.4,.25,1.8,0,1.76,0);
      for(const x of [-1.42,1.42]){
        C(g,materials.steel,.105,3.05,x,.11,0);
        C(g,materials.copper,.18,.18,x,1.44,0);
      }
      const head=B(g,materials.dark,2.67,.49,1.1,0,1.03,0);
      E(g,2.25,.22,.76,0,.64,0);
      C(g,materials.steel,.29,.53,0,.24,0);
      C(g,materials.steel,.29,.53,0,-1.07,0);
      C(g,materials.lime,.075,1.27,0,-.41,0);
      for(let i=0;i<6;i++)B(g,materials.lavender,.14,.035,.025,-1.01+i*.39,.68,.62);
      const dial=C(g,materials.pale,.41,.055,1.37,.6,.89);dial.rotation.x=Math.PI/2;
      const dialR=T(g,materials.copper,.33,.022,1.37,.62,.93);
      const needle=B(g,materials.dark,.035,.45,.035,1.37,.62,.96);needle.rotation.z=.65;
      gear(g,.53,12,materials.steel,-1.32,-.52,.62);
    }
    // 02: a miniature digital playground with original block characters and CRT displays.
    {
      const g=stage(2);
      const floor=B(g,materials.dark,4.45,.19,2.9,0,-1.31,0);
      const positions=[[-1.3,.6,-.5],[.58,.45,-.95],[1.38,-.05,.69]];
      positions.forEach((p,i)=>{
        const box=B(g,materials.dark,1.24,1.15,.75,p[0],p[1],p[2]);
        box.rotation.y=(i-1)*.23;
        B(box,i===1?materials.lavender:materials.screen,.97,.77,.023,0,.1,.4);
        B(g,materials.steel,.095,.46,.17,p[0],p[1]-.78,p[2]);
        const foot=B(g,materials.steel,.68,.06,.4,p[0],p[1]-1.03,p[2]);foot.rotation.y=(i-1)*.23;
      });
      const robot=new THREE.Group();g.add(robot);robot.position.set(-.20,-.47,1.12);
      B(robot,materials.lavender,.75,.73,.65,0,0,0);
      B(robot,materials.pale,.58,.4,.04,0,.05,.35);
      for(const x of [-.16,.16])B(robot,materials.dark,.06,.09,.02,x,.07,.38);
      B(robot,materials.lime,.22,.045,.02,0,-.08,.39);
      B(robot,materials.steel,.07,.27,.07,0,.5,0);
      S(robot,materials.lime,.12,0,.67,0);
      for(const x of [-.29,.29])B(robot,materials.steel,.12,.29,.16,x,-.51,0);
      for(let i=0;i<8;i++) B(g,i%3===0?materials.lime:materials.lavender,.17,.17,.17,-1.85+i*.32,-.99,1.4);
    }
    // 03: editorial archive, physical books, presentation boards, and textile silhouette.
    {
      const g=stage(3);
      const first=B(g,materials.dark,1.64,2.25,.14,-1.4,.12,0);first.rotation.y=-.25;
      const cover=B(first,materials.copper,1.48,2.06,.012,0,0,.085);
      for(let j=0;j<6;j++) B(first,j%2?materials.pale:materials.dark,1.13,.07,.015,0,.76-j*.23,.102);
      const second=B(g,materials.pale,1.46,2.05,.21,.4,-.05,-.25);second.rotation.y=.21;
      const front=B(second,materials.dark,1.32,1.88,.013,0,0,.119);
      for(let j=0;j<4;j++)B(front,j===0?materials.lime:materials.lavender,.87,.085,.013,0,.62-j*.32,.022);
      const silhouette=new THREE.Shape();
      const coordinates=[[-.38,.78],[-.7,.58],[-1.04,.34],[-.75,-.12],[-.52,.04],[-.45,-.96],[.5,-.96],[.5,.04],[.76,-.12],[1.04,.34],[.7,.58],[.38,.78],[.18,.49],[-.18,.49]];
      coordinates.forEach((p,i)=>i?silhouette.lineTo(...p):silhouette.moveTo(...p));silhouette.closePath();
      const shirt=new THREE.Mesh(new THREE.ExtrudeGeometry(silhouette,{depth:.065,bevelEnabled:true,bevelThickness:.02,bevelSize:.015}),materials.lavender);
      shirt.position.set(1.47,-.14,.79);shirt.rotation.y=-.30;shirt.scale.set(.72,.72,.72);g.add(shirt);
      const book=C(g,materials.steel,.25,.35,1.8,-1.0,-.65);
      const lid=B(g,materials.lime,.48,.018,.3,1.8,-.81,-.65);
    }
    // 04: anonymous concepts rendered as abstract physical architecture and flow paths.
    {
      const g=stage(4);
      const buildings=[
        [-1.45,-.42,1.12,2.0,.98],
        [-.35,-.05,1.0,2.75,.96],
        [.93,-.54,1.3,1.66,1.04]
      ];
      buildings.forEach((b,i)=>{
        const mesh=E(g,b[2],b[3],b[4],b[0],b[1],0);
        for(let row=0;row<3;row++)for(let col=0;col<2;col++)
          B(g,i===0?materials.lime:materials.pale,.20,.21,.02,b[0]+(col-.5)*.42,b[1]+(row-1)*.47,b[4]/2+.02);
      });
      const pathways=[[-2.2,-1.56,1.0],[-1.1,-1.52,1.35],[.1,-1.55,1.10],[1.8,-1.55,.99]];
      path(g,materials.lime,pathways,.039);
      const node=S(g,materials.lavender,.24,1.95,-.9,1.25);
      const rail=B(g,materials.copper,3.5,.07,.08,.0,-1.32,1.45);
    }
    // 05: moving mechanical compass / lifelong learning, with calibrated marks.
    {
      const g=stage(5);
      const outer=T(g,materials.steel,1.66,.075,0,.15,0);outer.rotation.x=.14;
      const middle=T(g,materials.lavender,1.28,.045,0,.15,0);middle.rotation.y=.4;
      const inner=T(g,materials.lime,.82,.04,0,.15,0);inner.rotation.x=.3;
      const core=S(g,materials.dark,.7,0,.15,0);
      const axis=C(g,materials.steel,.07,3.2,0,.15,0);
      axis.rotation.z=Math.PI/2;
      const indicator=B(g,materials.pale,.17,2.35,.15,0,.15,.25);
      indicator.rotation.z=.6;
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        const tick=B(g,materials.copper,.12,.024,.025,1.95*Math.cos(a),.15+1.95*Math.sin(a),.21);
        tick.rotation.z=a;
      }
      moving.push({mesh:middle,speed:.05},{mesh:inner,speed:-.065,axis:'y'});
    }
    // 06: an open portal, with the full artwork group balanced left of the copy.

    {
      const g=stage(6);

      const portal=T(g,materials.steel,1.75,.15,0,.16,0);
      const inner=T(g,materials.lime,1.41,.044,0,.16,.08);
      const halo=T(g,materials.lavender,1.95,.025,0,.16,-.12);
      halo.rotation.y=.28;
      const arrow=B(g,materials.pale,1.85,.18,.12,0,.16,.32);
      arrow.rotation.z=Math.PI/4;
      const head=new THREE.ConeGeometry(.35,.7,4);
      const tip=new THREE.Mesh(head,materials.lime);
      tip.position.set(.73,.89,.33);tip.rotation.z=-Math.PI/4;g.add(tip);
      for(let i=0;i<12;i++){
        const a=(i/12)*2*Math.PI;
        S(g,i%3?materials.steel:materials.lavender,.065,2.3*Math.cos(a),.16+2.3*Math.sin(a),.01);
      }
    }

    const cameraPos=new THREE.Vector3();
    const cameraTarget=new THREE.Vector3();
    let effectivePosition=goalPosition;
    let lastTime=performance.now();
    let pointer={x:0,y:0};
    const rail = document.querySelector('.progress-rail');
    const layouts = chapters.map(chapter => {
      const content = chapter.querySelector('.content');
      return { content, gallery:chapter.classList.contains('showcase-chapter'), copyOnRight:content.parentElement.classList.contains('to-right') };
    });
    function onResize(){
      if (mobileExhibits.matches) return;
      camera.aspect=window.innerWidth/Math.max(1,window.innerHeight);
      camera.updateProjectionMatrix();
      const railBounds = rail.getBoundingClientRect();
      const rightEdge = railBounds.width ? railBounds.left - 12 : document.documentElement.clientWidth;
      layouts.forEach(layout => {
        const copy = layout.content.getBoundingClientRect();
        layout.left = layout.copyOnRight ? 0 : copy.right;
        layout.right = layout.copyOnRight ? copy.left : rightEdge;
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
      renderer.setSize(window.innerWidth,window.innerHeight,false);
      wakeDesktop?.();
    }
    window.addEventListener('resize',onResize,{passive:true});
    onResize();
    document.fonts?.ready.then(onResize);
    const copyObserver = new ResizeObserver(onResize);
    layouts.filter(layout => !layout.gallery).forEach(layout => copyObserver.observe(layout.content));
    window.addEventListener('pointermove',e=>{
      if(mobileExhibits.matches||reducedMotion||paused)return;
      pointer.x=clamp(e.clientX/window.innerWidth*2-1,-1,1);
      pointer.y=clamp(e.clientY/window.innerHeight*2-1,-1,1);
    },{passive:true});
    document.body.classList.add('world-ready');
    viewportCanvas.addEventListener('webglcontextlost', () => {
      document.body.classList.remove('world-ready');
      motionControl.hidden = true;
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    });
    viewportCanvas.addEventListener('webglcontextrestored', () => {
      document.body.classList.add('world-ready');
      syncMotion();
    });

    function renderDesktopColumn(index) {
      const current = layouts[index];
      const {left, right} = current;
      const width = right - left;
      if (current.gallery || width < 120) { viewportCanvas.style.visibility = 'hidden'; return; }
      const height = window.innerHeight;
      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setViewport(left, 0, width, height);
      // Keep the Concepts exhibit inside its own chapter, below the book gallery.
      const boundary = index > 0 && layouts[index - 1].gallery
        ? clamp(chapters[index].getBoundingClientRect().top, 0, height) : 0;
      renderer.setScissor(left, 0, width, height - boundary);
      renderer.setScissorTest(true);
      camera.aspect = width / height;
      // A 7.6-unit frame leaves a margin around the 6.4-unit display plinth.
      camera.zoom = Math.min(1, camera.aspect * 2 * 11 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / 7.6);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, window.innerWidth, height);
    }

    let animationFrame = 0;
    let galleryWasHidden = true;
    wakeDesktop = () => {
      if (document.body.classList.contains("world-ready") && !animationFrame && !document.hidden && !mobileExhibits.matches && !layouts[activeIndex]?.gallery) {
        animationFrame = requestAnimationFrame(loop);
      }
    };
    function loop(now){
      animationFrame = 0;
      if (document.hidden || mobileExhibits.matches || !document.body.classList.contains('world-ready')) return;
      if (activeIndex < 0) { enqueueRead(); return; }
      const dt=Math.min(.045,(now-lastTime)/1000||.016);
      lastTime=now;
      // Galleries now use project previews; their old 3D exhibits are retired.
      if (activeIndex >= 0 && layouts[activeIndex].gallery) {
        viewportCanvas.classList.remove('world-entering-concepts');
        viewportCanvas.style.removeProperty('--concept-reveal');
        viewportCanvas.style.visibility = 'hidden';
        galleryWasHidden = true;
        return;
      }
      // Unlike hard visibility switching, this scrubbed fade responds to
      // actual scroll distance and reverses naturally when scrolling upward.
      const revealingConcepts = activeIndex === conceptsIndex && conceptsIndex > 0
        && layouts[conceptsIndex - 1].gallery;
      if (revealingConcepts) {
        viewportCanvas.style.setProperty('--concept-reveal', conceptsReveal.toFixed(4));
        viewportCanvas.classList.add('world-entering-concepts');
      } else {
        viewportCanvas.classList.remove('world-entering-concepts');
        viewportCanvas.style.removeProperty('--concept-reveal');
      }
      const enteringFromGallery = galleryWasHidden || effectivePosition !== activeIndex;
      galleryWasHidden = false;
      effectivePosition = activeIndex;
      viewportCanvas.style.visibility = 'visible';
      const interpolatedX = activeIndex * spacing;
      const desiredPosition=new THREE.Vector3(interpolatedX+3.4+pointer.x*.23, 3.65+pointer.y*.15,11.6);
      const desiredTarget=new THREE.Vector3(interpolatedX,-.20,0);
      if (revealingConcepts) {
        // Subtle camera ease-in preserves the original artwork and composition.
        desiredPosition.z += (1 - conceptsReveal) * .9;
        desiredPosition.y += (1 - conceptsReveal) * .16;
      }
      if (enteringFromGallery || paused || reducedMotion) { cameraPos.copy(desiredPosition); cameraTarget.copy(desiredTarget); }
      cameraPos.lerp(desiredPosition,Math.min(1,dt*5.6));
      cameraTarget.lerp(desiredTarget,Math.min(1,dt*5.6));
      camera.position.copy(cameraPos);camera.lookAt(cameraTarget);
      for(let i=0;i<worlds.length;i++){
        worlds[i].root.visible=!layouts[i].gallery && Math.abs(effectivePosition-i)<.995;
        const distance=Math.abs(effectivePosition-i);
        const weight=Math.max(0,1-distance);
        worlds[i].art.rotation.y=(i%2?-.18:.13)+effectivePosition*.06+pointer.x*.012;
        worlds[i].art.position.y=(paused||reducedMotion?0:Math.sin(now*.0004+i*.7)*.055)*weight;
      }
      if(!reducedMotion && !paused){moving.forEach(({mesh,speed,axis})=>{
        if(axis==='y')mesh.rotation.y+=dt*speed;
        else mesh.rotation.z+=dt*speed;
      });}
      renderDesktopColumn(activeIndex);
      if (paused || reducedMotion) return;
      animationFrame = requestAnimationFrame(loop);
    }
    // First render before entering the animation loop to avoid an empty canvas flash.
    cameraPos.set(3.4,3.65,11.6); cameraTarget.set(0,-.20,0);
    function resumeDesktop() {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      if (mobileExhibits.matches || document.hidden) return;
      onResize();
      lastTime = performance.now();
      animationFrame = requestAnimationFrame(loop);
    }
    document.addEventListener('visibilitychange', resumeDesktop);
    resume = resumeDesktop;
    syncMotion();
    enqueueRead();
  }).catch(error=>{
    console.warn('3D mode unavailable; displaying the lightweight visual fallback.', error);
    document.body.classList.remove('world-ready');
    viewportCanvas.hidden=true;
  });
  }
  preference.addEventListener('change', syncMotion);
  mobileExhibits.addEventListener('change', syncMotion);
  syncMotion();
})();


