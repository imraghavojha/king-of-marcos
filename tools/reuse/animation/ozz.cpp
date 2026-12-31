// ozz-animation (MIT) as WebAssembly, for tools/reuse/animation/ozz.ts: samples two recordings, blends them, joints in the body's frame, four limbs of two bones.
#include "ozz/animation/offline/animation_builder.h"
#include "ozz/animation/offline/raw_animation.h"
#include "ozz/animation/offline/raw_skeleton.h"
#include "ozz/animation/offline/skeleton_builder.h"
#include "ozz/animation/runtime/animation.h"
#include "ozz/animation/runtime/blending_job.h"
#include "ozz/animation/runtime/ik_two_bone_job.h"
#include "ozz/animation/runtime/local_to_model_job.h"
#include "ozz/animation/runtime/sampling_job.h"
#include "ozz/animation/runtime/skeleton.h"
#include "ozz/animation/runtime/skeleton_utils.h"
#include "ozz/base/maths/simd_math.h"
#include "ozz/base/maths/simd_quaternion.h"
#include "ozz/base/maths/soa_transform.h"
#include <cstdio>
#include <cstdlib>
using namespace ozz; using namespace ozz::animation; using namespace ozz::math;
static const int MOST = 32; static unique_ptr<Skeleton> bones; static unique_ptr<Animation> clips[64]; static SamplingJob::Context context[2]; static SoaTransform local[2][MOST / 4], mixed[MOST / 4]; static Float4x4 model[MOST]; static int order[MOST];
extern "C" {
__attribute__((export_name("take"))) float* take(int n) { return (float*)malloc(n * 4); }
// Depth first, as ozz wants them; `order[ours]` is its number.
static void put(offline::RawSkeleton::Joint& j, int i, int n, const int* parent, const float* offset) { char name[8]; snprintf(name, 8, "%d", i); j.name = name; j.transform = Transform::identity(); j.transform.translation = Float3(offset[i * 3], offset[i * 3 + 1], offset[i * 3 + 2]); for (int k = i + 1; k < n; k++) if (parent[k] == i) { j.children.emplace_back(); } int c = 0; for (int k = i + 1; k < n; k++) if (parent[k] == i) put(j.children[c++], k, n, parent, offset); }
__attribute__((export_name("skeleton"))) int skeleton(int n, const int* parent, const float* offset) {
  offline::RawSkeleton raw; raw.roots.resize(1); put(raw.roots[0], 0, n, parent, offset); bones = offline::SkeletonBuilder()(raw); if (!bones) return 0;
  for (int i = 0; i < bones->num_joints(); i++) order[atoi(bones->joint_names()[i])] = i; for (auto& c : context) c.Resize(bones->num_joints()); return bones->num_joints(); }
// frames x joints x 4 turns, frames x 3 root places
__attribute__((export_name("clip"))) int clip(int at, int frames, int n, const float* q, const float* root, const float* offset) {
  offline::RawAnimation raw; raw.duration = (frames - 1) / 30.f; raw.tracks.resize(n);
  for (int i = 0; i < n; i++) { auto& t = raw.tracks[order[i]]; if (i) t.translations.push_back({0, Float3(offset[i * 3], offset[i * 3 + 1], offset[i * 3 + 2])}); for (int f = 0; f < frames; f++) { const float* v = q + (f * n + i) * 4; t.rotations.push_back({f / 30.f, Quaternion(v[0], v[1], v[2], v[3])}); if (!i) t.translations.push_back({f / 30.f, Float3(offset[0] + root[f * 3], offset[1] + root[f * 3 + 1], offset[2] + root[f * 3 + 2])}); } }
  clips[at] = offline::AnimationBuilder()(raw); return clips[at] ? (int)clips[at]->size() : 0; }
__attribute__((export_name("pose"))) int pose(int a, float ra, int b, float rb, float weight, float* out) {
  const int with[2] = {a, b}; const float at[2] = {ra, rb}, w[2] = {1 - weight, weight}; const int soa = bones->num_soa_joints(); BlendingJob::Layer layers[2];
  for (int k = 0; k < 2; k++) { if (w[k] <= 0) continue; SamplingJob s; s.animation = clips[with[k]].get(); s.context = &context[k]; s.ratio = at[k]; s.output = make_span(local[k]).first(soa); if (!s.Run()) return 1; layers[k].transform = make_span(local[k]).first(soa); layers[k].weight = w[k]; }
  const bool one = weight <= 0; if (!one) { BlendingJob j; j.layers = layers; j.rest_pose = bones->joint_rest_poses(); j.output = make_span(mixed).first(soa); if (!j.Run()) return 2; }
  LocalToModelJob m; m.skeleton = bones.get(); m.input = make_span(one ? local[0] : mixed).first(soa); m.output = make_span(model).first(bones->num_joints()); if (!m.Run()) return 3;
  for (int i = 0; i < bones->num_joints(); i++) for (int c = 0; c < 4; c++) StorePtrU(model[order[i]].cols[c], out + i * 16 + c * 4); return 0; }
// One limb: corrections of the first two joints. target and pole in the body's frame, hinge in the middle joint's.
__attribute__((export_name("reach"))) int reach(int a, int b, int c, const float* v, float soften, float* out) {
  IKTwoBoneJob j; SimdQuaternion s, m; bool there = false; j.start_joint = &model[order[a]]; j.mid_joint = &model[order[b]]; j.end_joint = &model[order[c]]; j.target = simd_float4::Load3PtrU(v); j.pole_vector = simd_float4::Load3PtrU(v + 3); j.mid_axis = simd_float4::Load3PtrU(v + 6); j.soften = soften; j.start_joint_correction = &s; j.mid_joint_correction = &m; j.reached = &there; if (!j.Run()) return -1; StorePtrU(s.xyzw, out); StorePtrU(m.xyzw, out + 4); return there; }
}
