function toy3D(o, kit) {
  const group = new THREE.Group();
  const { w, h, type } = o;
  const s = Math.min(w, h);
  const sphere = (x, y, z, rx, ry, rz, color) =>{
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),kit.mat(color));
    m.position.set(x,y,z);m.scale.set(rx,ry,rz);group.add(m);return m;
  };
  const box = (x, y, z, width, depth, height, color, radius) =>
    kit.box(group, x, y, z, width, depth, height, color, radius);
  const cylinder = (x, y, z, top, bottom, height, color, sides=32) =>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,height,sides),kit.mat(color));
    m.rotation.x=Math.PI/2;m.position.set(x,y,z);group.add(m);return m;
  };
  function horizontalCylinder(x, y, z, top, bottom, height, color, sides) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, sides), kit.mat(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function tube(points, radius, color, segments = 10) {
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, segments, radius, 6), kit.mat(color));
    group.add(mesh);
    return mesh;
  }

  if(type==='blocks'){
    const red=0xe6382b,white=0xf5ebdf,yellow=0xffcb26;
    cylinder(0,0,.32*s,.475*s,.43*s,.64*s,red,48);
    cylinder(0,0,.045*s,.436*s,.43*s,.07*s,yellow,48);
    cylinder(0,0,.655*s,.492*s,.49*s,.085*s,white,48);
    cylinder(0,0,.701*s,.43*s,.43*s,.012*s,red,48);
    const label=kit.tex(512,256,(c,W,H)=>{
      c.fillStyle='#e6382b';c.fillRect(0,0,W,H);
      c.fillStyle='#ffcb26';c.fillRect(0,H-22,W,22);
      for(let j=0;j<4;j++){
        const x=64+j*128;
        c.fillStyle='#fff0c8';c.font='bold 17px sans-serif';c.textAlign='center';c.fillText('BLOCCHI',x,35);
        for(let i=0;i<5;i++){
          c.save();c.translate(x+Math.sin(i*2.4)*34,80+i*24);c.rotate((i%3-1)*.32);
          c.fillStyle=['#ffd539','#5ebd62','#377fc6','#f5e1af','#ff8e27'][i];
          c.fillRect(-18,-10,36,20);c.fillStyle='#563a2244';c.fillRect(-18,6,36,4);c.restore();
        }
      }
    });
    const skin=new THREE.Mesh(new THREE.CylinderGeometry(.479*s,.436*s,.55*s,48,1,true),
      new THREE.MeshStandardMaterial({map:label,roughness:.65,side:THREE.DoubleSide}));
    skin.rotation.x=Math.PI/2;skin.position.z=.34*s;group.add(skin);
    const pts=Array.from({length:13},(_,i)=>{
      const a=i*Math.PI/12;return [Math.cos(a)*.47*s,0,(.59+Math.sin(a)*.40)*s];
    });
    tube(pts,.021*s,white,24);
    for(const side of [-1,1])sphere(side*.46*s,0,.59*s,.03*s,.03*s,.03*s,white);
    return group;
  }
  if (type === 'bear') {
    const fur = 0xb77b4a;
    const lightFur = 0xd79c65;
    const suede = 0xedc795;
    const dark = 0x39241c;
    function plush(x, y, z, a, b, c, color) {
      return sphere(x * w, y * h, z * s, a * w, b * h, c * s, color);
    }
    plush(0, -.05, .34, .27, .26, .33, fur);
    plush(0, .145, .34, .184, .082, .22, suede);
    for (const side of [-1, 1]) {
      plush(side * .31, .03, .38, .13, .13, .23, lightFur).rotation.y = -side * .42;
      plush(side * .23, .216, .143, .166, .228, .143, lightFur);
      plush(side * .23, .407, .148, .105, .042, .091, suede);
      for (const i of [-1, 0, 1]) {
        plush(side * .23 + i * .041, .44, .197, .014, .009, .02, 0x9c5e40);
      }
      plush(side * .235, -.03, 1.035, .126, .105, .129, fur);
      plush(side * .239, .051, 1.047, .081, .027, .086, suede);
    }
    const scarf = 0xa73043;
    plush(0, -.014, .638, .254, .239, .098, scarf);
    plush(-.176, .171, .604, .078, .059, .082, 0xc24650);
    box(-.183 * w, .196 * h, .474 * s, .12 * w, .058 * h, .27 * s, scarf, .017 * s)
      .rotation.y = .22;
    plush(0, 0, .833, .311, .261, .249, lightFur);
    plush(0, .217, .772, .161, .095, .108, 0xffdba8);
    for (const side of [-1, 1]) {
      plush(side * .111, .239, .875, .027, .021, .036, dark);
      plush(side * .111 - .007, .254, .886, .009, .007, .011, 0xfff0d7);
    }
    plush(0, .303, .805, .056, .025, .036, dark);
    for (const side of [-1, 1]) {
      tube([[0,.311,.785],[0,.313,.752],[side*.039,.309,.737],[side*.07,.3,.755]]
        .map(([x,y,z]) => [x*w,y*h,z*s]), .0055 * s, dark, 6);
    }
  } else if (type === 'horse') {
    const wood = 0xca864a;
    const rail = 0x884a33;
    const lightWood = 0xe7a863;
    const teal = 0x327e78;
    function shape(x, y, z, a, b, c, color) {
      return sphere(x * w, y * h, z * s, a * w, b * h, c * s, color);
    }
    function bar(x, y, z, a, b, c, color) {
      return box(x * w, y * h, z * s, a * w, b * h, c * s, color, .025 * s);
    }
    for (const side of [-1, 1]) {
      const railY = side * h * .343;
      tube([[-.448,.23],[-.35,.143],[-.18,.081],[0,.06],[.18,.081],[.35,.143],[.448,.23]]
        .map(([x,z]) => [x*w, railY, z*s]), .06 * s, rail, 14);
      for (const x of [-.448, .448]) sphere(x*w, railY, .23*s, .06*s, .06*s, .06*s, rail);
      for (const end of [-1, 1]) {
        const leg = bar(end * .23, side * .255, .365, .09, .1, .52, wood);
        leg.rotation.set(side * .14, -end * .27, 0);
        horizontalCylinder(end * .255 * w, side * .395 * h, .142 * s,
          .033 * s, .033 * s, .027 * s, lightWood, 12);
      }
    }
    for (const x of [-.24, .24]) bar(x, 0, .153, .09, .7, .076, rail);
    shape(.019, 0, .59, .316, .254, .188, wood);
    bar(.025, 0, .711, .335, .565, .085, rail);
    bar(.044, 0, .795, .31, .582, .091, teal);
    shape(.309,.004,.604,.102,.1,.049,rail).rotation.y = .35;
    shape(.367,.005,.538,.054,.084,.093,rail).rotation.y = -.31;
    shape(-.215,.065,.809,.137,.17,.337,wood).rotation.y = -.32;
    shape(-.143,.047,.899,.058,.176,.242,rail).rotation.y = -.32;
    shape(-.311,.116,1.035,.187,.178,.128,lightWood).rotation.y = -.23;
    shape(-.428,.134,.99,.065,.151,.078,0xf6c991);
    for (const side of [-1, 1]) {
      shape(-.232,.105+side*.086,1.192,.04,.05,.106,wood).rotation.y = -.16;
      shape(-.261,.119+side*.086,1.202,.017,.031,.067,rail);
      shape(-.295,.116+side*.161,1.056,.023,.016,.026,0x382019);
      shape(-.437,.134+side*.127,1.014,.016,.014,.013,rail);
    }
    horizontalCylinder(-.222*w,.104*h,.99*s,.029*s,.029*s,.55*h,teal,14);
    for (const side of [-1, 1]) {
      shape(-.222,.104+side*.275,.99,.026,.043,.039,teal);
    }
  } else if (type === 'ball') {
    const colors = [0xe85147, 0xffd575, 0x369fa9, 0xffedc4, 0xe85147, 0xf6b753, 0x369fa9, 0xffedc4]
      .map(color => new THREE.Color(color));
    const geometry = new THREE.SphereGeometry(1, 32, 18).toNonIndexed();
    const points = geometry.getAttribute('position');
    const rgb = new Float32Array(points.count * 3);
    for (let i = 0; i < points.count; i += 3) {
      const x = points.getX(i) + points.getX(i + 1) + points.getX(i + 2);
      const z = points.getZ(i) + points.getZ(i + 1) + points.getZ(i + 2);
      const angle = Math.atan2(z, x) + Math.PI;
      const color = colors[Math.min(7, Math.floor(angle / (Math.PI / 4)))];
      for (let j = 0; j < 3; j++) color.toArray(rgb, (i + j) * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    const ball = new THREE.Mesh(geometry,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36 }));
    ball.rotation.set(1.02, .38, .44);
    const radius = s * .49;
    ball.scale.set(radius, radius, radius);
    ball.position.z = radius;
    const valve = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), kit.mat(0xffedc4));
    valve.position.y = .993;
    valve.scale.set(.088, .018, .088);
    ball.add(valve);
    group.add(ball);
  } else if (type === 'clay') {
    cylinder(0,0,.285*s,.442*s,.368*s,.57*s,0xf6b646);
    cylinder(0,0,.058*s,.378*s,.376*s,.07*s,0xe29a31);
    cylinder(0,0,.532*s,.447*s,.439*s,.055*s,0xffd46f);
    cylinder(0,0,.61*s,.486*s,.488*s,.134*s,0x488b55,32);
    cylinder(0,0,.687*s,.443*s,.478*s,.035*s,0x69a962,32);
    cylinder(0,0,.705*s,.342*s,.342*s,.012*s,0x82bd76,28);
    // Instance the cap ridges to keep them in one draw call.
    const ribGeometry = new THREE.BoxGeometry(.028*s,.025*s,.087*s);
    const ribs = new THREE.InstancedMesh(ribGeometry, kit.mat(0x5ca260), 24);
    const transform = new THREE.Object3D();
    for (let i = 0; i < ribs.count; i++) {
      const angle = i * Math.PI * 2 / ribs.count;
      transform.position.set(Math.cos(angle)*.483*s, Math.sin(angle)*.483*s, .607*s);
      transform.rotation.z = angle;
      transform.updateMatrix();
      ribs.setMatrixAt(i, transform.matrix);
    }
    group.add(ribs);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff0bd';
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#c74a3d';
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 86, 256, 10);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#804037';
    ctx.font = 'bold 53px sans-serif';
    ctx.fillText('PASTA', 128, 62);
    ctx.fillStyle = '#4f8461';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('DA MODELLARE', 128, 80);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.center.set(.5,.5);texture.rotation=Math.PI;
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(.421*s,.386*s,.247*s,20,1,true,1.07,1.95),
      new THREE.MeshStandardMaterial({ map: texture, roughness: .8 })
    );
    label.rotation.x = Math.PI / 2;
    label.rotation.z = Math.PI;
    label.position.z = .257*s;
    group.add(label);
  } else if (type === 'brick') {
    box(0,0,.222*s,w*.984,h*.984,.444*s,0xc73534,.032*s);
    const alongX = w > h;
    const nx = alongX ? 4 : 2;
    const ny = alongX ? 2 : 4;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const x = ((i + .5) / nx - .5) * w;
        const y = ((j + .5) / ny - .5) * h;
        cylinder(x,y,.493*s,.145*s,.152*s,.104*s,0xdb443a,20);
        cylinder(x,y,.55*s,.126*s,.145*s,.02*s,0xde5247,20);
      }
    }
  } else if (type === 'pencil') {
    const length = Math.max(w, h);
    const radius = .43 * s;
    const alongX = w >= h;
    const point = Math.min(length * .19, radius * 2.8);
    const eraser = radius * 1.4;
    const metal = radius * 1.2;
    function part(start, end, outer, inner, color, sides = 6) {
      const middle = (start + end - length) / 2;
      const piece = horizontalCylinder(alongX ? middle : 0, alongX ? 0 : middle,
        radius * Math.sqrt(3) / 2, outer, inner, end - start, color, sides);
      if (alongX) piece.rotation.z = -Math.PI / 2;
      piece.rotateY(Math.PI / sides);
    }
    const bodyEnd = length - metal - eraser;
    part(0,point*.23,radius*.23,0,0x524039);
    part(point*.23,point,radius,radius*.23,0xe2bc81);
    part(point,bodyEnd,radius,radius,0xe9a332);
    part(bodyEnd,length-eraser,radius*.88,radius*.88,0xb8a79a,12);
    for (const i of [.22,.77]) {
      const edge = bodyEnd + metal*i;
      part(edge,edge+metal*.13,radius*.9,radius*.9,0xd5c4aa,12);
    }
    part(length-eraser,length,radius*.8,radius*.893,0xc8626c,12);
  }
  return group;
}
