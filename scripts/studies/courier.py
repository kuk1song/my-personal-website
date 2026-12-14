"""Render two orbital greeters. Run in Blender using -- robot or -- eva."""

import bpy
import os
import sys
from math import sin, cos, pi

mode = sys.argv[-1]
assert mode in ("robot", "eva")
crew = mode == "eva"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 6
sc.cycles.max_bounces = 4
sc.cycles.use_denoising = True
sc.render.resolution_x = sc.render.resolution_y = 224
sc.render.film_transparent = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.world = bpy.data.worlds.new("Orbit")
sc.world.color = (0.04, 0.05, 0.1)
os.makedirs("renders/" + mode, exist_ok=True)


def place(data, pos):
    o = bpy.data.objects.new(data.name, data)
    sc.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (-o.location).to_track_quat("-Z", "Y").to_euler()
    return o


sc.camera = place(bpy.data.cameras.new("Camera"), (1.1, -13, 0.8))
sc.camera.data.type = "ORTHO"
sc.camera.data.ortho_scale = 3.62


def light(pos, w, h, lum, color):
    lamp = bpy.data.lights.new("Softbox", "AREA")
    lamp.shape = "RECTANGLE"
    lamp.size = w
    lamp.size_y = h
    lamp.energy = lum
    lamp.color = color
    return place(lamp, pos)


light((5, 2, 4), 2, 3, 1550, (1, 0.67, 0.34))
light((-3, 2, 1), 2, 4, 750, (0.27, 0.53, 1))
light((0, -2, -4), 4, 1, 120, (0.29, 0.53, 0.9))
light((-2, -5, 4), 6, 1, 410, (0.86, 0.94, 1))
light((3, -3, -1), 1, 4, 70, (1, 0.8, 0.55))


