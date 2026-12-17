// Orthographic solid fruit. Each cut adds a half-space, so the peel and
// every earlier cross-section survive even after the piece tumbles in 3D.
const volume=(()=>{
  const maxCuts=4;
  const view=new Float32Array(9),planes=new Float32Array(maxCuts*4),grain=new Float32Array(maxCuts*3);
  let gl,program,vertexArray,loc,ready=false;
  const target=document.createElement('canvas'),textures=[],bossTextures=[];
  const vertex=`#version 300 es
    precision highp float;
    uniform vec4 pose;
    uniform float span;
    uniform vec2 center;
    uniform vec2 radius;
    out vec2 local;
    void main(){
      vec2 xy=vec2(gl_VertexID==1||gl_VertexID==3?1.0:-1.0,gl_VertexID>=2?1.0:-1.0)*span;
      vec2 screen=pose.xy+radius*(mat2(pose.z,pose.w,-pose.w,pose.z)*(xy-center));
      local=xy;
      gl_Position=vec4(screen,0.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec2 local;
    out vec4 color;
    uniform sampler2D skin;
    uniform sampler2D pulp;
    uniform vec4 pose;
    uniform float span;
    uniform mat3 basis;
    uniform int cuts;

    uniform vec4 planes[${maxCuts}];
    uniform vec3 grain[${maxCuts}];
    uniform float pixel;
    vec4 peel(vec2 p){return textureLod(skin,vec2(.5)+p/(span*2.),max(0.,log2(pixel*100.)));}
    void main(){
      float radial=dot(local,local);
      vec4 original=peel(local);
      if(cuts==0 && original.a<.01)discard;
      float z=sqrt(max(0.,1.-radial));
      float nearZ=z, farZ=-z;
      int face=-1;
      float coverage=1.;
      if(cuts>0){
        if(radial>1.) discard;
        coverage=smoothstep(0.,pixel*1.6,1.-radial);
        for(int i=0;i<cuts;i++){
          vec4 wall=planes[i];
          float gap=wall.w-dot(wall.xy,local);
          if(abs(wall.z)<.0001){
            if(gap>0.)discard;
          }else if(wall.z>0.){
            farZ=max(farZ,gap/wall.z);
          }else if(gap/wall.z<nearZ){
            nearZ=gap/wall.z;
            face=i;
          }
        }
        if(farZ>nearZ)discard;
      }
      vec3 point=vec3(local,nearZ);
      vec3 normal=normalize(point);
      vec3 tex;
      if(face>=0){
        vec4 cut=planes[face];
        normal=-cut.xyz;
        vec3 u=grain[face];
        vec3 v=cross(cut.xyz,u);
        float chord=sqrt(max(.0001,1.-cut.w*cut.w));
        vec2 st=vec2(dot(point,u),dot(point,v))/chord;
        float lod=max(0.,log2(pixel*110./chord));
        vec4 inside=textureLod(pulp,vec2(.5)+.488*st,lod);
        tex=mix(peel(local*.84).rgb,inside.rgb,inside.a);
        tex*=.90+.13*nearZ;
        float bevel=smoothstep(.935,1.,length(st));
        normal=normalize(mix(normal,point,.42*bevel));
        tex+=vec3(.25,.15,.06)*smoothstep(.93,.975,length(st))*(1.-smoothstep(.975,1.,length(st)));
      }else{
        vec3 mapped=basis*point;
        if(cuts==0){
          // Leaves and stems stay attached at the silhouette.
          float weight=1.-smoothstep(.54,.96,radial);
          vec4 detail=peel(mix(local,mapped.xy,weight));
          tex=mix(original.rgb,detail.rgb,detail.a);
          coverage=original.a;
        }else{
          vec2 uv=mapped.xy*min(1.,.945/max(length(mapped.xy),.001));
          vec4 body=peel(uv);
          tex=mix(peel(uv*.74).rgb,body.rgb,body.a);
        }
      }
      normal.xy=mat2(pose.z,pose.w,-pose.w,pose.z)*normal.xy;
      vec3 light=normalize(vec3(-.57,-.77,.82));
      vec3 halfVector=normalize(light+vec3(0.,0.,1.));
      float diffuse=max(0.,dot(normal,light));
      float reflectance=max(0.,dot(normal,halfVector));
      float rim=pow(1.-clamp(normal.z,0.,1.),3.);
      float back=max(0.,dot(normal,normalize(vec3(.9,-.35,-.1))));
      vec3 lit=tex*(face<0?.66+.5*diffuse:.73+.46*diffuse);
      lit+=vec3(1.,.72,.35)*rim*(.07+.58*back);
      lit+=vec3(1.,.98,.91)*(pow(reflectance,58.)*.37+pow(reflectance,13.)*.105)*(face<0?1.:.34);
      if(cuts==0)lit=mix(lit,original.rgb,smoothstep(.94,1.08,radial));
      color=vec4(lit*coverage,coverage);
    }`;
  function init(skins,faces){
    try{
      gl=target.getContext('webgl2',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true});
      if(!gl)return;
      const shader=(type,source)=>{
        const sh=gl.createShader(type);
        gl.shaderSource(sh,source);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        return sh;
      };
      program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      vertexArray=gl.createVertexArray();gl.bindVertexArray(vertexArray);
      loc={};
      for(const key of ['skin','pulp','span','pose','radius','center','basis','cuts','planes','grain','pixel']){
        loc[key]=gl.getUniformLocation(program,key);
      }
      gl.uniform1i(loc.skin,0);gl.uniform1i(loc.pulp,1);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      function texture(surface){
        const id=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,id);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        return id;
      }
      skins.forEach((s,k)=>{if(faces[k])textures[k]=[texture(s),texture(faces[k])]});
      for(const type of bosses.roster)bossTextures[type.kind]=type.art.map(texture);
      ready=true;
    }catch(error){console.warn('3D',error);ready=false}
  }
  target.addEventListener('webglcontextlost',event=>{event.preventDefault();ready=false});
  target.addEventListener('webglcontextrestored',()=>init(slices.skins,slices.faces));

  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const axes=[[1,0,0],[0,1,0],[0,0,1]];
  function rotate(out,p,axis,c,s){
    const along=(1-c)*dot(axis,p);
    out[0]=p[0]*c+(axis[1]*p[2]-axis[2]*p[1])*s+axis[0]*along;
    out[1]=p[1]*c+(axis[2]*p[0]-axis[0]*p[2])*s+axis[1]*along;
    out[2]=p[2]*c+(axis[0]*p[1]-axis[1]*p[0])*s+axis[2]*along;
  }
  function orientation(f){
    if(f.solid)return f.solid.axes;
    const angle=.28*Math.sin(f.age*2.35+f.spin),c=Math.cos(angle),s=Math.sin(angle);
    return [[c,0,-s],axes[1],[s,0,c]];
  }
  function carve(f,cut,part,side){
    const axis=[Math.cos(cut.angle),Math.sin(cut.angle),0];
    const n=[-axis[1]*side,axis[0]*side,0];
    const d=n[0]*cut.x+n[1]*cut.y;
    const walls=[...(f.solid?.walls||[]),{n,d,u:axis}];
    const pivot=[part.cx,part.cy,0];
    let near=Math.sqrt(Math.max(0,1-dot(pivot,pivot))),far=-near;
    for(const w of walls){
      if(Math.abs(w.n[2])<1e-6)continue;
      const z=(w.d-dot(w.n,pivot))/w.n[2];
      if(w.n[2]<0)near=Math.min(near,z);else far=Math.max(far,z);
    }
    pivot[2]=(near+far)/2;
    const basis=orientation(f);
    // Keep the original cut frames immutable; reuse the rotated buffers.
    const rotated=walls.map(w=>({n:w.n.slice(),u:w.u.slice(),d:w.d}));
    return {axis,pivot,origin:pivot.slice(),source:walls,walls:rotated,basis,
      axes:basis.map(a=>a.slice()),turn:0,rate:-side*rand(1.35,2.4)};
  }
  function tumble(f,dt){
    const solid=f.solid;
    solid.turn+=dt*solid.rate;
    const angle=solid.turn+.38*Math.tanh(solid.turn*3),c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<3;i++)rotate(solid.axes[i],solid.basis[i],solid.axis,c,s);
    for(let i=0;i<solid.source.length;i++){
      rotate(solid.walls[i].n,solid.source[i].n,solid.axis,c,s);
      rotate(solid.walls[i].u,solid.source[i].u,solid.axis,c,s);
    }
    rotate(solid.origin,solid.pivot,solid.axis,c,s);
    f.cx=solid.origin[0];f.cy=solid.origin[1];
  }
  // Project the sphere silhouette and each clipped face rim for hit testing.
  // This is only needed when the pointer is close to an airborne piece.
  function outline(f){
    const walls=f.solid.walls;
    const points=[];
    for(const circle of [{n:axes[2],u:axes[0],d:0},...walls]){
      const {n,u,d}=circle,v=cross(n,u),r=Math.sqrt(Math.max(0,1-d*d));
      let ring=[];
      for(let j=0;j<48;j++){
        const a=j*Math.PI/24,x=r*Math.cos(a),y=r*Math.sin(a);
        ring.push([n[0]*d+u[0]*x+v[0]*y,n[1]*d+u[1]*x+v[1]*y,n[2]*d+u[2]*x+v[2]*y]);
      }
      for(const w of walls){
        if(w===circle||!ring.length)continue;
        const clipped=[];
        for(let i=0;i<ring.length;i++){
          const a=ring[i],b=ring[(i+1)%ring.length];
          const da=dot(w.n,a)-w.d,db=dot(w.n,b)-w.d;
          if(da>=0)clipped.push(a);
          if((da>=0)!==(db>=0))clipped.push(a.map((x,j)=>x+(b[j]-x)*da/(da-db)));
        }
        ring=clipped;
      }
      for(const p of ring)points.push({x:p[0],y:p[1]});
    }
    points.sort((a,b)=>a.x-b.x||a.y-b.y);
    function hull(list){
      const out=[];
      for(const p of list){
        while(out.length>=2){
          const a=out[out.length-2],b=out[out.length-1];
          if((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>1e-8)break;
          out.pop();
        }
        out.push(p);
      }
      out.pop();return out;
    }
    return hull(points).concat(hull(points.reverse()));
  }
  function draw(g,bodies,w,h,ratio){
    if(!ready||!bodies.length)return;
    const scale=Math.min(ratio,1.35,Math.sqrt(1650000/(w*h)));
    const tw=Math.round(w*scale),th=Math.round(h*scale);
    if(target.width!==tw||target.height!==th){target.width=tw;target.height=th;gl.viewport(0,0,tw,th)}
    gl.clear(gl.COLOR_BUFFER_BIT);
    for(const f of bodies){
      if(f.delay>0||!textures[f.kind])continue;
      const walls=f.solid?.walls;
      const basis=orientation(f);
      for(let j=0;j<3;j++){
        view[j]=basis[j][0];view[3+j]=basis[j][1];view[6+j]=basis[j][2];
      }
      gl.uniformMatrix3fv(loc.basis,false,view);
      gl.uniform1i(loc.cuts,walls?.length||0);
      if(walls){
        for(let i=0;i<walls.length;i++){
          planes.set(walls[i].n,i*4);planes[i*4+3]=walls[i].d;
          grain.set(walls[i].u,i*3);
        }
        gl.uniform4fv(loc.planes,planes);
        gl.uniform3fv(loc.grain,grain);
      }
      gl.uniform4f(loc.pose,2*f.x/w-1,1-2*f.y/h,Math.cos(f.angle),Math.sin(f.angle));
      gl.uniform2f(loc.radius,2*f.r/w,-2*f.r/h);
      gl.uniform2f(loc.center,f.cx,f.cy);
      gl.uniform1f(loc.pixel,1/(f.r*scale));
      gl.uniform1f(loc.span,f.bossType?2:1.44);
      const skin=f.bossType?bossTextures[f.kind][Number(f.hurt>.14)]:textures[f.kind][0];
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skin);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,textures[f.kind][1]);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    g.drawImage(target,0,0,w,h);
  }
  return {init,draw,carve,tumble,outline,maxCuts,get ready(){return ready}};
})();
