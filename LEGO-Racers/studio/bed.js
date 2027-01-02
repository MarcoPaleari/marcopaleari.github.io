function buildBed(k) {
  const { T, root, box, ball, rod, group, wood, mat, tex } = k;
  const bed = group(root);
  bed.name = 'Letto e tessili';
  bed.userData.raisedFurniture = true;
  const supports = [];
  const oak = wood(0xba864e);
  const darkOak = wood(0x9a683b);
  const weave = tex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#d1c5ae';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 9 ? '#ffffff29' : '#60482827';
      ctx.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = x % 12 ? '#5d4d3628' : '#ffffff45';
      ctx.fillRect(x, 0, 1, h);
    }
    for (let i = 0; i < 25000; i++) {
      ctx.fillStyle = i % 2 ? '#fef5df42' : '#74634f31';
      ctx.fillRect((i * 32719) % w, ((i * 2053) ^ (i >>> 4)) % h, 2, 1);
    }
  });
  const stripes = tex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#eadcc5';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const x = 47 + i * 116;
      ctx.fillStyle = '#bc853a';
      ctx.fillRect(x, 0, 9, h);
      ctx.fillStyle = '#d5a350';
      ctx.fillRect(x + 13, 0, 4, h);
      ctx.fillStyle = '#b98a491e';
      ctx.fillRect(x - 8, 0, 27, h);
    }
    ctx.strokeStyle = '#b8a28249';
    ctx.lineWidth = 2;
    for (let y = 70; y < h; y += 91) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y + 3 * Math.sin(x / 82 + y));
      ctx.stroke();
    }
  });
  stripes.colorSpace = T.SRGBColorSpace;

  const textile = (color, map) => new T.MeshStandardMaterial({
    color, map, bumpMap: weave, bumpScale: 0.18, roughness: 0.98, side: T.DoubleSide
  });
  const linen = textile(0xe9dbc5);
  const quilt = textile(0xffffff, stripes);
  const sage = textile(0x747650);
  const piping = mat(0xaa8e60);

  for (const x of [10, 95]) {
    supports.push(
      rod(bed, [x + (x < 50 ? 1 : -1), 9, 0], [x, 11, 89], 1.65, oak, 2.4),
      rod(bed, [x + (x < 50 ? 1 : -1), 202, 0], [x, 200, 30], 1.35, oak, 2.5)
    );
    box(bed, x, 105, 25, 4.7, 192, 13, oak, 1);
  }
  box(bed, 52.5, 202, 25, 89, 5, 13, oak, 1);
  box(bed, 52.5, 9, 62, 91, 4.5, 53, oak, 1.1);
  box(bed, 52.5, 8.6, 86.8, 91, 5.2, 2.8, darkOak, 0.65);
  for (let y = 18; y <= 195; y += 9) box(bed, 52.5, y, 29, 83, 6, 2, darkOak, 0.45);
  box(bed, 52.5, 104.5, 36, 87, 190, 15, linen, 4);
  box(bed, 52.5, 104, 43.1, 87.6, 190, 3.2, linen, 1.5);

  function surface(name, nx, ny, position, material) {
    const points = [], indices = [], uv = [];
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = i / nx, v = j / ny;
        points.push(...position(u, v));
        uv.push(u, v);
        if (i < nx && j < ny) {
          const a = j * (nx + 1) + i;
          indices.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bed.add(mesh);
    return mesh;
  }

  function pillow(name, cx, cy, cz, width, height, pitch, thickness, material) {
    for (const side of [1, -1]) {
      const mesh = surface(name, 34, 26, (u, v) => {
        const a = 2 * u - 1, b = 2 * v - 1;
        const puff = thickness * Math.pow(Math.max(0, (1 - a * a) * (1 - b * b)), 0.38);
        const ridge = 0.32 * Math.sin(22 * a + 13 * b) * (1 - puff / thickness);
        const length = b * height / 2 * (1 - 0.09 * a ** 4);
        const depth = side * puff + ridge;
        return [cx + a * width / 2 * (1 - 0.09 * b ** 4),
          cy + length * Math.cos(pitch) + depth * Math.sin(pitch),
          cz - length * Math.sin(pitch) + depth * Math.cos(pitch)];
      }, material);
      if(k.race)k.variant(mesh, (o,elevated)=>{o.visible=!elevated});
    }
  }
  pillow('Guanciale a righe', 53, 26, 63, 76, 46, 1.0, 6.7, quilt);
  pillow('Cuscino verde oliva', 55, 39, 57, 48, 34, 0.86, 5.5, sage);

  function blanket(u, v) {
    const x = 2 * u - 1;
    const spread = Math.pow(Math.abs(x), 19);
    const foot = v ** 25;
    const scallop = Math.sin(23 * u + 2 * Math.sin(v * 7));
    const shift = Math.sin(v * 20 + x * 4);
    const roll = 2.7 * Math.sin(v * 39 + Math.sin(x * 5) * 1.5) * (0.53 + 0.47 * Math.cos(v * 3 - x));
    return [52.5 + x * 48 + 1.5 * shift + spread * Math.sin(v * 31),
      57 + 150 * v + 1.5 * Math.sin(x * 13 + v * 8) + 2 * foot * scallop,
      48 + roll + 0.75 * Math.cos(x * 29 + v * 14) + 2.1 * (1 - x * x)
        - 16 * spread - 14 * foot + 7 * spread * foot + scallop * 0.85];
  }
  const duvet = surface('Piumone a righe con pieghe', 90, 110, blanket, quilt);
  const hem = [];
  for (let i = 0; i < 220; i++) {
    const t = (i % 55) / 55;
    const side = i / 55 | 0;
    hem.push(new T.Vector3(...[blanket(t, 0), blanket(1, t), blanket(1 - t, 1), blanket(0, 1 - t)][side]));
  }
  const hemMesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hem, true), 222, 0.48, 5, true), piping);
  hemMesh.castShadow = true;
  bed.add(hemMesh);
  if(k.race){
    const neatlySpread = surface('Piumone disteso', 76, 80, (u,v)=>{
      const x=6+102*u,y=12+198*v;
      const side=Math.max(0,Math.abs(x-57)-48)/3;
      const foot=Math.max(0,y-207)/3;
      return [x,y,52-8*side**2-10*foot**2+.32*side*Math.sin(y*.6)];
    }, quilt);
    const rolledThrow = box(bed,17,110,56,17,65,11,sage,4.8);
    for(const o of [duvet,hemMesh,neatlySpread,rolledThrow]){
      k.variant(o,(m,elevated)=>{m.visible=(m===neatlySpread||m===rolledThrow)===elevated});
    }
    supports.push(neatlySpread);
  }

  const fox = group(bed, 53, 76, 49.5);
  fox.name = 'Volpina di peluche';
  fox.rotation.z = -0.23;
  const orange = textile(0xb9642b);
  const cream = textile(0xefe0bd);
  const paw = textile(0x59351e);
  const black = mat(0x251912);
  ball(fox, 0, 0, 7.3, 5.3, 4.4, 8.4, orange);
  ball(fox, 0, 3.4, 7.2, 4, 2.15, 5.6, cream);
  ball(fox, 0, 0.6, 17.4, 6.6, 5.65, 5.95, orange);
  const tail = ball(fox, 6.4, -4.1, 2.9, 9.2, 2.65, 2.75, orange);
  tail.rotation.z = 0.35;
  const tailTip = ball(fox, 13.6, -1.45, 3.1, 3.25, 2.3, 2.35, cream);
  tailTip.rotation.z = 0.35;
  for (const s of [-1, 1]) {
    const ear = ball(fox, s * 4.5, 0.2, 22.8, 2.18, 1.4, 3.7, orange);
    ear.rotation.y = s * 0.34;
    const inner = ball(fox, s * 4.55, 1.22, 23.1, 1.22, 0.65, 2.5, cream);
    inner.rotation.y = s * 0.34;
    ball(fox, s * 3.1, 4.4, 16, 3.05, 2.04, 2.2, cream);
    ball(fox, s * 2.75, 5.48, 18.3, 0.68, 0.36, 0.65, black);
    ball(fox, s * 2.61, 5.8, 18.48, 0.16, 0.12, 0.16, cream);
    const arm = ball(fox, s * 5, 2.2, 8, 1.84, 2.19, 4.25, orange);
    arm.rotation.y = s * -0.44;
    ball(fox, s * 6.3, 3.3, 5.1, 1.75, 1.83, 1.76, paw);
    ball(fox, s * 3.37, 5, 2.65, 2.6, 4, 2.35, orange);
    ball(fox, s * 3.68, 7.2, 2.82, 2.4, 2.65, 2.2, paw);
  }
  ball(fox, 0, 6.55, 16.15, 1.27, 0.85, 0.8, black);
  if(k.race)k.variant(fox,(o,elevated)=>{
    o.position.set(elevated?20:53,elevated?164:76,elevated?52:49.5);
    o.scale.setScalar(elevated?.68:1);
  });

  const basket = group(bed, 50, 187, 0);
  basket.name = 'Cesto sottoletto';
  const wicker = mat(0xa67642);
  const rattan = [mat(0xb78449), mat(0xcf9e60), mat(0x9e6d39)];
  box(basket, 0, 0, 8.5, 46, 28, 16, wicker, 3);
  box(basket, 0, 0, 17.4, 47, 29, 2.5, wicker, 1.4);
  for (let z = 2; z < 18; z += 1.7) {
    for (let x = -21; x < 21; x += 3.6) {
      ball(basket, x + (Math.round(z / 1.7) % 2) * 0.9, 13.9, z, 2.35, 0.66, 0.76,
        rattan[(Math.round(x + 21 + z)) % 3]);
    }
    for (const s of [-1, 1]) {
      for (let y = -11; y < 12; y += 3.45) {
        ball(basket, s * 22.5, y, z, 0.66, 2.24, 0.74, rattan[Math.round(y + 12 + z) % 3]);
      }
    }
  }
  const handle = new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(-6, 14.7, 11), new T.Vector3(-4, 16.4, 8),
    new T.Vector3(4, 16.4, 8), new T.Vector3(6, 14.7, 11)
  ]), 16, 0.84, 7);
  basket.add(new T.Mesh(handle, rattan[1]));

  const braided = tex(1024, 1024, (ctx, w, h) => {
    const palette = ['#464044', '#554d49', '#806349', '#775542', '#3e4343', '#59463d', '#a28159'];
    ctx.clearRect(0, 0, w, h);
    for (let ring = 92; ring > 0; ring--) {
      const radius = ring * 5.47;
      const braid = palette[(Math.floor(ring / 3) * 7 + Math.floor(ring / 5) + ring % 3) % palette.length];
      ctx.strokeStyle = braid;
      ctx.lineWidth = 7.7;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, radius, 0, 2 * Math.PI);
      ctx.stroke();
      const count = Math.max(5, Math.round(radius * 1.1));
      for (let i = 0; i < count; i++) {
        const a = (i + ring * 0.47) * 2 * Math.PI / count;
        const x = w / 2 + Math.cos(a) * radius;
        const y = h / 2 + Math.sin(a) * radius;
        ctx.strokeStyle = ['#e1ac735c', '#241e2399', '#b9a28645'][((i * 17) ^ ring) % 3];
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(x + 2.9 * Math.cos(a - 0.75), y + 2.9 * Math.sin(a - 0.75));
        ctx.lineTo(x - 3.3 * Math.cos(a), y - 3.3 * Math.sin(a));
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#514338';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 5, 0, 2 * Math.PI);
    ctx.fill();
  });
  braided.colorSpace = T.SRGBColorSpace;
  const rug = new T.Mesh(new T.PlaneGeometry(128, 169), new T.MeshStandardMaterial({
    map: braided, bumpMap: braided, bumpScale: 0.17, roughness: 1, alphaTest: 0.45, side: T.DoubleSide
  }));
  rug.name = 'Tappeto ovale intrecciato';
  rug.position.set(98, 142, 0.48);
  rug.receiveShadow = true;
  bed.add(rug);
  k.occluder(bed,[...supports,basket,rug]);
  return {bed};
}
