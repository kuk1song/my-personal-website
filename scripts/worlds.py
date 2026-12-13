"""Render original dioramas. blender -b -t 6 -P scripts/worlds.py -- 1440 18 grove dusk port"""

import bpy
import bmesh
import random
import sys
import os
from math import sin, cos, pi, sqrt
from mathutils import Vector, noise
from functools import lru_cache

os.makedirs("renders", exist_ok=True)
size, samples, *worlds = sys.argv[sys.argv.index("--") + 1 :]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = int(samples)
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = int(size)
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("space")
scene.world.color = (0.13, 0.19, 0.39)


def obj(name, data, pos=(0, 0, 0)):
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = pos
    return o


cam = obj("Camera", bpy.data.cameras.new("Camera"), (0, -10, 0))
cam.rotation_euler[0] = pi / 2
cam.data.type = "ORTHO"
cam.data.ortho_scale = 2.96
scene.camera = cam


def light(pos, rgb, power, diameter):
    lamp = obj("disk", bpy.data.lights.new("disk", "AREA"), pos)
    lamp.data.energy = power
    lamp.data.color = rgb
    lamp.data.shape = "DISK"
    lamp.data.size = diameter
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()


light((-3, -3.3, 4), (1, 0.81, 0.56), 550, 2.2)
light((2, 2, 2), (0.42, 0.69, 1), 820, 2)
light((-2, 2, 0.8), (1, 0.55, 0.31), 520, 1.8)
light((1, -3, -1), (0.45, 0.48, 1), 55, 3)


@lru_cache(None)
def material(color):
    emit = color.startswith("+")
    rgb = tuple((v / 255.0) ** 2.2 for v in bytes.fromhex(color[-6:])) + (1,)
    m = bpy.data.materials.new(color)
    m.use_nodes = True
    s = m.node_tree.nodes.get("Principled BSDF")
    s.inputs["Base Color"].default_value = rgb
    s.inputs["Roughness"].default_value = 0.64
    if emit:
        s.inputs["Emission Color"].default_value = rgb
        s.inputs["Emission Strength"].default_value = 3.0
    return m


@lru_cache(None)
def ico(sub):
    mesh = bmesh.new()
    bmesh.ops.create_icosphere(mesh, subdivisions=sub, radius=1)
    mesh.verts.index_update()
    points = [v.co.copy() for v in mesh.verts]
    faces = [tuple(v.index for v in f.verts) for f in mesh.faces]
    mesh.free()
    return points, faces


def add(points, faces, color, smooth=False):
    offset = len(vertices)
    vertices.extend(points)
    for i, f in enumerate(faces):
        polygons.append(tuple(offset + j for j in f))
        colors.append((color if isinstance(color, str) else color[i], smooth))


def ball(p, r, c, sub=2, smooth=False):
    if isinstance(r, tuple):
        add(
            [p + Vector((v.x * r[0], v.y * r[1], v.z * r[2])) for v in ico(sub)[0]],
            ico(sub)[1],
            c,
            smooth,
        )
    else:
        add([p + v * r for v in ico(sub)[0]], ico(sub)[1], c, smooth)


def basis(n):
    x = Vector((1, 0, 0))
    u = (x - n * x.dot(n)).normalized()
    return u, n.cross(u)


def tower(p, n, profile, c, nv=10, turn=0):
    u, v = basis(n)
    ring = [
        u * cos(a * 2 * pi / nv + turn) + v * sin(a * 2 * pi / nv + turn)
        for a in range(nv)
    ]
    vs = [p + n * h + r * d for h, r in profile for d in ring]
    fs = [
        (k + i, k + (i + 1) % nv, k + (i + 1) % nv + nv, k + i + nv)
        for k in range(0, len(vs) - nv, nv)
        for i in range(nv)
    ]
    fs.append(tuple(range(len(vs) - nv, len(vs))))
    add(vs, fs, c)


def hill(p, n, h):
    u, v = basis(n)
    points = []
    for i in range(9):
        a = i * 2 * pi / 9
        d = (u * sin(a) + v * cos(a)) * h * rand(0.32, 0.54)
        t = rand(0.40, 0.66)
        points.extend([p + d, p + t * h * n + d * (1 - t), p + h * n + d * 0.04])
    faces = [
        (3 * i + j, 3 * i + j + 1, (3 * i + 4) % 27 + j, (3 * i + 3) % 27 + j)
        for i in range(9)
        for j in range(2)
    ]
    add(points, faces, [pick(["726682", "806568", "996e65", "685678"]), "fff6ff"] * 9)


