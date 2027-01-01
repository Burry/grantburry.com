// Letters and slabs: satin black armour with light let into it. Each instance
// is a handful of bars merged into one extruded shape, ray marched inside its
// own screen rectangle.
import { Stage, RED, rayThrough, fresnel } from "./stage.wgsl";
import { gridLight } from "./grid.wgsl";

struct Slab {
  screen: vec4f,
  bars: array<vec4f, 5>,
  front: f32,
  depth: f32,
  bevel: f32,
  count: f32,
  solid: f32,
  unit: f32,
  strip: f32,
  heat: f32,
  tip: vec4f,
  paint: vec3f,
  alpha: f32,
  line: f32,
  seam: f32,
  ring: f32,
  spin: f32,
}

@group(0) @binding(0) var<uniform> stage: Stage;
@group(0) @binding(1) var<uniform> slabs: array<Slab, 16>;

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) point: vec2f,
  @location(1) @interpolate(flat, either) slab: u32,
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32, @builtin(instance_index) instance: u32) -> Varyings {
  let corner = vec2f(f32(vertex & 1u), f32(vertex >> 1u));
  let screen = slabs[instance].screen;
  let point = mix(screen.xy, screen.zw, corner);
  let ndc = point / stage.view * 2.0 - 1.0;
  return Varyings(vec4f(ndc.x, -ndc.y, 0.0, 1.0), point, instance);
}

fn outline(slab: u32, p: vec2f) -> f32 {
  var d = 1e5;
  let ring = slabs[slab].ring;
  if (ring > 0.0) {
    let radius = slabs[slab].bars[0].z * 0.5;
    let middle = slabs[slab].bars[0].xy + radius;
    return abs(length(p - middle) - radius * (1.0 + ring) * 0.5) - radius * (1.0 - ring) * 0.5;
  }
  for (var i = 0u; i < u32(slabs[slab].count); i++) {
    let bar = slabs[slab].bars[i];
    let half = bar.zw * 0.5;
    let q = abs(p - bar.xy - half) - half;
    d = min(d, length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0));
  }
  return d;
}

// Chamfered rather than rounded, so edges catch the light as flat facets.
fn shape(slab: u32, p: vec3f) -> f32 {
  let half = slabs[slab].depth * 0.5;
  let w = vec2f(outline(slab, p.xy), abs(p.z - slabs[slab].front + half) - half);
  let box = min(max(w.x, w.y), 0.0) + length(max(w, vec2f(0.0)));
  let chamfer = slabs[slab].bevel * f32(p.z > slabs[slab].front - half);
  return max(box, (w.x + w.y + chamfer) * 0.7071);
}

fn normalAt(slab: u32, p: vec3f) -> vec3f {
  let e = vec2f(0.3, -0.3);
  return normalize(
    e.xyy * shape(slab, p + e.xyy) + e.yyx * shape(slab, p + e.yyx)
      + e.yxy * shape(slab, p + e.yxy) + e.xxx * shape(slab, p + e.xxx)
  );
}

// Long soft panels overhead and behind the viewer, and a lamp on the pointer.
fn studio(p: vec3f, d: vec3f) -> f32 {
  let overhead = smoothstep(-0.25, -0.95, d.y) * 0.9;
  let slant = d.x * 1.15 + d.y * 0.7 + 0.1;
  let sweep = smoothstep(0.55, 1.0, sin(slant * 5.0 + stage.time * 0.12)) * smoothstep(0.2, 0.8, d.z);
  let edges = exp(-pow((abs(d.x) - 0.86) / 0.1, 2.0));
  let lamp = pow(max(dot(d, normalize(vec3f(stage.pointer, 360.0) - p)), 0.0), 24.0) * stage.pull;
  return overhead + sweep * 0.7 + edges + lamp * 2.5;
}

fn band(distance: f32, half: f32, pixel: f32) -> f32 {
  return 1.0 - smoothstep(half - pixel * 0.5, half + pixel * 0.5, abs(distance));
}

