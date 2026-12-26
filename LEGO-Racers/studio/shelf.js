function buildShelf(k) {
  const {T,root,box,ball,rod,group,wood,mat}=k;
  const g=group(root);
  const white=0xeee9dd, edge=0xf5f0e5, paper=0xe6d7b8;
  box(g,378,93.5,45,2,125,90,white,0.3);
  for(const y of [32.5,154.5]) box(g,362.5,y,45,33,3,90,white,0.45);
  const base=box(g,362.5,93.5,3,33,125,2.6,edge,0.4);
  for(const z of [31,59,89.5]) box(g,362.5,93.5,z,33,125,z===89.5?3:2.6,edge,0.4);
  const colors=[0x476974,0xad563c,0x697549,0xd4a451,0x506286,0x925c45,0x8e4950];
  function book(y,z,w,h,c) {
    box(g,360,y,z+h/2,23,w,h,c,0.25);
    box(g,361,y,z+h/2,20,w*0.72,h*0.91,paper,0.12);
    for(const zz of [z+2,z+h-2]) box(g,348.35,y,zz,0.35,w*0.85,0.45,0xd8bc80);
    box(g,348.2,y,z+h*0.64,0.35,w*0.6,0.65,0xe5cf9f);
  }
  for(const [z,start,count] of [[4.4,39,9],[32.4,39,8],[60.4,40,9]]) {
    let y=start;
    for(let i=0;i<count;i++){
      const w=4+(i*7%4)*0.7, h=17+(i*3%7);
      book(y+w/2,z,w,h,colors[(i+Math.round(z))%colors.length]); y+=w+0.55;
    }
  }
  function basket(y,z) {
    const wicker=0xb78348, dark=0x8d6035, light=0xd4a465;
    box(g,361,y,z+1,23,26,2,wicker,0.8);
    box(g,350,y,z+8,1.3,26,15,wicker,0.5);
    box(g,372,y,z+8,1.3,26,15,wicker,0.5);
    for(const yy of [y-12.5,y+12.5]) box(g,361,yy,z+8,22,1.4,15,wicker,0.5);
    for(let j=0;j<7;j++){
      box(g,349.2,y,z+2+j*2,0.6,26,0.55,j%2?light:dark,0.15);
      for(const yy of [y-13.2,y+13.2]) box(g,361,yy,z+2+j*2,22,0.5,0.55,light);
    }
    for(let j=0;j<13;j++) box(g,349,y-12+j*2,z+8,0.4,0.45,13,light);
    box(g,348.6,y,z+11,0.8,7,2,dark,0.7);
  }
  basket(131,4.4); basket(131,32.4);
  basket(131,60.4);
  // Model yacht, with a curved hull and two cloth sails.
  const sy=69, sz=91.1, hull=wood(0x9b542b);
  box(g,362,sy,sz+0.6,10,24,1.2,0x79502d,0.5);
  for(const yy of [sy-7,sy+7]) rod(g,[362,yy,sz+1],[362,yy,sz+4],0.65,0xa77b45);
  const verts=[], idx=[];
  for(let i=0;i<=12;i++){
    const t=i/12, yy=sy-16+32*t, r=Math.sin(Math.PI*t)*4.5;
    for(let j=0;j<=6;j++){
      const a=Math.PI*j/6;
      verts.push(362+Math.cos(a)*r,yy,sz+7-Math.sin(a)*r*0.7);
      if(i<12&&j<6){let n=i*7+j;idx.push(n,n+7,n+1,n+1,n+7,n+8);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3)); geo.setIndex(idx);geo.computeVertexNormals();
  const hm=mat(0x96582f); hm.side=T.DoubleSide; g.add(new T.Mesh(geo,hm));
  rod(g,[362,sy,sz+5],[362,sy,sz+33],0.5,0x79502d,0.3);
  rod(g,[362,sy,sz+9],[362,sy+15,sz+9],0.35,0x79502d);
  function sail(points) {
    const s=new T.BufferGeometry();
    s.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));s.computeVertexNormals();
    const m=mat(0xf0d6a5);m.side=T.DoubleSide;g.add(new T.Mesh(s,m));
    for(let i=0;i<3;i++) rod(g,points[i],points[(i+1)%3],0.16,0xba905e);
  }
  sail([[361.7,sy,sz+31],[361.7,sy,sz+10],[361.7,sy+14,sz+10]]);
  sail([[361.7,sy-1,sz+29],[361.7,sy-14,sz+9],[361.7,sy-1,sz+10]]);
  // Small potted trailing plant.
  const px=361, py=136, pz=91;
  rod(g,[px,py,pz],[px,py,pz+8],3.1,0x879374,4.6);
  rod(g,[px,py,pz+7],[px,py,pz+8.5],4.8,0x9da787);
  ball(g,px,py,pz+8.5,3.8,3.8,0.4,0x4e3924);
  for(let i=0;i<13;i++){
    const a=i*2.399, r=3+(i%4)*1.5;
    const x=px+Math.cos(a)*r,y=py+Math.sin(a)*r,z=pz+12+(i%4)*1.6;
    rod(g,[px,py,pz+8],[x,y,z],0.23,0x58683b);
    ball(g,x,y,z,1.5,1.8,1.1,[0x617b42,0x78914c,0x496c39][i%3]);
  }
  for(let i=0;i<7;i++){
    const x=354-i*1.1,y=py+Math.sin(i*1.8)*1.4,z=pz+9-i*2.3;
    rod(g,[i?354-(i-1)*1.1:px,i?py+Math.sin((i-1)*1.8)*1.4:py,i?pz+9-(i-1)*2.3:pz+10],[x,y,z],0.2,0x58683b);
    ball(g,x-0.7,y,z,1.1,1.45,1.1,0x668247);
  }
  k.occluder(g,[base]);
}