def house(p, n, k=1):
    u, v = basis(n)
    r = 0.083 * k
    p -= n * 0.029
    tower(p, n, [(0, r), (0.12 * k, r)], "fff1cc", 4, pi / 4)
    roof = [
        p + u * (x * r) + v * (y * r) + n * (z * r)
        for y in [-0.94, 0.94]
        for x, z in [(-0.98, 1.4), (0, 2.43), (0.98, 1.4)]
    ]
    add(
        roof, [(0, 1, 2), (5, 4, 3), (3, 4, 1, 0), (4, 5, 2, 1), (0, 2, 5, 3)], "ff4f25"
    )
    tower(
        p + u * 0.036 * k + v * 0.025,
        n,
        [(0.12 * k, 0.018), (0.21 * k, 0.018)],
        "8f4532",
        4,
        pi / 4,
    )
    for x in [-0.032, 0, 0.032]:
        tower(
            p + u * x * k - v * r * 0.73,
            n,
            [(0.059 * k, 0.012 * k), (0.095 * k, 0.012 * k)],
            "+ffb32e",
            4,
            pi / 4,
        )


def beacon(p, n):
    tower(p, n, [(-0.07, 0.089), (0.32, 0.058)], "fff8ce", 16)
    for a in [0.06, 0.21]:
        tower(p, n, [(a, 0.087 - 0.08 * a), (a + 0.07, 0.081 - 0.08 * a)], "ff3920", 16)
    tower(p, n, [(0.3, 0.07), (0.315, 0.097), (0.33, 0.096)], "323351", 16)
    tower(p, n, [(0.33, 0.06), (0.418, 0.06)], "+ffba42", 16)
    tower(p, n, [(0.416, 0.09), (0.48, 0.004)], "f94224", 16)
    u, v = basis(n)
    for i in range(6):
        tower(
            p + 0.059 * (u * cos(i * pi / 3) + v * sin(i * pi / 3)),
            n,
            [(0.33, 0.007), (0.42, 0.007)],
            "552c3c",
            5,
        )
    ball(p + 0.488 * n, 0.018, "+ffc869")


def plant(p, n, h):
    u, v = basis(n)
    if world == "grove":
        if rand(0, 1) < 0.25:
            tower(p, n, [(-0.035, 0.013), (0.45 * h, 0.013)], "8a4637", 6)
            ball(
                p + n * 0.62 * h,
                0.39 * h,
                pick(["ffd23c", "f85726", "f6772c", "ffb126"]),
                2,
            )
        else:
            c = pick(["198664", "099366", "0f7364", "2bb74e", "067975", "1f8250"])
            tower(p, n, [(-0.03, 0.01), (0.35 * h, 0.009)], "7d5039", 6)
            tower(
                p,
                n,
                [
                    (0.11 * h, 0.31 * h),
                    (0.46 * h, 0.21 * h),
                    (0.43 * h, 0.28 * h),
                    (0.7 * h, 0.15 * h),
                    (0.66 * h, 0.2 * h),
                    (h, 0.012),
                ],
                c,
                9,
            )
    if world == "dusk":
        if rand(0, 1) < 0.51:
            tower(p, n, [(-0.04, 0.02), (0.6 * h, 0.015), (0.7 * h, 0.031)], "ffd6c9")
            tower(p, n, [(0.66 * h, 0.37 * h), (0.76 * h, 0.4 * h)], "+ff6d52", 16)
            tower(
                p,
                n,
                [(0.74 * h, 0.42 * h), (0.91 * h, 0.26 * h), (h, 0.05 * h)],
                pick(["ff5044", "ff469d", "f04768"]),
                16,
            )
            ball(p + n * h, h * 0.061, "+ffdf91")
        else:
            tower(
                p,
                n,
                [(-0.06, 0.16 * h), (0.75 * h, 0.15 * h), (h, 0.002)],
                pick(["8a66ff", "+0cc7dd", "ae39ee", "f9b9ff"]),
                5,
            )
    if world == "port":
        tower(
            p,
            n,
            [(-0.04, 0.23 * h), (0.7 * h, 0.23 * h)],
            pick(["643455", "61568e", "ec8341", "eed9cf"]),
            6,
        )
        tower(p, n, [(0.7 * h, 0.24 * h), (0.74 * h, 0.24 * h)], "+ff9921", 6)
        tower(p, n, [(0.74 * h, 0.21 * h), (0.88 * h, 0.21 * h)], "494270", 6)
        tower(p, n, [(0.88 * h, 0.012), (1.02 * h, 0.005)], "a793be", 6)
        ball(p + n * 1.02 * h, 0.009, "+ff5e30")


def normal(x, z):
    return Vector((x, -sqrt(max(0, 1 - x * x - z * z)), z)).normalized()


