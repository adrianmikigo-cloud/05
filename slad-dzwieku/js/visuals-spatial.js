// Software-projected 3D geometry. Faces are depth-sorted and translucently
// shaded on the existing Canvas 2D, preserving local video and transparent PNGs.
const TAU = Math.PI * 2;
const P = 'Głębokie 3D';
const colors = f => [f.accent, f.secondary, f.third];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const hash = n => { const x = Math.sin(n * 127.1 + 71.7) * 43758.5453; return x - Math.floor(x); };
const band = (f, i) => (f.spectrum[Math.min(f.spectrum.length - 1, Math.max(0, Math.floor(i)))] || 0) / 255;
const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mul = (v, k) => [v[0]*k, v[1]*k, v[2]*k];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = v => { const n = Math.hypot(...v) || 1; return mul(v, 1 / n); };
const mix = (a,b,k) => a*(1-k)+b*k;

function rotate(v, yaw, pitch, roll = 0) {
  const [x,y,z] = v, ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(pitch), sb = Math.sin(pitch), cc = Math.cos(roll), sc = Math.sin(roll);
  const x1=x*ca+z*sa, z1=-x*sa+z*ca, y2=y*cb-z1*sb, z2=y*sb+z1*cb;
  return [x1*cc-y2*sc, x1*sc+y2*cc, z2];
}
function project(f, v, scale = 0.37) {
  const camera = 4.6, depth = camera / Math.max(1.5, camera + v[2]);
  const s = Math.min(f.w, f.h) * scale * depth;
  return [f.w / 2 + v[0] * s, f.h / 2 + v[1] * s];
}
function mesh() { return { vertices: [], faces: [] }; }
function quad(m, a, b, c, d, shade = 0) { m.faces.push({ indices:[a,b,c,d], shade }); }
function surface(rows, cols, fn) {
  const m = mesh();
  for (let i=0; i<=rows; i++) for (let j=0; j<=cols; j++) m.vertices.push(fn(i/rows,j/cols,i,j));
  for (let i=0; i<rows; i++) for (let j=0; j<cols; j++) {
    const a=i*(cols+1)+j, b=(i+1)*(cols+1)+j;
    quad(m,a,b,b+1,a+1, (i+j)%3);
  }
  return m;
}
// Painters algorithm: farthest faces first; face normals give diffuse shading.
// Bounded per-frame geometry keeps the experience usable on phones.
function render(f, m, { yaw = f.time*0.25, pitch = -0.45, roll = 0, scale = 0.37, opacity = 0.27, stroke = 0.27 } = {}) {
  const p=f.pen, cs=colors(f), v=m.vertices.map(q => rotate(q,yaw,pitch,roll)), projected=v.map(q => project(f,q,scale));
  const faces=m.faces.map(face => {
    const [a,b,c] = face.indices.map(i=>v[i]), normal=unit(cross(sub(b,a),sub(c,a)));
    const light=0.35+0.65*Math.abs(normal[0]*0.35-normal[1]*0.55-normal[2]*0.75);
    return { ...face, light, z:face.indices.reduce((sum,i)=>sum+v[i][2],0)/face.indices.length };
  }).sort((a,b)=>b.z-a.z);
  p.lineJoin='round';
  for (const face of faces) {
    p.beginPath(); face.indices.forEach((index,i)=>{ const a=projected[index]; if(i===0) p.moveTo(a[0],a[1]); else p.lineTo(a[0],a[1]); }); p.closePath();
    p.fillStyle=cs[face.shade%3]; p.globalAlpha=clamp(opacity*face.light,0,0.8); p.fill();
    if(stroke) { p.strokeStyle=cs[face.shade%3]; p.globalAlpha=clamp(stroke*face.light,0,0.9); p.lineWidth=0.75+f.high*0.5; p.stroke(); }
  }
}
function box(m,x,y,z,sx,sy,sz,seed=0) {
  const base=m.vertices.length;
  for (const [a,b,c] of [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]) m.vertices.push([x+a*sx,y+b*sy,z+c*sz]);
  for (const [i,face] of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]].entries())
    m.faces.push({indices:face.map(n=>n+base),shade:(i+seed)%3});
}
function lines3d(f, paths, opts = {}) {
  const p=f.pen, yaw=opts.yaw??f.time*0.25, pitch=opts.pitch??-0.45, scale=opts.scale??0.37, cs=colors(f);
  paths.forEach((path,i)=>{
    p.beginPath(); p.strokeStyle=cs[i%3]; p.globalAlpha=clamp((opts.alpha??0.5)+f.high*0.15,0,0.9); p.lineWidth=opts.width??1.1;
    path.forEach((v,j)=>{ const [x,y]=project(f,rotate(v,yaw,pitch),scale); if(j===0)p.moveTo(x,y);else p.lineTo(x,y); }); p.stroke();
  });
}