// Concentric tracks on a disc, some broken into arcs that turn against each
// other. Returns white light in x and red in y.
fn tracks(slab: u32, p: vec2f, pixel: f32) -> vec2f {
  let radius = slabs[slab].bars[0].z * 0.5;
  let q = p - slabs[slab].bars[0].xy - radius;
  let r = length(q);
  let a = atan2(q.y, q.x) / 6.2831853;
  let spin = slabs[slab].spin;
  let arc = step(0.16, fract(a * 3.0 + spin)) * step(fract(a * 3.0 + spin), 0.94);
  let arcs = step(0.55, fract(a * 2.0 - spin * 1.6));
  let teeth = step(0.5, fract(a * 72.0)) * step(0.3, fract(a + spin * 0.5));
  let white = band(r - radius * 0.93, radius * 0.012, pixel)
    + band(r - radius * 0.78, radius * 0.022, pixel) * arc
    + band(r - radius * 0.56, radius * 0.006, pixel);
  let red = band(r - radius * 0.67, radius * 0.016, pixel) * arcs
    + band(r - radius * 0.86, radius * 0.01, pixel) * teeth * 0.4;
  return vec2f(white, red);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let slab = in.slab;
  let eye = stage.eye;
  let ray = rayThrough(stage, in.point);
  let front = slabs[slab].front;
  let depth = slabs[slab].depth;
  let unit = slabs[slab].unit;
  let pixel = 1.0 / stage.density;

  var t = (front + 0.5 - eye.z) / ray.z;
  let limit = (front - depth - 0.5 - eye.z) / ray.z;
  var nearest = 1e5;
  var at = t;
  for (var i = 0; i < 56 && t < limit; i++) {
    let d = shape(slab, eye + ray * t);
    if (d < nearest) {
      nearest = d;
      at = t;
    }
    if (d < 0.06) { break; }
    t += max(d, 0.1);
  }
  let coverage = 1.0 - smoothstep(0.08, 0.08 + pixel, nearest);
  if (coverage <= 0.0) { discard; }

  let p = eye + ray * at;
  let n = normalAt(slab, p);
  let inset = -outline(slab, p.xy);
  let sunk = front - p.z;
  let face = smoothstep(0.85, 0.97, n.z);
  let flank = 1.0 - smoothstep(0.1, 0.3, abs(n.z));

  // Satin black: a whisper of body colour, then broad and mirror reflections.
  let bounce = reflect(ray, n);
  // Rays that only graze the outline have no reliable normal, so keep them dark.
  let sure = 1.0 - smoothstep(0.06, 0.4, nearest);
  let edge = fresnel(-dot(ray, n), 0.06) * sure;
  let grain = 0.92 + 0.08 * sin(p.y * 2.4 / unit + sin(p.x * 0.7 / unit));
  var color = vec3f(0.006 + 0.012 * max(-n.y, 0.0));
  color += vec3f(studio(p, bounce)) * (0.012 * grain + edge * 0.16) * mix(5.0, 1.0, max(face, flank));
  color += gridLight(stage, p, bounce, 4.0) * (edge + 0.1);

  // Light strips: one following the outline on the face, one round the flanks.
  let strip = slabs[slab].strip * unit;
  let wide = pixel * 1.2;
  let half = slabs[slab].line * unit;
  let groove = band(inset - strip, half + unit, wide) * face;
  var line = vec2f(band(inset - strip, half, wide), 0.0);
  if (slabs[slab].ring > 0.0) { line = tracks(slab, p.xy, wide); }
  line *= face;
  let seam = band(sunk - depth * 0.42, 1.5 * unit, wide * 1.6) * flank;
  let spill = exp(-abs(sunk - depth * 0.42) / (5.0 * unit)) * flank;
  color *= 1.0 - groove * 0.85;
  color += vec3f(4.2) * line.x + RED * 5.0 * line.y;
  color += RED * (seam * 5.0 + spill * 0.28) * slabs[slab].seam;

  // Fresh armour comes off the printer hot.
  let heat = clamp(exp(-distance(p, slabs[slab].tip.xyz) / max(slabs[slab].tip.w, 1.0)) * slabs[slab].heat * 1.9, 0.0, 1.0);
  let scan = 0.65 + 0.35 * sin((p.x + p.y) * 1.6 / unit);
  color = mix(color, RED * 6.5 * scan, heat);

  color = mix(color, slabs[slab].paint, slabs[slab].solid * max(n.z, 0.0));
  let alpha = coverage * slabs[slab].alpha;
  return vec4f(color * alpha, alpha);
}
