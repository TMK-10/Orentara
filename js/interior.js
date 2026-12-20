import * as T from "three";

const navy=0x183347, ivory=0xe1e6dc, gold=0xffb431, steel=0x7894a1,
  teal=0x157d81, oak=0xb77943, glass=0x5ccfe2, black=0x0c1f2b;
const rooms = {
  cabin: ["Kabin awak", "Tempat tidur, loker pribadi, dan meja kerja di area akomodasi awak."],
  mess: ["Ruang makan", "Meja makan bersama dan area penyajian makanan untuk awak kapal."],
  bridge: ["Anjungan", "Konsol navigasi dan kemudi menghadap jendela depan di Bridge Deck."],
  engine: ["Ruang mesin", "Mesin utama MAN 10L35/44DF berdaya 5.100 kW menggerakkan satu baling-baling. Dua genset Wärtsilä 6L26 di sisi mesin memasok listrik kapal."]
};

const cube=new T.BoxGeometry(), drum=new T.CylinderGeometry(.5,.5,1,24);
const paints=new Map();
function build(key) {
  const group=new T.Group();
  function part(color,x,y,z,w,h,d,geometry=cube) {
    if (!paints.has(color)) paints.set(color,new T.MeshStandardMaterial({
      color, roughness:.63, metalness:color===steel ? .48 : .08,
      emissive:color===glass?0x124b63:0
    }));
    const m=new T.Mesh(geometry,paints.get(color));
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    m.castShadow=m.receiveShadow=true;
    group.add(m);
    return m;
  }
  const cyl=(c,x,y,z,r,h)=>part(c,x,y,z,r,h,r,drum);
  function pipe(c,a,b,d) {
    const start=new T.Vector3(...a), end=new T.Vector3(...b);
    const m=cyl(c,0,0,0,d,start.distanceTo(end));
    m.position.lerpVectors(start,end,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
  }
  function seat(x,z,dir=1) {
    cyl(black,x,.07,z,.53,.12); cyl(steel,x,.35,z,.14,.64);
    part(navy,x,.7,z,.72,.18,.65);
    part(teal,x,1.09,z+.29*dir,.72,.74,.15);
  }
  function table(x,z,w,d) {
    part(oak,x,1.07,z,w,.13,d);
    for(const s of [-1,1]) for(const t of [-1,1])
      part(steel,x+s*(w/2-.14),.51,z+t*(d/2-.14),.09,1,.09);
  }
  const machinery=key==="engine";
  part(navy,0,-.26,0,10.25,.42,7.25);
  part(gold,0,-.1,0,10.29,.045,7.29);
  for(let i=0;i<14;i++) part(machinery?steel:i%2?0xd2b68e:0xc6a780,0,-.04,i*.5-3.25,10,.08,.492);
  for(const s of [-1,1]){
    part(ivory,s*4.98,.38,0,.13,.76,7);
    part(teal,s*4.98,.77,0,.17,.07,7);
  }
  part(machinery?navy:ivory,0,1.46,-3.48,10,2.92,.15);
  part(teal,0,.26,-3.37,9.98,.52,.09);
  part(navy,0,2.94,-3.48,10.1,.1,.21);
  if(!machinery) {
    const count=key==="bridge"?7:3;
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*1.35;
      part(navy,x,1.99,-3.37,1.34,1.45,.12);
      part(glass,x,1.99,-3.29,1.18,1.27,.06);
      part(0x277693,x,1.61,-3.25,1.18,.48,.03);
    }
  }
  if(key==="cabin"){
    for(const s of [-1,1]){
      const x=s*3.67;
      part(oak,x,.38,1.14,1.92,.75,3.84);
      part(ivory,x,.85,1.14,1.84,.28,3.72);
      part(teal,x,1,1.64,1.88,.17,2.79);
      part(0x93ced2,x,1.1,.48,1.9,.08,.46);
      part(0xfffaf0,x,1.08,-.24,1.35,.22,.66);
      part(oak,x,.89,-.8,1.96,1.77,.12);
      for(const a of [-1,1]){
        const u=x+a*.51;
        part(oak,u,1.32,-2.58,.99,2.64,1.54);
        part(steel,u-a*.33,1.25,-1.78,.06,.4,.06);
        for(let j=0;j<3;j++)part(navy,u,2.14+j*.08,-1.8,.57,.032,.03);
      }
    }
    table(0,-2.52,4.32,1.42); seat(.3,-1.14);
    part(navy,0,1.21,-2.53,1,.09,.62);
    part(navy,0,1.56,-2.85,1,.69,.09);
    part(glass,0,1.56,-2.79,.91,.58,.03);
    part(0x255367,0,.016,1.45,3,.03,3.2);
  }
  if(key==="mess"){
    for(const x of [-2.42,2.42]){
      table(x,.85,3.65,1.47);
      for(const dx of [-1.13,0,1.13]) for(const s of [-1,1]){
        seat(x+dx,.85+s*1.18,s);
        cyl(ivory,x+dx,1.16,.85+s*.4,.49,.04);
        cyl(teal,x+dx+.36,1.25,.85+s*.34,.16,.22);
      }
    }
    part(oak,0,.66,-2.64,9,1.32,1.3);
    part(ivory,0,1.36,-2.64,9.1,.12,1.38);
    for(let i=-2;i<=2;i++){
      part(steel,i*1.45,1.44,-2.64,1.23,.07,.89);
      part(navy,i*1.45,1.49,-2.64,1.04,.05,.72);
      part(steel,i*1.45,.98,-1.96,.5,.07,.06);
    }
  }
  if(key==="bridge"){
    for(let i=-2;i<=2;i++){
      const x=i*1.79;
      part(navy,x,.65,-1.57,1.75,1.3,1.4);
      part(steel,x,1.32,-1.57,1.78,.1,1.45);
      part(black,x,1.84,-1.96,1.46,.96,.14);
      part(0x134459,x,1.84,-1.88,1.3,.8,.04);
      for(let r=1;r<=3;r++){
        const ring=part(glass,x,1.84,-1.84,1,1,1,new T.TorusGeometry(r*.11,.009,5,32));
        ring.castShadow=false;
      }
      pipe(gold,[x,1.84,-1.8],[x+.28,2,-1.8],.027);
      for(let n=0;n<7;n++)cyl([gold,glass,teal][n%3],x-.6+n*.2,1.41,-1.19,.11,.1);
    }
    for(const x of [-2,2])seat(x,.35);
    cyl(steel,0,.68,-.32,.32,1.36);
    part(navy,0,1.55,-.25,1,1,1,new T.TorusGeometry(.42,.055,8,36));
    for(let i=0;i<3;i++)pipe(steel,[0,1.55,-.25],[.42*Math.sin(i*2.094),1.55+.42*Math.cos(i*2.094),-.25],.052);
    table(-2.48,2.55,3.56,1.27);part(ivory,-2.48,1.15,2.55,2.3,.025,1);
  }
  if(machinery){
    for(const s of [-1,1]){
      part(gold,0,.015,s*1.54,9.68,.035,.09);
      const z=s*2.45;
      part(black,.25,.18,z,5.2,.34,1.1);
      part(teal,.86,.74,z,3.42,.91,.94);
      pipe(0x315261,[-2.35,.74,z],[-.87,.74,z],1.04);
      for(let i=0;i<6;i++){
        part(ivory,-.53+i*.55,1.27,z,.45,.22,.83);
        pipe(steel,[-2.24+i*.18,.74,z],[-2.14+i*.18,.74,z],1.09);
      }
      for(const x of [-3.4,3.4]) {
        pipe(gold,[x,0,z-.78],[x,1.19,z-.78],.06);
        pipe(gold,[x,0,z+.78],[x,1.19,z+.78],.06);
        pipe(gold,[x,1.19,z-.78],[x,1.19,z+.78],.065);
      }
    }
    part(black,.37,.24,0,6.6,.46,2.14);
    part(0x216b66,.37,1.16,0,6.23,1.49,1.85);
    pipe(steel,[-4.95,.77,0],[-2.68,.77,0],.53);
    pipe(navy,[-3.6,.77,0],[-3.18,.77,0],1.4);
    pipe(gold,[-3.64,.77,0],[-3.55,.77,0],1.44);
    for(let i=0;i<10;i++){
      const x=-2.35+i*.6;
      part(teal,x,1.99,0,.55,.44,1.75);
      part(ivory,x,2.28,0,.51,.18,1.28);
      cyl(steel,x,2.42,0,.27,.12);
      pipe(steel,[x,1.9,.75],[x,1.12,1.06],.12);
      pipe(steel,[x,2,-.78],[x,2.46,-1.12],.2);
      part(navy,x,.87,.937,.42,.52,.08);
    }
    pipe(steel,[-2.77,2.46,-1.12],[3.58,2.46,-1.12],.38);
    pipe(steel,[3.58,2.46,-1.12],[3.58,3.2,-1.12],.38);
    for(let i=0;i<3;i++){
      const y=1.96+i*.33;
      pipe([steel,gold,0xe14e38][i],[-4.42,y,-3.2],[4.42,y,-3.2],.13);
    }
  }
  return group;
}

