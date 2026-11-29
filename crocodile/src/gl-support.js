/* Explicit GPU ownership: every pass, blend mode and submitted primitive is
   accounted for here. Assets are decoded before a renderer is constructed. */
function compilePipeline(gl,label,vs,fs){
  const program=gl.createProgram(), stages=[];
  try{
    for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const sh=gl.createShader(type);stages.push(sh);gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(label+' shader: '+gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(label+' link: '+gl.getProgramInfoLog(program));
    const u={};
    for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(program,i).name;u[name]=gl.getUniformLocation(program,name);
    }
    return {program,u,label};
  }catch(err){gl.deleteProgram(program);throw err;}
  finally{stages.forEach(sh=>gl.deleteShader(sh));}
}
function rgbaTexture(gl,img,slot,repeat){
  const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);let source=img;
  if(Math.max(img.width,img.height)>limit){
    const c=document.createElement('canvas'),s=limit/Math.max(img.width,img.height);
    c.width=Math.max(1,Math.floor(img.width*s));c.height=Math.max(1,Math.floor(img.height*s));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);source=c;
  }
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  let w=source.width,h=source.height,bytes=0;
  while(true){bytes+=w*h*4;if(w===1&&h===1)break;w=Math.max(1,w>>1);h=Math.max(1,h>>1);}
  return {tex,bytes};
}
function makeBuffer(gl,target,data,usage=gl.STATIC_DRAW){
  const buffer=gl.createBuffer();gl.bindBuffer(target,buffer);gl.bufferData(target,data,usage);return buffer;
}
function attribute(gl,index,count,stride=0,offset=0,divisor=0){
  gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,count,gl.FLOAT,false,stride,offset);
  if(divisor)gl.vertexAttribDivisor(index,divisor);
}
