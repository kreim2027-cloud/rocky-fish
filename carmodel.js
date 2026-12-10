/* ROCKY FISH car model module: wraps the modelled buggy from car.js (flat variant) */
(function(){
  function buildModule(ctx){
    const THREE = ctx.THREE;
    // =====================================================================
    //  car.js - hero buggy + rider for the SX series (standalone module)
    //  Style-matched to the SX-4 RECON drone: sand paint, carbon, orange
    //  anodised details. No external assets - every texture is drawn in code.
    //
    //  Usage:
    //    import { createCar } from './car.js';
    //    const car = createCar();          // THREE.Group
    //    car.position.set(x, 0, z);        // origin = ground under the car's centre
    //    car.rotation.y = Math.PI / 2;     // local +Z is forward, +X is the car's right
    //    car.setLean(0.30);                // rider lean, radians, + leans right
    //    car.setSteer(-0.30);              // front wheel steer, radians
    //    car.setSpin(1.7);                 // wheel rotation, radians (call per frame)
    //    car.setLights(false);             // head/tail lamps
    //    car.userData.rider                // the rider group
    //
    //  Lighting variants (for games with flat, env-map-free lighting):
    //    createCar({ variant: 'flat' })    // lighter palette + small emissive floor,
    //                                      // metalness clamped so nothing crushes to black
    //    createCar({ palette: { paint: 0x9aa878, accent: 0xff7a3c, floor: 0.2 } })
    //    car.setPalette({ paint: 0x556070 })   // live re-tint, same material set
    //  Palette keys: paint, paintDark, grime, grimeDark, accent, accentMatte, rubber, rim,
    //  metal, steel, seat, suit, suitDark, suitAccent, helmet, glass,
    //  floor (emissive lift 0..1), metalClamp (max metalness, 1 = untouched).
    //  Built with three.js r161 (CapsuleGeometry, LatheGeometry, ExtrudeGeometry).
    // =====================================================================
    
    
    /* ------------------------------- helpers ------------------------------- */
    function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
    function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
    function tex(c,r,linear){
      const t=new THREE.CanvasTexture(c);
      t.wrapS=t.wrapT=THREE.RepeatWrapping;
      const rep=r||1;
      if(Array.isArray(rep)) t.repeat.set(rep[0],rep[1]); else t.repeat.set(rep,rep);
      if(!linear) t.colorSpace=THREE.SRGBColorSpace;
      t.anisotropy=8; t.needsUpdate=true; return t;
    }
    function mesh(g,m,cast){const o=new THREE.Mesh(g,m);o.castShadow=cast!==false;o.receiveShadow=true;return o;}
    function put(o,x,y,z,rx,ry,rz){o.position.set(x,y,z);if(rx||ry||rz)o.rotation.set(rx||0,ry||0,rz||0);return o;}
    function box(w,h,d,m,x,y,z){return put(mesh(new THREE.BoxGeometry(w,h,d),m),x,y,z);}
    function cyl(rt,rb,h,m,seg){return mesh(new THREE.CylinderGeometry(rt,rb,h,seg||18,1,false),m);}
    
    // closed side profile [[z,y],...] extruded across the car's width
    function extrudeProfile(pts,width,bev){
      let area=0;
      for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];area+=p[0]*q[1]-q[0]*p[1];}
      const P=area<0?pts.slice().reverse():pts;
      const s=new THREE.Shape();
      s.moveTo(P[0][0],P[0][1]);
      for(let i=1;i<P.length;i++) s.lineTo(P[i][0],P[i][1]);
      s.closePath();
      const b=bev||0;
      const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(0.004,width-2*b),bevelEnabled:b>0,
        bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:8});
      g.rotateY(-Math.PI/2);        // shape x -> world z (forward), depth -> world -x
      g.translate(width/2-b,0,0);
      g.computeVertexNormals();
      return g;
    }
    // narrow the body in plan towards the nose and tail
    function taper(g,fn){
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const z=p.getZ(i);
        p.setX(i,p.getX(i)*fn(z));
      }
      p.needsUpdate=true; g.computeVertexNormals(); return g;
    }
    const planTaper=z=>{
      if(z>0.60) return 1-0.24*Math.pow((z-0.60)/0.87,2);
      if(z<-1.05) return 1-0.34*Math.pow((-1.05-z)/0.45,2);
      return 1;
    };
    function arcShape(rIn,rOut,a0,a1){
      const s=new THREE.Shape();
      s.absarc(0,0,rOut,a0,a1,false);
      s.absarc(0,0,rIn,a1,a0,true);
      s.closePath();
      return s;
    }
    function tubeBetween(a,b,r,m,seg){
      const d=new THREE.Vector3().subVectors(b,a);
      const len=d.length();
      const o=mesh(new THREE.CylinderGeometry(r,r,len,seg||10),m);
      o.position.copy(a).addScaledVector(d,0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
      return o;
    }
    function ball(p,r,m){return put(mesh(new THREE.SphereGeometry(r,14,10),m),p.x,p.y,p.z);}
    
    /* ------------------------------ palettes ------------------------------- */
    const PALETTE_SCENE={
      paint:0x7a855e,paintDark:0x3c4334,grime:0x9c8f74,grimeDark:0x4a4132,
      accent:0xc8552a,accentMatte:0xb04a22,rubber:0x181a1c,rim:0x33363b,
      metal:0xb9bcc2,steel:0x7c8087,seat:0x2c2f33,suit:0x4e5348,suitDark:0x24272b,
      suitAccent:0xc8552a,helmet:0xffffff,glass:0x2a3a44,floor:0,metalClamp:1
    };
    // flat, bright, no env map: lighter bases, metals knocked back, small self-lit floor
    const PALETTE_FLAT={
      paint:0xa6b481,paintDark:0x5f6753,grime:0xab9d80,grimeDark:0x6f6552,
      accent:0xe0673a,accentMatte:0xc25a30,rubber:0x303336,rim:0x8d939b,
      metal:0xd2d6da,steel:0xacb0b6,seat:0x4c5054,suit:0x7a8070,suitDark:0x4c5148,
      suitAccent:0xe0673a,helmet:0xffffff,glass:0x50606c,floor:0.17,metalClamp:0.22
    };
    const PALETTES={scene:PALETTE_SCENE,flat:PALETTE_FLAT};
    
    function applyPalette(M,pal){
      const set=(k,key)=>{ if(M[k]&&pal[key]!==undefined) M[k].color.setHex(pal[key]); };
      set('paint','paint'); set('paintDark','paintDark');
      set('grime','grime'); set('grimeDark','grimeDark');
      set('accent','accent'); set('accentMatte','accentMatte');
      set('rubber','rubber'); set('rubberDark','rubber');
      set('darkMetal','rim'); set('alu','metal'); set('steel','steel');
      set('seat','seat'); set('suit','suit'); set('suitDark','suitDark');
      set('suitAccent','suitAccent'); set('helmet','helmet'); set('glass','glass');
      const floor=pal.floor||0, clamp=pal.metalClamp===undefined?1:pal.metalClamp;
      for(const k in M){
        const m=M[k];
        if(!m||!m.isMeshStandardMaterial) continue;
        if(k==='lampW'||k==='lampR') continue;                 // lamps keep their own emissive
        m.metalness=Math.min(m.metalness===undefined?0:m.metalness,clamp);
        if(floor>0&&!(m.transparent&&m.opacity<0.95)){
          m.emissive.copy(m.color).multiplyScalar(m.map?0.45:0.9);
          m.emissiveIntensity=floor;
        }else if(!m.transparent){
          m.emissive.setHex(0x000000); m.emissiveIntensity=0;
        }
        m.needsUpdate=true;
      }
    }
    
    /* ------------------------------ materials ------------------------------ */
    let MATS=null;
    function makeMats(){
      if(MATS) return MATS;
      const R=rng(4471);
    
      // sand paint: mottled base + speckle, soft roughness break-up
      const S=256;
      const pc=cvs(S,S),px=pc.getContext('2d');
      px.fillStyle='#a8916e';px.fillRect(0,0,S,S);
      for(let i=0;i<2600;i++){
        const x=R()*S,y=R()*S,r=1+R()*7;
        const g=px.createRadialGradient(x,y,0,x,y,r);
        const light=R()>0.5;
        g.addColorStop(0,light?'rgba(206,192,166,0.07)':'rgba(112,96,72,0.06)');
        g.addColorStop(1,'rgba(0,0,0,0)');
        px.fillStyle=g;px.beginPath();px.arc(x,y,r,0,7);px.fill();
      }
      for(let i=0;i<9000;i++){          // dust speckle
        px.fillStyle='rgba('+(R()>0.5?'78,66,48':'228,218,198')+','+(0.04+R()*0.07).toFixed(2)+')';
        px.fillRect(R()*S,R()*S,1,1);
      }
      const rc=cvs(S,S),rx=rc.getContext('2d');
      rx.fillStyle='#9a9a9a';rx.fillRect(0,0,S,S);
      for(let i=0;i<2400;i++){
        const v=Math.floor(130+R()*80);
        rx.fillStyle='rgba('+v+','+v+','+v+',0.5)';
        rx.beginPath();rx.arc(R()*S,R()*S,1+R()*5,0,7);rx.fill();
      }
      const paintMap=tex(pc,1), paintRough=tex(rc,1,true);
    
      // grime: dust and road spray for the lower panels and wheels
      const G2=256,gc=cvs(G2,G2),gx=gc.getContext('2d');
      gx.fillStyle='#8d7a58';gx.fillRect(0,0,G2,G2);
      for(let i=0;i<900;i++){                        // spray blotches
        const x=R()*G2,y=R()*G2,r=2+R()*16;
        const g=gx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,'rgba(58,46,30,'+(0.10+R()*0.25).toFixed(2)+')');
        g.addColorStop(1,'rgba(58,46,30,0)');
        gx.fillStyle=g;gx.beginPath();gx.arc(x,y,r,0,7);gx.fill();
      }
      for(let i=0;i<160;i++){                        // vertical runs
        gx.strokeStyle='rgba(48,38,24,'+(0.05+R()*0.12).toFixed(2)+')';
        gx.lineWidth=1+R()*3;gx.beginPath();
        const x=R()*G2,y=R()*G2;
        gx.moveTo(x,y);gx.lineTo(x+(R()-0.5)*6,y+20+R()*70);gx.stroke();
      }
      const grimeMap=tex(gc,[1.4,1.4]);
    
      // carbon twill
      const C=128,cc=cvs(C,C),cx=cc.getContext('2d');
      cx.fillStyle='#1b1d20';cx.fillRect(0,0,C,C);
      for(let y=0;y<C;y+=8) for(let x=0;x<C;x+=8){
        const on=((x/8)+(y/8))%4<2;
        cx.fillStyle=on?'#2b2f34':'#14161a';
        cx.fillRect(x,y,8,8);
        cx.fillStyle=on?'rgba(150,160,175,0.20)':'rgba(0,0,0,0.30)';
        cx.fillRect(x+1,y+1,6,6);
      }
      const carbonMap=tex(cc,[3,3]);
    
      // rubber: near-black with faint grain
      const T=128,tc=cvs(T,T),tx=tc.getContext('2d');
      tx.fillStyle='#191a1c';tx.fillRect(0,0,T,T);
      for(let i=0;i<2600;i++){
        const v=Math.floor(24+R()*34);
        tx.fillStyle='rgba('+v+','+v+','+(v+2)+',0.55)';
        tx.fillRect(R()*T,R()*T,1+R()*2,1+R()*2);
      }
      const rubberMap=tex(tc,[2,2]);
    
      // helmet livery
      const H=256,hc=cvs(H,H),hx=hc.getContext('2d');
      const hg=hx.createLinearGradient(0,0,H,H);
      hg.addColorStop(0,'#efe7d8');hg.addColorStop(1,'#cfc4ae');
      hx.fillStyle=hg;hx.fillRect(0,0,H,H);
      hx.fillStyle='#c8552a';
      hx.beginPath();hx.moveTo(0,H*0.34);hx.lineTo(H,H*0.16);hx.lineTo(H,H*0.30);hx.lineTo(0,H*0.50);hx.closePath();hx.fill();
      hx.fillStyle='#26282c';
      hx.fillRect(0,H*0.60,H,H*0.05);
      const helmetMap=tex(hc,1);
    
      // livery decal: side number + badge
      const D=256,dc=cvs(D,D),dx=dc.getContext('2d');
      dx.clearRect(0,0,D,D);
      dx.fillStyle='#c8552a';
      dx.beginPath();dx.moveTo(0,D*0.06);dx.lineTo(D,D*0.02);dx.lineTo(D,D*0.15);dx.lineTo(0,D*0.22);dx.closePath();dx.fill();
      dx.fillStyle='rgba(40,42,46,0.92)';
      dx.beginPath();dx.moveTo(0,D*0.74);dx.lineTo(D,D*0.66);dx.lineTo(D,D*0.80);dx.lineTo(0,D*0.88);dx.closePath();dx.fill();
      dx.font='bold 132px system-ui,sans-serif';dx.fillStyle='#f2ece0';dx.textAlign='center';
      dx.fillText('07',D*0.52,D*0.70);
      dx.font='bold 26px system-ui,sans-serif';dx.fillStyle='#f2ece0';
      dx.fillText('SX-4 RECON',D*0.52,D*0.965);
      dx.font='bold 17px system-ui,sans-serif';dx.fillStyle='#c8552a';dx.textAlign='left';
      dx.fillText('RECON DIV',D*0.05,D*0.40);
      const decalMap=tex(dc,1);
      decalMap.wrapS=decalMap.wrapT=THREE.ClampToEdgeWrapping;
    
      const M={
        paint:new THREE.MeshStandardMaterial({map:paintMap,color:0x7a855e,roughnessMap:paintRough,metalness:0.10,roughness:0.60}),
        grime:new THREE.MeshStandardMaterial({map:grimeMap,color:0x9c8f74,metalness:0.06,roughness:0.95}),
        grimeDark:new THREE.MeshStandardMaterial({map:grimeMap,color:0x4a4132,metalness:0.10,roughness:0.92}),
        paintDark:new THREE.MeshStandardMaterial({map:paintMap,color:0x3c4334,metalness:0.10,roughness:0.70}),
        carbon:new THREE.MeshStandardMaterial({map:carbonMap,metalness:0.35,roughness:0.44}),
        carbonMatte:new THREE.MeshStandardMaterial({map:carbonMap,color:0x8d8d8d,metalness:0.15,roughness:0.72}),
        alu:new THREE.MeshStandardMaterial({color:0xb9bcc2,metalness:0.92,roughness:0.30}),
        steel:new THREE.MeshStandardMaterial({color:0x7c8087,metalness:0.85,roughness:0.42}),
        darkMetal:new THREE.MeshStandardMaterial({color:0x33363b,metalness:0.75,roughness:0.48}),
        rubber:new THREE.MeshStandardMaterial({map:rubberMap,color:0x26282b,metalness:0.04,roughness:1.0}),
        rubberDark:new THREE.MeshStandardMaterial({color:0x141518,metalness:0.02,roughness:0.98}),
        accent:new THREE.MeshStandardMaterial({color:0xc8552a,metalness:0.35,roughness:0.40}),
        accentMatte:new THREE.MeshStandardMaterial({color:0xb04a22,metalness:0.10,roughness:0.72}),
        glass:new THREE.MeshStandardMaterial({color:0x2a3a44,metalness:0.55,roughness:0.06,
          transparent:true,opacity:0.42,side:THREE.DoubleSide,envMapIntensity:1.6}),
        visor:new THREE.MeshStandardMaterial({color:0x1b2630,metalness:0.95,roughness:0.07,
          transparent:true,opacity:0.86,envMapIntensity:2.0}),
        seat:new THREE.MeshStandardMaterial({color:0x2c2f33,metalness:0.05,roughness:0.90}),
        suit:new THREE.MeshStandardMaterial({color:0x4e5348,metalness:0.05,roughness:0.86}),
        suitDark:new THREE.MeshStandardMaterial({color:0x24272b,metalness:0.05,roughness:0.90}),
        suitAccent:new THREE.MeshStandardMaterial({color:0xc8552a,metalness:0.08,roughness:0.72}),
        glove:new THREE.MeshStandardMaterial({color:0x1e2124,metalness:0.10,roughness:0.80}),
        helmet:new THREE.MeshStandardMaterial({map:helmetMap,metalness:0.30,roughness:0.24}),
        skin:new THREE.MeshStandardMaterial({color:0x9a6a4a,metalness:0.0,roughness:0.78}),
        decal:new THREE.MeshStandardMaterial({map:decalMap,transparent:true,metalness:0.05,roughness:0.62}),
        lampW:new THREE.MeshStandardMaterial({color:0xfff3dc,emissive:0xffe9c4,emissiveIntensity:1.5,roughness:0.3}),
        lampR:new THREE.MeshStandardMaterial({color:0x6a1410,emissive:0xff2a14,emissiveIntensity:1.2,roughness:0.4}),
        lampOff:new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:0.5,roughness:0.25})
      };
      MATS=M;
      return M;
    }
    
    /* -------------------------------- body --------------------------------- */
    const HALF=0.56;                     // body half width
    function crown(g,half,amount){
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i);
        const w=Math.min(1,Math.max(0,(y-0.42)/0.24));
        if(w<=0) continue;
        p.setY(i,y-amount*Math.pow(Math.min(1,Math.abs(x)/half),2)*w);
      }
      p.needsUpdate=true; g.computeVertexNormals(); return g;
    }
    function buildBody(M){
      const B=new THREE.Group();
    
      // ---- dark rocker band (lower half, slightly proud) ----
      const rocker=taper(extrudeProfile([
        [ 1.470,0.200],[ 1.500,0.300],[ 1.452,0.492],
        [-1.430,0.492],[-1.480,0.300],[-1.450,0.200]
      ],1.132,0.022),planTaper);
      B.add(mesh(rocker,M.grimeDark));
      B.add(box(1.06,0.045,2.86,M.rubberDark,0,0.205,0));
    
      // ---- painted upper shell: bonnet, shoulders, tail ----
      const upper=[
        [ 1.430,0.420],[ 1.398,0.505],[ 1.230,0.566],[ 0.980,0.606],[ 0.620,0.634],
        [ 0.300,0.652],[-0.300,0.660],[-0.900,0.670],[-1.240,0.674],
        [-1.400,0.624],[-1.432,0.420]
      ];
      const shellM=mesh(crown(taper(extrudeProfile(upper,1.12,0.030),planTaper),HALF,0.052),M.paint);
      B.add(shellM);
    
      // design crease + door cut on each flank
      for(const s of [-1,1]){
        B.add(box(0.014,0.016,2.30,M.paintDark,s*0.552,0.520,0.00));
        B.add(box(0.012,0.20,0.014,M.paintDark,s*0.556,0.505,0.24));
        B.add(box(0.012,0.20,0.014,M.paintDark,s*0.556,0.505,-0.44));
      }
    
      // ---- cockpit ----
      for(const s of [-1,1]){
        B.add(box(0.080,0.100,1.00,M.paintDark,s*0.520,0.700,-0.14));
        const roll=cyl(0.040,0.040,1.00,M.paintDark,14);
        put(roll,s*0.520,0.752,-0.14,Math.PI/2,0,0); B.add(roll);
      }
      B.add(box(0.84,0.02,1.00,M.carbonMatte,0,0.665,-0.14));
      for(const s of [-1,1]) B.add(box(0.02,0.10,1.00,M.carbonMatte,s*0.432,0.715,-0.14));
    
      // ---- livery stripe over the bonnet and tail ----
      for(const s of [-1,1]) B.add(box(0.055,0.010,1.05,M.accent,s*0.115,0.612,0.760));
      B.add(box(0.30,0.010,0.52,M.accent,0,0.700,-1.060));
    
      // ---- bonnet: scoop, louvres, pins ----
      B.add(box(0.44,0.070,0.22,M.paintDark,0,0.622,1.100));
      B.add(box(0.34,0.030,0.05,M.carbonMatte,0,0.652,1.210));
      for(let i=0;i<3;i++) B.add(box(0.50,0.014,0.048,M.carbonMatte,0,0.606+i*0.004,0.880+i*0.095));
      for(const s of [-1,1]){
        B.add(cyl(0.014,0.014,0.020,M.accent,8).translateX(s*0.34).translateY(0.585).translateZ(1.290));
        B.add(box(0.012,0.008,0.30,M.paintDark,s*0.430,0.588,0.98));
      }
    
      // ---- front end: bumper, splitter, lamps, grille ----
      B.add(box(0.98,0.150,0.11,M.carbon,0,0.330,1.500));
      const skid=box(0.90,0.030,0.36,M.steel,0,0.255,1.400); skid.rotation.x=-0.32; B.add(skid);
      B.add(box(0.78,0.130,0.05,M.carbonMatte,0,0.470,1.452));
      for(let i=0;i<7;i++) B.add(box(0.016,0.100,0.020,M.darkMetal,-0.30+i*0.10,0.470,1.478));
      for(const s of [-1,1]){
        const housing=cyl(0.058,0.058,0.060,M.darkMetal,20);
        put(housing,s*0.320,0.470,1.452,Math.PI/2,0,0); B.add(housing);
        const lens=cyl(0.049,0.049,0.014,M.lampW,20);
        put(lens,s*0.320,0.470,1.486,Math.PI/2,0,0); B.add(lens);
        B.add(box(0.034,0.034,0.07,M.accent,s*0.430,0.315,1.520));
        B.add(tubeBetween(new THREE.Vector3(s*0.470,0.300,1.560),new THREE.Vector3(s*0.470,0.420,1.520),0.014,M.darkMetal));
      }
    
      // ---- dash, binnacle, screen, wheel ----
      B.add(box(0.86,0.150,0.16,M.carbonMatte,0,0.745,0.320));
      B.add(box(0.36,0.090,0.11,M.carbon,0,0.822,0.288));
      B.add(box(0.22,0.078,0.008,M.glass,0,0.826,0.240));
      for(const s of [-1,1]){
        const dial=cyl(0.038,0.038,0.016,M.darkMetal,16);
        put(dial,s*0.215,0.822,0.248,-1.12,0,0); B.add(dial);
      }
      {
        const wheelM=mesh(new THREE.TorusGeometry(0.150,0.020,10,30),M.rubberDark);
        put(wheelM,0,0.925,0.212,-0.42,0,0); B.add(wheelM);
        const boss=cyl(0.050,0.050,0.048,M.alu,14);
        put(boss,0,0.925,0.212,Math.PI/2-0.42,0,0); B.add(boss);
        for(let i=0;i<3;i++){
          const sp=box(0.026,0.140,0.018,M.darkMetal,0,0,0);
          sp.position.set(0,0.925,0.212); sp.rotation.set(-0.42,0,0);
          sp.translateY(0.078); sp.rotateZ(i*Math.PI*2/3);
          B.add(sp);
        }
        const cap=cyl(0.024,0.024,0.014,M.accent,12);
        put(cap,0,0.925,0.243,Math.PI/2-0.42,0,0); B.add(cap);
      }
      {   // framed windscreen + quarter lights
        const g=new THREE.Mesh(new THREE.PlaneGeometry(0.74,0.32),M.glass);
        put(g,0,0.960,0.320,-0.42,0,0); g.castShadow=false; B.add(g);
        for(const s of [-1,1]){
          B.add(tubeBetween(new THREE.Vector3(s*0.362,0.818,0.380),new THREE.Vector3(s*0.362,1.098,0.262),0.020,M.darkMetal));
          const q=new THREE.Mesh(new THREE.PlaneGeometry(0.245,0.250),M.glass);
          put(q,s*0.500,0.950,0.160,0,Math.PI/2*(s>0?-1:1),0); q.castShadow=false; B.add(q);
          B.add(tubeBetween(new THREE.Vector3(s*0.500,0.822,0.040),new THREE.Vector3(s*0.500,1.072,0.278),0.015,M.darkMetal));
        }
        B.add(tubeBetween(new THREE.Vector3(-0.370,1.098,0.262),new THREE.Vector3(0.370,1.098,0.262),0.020,M.darkMetal));
        B.add(box(0.76,0.034,0.040,M.carbonMatte,0,0.812,0.384));
      }
    
      // ---- seat ----
      B.add(box(0.42,0.075,0.44,M.seat,0,0.722,-0.300));
      const back=box(0.42,0.30,0.085,M.seat,0,0.870,-0.500); back.rotation.x=-0.16; B.add(back);
      for(const s of [-1,1]){
        B.add(box(0.065,0.095,0.42,M.seat,s*0.192,0.752,-0.300));
        const bol=box(0.070,0.28,0.070,M.seat,s*0.182,0.870,-0.492); bol.rotation.x=-0.16; B.add(bol);
        const st=box(0.052,0.28,0.012,M.accentMatte,s*0.098,0.870,-0.458); st.rotation.x=-0.16; B.add(st);
      }
      B.add(box(0.24,0.12,0.070,M.seat,0,1.090,-0.540));
    
      // ---- rear deck / engine cover ----
      const deck=crown(taper(extrudeProfile([
        [-1.375,0.650],[-0.660,0.652],[-0.660,0.872],[-0.880,0.846],[-1.140,0.756],[-1.375,0.648]
      ],0.96,0.02),planTaper),0.48,0.040);
      B.add(mesh(deck,M.paint));
      for(let i=0;i<6;i++) B.add(box(0.60,0.012,0.044,M.carbonMatte,0,0.842-i*0.013,-0.760-i*0.072));
      B.add(box(0.38,0.080,0.17,M.paintDark,0,0.888,-0.700));
      const spine=box(0.24,0.055,0.66,M.paint,0,0.858,-1.040); spine.rotation.x=0.055; B.add(spine);
      for(const s2 of [-1,1]) B.add(box(0.20,0.014,0.34,M.grimeDark,s2*0.245,0.800,-1.010));
      B.add(box(0.32,0.050,0.03,M.carbonMatte,0,0.868,-0.628));
    
      // ---- rear end ----
      for(const s of [-1,1]){
        const pipe=cyl(0.038,0.038,0.16,M.steel,14);
        put(pipe,s*0.215,0.360,-1.440,Math.PI/2,0,0); B.add(pipe);
        const inner=cyl(0.030,0.030,0.02,M.rubberDark,14);
        put(inner,s*0.215,0.360,-1.518,Math.PI/2,0,0); B.add(inner);
        B.add(box(0.30,0.062,0.030,M.lampR,s*0.300,0.600,-1.424));
        B.add(box(0.028,0.062,0.13,M.lampR,s*0.392,0.600,-1.396));
      }
      const diff=box(0.72,0.045,0.30,M.carbon,0,0.330,-1.430); diff.rotation.x=0.34; B.add(diff);
      for(let i=0;i<4;i++){const f=box(0.022,0.15,0.28,M.carbonMatte,-0.270+i*0.18,0.320,-1.430);f.rotation.x=0.34;B.add(f);}
      B.add(box(0.60,0.19,0.02,M.grimeDark,0,0.500,-1.432));
      for(let i=0;i<7;i++) B.add(box(0.016,0.17,0.014,M.darkMetal,-0.24+i*0.08,0.500,-1.442));
      B.add(box(0.52,0.018,0.014,M.grimeDark,0,0.562,-1.440));
      B.add(box(0.86,0.055,0.09,M.paint,0,0.622,-1.412));
      B.add(box(0.90,0.030,0.05,M.grimeDark,0,0.300,-1.448));
      const boat=box(0.66,0.022,0.26,M.grimeDark,0,0.360,-1.452); boat.rotation.x=0.58; B.add(boat);
      B.add(box(0.24,0.09,0.012,M.alu,0,0.440,-1.444));
      B.add(box(0.76,0.05,0.05,M.carbonMatte,0,0.660,-1.400));
    
      // ---- rear wing ----
      {
        const wing=box(0.80,0.022,0.26,M.carbon,0,0.985,-1.395); wing.rotation.x=-0.13; B.add(wing);
        const flap=box(0.80,0.016,0.10,M.grimeDark,0,0.940,-1.500); flap.rotation.x=-0.34; B.add(flap);
        for(const s of [-1,1]){
          B.add(box(0.018,0.22,0.34,M.carbonMatte,s*0.402,0.968,-1.408));
          const py=box(0.030,0.16,0.11,M.carbonMatte,s*0.280,0.905,-1.370); py.rotation.x=-0.10; B.add(py);
        }
      }
    
      // ---- roll cage ----
      {
        const hoop=mesh(new THREE.TorusGeometry(0.450,0.027,8,26,Math.PI),M.darkMetal);
        put(hoop,0,1.010,-0.585,0,0,0); B.add(hoop);
        for(const s of [-1,1]){
          B.add(tubeBetween(new THREE.Vector3(s*0.450,1.010,-0.585),new THREE.Vector3(s*0.450,0.690,-0.585),0.027,M.darkMetal));
          B.add(tubeBetween(new THREE.Vector3(s*0.450,1.410,-0.585),new THREE.Vector3(s*0.310,0.900,-1.230),0.025,M.darkMetal));
          B.add(tubeBetween(new THREE.Vector3(s*0.450,1.160,-0.585),new THREE.Vector3(s*0.310,0.890,-1.180),0.021,M.darkMetal));
        }
        B.add(tubeBetween(new THREE.Vector3(-0.430,1.370,-0.585),new THREE.Vector3(0.430,0.800,-0.585),0.019,M.darkMetal));
        B.add(tubeBetween(new THREE.Vector3(0.430,1.370,-0.585),new THREE.Vector3(-0.430,0.800,-0.585),0.019,M.darkMetal));
        const ext=cyl(0.046,0.046,0.24,M.accentMatte,14);
        put(ext,-0.370,1.075,-1.020,0.95,0,0.10); B.add(ext);
      }
    
      // ---- flanks: sill tubes, flaps, mirrors, decals, arches ----
      for(const s of [-1,1]){
        B.add(tubeBetween(new THREE.Vector3(s*0.545,0.300,0.90),new THREE.Vector3(s*0.545,0.300,-0.95),0.038,M.darkMetal));
        B.add(box(0.032,0.150,0.22,M.grimeDark,s*0.566,0.240,-0.60));
        B.add(box(0.016,0.115,1.72,M.grimeDark,s*0.568,0.415,-0.05));
        B.add(box(0.030,0.135,0.18,M.grimeDark,s*0.560,0.250,0.60));
        B.add(tubeBetween(new THREE.Vector3(s*0.470,0.720,0.300),new THREE.Vector3(s*0.585,0.810,0.315),0.012,M.darkMetal));
        B.add(box(0.055,0.080,0.105,M.carbon,s*0.605,0.828,0.320));
        const d=new THREE.Mesh(new THREE.PlaneGeometry(0.52,0.34),M.decal);
        put(d,s*0.5625,0.505,-0.055,0,Math.PI/2*(s),0); d.castShadow=false; B.add(d);
        const ag=new THREE.ExtrudeGeometry(arcShape(0.362,0.394,0.10,Math.PI-0.10),
          {depth:0.225,bevelEnabled:true,bevelSize:0.008,bevelThickness:0.008,bevelSegments:2,curveSegments:20});
        ag.rotateY(-Math.PI/2); ag.translate(0.1125,0,0);
        const arch=mesh(ag,M.paint);
        put(arch,s*0.640,0.342,0.940,0,0,0); B.add(arch);
        const arch2=arch.clone(); put(arch2,s*0.640,0.342,-1.020,0,0,0); B.add(arch2);
        const wg=new THREE.ExtrudeGeometry(arcShape(0.336,0.366,0.06,Math.PI-0.06),
          {depth:0.24,bevelEnabled:false,curveSegments:16});
        wg.rotateY(-Math.PI/2); wg.translate(0.12,0,0);
        const well=mesh(wg,M.carbonMatte);
        put(well,s*0.640,0.342,0.940,0,0,0); B.add(well);
        const well2=well.clone(); put(well2,s*0.640,0.342,-1.020,0,0,0); B.add(well2);
      }
      return B;
    }
    
    /* -------------------------------- wheels ------------------------------- */
    function buildWheel(M){
      const G=new THREE.Group();
      const HW=0.110, RIM=0.240, R0=0.342;
    
      // ---- tyre: lathe profile revolved round Y, then laid on the X axis ----
      const prof=[
        [RIM,-HW],[0.270,-HW-0.006],[0.300,-HW+0.012],[0.320,-HW+0.048],
        [R0-0.014,-0.082],[R0,-0.060],[R0,0.060],[R0-0.014,0.082],
        [0.320,HW-0.048],[0.300,HW-0.012],[0.270,HW+0.006],[RIM,HW]
      ].map(p=>new THREE.Vector2(p[0],p[1]));
      const tg=new THREE.LatheGeometry(prof,72);
      const p=tg.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const r=Math.hypot(x,z);
        if(r<1e-5) continue;
        const a=Math.atan2(z,x);
        const band=Math.max(0,1-Math.pow(Math.abs(y)/0.085,3));       // tread band weight
        // 26 mud-terrain blocks, rounded shoulders, plus a centre rib groove
        let t=((a*26/(Math.PI*2))%1+1)%1; t=Math.abs(t-0.5)*2;         // 1 at block centre
        const lug=0.022*(1-Math.min(1,Math.max(0,(t-0.45)/0.35)));
        const groove=-0.010*Math.exp(-Math.pow((Math.abs(y)-0.030)/0.016,2));
        const nr=r+(lug+groove)*band;
        p.setX(i,x/r*nr); p.setZ(i,z/r*nr);
      }
      p.needsUpdate=true; tg.computeVertexNormals(); tg.rotateZ(-Math.PI/2);
      G.add(mesh(tg,M.rubber));
    
      // ---- rim ----
      const barrel=mesh(new THREE.CylinderGeometry(RIM,RIM,0.190,32,1,true),M.darkMetal);
      put(barrel,0,0,0,0,0,Math.PI/2); G.add(barrel);
      const back=cyl(RIM,RIM,0.014,M.carbonMatte,32); put(back,-0.070,0,0,0,0,Math.PI/2); G.add(back);
      const lip=mesh(new THREE.CylinderGeometry(0.248,0.244,0.030,32,1,true),M.steel);
      put(lip,0.086,0,0,0,0,Math.PI/2); G.add(lip);
      const bead=mesh(new THREE.CylinderGeometry(0.243,0.243,0.026,32,1,true),M.accent);
      put(bead,0.064,0,0,0,0,Math.PI/2); G.add(bead);
      const lipIn=mesh(new THREE.CylinderGeometry(0.214,0.214,0.052,32,1,true),M.darkMetal);
      put(lipIn,0.070,0,0,0,0,Math.PI/2); G.add(lipIn);
      for(let i=0;i<10;i++){                       // beadlock bolts
        const a=i*Math.PI*2/10;
        const b=cyl(0.011,0.011,0.020,M.steel,6);
        put(b,0.086,Math.cos(a)*0.222,Math.sin(a)*0.222,0,0,Math.PI/2); G.add(b);
      }
      for(let i=0;i<5;i++){                        // five spokes, dished face
        const sp=box(0.036,0.180,0.062,M.darkMetal,0.040,0,0);
        sp.rotation.x=i*Math.PI*2/5+0.31;
        sp.translateY(0.150);
        G.add(sp);
        const web=box(0.020,0.090,0.030,M.darkMetal,0.046,0,0);
        web.rotation.x=i*Math.PI*2/5+0.31+0.63;
        web.translateY(0.115);
        G.add(web);
      }
      const hub=cyl(0.082,0.082,0.055,M.darkMetal,20); put(hub,0.058,0,0,0,0,Math.PI/2); G.add(hub);
      const cap=cyl(0.034,0.034,0.026,M.accent,14); put(cap,0.094,0,0,0,0,Math.PI/2); G.add(cap);
      const disc=cyl(0.158,0.158,0.020,M.steel,26); put(disc,-0.024,0,0,0,0,Math.PI/2); G.add(disc);
      const hat=cyl(0.070,0.070,0.040,M.darkMetal,18); put(hat,-0.008,0,0,0,0,Math.PI/2); G.add(hat);
      const cal=box(0.048,0.100,0.058,M.accent,-0.024,0.106,-0.052); G.add(cal);
      return G;
    }
    
    /* -------------------------------- rider -------------------------------- */
    function buildRider(M){
      const R=new THREE.Group();                 // origin at the hips
      const upper=new THREE.Group();             // torso pivot, same origin
      R.add(upper);
    
      upper.add(mesh(new THREE.CapsuleGeometry(0.118,0.10,4,14),M.suit));          // pelvis
      const abd=mesh(new THREE.CapsuleGeometry(0.120,0.13,4,14),M.suit); put(abd,0,0.215,0.030); upper.add(abd);
      const chest=mesh(new THREE.CapsuleGeometry(0.150,0.10,5,16),M.suit);
      put(chest,0,0.355,0.020); chest.scale.set(1.18,1,0.85); upper.add(chest);
      upper.add(put(box(0.30,0.20,0.06,M.suitDark,0,0.360,0.150),0,0.360,0.150,0.10,0,0));   // chest panel
      upper.add(put(box(0.14,0.10,0.02,M.suitAccent,0,0.395,0.180),0,0.395,0.180,0.10,0,0)); // harness patch
      upper.add(put(box(0.26,0.32,0.11,M.suitDark,0,0.330,-0.140),0,0.330,-0.140,-0.08,0,0));  // back protector
      upper.add(put(box(0.062,0.28,0.022,M.suitAccent,0,0.330,-0.200),0,0.330,-0.200,-0.08,0,0)); // spine stripe
      upper.add(put(box(0.20,0.16,0.075,M.seat,0,0.255,-0.215),0,0.255,-0.215,-0.08,0,0));       // hip pack
      for(const s2 of [-1,1])                                                                    // Y harness
        upper.add(put(box(0.055,0.20,0.020,M.grime, s2*0.085,0.400,-0.170), s2*0.085,0.400,-0.170,-0.08,0,s2*0.22));
      for(const s of [-1,1]){
        upper.add(put(mesh(new THREE.SphereGeometry(0.098,14,12),M.suit),s*0.196,0.432,0.052));  // deltoid
        upper.add(put(mesh(new THREE.CapsuleGeometry(0.062,0.10,4,12),M.suitAccent),s*0.240,0.390,0.040,0,0,s*0.30));
      }
      const neck=cyl(0.058,0.062,0.075,M.suitDark,12); put(neck,0,0.492,0.045,0.10,0,0); upper.add(neck);
    
      const head=new THREE.Group(); put(head,0,0.600,0.050); upper.add(head);
      const helm=mesh(new THREE.SphereGeometry(0.137,22,18),M.helmet);
      helm.scale.set(1.0,1.03,1.06); head.add(helm);
      {  // chin bar + peak + visor
        const chin=mesh(new THREE.SphereGeometry(0.126,18,14),M.helmet);
        put(chin,0,-0.036,0.038); chin.scale.set(0.92,0.78,0.98); head.add(chin);
        const vis=new THREE.Mesh(new THREE.SphereGeometry(0.142,22,16,Math.PI*0.30,Math.PI*1.40,Math.PI*0.30,Math.PI*0.42),M.visor);
        vis.rotation.y=Math.PI*0.5; head.add(vis);
        const peak=mesh(new THREE.SphereGeometry(0.150,20,10,0,Math.PI*2,0,Math.PI*0.30),M.helmet);
        put(peak,0,0.030,0.020); peak.scale.set(1.0,0.45,1.05); head.add(peak);
        head.add(put(box(0.070,0.030,0.020,M.suitDark,0,-0.090,0.132),0,-0.090,0.132,0.25,0,0)); // chin vent
      }
    
      // legs (static, feet on the floor pan)
      const knee=[],foot=[];
      for(const s of [-1,1]){
        const hip=new THREE.Vector3(s*0.108,0.000,0.010);
        const kn=new THREE.Vector3(s*0.140,0.105,0.340);
        const ft=new THREE.Vector3(s*0.150,-0.045,0.665);
        R.add(tubeBetween(hip,kn,0.072,M.suit,12));
        R.add(tubeBetween(kn,ft,0.060,M.suit,12));
        R.add(ball(kn,0.080,M.suitDark));
        R.add(put(box(0.105,0.075,0.20,M.suitDark,s*0.150,-0.060,0.700),s*0.150,-0.060,0.700,-0.10,0,0));
        knee.push(kn); foot.push(ft);
      }
    
      // arms: solved every time the lean changes so the hands stay on the wheel
      const arms=[];
      for(const s of [-1,1]){
        const up=mesh(new THREE.CapsuleGeometry(0.052,0.13,4,12),M.suit);
        const fo=mesh(new THREE.CapsuleGeometry(0.046,0.12,4,12),M.suit);
        const el=mesh(new THREE.SphereGeometry(0.058,12,10),M.suitDark);
        const gl=mesh(new THREE.SphereGeometry(0.063,12,10),M.glove);
        gl.scale.set(1,0.85,1.1);
        R.add(up,fo,el,gl);
        arms.push({s,up,fo,el,gl});
      }
      return {group:R,upper,head,arms};
    }
    
    const HAND_L=new THREE.Vector3(0.132,0.240,0.467);   // rider-space hand targets
    function solve2(S,H,l1,l2,pole){
      const d=new THREE.Vector3().subVectors(H,S);
      let dist=Math.min(d.length(),(l1+l2)*0.995);
      const dir=d.clone().normalize();
      const a=(l1*l1-l2*l2+dist*dist)/(2*dist);
      const h=Math.sqrt(Math.max(0,l1*l1-a*a));
      const pv=pole.clone().addScaledVector(dir,-pole.dot(dir));
      if(pv.lengthSq()<1e-6) pv.set(0,-1,0);
      pv.normalize();
      return S.clone().addScaledVector(dir,a).addScaledVector(pv,h);
    }
    function placeLimb(o,a,b,r){
      const d=new THREE.Vector3().subVectors(b,a);
      const len=d.length();
      o.position.copy(a).addScaledVector(d,0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());
      o.scale.set(1,Math.max(0.2,len-2*r),1);   // capsule length is baked in at 0.13/0.12+r*2
      o.visible=len>0.01;
    }
    
    /* ------------------------------- assembly ------------------------------ */
    function createCar(opt){
      opt=opt||{};
      const base=makeMats();
      const M={};
      for(const k in base) M[k]=base[k].clone();          // per-car materials, shared textures
      const pal=Object.assign({},PALETTE_SCENE,PALETTES[opt.variant]||{},opt.palette||{});
      applyPalette(M,pal);
      const root=new THREE.Group();
      root.name='SX-4 Buggy';
    
      root.add(buildBody(M));
    
      // wheels: front pair on steer pivots
      const FL=new THREE.Group(), FR=new THREE.Group(), RL=new THREE.Group(), RR=new THREE.Group();
      const wFL=buildWheel(M), wFR=buildWheel(M).clone(), wRL=buildWheel(M).clone(), wRR=buildWheel(M).clone();
      wFR.scale.x=-1; wRL.scale.x=-1;
      FL.add(wFL); FR.add(wFR); RL.add(wRL); RR.add(wRR);
      FL.position.set( 0.640,0.342, 0.940);
      FR.position.set(-0.640,0.342, 0.940);
      RL.position.set( 0.640,0.342,-1.020);
      RR.position.set(-0.640,0.342,-1.020);
      root.add(FL,FR,RL,RR);
    
      // rider
      const rider=buildRider(M);
      rider.group.position.set(0,0.762,-0.250);
      root.add(rider.group);
    
      let lean=0, steer=0, spin=0, lightsOn=true;
      const hands=[HAND_L.clone(),new THREE.Vector3(-HAND_L.x,HAND_L.y,HAND_L.z)];
      const shoulderL=new THREE.Vector3(0.196,0.432,0.052);
    
      function solveArms(){
        const m=new THREE.Matrix4().makeRotationFromEuler(rider.upper.rotation);
        for(const A of rider.arms){
          const sh=new THREE.Vector3(A.s*shoulderL.x,shoulderL.y,shoulderL.z).applyMatrix4(m);
          const hand=hands[A.s>0?0:1];
          const el=solve2(sh,hand,0.235,0.225,new THREE.Vector3(A.s*1.4,-0.5,-0.9));
          A.up.position.copy(sh).addScaledVector(new THREE.Vector3().subVectors(el,sh),0.5);
          A.up.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3().subVectors(el,sh).normalize());
          A.fo.position.copy(el).addScaledVector(new THREE.Vector3().subVectors(hand,el),0.5);
          A.fo.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3().subVectors(hand,el).normalize());
          A.el.position.copy(el);
          A.gl.position.copy(hand);
          A.gl.rotation.set(0,0,A.s*-0.25);
        }
      }
    
      root.setLean=function(a){
        lean=Math.max(-0.55,Math.min(0.55,a||0));
        rider.upper.rotation.set(0.145,rider.upper.rotation.y,-lean);
        rider.upper.rotation.y=-lean*0.30;
        rider.head.rotation.z=lean*0.45;
        rider.group.position.x=lean*0.055;
        rider.group.position.y=0.762-Math.abs(lean)*0.010;
        solveArms();
        return root;
      };
      root.setSteer=function(a){
        steer=a||0;
        FL.rotation.y=steer; FR.rotation.y=steer;
        return root;
      };
      root.setSpin=function(a){
        spin=a||0;
        wFL.rotation.x=spin; wFR.rotation.x=spin; wRL.rotation.x=spin; wRR.rotation.x=spin;
        return root;
      };
      root.setLights=function(on){
        lightsOn=!!on;
        for(const m of [M.lampW,M.lampR]) m.emissiveIntensity=lightsOn?1.4:0.05;
        return root;
      };
      root.setPalette=function(p){
        Object.assign(pal,p||{});
        applyPalette(M,pal);
        return root;
      };
      root.userData={rider:rider.group,wheels:{fl:wFL,fr:wFR,rl:wRL,rr:wRR},
        steerPivots:{fl:FL,fr:FR},materials:M,palette:pal,
        getLean:()=>lean,getSteer:()=>steer};
    
      root.setLean(opt.lean===undefined?0.22:opt.lean);
      root.setSteer(opt.steer||0);
      root.setLights(true);
      return root;
    }
    
    
    const car = createCar({ variant: 'flat' });
    if (car.setPalette) car.setPalette({ floor: 0.32, paint: 0xcdb894 });
    const ud = car.userData || {};
    return {
      root: car,
      rider: ud.rider || null,
      head: null,
      wheels: [],
      wheelR: 0.42,
      paintParts: [], accParts: [],
      api: {
        setLean: a => car.setLean(a),
        setSteer: a => car.setSteer(a),
        setSpin: a => car.setSpin(a),
        setLights: b => car.setLights(b)
      }
    };
  }
  window.ROCKY_CAR_MODEL = { version: 4, build: buildModule };
})();
