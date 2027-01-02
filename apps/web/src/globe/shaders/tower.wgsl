// A tower of light on the tile of every place. Its sides are lit by where they
// face, and there is no line between them.
import { Globe } from "./globe.wgsl";
import { RED, display } from "../../scene/shaders/stage.wgsl";

struct Towers {
  // Height, how pointed it is, and how red.
  each: array<vec4f, 96>,
}

@group(0) @binding(0) var<uniform> globe: Globe;
@group(0) @binding(1) var<uniform> towers: Towers;

// Geometry finds these by name, and the minifier leaves fields alone.
struct Vertex {
  @location(0) at: vec3f,
  @location(1) rise: f32,
  @location(2) middle: vec3f,
  @location(3) index: f32,
}

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f,
  @location(1) rise: f32,
  @location(2) @interpolate(flat, either) pointed: f32,
  @location(3) @interpolate(flat, either) red: f32,
}

@vertex
fn vs_main(in: Vertex) -> Varyings {
  let tower = towers.each[u32(in.index)];
  // A red one may share its tile, and has to cover the others there.
  let inset = mix(0.12, 0.02, tower.z);
  let top = mix(in.at, in.middle, mix(inset, 1.0, tower.y * in.rise));
  let world = normalize(top) * (1.0 + tower.x * in.rise * (1.0 + 0.08 * tower.z));
  let clip = select(vec4f(2.0, 2.0, 2.0, 1.0), globe.matrix * vec4f(world, 1.0), tower.x > 0.0005);
  return Varyings(clip, world, in.rise, tower.y, tower.z);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  var normal = normalize(cross(dpdx(in.world), dpdy(in.world)));
  normal *= sign(dot(normal, globe.eye - in.world));
  let up = normalize(in.world);
  let roof = smoothstep(0.9, 0.99, dot(normal, up));
  let side = 0.07 + 0.6 * max(dot(normal, globe.light), 0.0);
  // Mountains have snow on them.
  let snow = clamp((in.rise - 0.45) / fwidth(in.rise) + 0.5, 0.0, 1.0) * in.pointed;
  let light = mix(mix(side, side * 0.5 + 0.55, snow), 1.0, roof) * globe.peak;
  return vec4f(display(mix(vec3f(1.0), RED, in.red) * light, in.clip.xy), 1.0);
}
