import { Stage, rayThrough } from "./stage.wgsl";
import { grid } from "./grid.wgsl";

@group(0) @binding(0) var<uniform> stage: Stage;

// How close a point is to copy: 1 over it, 0 well away from it.
fn nearCopy(point: vec2f) -> f32 {
  var near = 0.0;
  for (var i = 0; i < 4; i++) {
    let zone = stage.quiet[i];
    let half = zone.zw * 0.5;
    let q = abs(point - zone.xy - half) - half;
    let away = length(max(q, vec2f(0.0)));
    near = max(near, select(0.0, 1.0 - smoothstep(24.0, 150.0, away), zone.z > 0.0));
  }
  return near;
}

// Dims the grid behind copy and caps it, because the edge of a ribbon is
// several times brighter than white and would still shine through.
fn quieten(color: vec3f, near: f32) -> vec3f {
  let dim = color * mix(1.0, 0.25, near);
  let top = max(max(dim.r, dim.g), max(dim.b, 1e-5));
  let cap = 0.03 / max(near * near, 1e-3);
  return dim * min(1.0, cap / top);
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let point = uv * stage.view;
  return vec4f(quieten(grid(stage, stage.eye, rayThrough(stage, point)), nearCopy(point)), 1.0);
}
