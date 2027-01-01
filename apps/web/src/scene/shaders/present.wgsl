import { linearToSrgb3 } from "@vgpu/wgsl-std/color";

struct Present {
  peak: f32,
  bloom: f32,
  time: f32,
  fade: f32,
}

@group(0) @binding(0) var scene: texture_2d<f32>;
@group(0) @binding(1) var bloom: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
@group(0) @binding(3) var<uniform> present: Present;

// Rolls highlights off towards the peak by scaling the whole colour, so pure
// red stays pure red instead of drifting to orange. SDR white is never touched.
fn compress(color: vec3f, peak: f32) -> vec3f {
  let top = max(max(color.r, color.g), max(color.b, 1e-5));
  let knee = max(peak * 0.39, 1.0);
  if (top <= knee) { return color; }
  let room = max(peak - knee, 1e-3);
  return color * ((knee + room * (1.0 - exp(-(top - knee) / room))) / top);
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let light = textureSampleLevel(scene, samp, uv, 0.0).rgb
    + textureSampleLevel(bloom, samp, uv, 0.0).rgb * present.bloom;
  let color = linearToSrgb3(compress(light * present.fade, present.peak));
  let noise = fract(52.9829189 * fract(dot(uv * vec2f(textureDimensions(scene)), vec2f(0.06711056, 0.00583715)))) - 0.5;
  return vec4f(max(color + noise / 255.0 * step(0.002, color.r), vec3f(0.0)), 1.0);
}