pick, rand = random.choice, random.uniform
for world in worlds:
    random.seed(181)
    vertices, polygons, colors = [], [], []
    sea, grass, rock, sand = {
        "grove": ("099ee6", "77cd47", "a15332", "ffcd68"),
        "dusk": ("4942be", "ba55e6", "633695", "ff8da7"),
        "port": ("542e56", "ec8331", "a43724", "ffa729"),
    }[world]
    points, faces = ico(6)

    def height(v):
        v = v + Vector(
            {"grove": (0, 0, 0), "dusk": (2, 1, -1), "port": (-1, 1, 0)}[world]
        )
        return (
            noise.noise(v * 2.85)
            + noise.noise(v * 6) * 0.33
            + noise.noise(v * 12) * 0.15
        )

    def land(v):
        return height(v) > (-0.11 if world == "port" else 0.035)

    add(
        [v * (0.978 + rand(-0.004, 0.004)) for v in points],
        faces,
        [
            pick([sea] * 10 + (["11bbeb", "00a2f9"] if world == "grove" else [sea]))
            for _ in faces
        ],
    )
    heights = [height(v) for v in points]
    radii = [
        1.01 + h * 0.084 if land(v) else (0.994 if h > -0.072 else 0.955)
        for v, h in zip(points, heights)
    ]

    def paint(f):
        lo, hi = min(radii[i] for i in f), max(radii[i] for i in f)
        if hi <= 0.994:
            return sand
        if lo < 1:
            return sand if hi < 1.02 else rock
        if world == "grove":
            return pick([grass, "78c840", "8bd041", "88ce42", "8cd150"])
        return grass

    add([v * r for v, r in zip(points, radii)], faces, [paint(f) for f in faces])
    occupied = []

    def place(x, z, w):
        n = normal(x, z)
        occupied.append((n, w))
        p = n * max(0.99, 1 + height(n) * 0.084)
        ball(p - n * 0.07, (w * 0.97), grass)
        return p, n

    if world == "grove":
        for x, z, h in [
            (-0.61, 0.64, 0.34),
            (-0.39, 0.8, 0.39),
            (-0.51, 0.7, 0.54),
            (-0.28, 0.72, 0.28),
            (0.8, -0.25, 0.25),
        ]:
            hill(*place(x, z, 0.12), h)
        beacon(*place(0.52, 0.78, 0.115))
        for x, z, k in [
            (0.29, 0.64, 1.1),
            (0.13, 0.6, 0.81),
            (-0.42, 0.24, 1.18),
            (-0.58, 0.15, 0.83),
            (0.58, -0.41, 0.94),
        ]:
            house(*place(x, z, 0.1), k)
    if world == "port":
        for x, z, s in [
            (-0.51, 0.82, 0.22),
            (0.64, 0.53, 0.17),
            (-0.19, 0.25, 0.19),
            (-0.7, -0.44, 0.14),
        ]:
            p, n = place(x, z, s)
            tower(p, n, [(-0.06, s * 1.2), (0.08, s * 1.2), (0.12, s)], "ede2ce", 24)
            ball(p + n * 0.11, s, "4883d7", 3, True)
            tower(p, n, [(0.11, s * 1.04), (0.13, s * 1.04)], "+ffe291", 24)
    for _ in range(970):
        z, a = rand(-1, 1), rand(-pi * 0.59, pi * 0.59)
        n = Vector((sin(a) * sqrt(1 - z * z), -cos(a) * sqrt(1 - z * z), z))
        if n.z > 0.83 and abs(n.x) < 0.23:
            continue
        if not land(n) or any((q - n).length < r + 0.023 for q, r in occupied):
            continue
        p = n * (1.008 + height(n) * 0.084)
        if rand(0, 1) < (0.26 if world == "port" else 0.49):
            plant(p, n, rand(0.083, 0.258 if world == "grove" else 0.34))
            occupied.append((n, 0.068))
        else:
            ball(
                p,
                rand(0.013, 0.05),
                pick([grass, grass, sand, "ffec80" if world == "grove" else rock]),
            )
    if world == "grove":
        for _ in range(280):
            x, z = rand(-1, 1), rand(-1, 1)
            if x * x + z * z > 0.93:
                continue
            n = normal(x, z)
            if height(n) < -0.08:
                ball(
                    n * 0.98,
                    (rand(0.009, 0.051), 0.006, 0.004),
                    pick(["98ffff", "66eafa", "19ceff"]),
                    1,
                )
    for x, z, k in [
        (-1.07, 0.26, 0.88),
        (-0.76, -0.58, 0.7),
        (0.86, 0.43, 1.22),
        (1.05, -0.27, 0.59),
        (0.27, -0.88, 0.81),
        (-0.94, 0.86, 0.46),
        (0.94, 0.92, 0.46),
    ]:
        for i in range(11):
            a = rand(-0.22, 0.22)
            r = rand(0.076, 0.124) - abs(a) * 0.24
            p = Vector(
                (x + a * k, -0.88 + rand(-0.06, 0.06), z + (r + rand(-0.02, 0.04)) * k)
            )
            ball(
                p,
                (r * k * 1.18, r * k, r * k * 0.86),
                "fffafa" if world != "dusk" else "ffb3da",
                3,
                True,
            )
    mesh = bpy.data.meshes.new(world)
    mesh.from_pydata(vertices, [], polygons)
    mesh.update()
    palette = list(dict.fromkeys(c for c, _ in colors))
    for c in palette:
        mesh.materials.append(material(c))
    for f, (c, smooth) in zip(mesh.polygons, colors):
        f.material_index = palette.index(c)
        f.use_smooth = smooth
    o = obj(world, mesh)
    scene.render.filepath = os.path.abspath("renders/" + world + ".png")
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o, do_unlink=True)