def material(name, rgb, metal=0.12, rough=0.32, light=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nd = m.node_tree.nodes.get("Principled BSDF")
    nd.inputs["Base Color"].default_value = (*rgb, 1)
    nd.inputs["Metallic"].default_value = metal
    nd.inputs["Roughness"].default_value = rough
    if light:
        nd.inputs["Emission Color"].default_value = (*rgb, 1)
        nd.inputs["Emission Strength"].default_value = light
    return m


white = material("Ceramic", (0.86, 0.85, 0.77))
rubber = material("Gasket", (0.011, 0.015, 0.029))
titanium = material("Metal", (0.23, 0.25, 0.28), 0.92, 0.23)
glass = material(
    "Visor",
    (0.72, 0.22, 0.025) if crew else (0.004, 0.009, 0.021),
    0.92 if crew else 0.53,
    0.135,
)
gold = material("Copper", (0.94, 0.208, 0.035), 0.53, 0.29)
cyan = material("Light", (0.16, 0.76, 1), 0.2, 0.22, 6)
amber = material("Signal", (1, 0.23, 0.012), 0.1, 0.2, 3)


def pivot(parent, pos):
    o = bpy.data.objects.new("Joint", None)
    sc.collection.objects.link(o)
    o.parent = parent
    o.location = pos
    return o


def part(parent, pos, size, m, r=0, tilt=0):
    if r:
        bpy.ops.mesh.primitive_cube_add()
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.parent = parent
    o.location = pos
    o.rotation_euler.y = tilt
    if r:
        mod = o.modifiers.new("Round", "BEVEL")
        mod.width = r
        mod.segments = 5
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.materials.append(m)


root = pivot(None, (-0.18, 0, 0))
head = pivot(root, (0, 0, 0.49))
part(head, (0, 0, 0), (0.66, 0.56, 0.63) if crew else (0.68, 0.53, 0.52), white)
for i in [-1, 1]:
    part(head, (i * 0.637, 0, 0.01), (0.091, 0.223, 0.223), titanium)
    part(head, (i * 0.69, 0, 0.01), (0.066, 0.19, 0.19), white)
    part(head, (i * 0.74, 0, 0.01), (0.035, 0.107, 0.107), gold)
    part(head, (i * 0.755, 0, 0.01), (0.023, 0.055, 0.055), cyan)
if not crew:
    part(head, (-0.48, 0.05, 0.59), (0.014, 0.014, 0.28), titanium, 0.012, -0.2)
    part(head, (-0.54, 0.05, 0.875), (0.054,) * 3, amber)
part(head, (0, -0.214, 0), (0.616, 0.42, 0.504 if crew else 0.416), rubber)
part(head, (0, -0.25, 0), (0.589, 0.414, 0.48 if crew else 0.381), glass)
if not crew:
    for i in [-1, 1]:
        part(head, (i * 0.182, -0.645, 0), (0.046, 0.039, 0.12), cyan)
part(root, (0, 0, -0.075), (0.32, 0.33, 0.109), titanium)
part(root, (0, 0.27, -0.32), (0.435, 0.21, 0.458), rubber, 0.1)
part(root, (0, 0.33, -0.32), (0.423, 0.21, 0.438), white, 0.09)
part(root, (0, 0, -0.429), (0.384, 0.289, 0.352), white, 0.18)
part(root, (0, -0.273, -0.353), (0.23, 0.069, 0.119), rubber, 0.04)
part(root, (-0.069, -0.349, -0.349), (0.104, 0.018, 0.02), cyan, 0.015)
for x in [0.109, 0.171]:
    part(root, (x, -0.341, -0.35), (0.021,) * 3, amber)
part(root, (0, 0, -0.69), (0.375, 0.3, 0.06), titanium, 0.055)
for i in [-1, 1]:
    leg = pivot(root, (i * 0.185, 0, -0.725))
    leg.rotation_euler.y = -i * 0.21
    leg.rotation_euler.x = 0.25 * i
    part(leg, (0, 0, -0.15), (0.152, 0.163, 0.16), white, 0.092)
    part(leg, (0, 0, -0.248), (0.159, 0.167, 0.044), gold, 0.03)
    part(leg, (0, 0, -0.314), (0.14, 0.14, 0.065), rubber)
    part(leg, (0, -0.034, -0.435), (0.164, 0.204, 0.123), white, 0.072)
    part(leg, (0, -0.041, -0.536), (0.166, 0.205, 0.048), rubber, 0.035)
    part(root, (i * 0.415, 0, -0.28), (0.141,) * 3, rubber)
    arm = pivot(root, (i * 0.435, 0, -0.292))
    arm.rotation_euler.y = 0.44 if i < 0 else -1.44
    part(arm, (0, 0, -0.157), (0.14, 0.142, 0.21), white, 0.095)
    part(arm, (0, 0, -0.11), (0.143, 0.146, 0.039), gold, 0.029)
    part(arm, (0, 0, -0.386), (0.113,) * 3, titanium)
    elbow = pivot(arm, (0, 0, -0.39))
    elbow.rotation_euler.y = 0.24 if i < 0 else -1.72
    part(elbow, (0, 0, -0.159), (0.137, 0.135, 0.17), white, 0.089)
    part(elbow, (0, 0, -0.278), (0.14, 0.137, 0.04), rubber, 0.03)
    part(elbow, (0, 0, -0.379), (0.123, 0.08, 0.105), gold, 0.055)
    for k in [-1, 0, 1]:
        part(
            elbow,
            (k * 0.086, 0, -0.505),
            (0.039, 0.061, 0.099 - 0.021 * abs(k)),
            white,
            0.037,
            -0.14 * k,
        )
    part(elbow, (i * 0.128, 0, -0.389), (0.05, 0.074, 0.083), white, 0.045, -0.66 * i)
for f in range(12):
    wave = sin(f * pi / 6)
    head.rotation_euler.y = 0.10 * wave + 0.07
    head.rotation_euler.z = 0.12 * cos(f * pi / 6)
    elbow.rotation_euler.y = -1.96 + 0.48 * wave
    arm.rotation_euler.y = -1.42 + 0.061 * wave
    root.rotation_euler.y = -0.15 + 0.04 * cos(f * pi / 6)
    sc.render.filepath = os.path.abspath("renders/" + mode + "/%02d.png" % f)
    bpy.ops.render.render(write_still=True)
