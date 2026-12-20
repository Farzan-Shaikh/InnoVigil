import * as THREE from 'three';

/*
 * Metallic orb material: MeshPhysicalMaterial with a vertex-shader patch that
 * displaces a sphere with layered simplex noise and recomputes the normal from
 * two displaced neighbour samples, so reflections follow the deformed surface.
 */

const NOISE = /* glsl */ `
// 3D simplex noise, Ashima Arts / Stefan Gustavson (MIT).
vec3 ivMod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 ivMod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 ivPermute(vec4 x){return ivMod289(((x*34.0)+10.0)*x);}
vec4 ivTaylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float ivSnoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=ivMod289(i);
  vec4 p=ivPermute(ivPermute(ivPermute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=ivTaylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}

uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uSeed;
uniform vec3 uPull;      // object-space direction of a slow lobe (organic stretch)
uniform float uPullAmt;

float ivField(vec3 n){
  vec3 q=n*uFreq+vec3(uSeed);
  float t=uTime;
  // Large, slow, smooth undulation; a faint second octave keeps it organic.
  float d=ivSnoise(q+vec3(0.0,t*0.21,t*0.13))*0.85;
  d+=ivSnoise(q*1.7+vec3(t*0.15,0.0,-t*0.1))*0.12;
  // Lobe: smooth stretch toward a slowly drifting direction, gives the
  // "about to divide" silhouette of liquid metal.
  vec3 pull=normalize(uPull+vec3(sin(t*0.23),cos(t*0.19),sin(t*0.17))*0.35);
  float lobe=pow(max(dot(n,pull),0.0),4.0);
  return d*uAmp+lobe*uPullAmt;
}
vec3 ivDisplace(vec3 n){ return n*(1.0+ivField(n)); }
`;

/**
 * Dark metallic navy by default (src/design/tokens.js `materials.orbBase`). The
 * metal reflections are tinted by the base colour, so the environment's warm
 * strip only reads in the untinted clearcoat: thin, controlled gold glints.
 * `rim` is a faint cool Fresnel edge; `rimStrength` keeps it from glowing.
 * The material always renders in the transparent pass, so presets can fade an
 * orb out (`opacity`) without a program switch.
 */
export function createOrbMaterial({
  color = '#0c1e3a',
  rim = '#5b86bf',
  rimStrength = 0.2,
  roughness = 0.4,
  metalness = 0.88,
  clearcoat = 0.6,
  clearcoatRoughness = 0.2,
  envMapIntensity = 1.3,
  seed = 0,
  amp = 0.2,
  freq = 0.42,
} = {}) {
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
    clearcoat,
    clearcoatRoughness,
    envMapIntensity,
    transparent: true,
    opacity: 1,
  });

  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: amp },
    uFreq: { value: freq },
    uSeed: { value: seed },
    uPull: { value: new THREE.Vector3(0.6, 0.5, 0.2).normalize() },
    uPullAmt: { value: 0.22 },
    uRim: { value: new THREE.Color(rim).multiplyScalar(rimStrength) },
  };
  material.userData.uniforms = uniforms;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        vec3 ivN = normalize(position);
        vec3 ivRef = abs(ivN.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 ivT = normalize(cross(ivN, ivRef));
        vec3 ivB = normalize(cross(ivN, ivT));
        float ivE = 0.012;
        vec3 ivP = ivDisplace(ivN);
        vec3 ivPT = ivDisplace(normalize(ivN + ivT * ivE));
        vec3 ivPB = ivDisplace(normalize(ivN + ivB * ivE));
        vec3 objectNormal = normalize(cross(ivPT - ivP, ivPB - ivP));
        if (dot(objectNormal, ivN) < 0.0) objectNormal = -objectNormal;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3( tangent.xyz );
        #endif
        `,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = ivP;');
    // Fresnel rim: a faint cool edge so the navy metal reads as a sculpted
    // volume against the navy page instead of a flat silhouette.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        float ivFacing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        outgoingLight += uRim * pow(1.0 - ivFacing, 3.0);
        #include <opaque_fragment>
        `,
      );
  };
  // Distinct program cache key so the patch is not shared with plain materials.
  material.customProgramCacheKey = () => 'innovigil-orb-v3';
  return material;
}
