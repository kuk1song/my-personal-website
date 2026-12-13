"""blender -b -t 6 -P scripts/studies/sculptures.py -- 1440 18"""

import bpy
import sys
import os
from math import sin, cos, pi
from mathutils import Vector, Euler

size, samples = map(int, sys.argv[sys.argv.index("--") + 1 :])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = samples
sc.cycles.max_bounces = 8
sc.cycles.use_denoising = True
sc.render.resolution_x = sc.render.resolution_y = size
sc.render.film_transparent = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.world = bpy.data.worlds.new("Studio")
sc.world.color = (0.012, 0.013, 0.018)
os.makedirs("renders", exist_ok=True)


def place(data, pos, rotation=None):
    item = bpy.data.objects.new(data.name, data)
    sc.collection.objects.link(item)
    item.location = pos
    item.rotation_euler = (
        rotation or (-item.location).to_track_quat("-Z", "Y").to_euler()
    )
    return item


sc.camera = place(bpy.data.cameras.new("Studio"), (0, -12, 0))
sc.camera.data.type = "ORTHO"
sc.camera.data.ortho_scale = 7


def box(pos, w, h, lum, color=(1, 1, 1), tilt=0):
    lamp = bpy.data.lights.new("Softbox", "AREA")
    lamp.shape = "RECTANGLE"
    lamp.size = w
    lamp.size_y = h
    lamp.energy = lum * 0.72
    lamp.color = color
    obj = place(lamp, pos)
    obj.rotation_euler.rotate_axis("Z", tilt)


box((1, 1, 7), 12, 8, 1450, (1, 0.98, 0.90))
box((-2, 0, -6), 15, 10, 610, (0.95, 0.94, 0.87))
box((-5, -2, 2), 3, 9, 670, (0.81, 0.9, 1), 0.6)
box((6, -1, 0.1), 2, 11, 460, (0.99, 0.91, 0.8), -0.4)
box((0, -7, 4), 11, 1.4, 810, (1, 1, 1), 0.38)
box((0, -6, -3), 9, 2, 320, (0.68, 0.78, 1), -0.26)
box((1, 5, 0), 12, 6, 1370, (0.9, 0.92, 1), 0.9)
box((-5, -5, -2), 0.4, 9, 280)
box((5, -4, 1), 0.6, 6, 250)


def point(t):
    if i == 0:
        return Vector(
            (sin(t) + 2 * sin(2 * t), -1.05 * sin(3 * t), cos(t) - 2 * cos(2 * t))
        )
    if i == 1:
        return Vector((2 * cos(t), 1.08 * sin(2 * t), 2.3 * sin(t)))
    return Vector(
        (
            (2 + 0.56 * cos(5 * t)) * cos(t),
            0.7 * sin(5 * t),
            (2 + 0.56 * cos(5 * t)) * sin(t),
        )
    )


for i in range(3):
    verts, faces = [], []
    count, sides = 768, 64
    R = Euler(
        [(0.34, -0.53, 0.39), (0.35, 0.68, 0.77), (0.21, -0.37, 0.31)][i]
    ).to_matrix()
    for j in range(count):
        t = 2 * pi * j / count
        p = point(t)
        tangent = (point(t + 0.001) - point(t - 0.001)).normalized()
        u = tangent.cross(Vector((0, 1, 0))).normalized()
        v = u.cross(tangent)
        for k in range(sides):
            a = 2 * pi * k / sides
            radius = [
                0.735
                + 0.105 * cos(3 * t + 0.5)
                + 0.055 * sin(2 * t)
                + 0.06 * cos(2 * a + 2 * t),
                0.98 + 0.081 * cos(120 * t) + 0.12 * sin(2 * t),
                0.72 + 0.15 * cos(5 * t + 0.3) + 0.038 * sin(12 * a + 10 * t),
            ][i]
            verts.append(R @ (p + radius * (u * cos(a) + v * sin(a))))
            q = (j + 1) % count
            next_side = (k + 1) % sides
            faces.append(
                (
                    j * sides + k,
                    q * sides + k,
                    q * sides + next_side,
                    j * sides + next_side,
                )
            )
    lo, hi = [
        Vector([f(v[axis] for v in verts) for axis in range(3)]) for f in (min, max)
    ]
    center = (lo + hi) * 0.5
    scale = 6.72 / max((hi - lo).x, (hi - lo).z)
    mesh = bpy.data.meshes.new("Form")
    mesh.from_pydata([(p - center) * scale for p in verts], [], faces)
    mesh.update()
    art = place(mesh, (0, 0, 0), (0, 0, 0))
    mat = bpy.data.materials.new("Polish")
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = [
        (0.78, 0.8, 0.82, 1),
        (0.007, 0.023, 0.37, 1),
        (0.82, 0.026, 0.008, 1),
    ][i]
    shader.inputs["Metallic"].default_value = [1, 0.25, 0.23][i]
    shader.inputs["Roughness"].default_value = [0.112, 0.31, 0.22][i]
    mesh.materials.append(mat)
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    sc.render.filepath = os.path.abspath("renders/figure-%s.png" % i)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(art, do_unlink=True)
