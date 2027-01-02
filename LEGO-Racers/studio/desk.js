// Dimensions in room centimetres, shared with the driving collision geometry.
function bedsideGeometry(elevated) {
  const y=elevated?14:34;
  return {
    clock:{x:122,y,z:59.2,w:22,d:12,h:8.155},
    lamp:{x:142.5,y:18.5,z:59.2,base:6.3,shadeX:129.5,shadeY:20.5,shadeZ:83.2,shadeRadius:8.4}
  };
}
function buildDesk(k) {
  const { T, root, box, ball, rod, group, wood, mat, tex } = k;
  const honey = wood(0xc18443);
  const edge = wood(0xa5662d);
  const drawer = wood(0xb97537);
  const chairWood = wood(0x9b582d);
  const walnut = wood(0x542a17);
  const recess = mat(0x603516);
  const brass = new T.MeshStandardMaterial({ color: 0xc18a35, metalness: 0.65, roughness: 0.33 });
  const darkBrass = new T.MeshStandardMaterial({ color: 0x80602c, metalness: 0.63, roughness: 0.47 });
  const ivory = mat(0xf6e2b4);
  const petrolEnamel = new T.MeshStandardMaterial({
    color: 0x23756c, metalness: .18, roughness: .34
  });
  const feet = [];

  function lathe(parent, x, y, z, profile, material) {
    const geometry = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 32);
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function tube(parent, points, radius, material) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
    const mesh = new T.Mesh(new T.TubeGeometry(path, 40, radius, 10, false), material);
    mesh.castShadow = true;
    parent.add(mesh);
  }

  function turnedFoot(parent, x, y, height, radius, material) {
    feet.push(lathe(parent, x, y, 0, [[0, 0], [.65, 0], [.80, .07], [.85, .17], [.65, .26],
      [.64, .36], [.93, .49], [1, .61], [.85, .75], [.68, .87], [1, .91], [1, 1], [0, 1]]
      .map(([r, h]) => [r * radius, h * height]), material));
  }

  function pull(parent, x, y, z) {
    ball(parent, x, y, z, 4.65, .48, 1.65, darkBrass);
    ball(parent, x, y + .42, z + .12, 4.2, 1.25, 1.24, brass);
    tube(parent, [[x - 3.35, y + .26, z], [x - 2.45, y + 1.36, z - .48],
      [x, y + 1.75, z - .65], [x + 2.45, y + 1.36, z - .48], [x + 3.35, y + .26, z]], .34, brass);
    for (const sign of [-1, 1]) ball(parent, x + sign * 3.85, y + .42, z, .24, .20, .24, brass);
  }

  function pedestal(parent, x, width, back, front, bottom, top) {
    const middle = (back + front) / 2;
    const depth = front - back;
    const height = top - bottom;
    box(parent, x, middle, bottom + height / 2, width, depth, height, edge, .65);
    box(parent, x, front, bottom + height / 2, width - 3.2, .5, height - 3, recess, .3);
    const step = (height - 3.8) / 3;
    for (let i = 0; i < 3; i++) {
      const z = bottom + 1.9 + (i + .5) * step;
      box(parent, x, front + .32, z, width - 3.7, 1.65, step - .52, drawer, .52);
      box(parent, x, front + 1.12, z, width - 6, .31, step - 2.25, honey, .46);
      pull(parent, x, front + 1.4, z + .2);
    }
    feet.push(box(parent, x, middle, bottom + .5, width + .9, depth + 1.45, 2, honey, .63));
    for (const dx of [-width / 2 + 3.4, width / 2 - 3.4]) {
      for (const y of [back + 4, front - 4.1]) turnedFoot(parent, x + dx, y, bottom, 2.32, edge);
    }
  }

  const desk = group(root);
  desk.userData.raisedFurniture = true;
  pedestal(desk, 182.6, 32, 8, 65.5, 9.5, 72.9);
  pedestal(desk, 282.4, 32, 8, 65.5, 9.5, 72.9);
  box(desk, 232.5, 10.1, 48, 69, 3.7, 45, edge, .32);
  box(desk, 232.5, 63.8, 68.7, 68.4, 3, 8.6, edge, .42);
  box(desk, 232.5, 65.3, 68.9, 65, .8, 5.9, drawer, .35);
  box(desk, 232.5, 37, 74.4, 137, 62, 3.2, honey, .75);
  box(desk, 232.5, 37, 72.75, 135.5, 60.5, .9, edge, .35);

  const bedside = group(root);
  bedside.userData.raisedFurniture = true;
  pedestal(bedside, 129, 44.6, 7.6, 47.8, 8.4, 56.9);
  box(bedside, 129, 28, 57.8, 48, 44, 2.8, honey, .65);

  function lamp(parent, x, y, z, tall, shadeMaterial, shape={}, innerMaterial) {
    const base = shape.base ?? (tall ? 8.2 : 6.3);
    lathe(parent, x, y, z, [[0, 0], [base - .3, 0], [base, .45], [base, 1.14],
      [base - .55, 1.55], [base - 1.2, 1.85], [base - 2.25, 2.25], [2, 3.1], [0, 3.1]], brass);
    const pole = tall ? 31 : 25;
    const reach = tall ? 12 : 13;
    const sx = shape.shadeX ?? x - reach;
    lathe(parent, x, y, z + 2.5, [[0, 0], [1.7, 0], [1.5, .9], [1.05, 2.15], [.65, 2.15]], brass);
    rod(parent, [x, y, z + 4.1], [x, y, z + pole - 5], .69, brass);
    tube(parent, [[x, y, z + pole - 8], [x - .3, y, z + pole - 1],
      [x - 2.25, y, z + pole + 4.2], [x - 6.7, y, z + pole + 7.2],
      [sx, y + 1.7, z + pole + 6.7]], .63, brass);
    ball(parent, x, y, z + pole - 6.6, 1.19, 1.19, 1.35, darkBrass);
    const tilt = group(parent, sx, shape.shadeY ?? y + 2, shape.shadeZ ?? z + pole - 1);
    tilt.rotation.y = tall ? -.32 : -.21;
    tilt.rotation.x = -.20;
    const radius = shape.shadeRadius ?? (tall ? 12 : 8.4);
    const outside=[[radius * .94, 0], [radius, .20], [radius, .56], [radius * .92, 3.05],
      [radius * .76, 5.65], [radius * .57, 7.75], [radius * .31, 8.65], [2, 9.05], [0, 9.1]];
    const inside=[[0, 8.65], [2, 8.6], [radius * .3, 8.15], [radius * .54, 7.25],
      [radius * .73, 5.4], [radius * .89, 2.8], [radius * .94, 0]];
    if(innerMaterial){
      lathe(tilt, 0, 0, 0, outside, shadeMaterial);
      lathe(tilt, 0, 0, 0, [outside.at(-1), ...inside], innerMaterial);
      // A narrow brass rim separates the enamel from the ivory lining.
      lathe(tilt, 0, 0, 0, [[radius * .942, -.02], [radius * .985, .08],
        [radius + .025, .21], [radius + .025, .53]], brass);
    }else{
      lathe(tilt, 0, 0, 0, [...outside, ...inside], shadeMaterial);
    }
    lathe(tilt, 0, 0, -.07, [[0, .12], [radius * .94, .12], [radius * .97, .35]], ivory);
    lathe(tilt, 0, 0, 8.75, [[0, 0], [2.4, 0], [2.5, .43], [2, .88], [1.4, 1.15],
      [1.3, 2], [.9, 2.7], [0, 2.7]], brass);
  }
  lamp(desk, 290.2, 25.3, 76, true, mat(0x3e4a29));
  const bedsideLamp = group(root);
  const bedsideShape=bedsideGeometry(false), lampShape=bedsideShape.lamp;
  lamp(bedsideLamp, lampShape.x, lampShape.y, lampShape.z, false, petrolEnamel, lampShape, ivory);

  const clockShape=bedsideShape.clock;
  const clock = group(root, clockShape.x, clockShape.y, clockShape.z);
  box(clock, 0, 0, 4, clockShape.w, clockShape.d, 8, walnut, .65);
  box(clock, 0, .15, 7.92, 21.8, 11.6, .47, edge, .24);
  box(clock, 0, 6, 3.9, 20.7, .85, 6.8, mat(0x21201b), .44);
  box(clock, -3.4, 6.43, 4.36, 12.35, .29, 3.75, mat(0x49302a), .18);
  const digitsTex = tex(300, 82, (ctx, w, h) => {
    ctx.fillStyle = '#211513'; ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 62px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f77935'; ctx.fillText('4:27', w / 2, h / 2 + 6);
  });
  digitsTex.flipY = true;
  const clockDisplay = new T.Mesh(new T.PlaneGeometry(10.9, 2.9),
    new T.MeshBasicMaterial({ map: digitsTex }));
  clockDisplay.rotation.set(Math.PI / 2, Math.PI, 0);
  clockDisplay.position.set(-3.4, 6.62, 4.36);
  clock.add(clockDisplay);
  for (let i = 0; i < 5; i++) box(clock, 6.9, 6.49, 2.1 + .68 * i, 4.8, .19, .13, darkBrass);
  for (const x of [2.5, 4.1, 6.2]) box(clock, x, -.9, 8.21, 1.25, 1.9, .3, darkBrass, .1);
  if(k.race)k.variant(clock,(o,elevated)=>{o.position.y=bedsideGeometry(elevated).clock.y});

  const globe = group(desk, 187.4, 25.8, 76);
  lathe(globe, 0, 0, 0, [[0, 0], [8.6, 0], [9, .42], [9, 1.15], [8.35, 1.65],
    [7.6, 2.26], [5.2, 2.55], [2.4, 3.2], [1.95, 4.65], [2.9, 5.55], [0, 5.6]], walnut);
  const globeMap = tex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#80a8a5'; ctx.fillRect(0, 0, w, h);
    const continents = [
      [[-168, 63], [-141, 72], [-105, 74], [-84, 69], [-55, 51], [-69, 43], [-77, 29], [-89, 29], [-84, 19], [-76, 8], [-85, 10], [-105, 22], [-125, 40], [-130, 53], [-151, 59]],
      [[-81, 11], [-61, 10], [-51, 3], [-34, -6], [-47, -24], [-54, -32], [-64, -54], [-74, -49], [-73, -22]],
      [[-71, 62], [-57, 82], [-23, 81], [-19, 70], [-43, 59]],
      [[-10, 36], [-8, 51], [4, 55], [12, 72], [56, 71], [79, 74], [110, 75], [143, 71], [173, 65], [164, 55], [142, 49], [143, 39], [126, 35], [121, 21], [107, 12], [102, 3], [98, 16], [84, 22], [77, 8], [67, 25], [56, 27], [52, 15], [44, 13], [35, 31], [29, 41], [13, 43], [7, 37]],
      [[-17, 15], [-14, 29], [-3, 36], [13, 35], [32, 31], [44, 11], [52, 10], [44, -3], [40, -17], [30, -32], [18, -35], [11, -21], [8, -9], [-4, 4], [-14, 5]],
      [[113, -22], [115, -32], [132, -34], [147, -41], [153, -28], [145, -15], [139, -10], [130, -14]],
      [[48, -12], [51, -16], [46, -26], [43, -24]], [[129, 32], [145, 44], [144, 37], [136, 34]],
      [[100, 4], [113, 7], [124, 1], [142, -5], [149, -10], [128, -8], [112, -5]]
    ];
    const point = ([longitude, latitude]) => [(longitude + 180) * w / 360, (90 - latitude) * h / 180];
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#d7ceb1'); gradient.addColorStop(.24, '#ada681');
    gradient.addColorStop(.5, '#d3ab6b'); gradient.addColorStop(.74, '#b8ab7c');
    gradient.addColorStop(1, '#ded5bd');
    ctx.fillStyle = gradient; ctx.strokeStyle = '#7d8f79'; ctx.lineWidth = 1.5;
    for (const shape of continents) {
      ctx.beginPath(); shape.forEach((p, i) => { const [x, y] = point(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#6e786c65'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += w / 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = h / 12; y < h; y += h / 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = i % 2 ? '#f5e1b14a' : '#6c795827';
      ctx.fillRect((i * 173.647) % w, (i * 311.387) % h, 1.4, .9);
    }
  });
  globeMap.flipY = true;
  globeMap.needsUpdate = true;
  const sphere = group(globe, 0, 0, 19.8);
  sphere.rotation.y = Math.PI / 2;
  sphere.rotation.x = Math.PI / 2;
  sphere.rotation.z = .24;
  ball(sphere, 0, 0, 0, 13.4, 13.4, 13.4, new T.MeshStandardMaterial({ map: globeMap, roughness: .8 }));
  const arc = [];
  for (let i = 0; i <= 16; i++) {
    const angle = -Math.PI * .44 - i * Math.PI / 16;
    arc.push([14.7 * Math.cos(angle), -.35, 19.8 + 14.7 * Math.sin(angle)]);
  }
  tube(globe, arc, .7, darkBrass);
  for (const p of [arc[0], arc[16]]) ball(globe, ...p, 1.05, 1.05, 1.05, brass);
  if(k.race)k.variant(globe,(o,elevated)=>{o.position.y=elevated?15.6:25.8});

  const bookColors = [0x563429, 0x784c35, 0x566a62];
  bookColors.forEach((color, i) => {
    const book = group(desk, 216.5 + i * .8, 22.2 + i * .55, 76 + i * 3);
    book.rotation.z = [-.10, -.04, .11][i];
    box(book, 0, 0, 1.5, 23, 13.7, 2.45, mat(0xe4c69a), .22);
    for (const z of [.19, 2.8]) box(book, 0, 0, z, 23.8, 14.3, .46, mat(color), .16);
    box(book, 0, 6.72, 1.5, 23.8, .96, 2.85, mat(color), .2);
    for (const x of [-9, -7.9, 7.9, 9]) box(book, x, 7.25, 1.5, .15, .12, 2.35, darkBrass);
    if (i === 2) box(book, 0, 0, 3.05, 20, 10.1, .05, mat(0x67776d), .08);
    if(k.race)k.variant(book,(o,elevated)=>{o.position.y=(elevated?13:22.2)+i*.55});
  });

  const pencilCup = group(desk, 252, 22.5, 76);
  const leather = mat(0x68462b);
  lathe(pencilCup, 0, 0, 0, [[0, 0], [4.1, 0], [4.3, .35], [4.9, 10.3], [5, 10.55],
    [4.65, 10.85], [4.32, 10.57], [3.75, .7], [0, .7]], leather);
  const pencilColors = [0xcb8640, 0xa84b29, 0xd4a048, 0x654332, 0xceab59];
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const x = Math.cos(a), y = Math.sin(a);
    const top = 17 + (i * 11 % 8) * .85;
    rod(pencilCup, [x * 1.7, y * 1.7, 1.8], [x * 5.15, y * 5.15, top], .26, mat(pencilColors[i % pencilColors.length]));
    rod(pencilCup, [x * 5.15, y * 5.15, top], [x * 5.4, y * 5.4, top + .92], .26, ivory, .06);
    ball(pencilCup, x * 5.4, y * 5.4, top + .95, .09, .09, .14, recess);
  }
  const rock = new T.Mesh(new T.IcosahedronGeometry(4.5, 1), new T.MeshStandardMaterial({ color: 0x88765e, flatShading: true }));
  rock.position.set(269, 31, 78.9);
  rock.rotation.set(.24, .38, .16);
  rock.scale.set(1.17, .78, .77);
  rock.castShadow = true;
  desk.add(rock);

  const sketchbook = group(desk, 243, 52.3, 76.1);
  sketchbook.name = "Quaderno aperto";
  sketchbook.rotation.z = .12;
  box(sketchbook, 0, 0, .29, 46, 23.1, .58, walnut, .3);
  for (const side of [-1, 1]) {
    const pageStack = group(sketchbook, side * 11.35, 0, .92);
    pageStack.rotation.y = side * .038;
    box(pageStack, 0, 0, 0, 22.5, 22, .89, ivory, .32);
    const paper = tex(400, 400, (ctx, w, h) => {
      ctx.fillStyle = '#f6e8cb'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d5c19d'; ctx.lineWidth = 2; ctx.strokeRect(16, 15, w - 32, h - 30);
      ctx.save(); ctx.translate(200, 185); ctx.rotate(side < 0 ? .9 : .4);
      ctx.strokeStyle = '#665c4d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -117); ctx.quadraticCurveTo(36, -79, 30, -11);
      ctx.lineTo(26, 55); ctx.lineTo(-26, 55); ctx.lineTo(-30, -11); ctx.quadraticCurveTo(-36, -79, 0, -117);
      ctx.moveTo(-29, -7); ctx.lineTo(-70, 57); ctx.lineTo(-29, 42);
      ctx.moveTo(29, -7); ctx.lineTo(70, 57); ctx.lineTo(29, 42);
      ctx.moveTo(-24, 58); ctx.lineTo(-15, 73); ctx.lineTo(15, 73); ctx.lineTo(24, 58);
      ctx.moveTo(14, -47); ctx.arc(0, -47, 14, 0, 2 * Math.PI); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -125); ctx.lineTo(0, 98);
      ctx.moveTo(-93, 46); ctx.lineTo(93, 46); ctx.moveTo(-77, -76); ctx.lineTo(48, -90); ctx.stroke();
      ctx.restore();
      ctx.font = '12px serif'; ctx.fillStyle = '#85745d';
      ctx.fillText(side < 0 ? 'Studio 01' : 'Studio 02', 45, 332);
    });
    const page = new T.Mesh(new T.PlaneGeometry(22.15, 21.65), new T.MeshStandardMaterial({ map: paper, roughness: .95 }));
    page.name = "Pagina del quaderno";
    page.position.z = .452;
    page.receiveShadow = true;
    pageStack.add(page);
  }
  tube(sketchbook, [[0, -10.8, 1.35], [0, 0, 1.23], [0, 10.8, 1.35]], .12, mat(0xaa8e68));
  if(k.race){
    k.variant(sketchbook,(o,elevated)=>{o.position.set(elevated?269:243,elevated?18:52.3,76.1)});
    k.variant(pencilCup,(o,elevated)=>{o.position.y=elevated?13:22.5});
    k.variant(rock,(o,elevated)=>{o.position.set(elevated?236:269,elevated?12:31,78.9)});
  }

  const chair = group(root, 232, 94, 0);
  chair.userData.raisedFurniture = true;
  const legs = [];
  chair.rotation.z = -.24;
  ball(chair, 0, -.5, 43.1, 22.4, 19.7, 2.8, chairWood);
  ball(chair, 0, -.7, 44, 21.5, 18.8, 2.35, honey);
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      const lower = [x * 18.3, y * 15.6, .6];
      const upper = [x * 13.5, y * 12.35, 43.1];
      const leg = group(chair, ...lower);
      legs.push(leg);
      const direction = new T.Vector3(...upper).sub(new T.Vector3(...lower));
      const length = direction.length();
      leg.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), direction.normalize());
      lathe(leg, 0, 0, 0, [[0, 0], [1.23, 0], [1.33, .045], [1.29, .20], [1.68, .25],
        [1.76, .27], [1.33, .30], [1.27, .47], [1.58, .50], [1.78, .53], [1.61, .57],
        [1.51, .66], [2.09, .75], [2.23, .81], [1.91, .88], [1.55, .91], [1.77, .98], [0, 1]]
        .map(([r, h]) => [r, h * length]), chairWood);
    }
    rod(chair, [x * 16.3, -14.1, 15.5], [x * 16.3, 14.1, 15.5], 1.0, chairWood);
  }
  rod(chair, [-16.3, 1.1, 15.5], [16.3, 1.1, 15.5], .93, chairWood);
  const arch = [[-18, 8.6, 44.6], [-18.8, 11.6, 56], [-18.2, 15.1, 68], [-15.5, 17.4, 77.3],
    [-9, 18.1, 82.4], [0, 18.7, 84.1], [9, 18.1, 82.4], [15.5, 17.4, 77.3],
    [18.2, 15.1, 68], [18.8, 11.6, 56], [18, 8.6, 44.6]];
  tube(chair, arch, 1.75, chairWood);
  tube(chair, arch.map(([x, y, z]) => [x * .98, y - .78, z + .59]), .62, honey);
  for (const x of [-13.5, -8.7, -4.35, 0, 4.35, 8.7, 13.5]) {
    const parts = Math.abs(x) / 13.5;
    rod(chair, [x * .86, 13.25 - parts * 2.4, 44.7], [x, 18.5 - parts * 1.3, 83.1 - parts * parts * 4.25], .78, chairWood, .57);
  }
  k.occluder(desk,feet);
  k.occluder(bedside,feet);
  k.occluder(bedsideLamp);
  k.occluder(clock);
  if(k.race)k.variant(chair,(o,elevated)=>{o.position.set(elevated?228:232,elevated?88:94,0)});
  k.occluder(chair,legs);
  return {desk,bedside,bedsideLamp,clock,chair};
}
if(typeof module!=='undefined')module.exports={buildDesk,bedsideGeometry};