// Cut only the stern of the combined SHIP mesh, in world metres.
// The same moving planes mask the inset, the hull and the sun's depth pass.
export function createInterior(scene,host,onExit) {
  const width={value:0}, deck={value:16.95};
  function mask(mat,inside){
    const prior=mat.onBeforeCompile;
    const key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+"-stern-"+inside;
    mat.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.uniforms.cutWidth=width;
      shader.uniforms.cutDeck=deck;
      shader.vertexShader="varying vec3 vStern;\n"+shader.vertexShader.replace("#include <project_vertex>",
        "#include <project_vertex>\nvStern=(modelMatrix*vec4(transformed,1.)).xyz;");
      shader.fragmentShader="varying vec3 vStern; uniform float cutWidth,cutDeck;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",`
        #include <clipping_planes_fragment>
        float edge=abs(vStern.z)-cutWidth;
        bool well=cutDeck<9. && vStern.x>2.2 && vStern.x<19.8 && abs(vStern.z)<6.4;
        bool above=vStern.y>(well?cutDeck:max(9.72,cutDeck));
        ${inside?"if(edge>=0.)discard;":"if(vStern.x<21.25 && above && edge<0.)discard;"}
      `);
    };
    mat.needsUpdate=true;
    return mat;
  }
  const depth=[false,true].map(inside=>mask(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),inside));
  const seen=new WeakSet();
  function prepare(root,inside){
    root.traverse(m=>{
      if(!m.isMesh)return;
      m.customDepthMaterial=depth[+inside];
      if(!seen.has(m.material)){
        seen.add(m.material);
        mask(m.material,inside);
      }
    });
  }
  const cache=new Map();
  let current=null, active=false, phase=0, delay=0, destination=null;
  const bar=document.createElement("div");
  bar.className="room-bar";
  bar.hidden=true;
  host.append(bar);
  const buttons=new Map();
  function button(title,action){
    const b=document.createElement("button");
    b.type="button"; b.textContent=title;
    b.addEventListener("click",action);
    bar.append(b);return b;
  }
  for(const [id,[name]] of Object.entries(rooms)){
    buttons.set(id,button(name,()=>host.dispatchEvent(new CustomEvent("visitroom",{detail:id}))));
  }
  button("Tutup dek",onExit);
  // x, floor level, scale in room coordinates, camera direction
  const layout={
    cabin:[12.8,16.94,1.77,1.03,1.46,[-1,1.45,.34]],
    mess:[12.8,13.66,1.77,1.03,1.46,[-1,1.55,.34]],
    bridge:[14.8,20.12,1.85,1.04,1.28,[-1,1.3,.32]],
    engine:[11,7.38,1.67,1.32,1.74,[.28,1.94,1]]
  };
  function install(id){
    if(current)scene.remove(current);
    if(!cache.has(id)){
      const room=build(id);
      const [x,y,sx,sy,sz]=layout[id];
      room.scale.set(sx,sy,sz);
      room.position.set(x,y,0);
      if(id!=="engine")room.rotation.y=-Math.PI/2;
      prepare(room,true);
      cache.set(id,room);
    }
    current=cache.get(id);
    deck.value=layout[id][1]-.08;
    scene.add(current);
  }
  return {
    get active(){return active;},
    attach(root){prepare(root.getObjectByName("SHIP")||root,false);},
    open(id){
      if(!active && !phase)delay=.68;
      active=true;
      destination=id;
      if(!phase)install(id);
      bar.hidden=false;
      for(const [k,b] of buttons)b.setAttribute("aria-pressed",String(k===id));
      return rooms[id];
    },
    view(aspect){
      const [x,y,,,,dir]=layout[destination];
      const target=new T.Vector3(x,y+.45,0);
      const distance=Math.max(36,36/Math.max(.48,aspect));
      return {target,pos:new T.Vector3(...dir).normalize().multiplyScalar(distance).add(target)};
    },
    close(){delay=0;active=false;bar.hidden=true;},
    update(dt,reduced){
      if(!current)return;
      if(delay>0 && !reduced){delay-=dt;return;}
      const switching=active && current!==cache.get(destination);
      const step=reduced?1:dt*(switching ? 3 : active ? .86 : 1.6);
      phase=T.MathUtils.clamp(phase+(active&&!switching?step:-step),0,1);
      if(!phase){
        if(switching)install(destination);
        else if(!active){scene.remove(current);current=null;}
      }
      width.value=12.6*phase*phase*(3-2*phase);
    }
  };
}