export const SPATIAL_EFFECTS = {
  knot3d: {
    name: 'Węzeł toroidalny', pack:P,
    hint:'Trójwymiarowa wstęga zwija się w skomplikowany węzeł i pulsuje wraz z basem.',
    draw(f) {
      const curve = t => { const u=t*TAU, r=1.05+0.37*Math.cos(3*u); return [r*Math.cos(2*u), r*Math.sin(2*u), 0.37*Math.sin(3*u)]; };
      const m=surface(64,8,(u,v,i)=>{
        const centre=curve(u), tangent=unit(sub(curve(u+0.0001),centre));
        let normal=unit(cross(tangent,[0,0,1])); if(Math.hypot(...normal)<0.01) normal=[1,0,0];
        const binormal=unit(cross(tangent,normal)), a=v*TAU, tube=0.12+f.bass*0.05+band(f,4+(i%64)*3)*0.1;
        return add(centre,add(mul(normal,Math.cos(a)*tube),mul(binormal,Math.sin(a)*tube)));
      });
      render(f,m,{yaw:f.time*0.23,pitch:-0.55,roll:0.15,opacity:0.34,stroke:0.22,scale:0.31});
    },
  },
  mobius3d: {
    name:'Wstęga Möbiusa', pack:P,
    hint:'Jednostronna powierzchnia skręca się w przestrzeni i faluje wraz z melodią.',
    draw(f) {
      const m=surface(72,7,(u,v,i)=>{
        const a=u*TAU, width=(v-0.5)*(0.65+f.mid*0.32), radius=1.05+width*Math.cos(a/2)+band(f,4+(i%72)*2)*0.1;
        return [radius*Math.cos(a),radius*Math.sin(a),width*Math.sin(a/2)];
      });
      render(f,m,{yaw:f.time*0.26,pitch:-0.7,roll:0.15,opacity:0.32,stroke:0.2,scale:0.37});
      const path=[]; for(let i=0;i<=100;i++){const a=i/100*TAU;path.push([1.05*Math.cos(a),1.05*Math.sin(a),0]);}
      lines3d(f,[path],{yaw:f.time*0.26,pitch:-0.7,scale:0.37,alpha:0.5});
    },
  },
  planet3d: {
    name:'Planeta rezonansu', pack:P,
    hint:'Sferyczna planeta z ruchomą siatką, pierścieniami i satelitami reaguje na widmo.',
    draw(f) {
      const m=surface(16,32,(u,v,i,j)=>{
        const lat=(u-0.5)*Math.PI, lon=v*TAU, r=0.75+f.bass*0.1+band(f,4+(j%32)*4)*0.1;
        return [r*Math.cos(lat)*Math.cos(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.sin(lon)];
      });
      render(f,m,{yaw:f.time*0.3,pitch:-0.35,opacity:0.08,stroke:0.25,scale:0.39});
      const rings=[];
      for(let k=0;k<3;k++) {const path=[]; for(let i=0;i<=100;i++){const a=i/100*TAU; const r=1.1+k*0.12; path.push([r*Math.cos(a),Math.sin(a)*0.1*(k-1),r*Math.sin(a)]);} rings.push(path);}
      lines3d(f,rings,{yaw:f.time*0.12,pitch:-0.7,scale:0.39,alpha:0.35});
      const p=f.pen;for(let i=0;i<9;i++){const a=f.time*(0.4+i*0.025)+i*TAU/9;const q=project(f,rotate([1.3*Math.cos(a),0,1.3*Math.sin(a)],f.time*0.12,-0.7),0.39);p.fillStyle=colors(f)[i%3];p.globalAlpha=0.6+f.high*0.3;p.beginPath();p.arc(q[0],q[1],1.5+f.high*3,0,TAU);p.fill();}
    },
  },
  terrain3d: {
    name:'Ocean widma 3D', pack:P,
    hint:'Przestrzenna siatka falującego oceanu wznosi się i opada zgodnie z pasmami muzyki.',
    draw(f) {
      const m=surface(24,24,(u,v,i,j)=>{
        const x=(u-0.5)*3.4,z=(v-0.5)*3.4, e=band(f,5+((i*3+j)%80)*3);
        const y=0.3*Math.sin(x*3+f.time*1.1)*Math.cos(z*2.5-f.time*0.7)*(0.4+f.bass)+e*0.35;
        return [x,-y,z];
      });
      render(f,m,{yaw:0.3+Math.sin(f.time*0.15)*0.2,pitch:-0.9,opacity:0.14,stroke:0.32,scale:0.30});
    },
  },
  city3d: {
    name:'Miasto przyszłości 3D', pack:P,
    hint:'Wielopiętrowe miasto w perspektywie: wieże rosną do rytmu i rozświetlają się przy basie.',
    draw(f) {
      const m=mesh();
      for(let x=0;x<7;x++) for(let z=0;z<7;z++){
        const i=x*7+z, height=0.2+hash(i+9)*0.95+band(f,4+i*4)*0.6+f.bass*0.12;
        box(m,(x-3)*0.4,-height/2+0.4,(z-3)*0.4,0.14,height/2,0.14,i);
      }
      render(f,m,{yaw:f.time*0.12,pitch:-0.7,opacity:0.3,stroke:0.3,scale:0.30});
    },
  },
  sponge3d: {
    name:'Fraktal sześcianów', pack:P,
    hint:'Obracający się fraktal przestrzenny z setek mniejszych sześcianów.',
    draw(f) {
      const cells=[];
      for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++) if((x===0)+(y===0)+(z===0)<2)cells.push([x,y,z]);
      const p=f.pen, cs=colors(f), yaw=f.time*0.18, pitch=-0.45, scale=0.38, expansion=1+f.bass*0.2;
      const segments=[[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]];
      for(let color=0;color<3;color++){
        p.beginPath();p.strokeStyle=cs[color];p.globalAlpha=0.25+f.high*0.3;p.lineWidth=0.8+f.mid*0.8;
        for(let i=0;i<cells.length;i++)for(let j=0;j<cells.length;j++){
          if((i+j)%3!==color || (Math.min(f.w,f.h)<400 && (i*20+j)%2))continue;
          const a=cells[i],b=cells[j], centre=add(mul(a,0.72*expansion),mul(b,0.24*expansion)), r=0.108;
          const vs=[];for(let bit=0;bit<8;bit++)vs.push(project(f,rotate(add(centre,[(bit&1?1:-1)*r,(bit&2?1:-1)*r,(bit&4?1:-1)*r]),yaw,pitch),scale));
          for(const [v,w] of segments){p.moveTo(vs[v][0],vs[v][1]);p.lineTo(vs[w][0],vs[w][1]);}
        }
        p.stroke();
      }
    },
  },
  station3d: {
    name:'Stacja orbitalna', pack:P,
    hint:'Wielopierścieniowa stacja i satelity obracają się w przestrzeni do rytmu muzyki.',
    draw(f) {
      const m=mesh(), n=12;
      box(m,0,0,0,0.2,0.2,0.2,0);
      for(let i=0;i<n;i++){
        const a=i*TAU/n, r=1.0+f.bass*0.12;
        box(m,Math.cos(a)*r,0,Math.sin(a)*r,0.12,0.12+band(f,4+i*12)*0.2,0.12,i);
      }
      for(let i=0;i<6;i++){
        const a=i*TAU/6+f.time*0.35, r=1.65;
        box(m,Math.cos(a)*r,Math.sin(a*2)*0.18,Math.sin(a)*r,0.075,0.075,0.075,i+1);
      }
      render(f,m,{yaw:f.time*0.2,pitch:-0.65,opacity:0.42,stroke:0.38,scale:0.33});
      const paths=[]; for(let k=0;k<3;k++){const path=[];for(let i=0;i<=90;i++){const a=i*TAU/90,r=0.68+k*0.3;path.push([Math.cos(a)*r,Math.sin(a*2+k)*0.05,Math.sin(a)*r]);}paths.push(path);}
      for(let i=0;i<6;i++){const a=i*TAU/6;paths.push([[0,0,0],[Math.cos(a),0,Math.sin(a)]]);}
      lines3d(f,paths,{yaw:f.time*0.2,pitch:-0.65,scale:0.33,alpha:0.48});
    },
  },
  vortex3d: {
    name:'Podróż przez tunel 3D', pack:P,
    hint:'Wielowarstwowa spiralna podróż w perspektywie, z ruchomymi punktami i falami dźwięku.',
    draw(f) {
      const p=f.pen, cs=colors(f), paths=[];
      for(let ring=0;ring<26;ring++){
        const z=((ring/26+f.time*(0.06+f.bass*0.025))%1)*5-2.2, path=[];
        const r=0.75+0.15*Math.sin(z*1.8+f.time)+band(f,3+ring*6)*0.2;
        for(let i=0;i<=40;i++){const a=i*TAU/40+z*0.6+f.time*0.15;path.push([Math.cos(a)*r+0.25*Math.sin(z*0.7),Math.sin(a)*r+0.18*Math.cos(z*0.6),z]);}
        paths.push(path);
      }
      lines3d(f,paths,{yaw:0.12*Math.sin(f.time*0.2),pitch:0.12*Math.cos(f.time*0.2),scale:0.32,alpha:0.32+f.mid*0.15,width:1.2+f.high});
      for(let i=0;i<45;i++){
        const z=((hash(i+9)+f.time*0.11)%1)*5-2.2,a=hash(i+53)*TAU+z*0.6,r=0.95;
        const [x,y]=project(f,[Math.cos(a)*r,Math.sin(a)*r,z],0.32);
        p.fillStyle=cs[i%3];p.globalAlpha=0.5+f.high*0.3;p.beginPath();p.arc(x,y,1+f.high*2,0,TAU);p.fill();
      }
    },
  },
};
