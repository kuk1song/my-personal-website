"""Original fictional research craft. Blender Cycles, -- relay or survey."""
import os
import sys
from math import cos, sin, tau, radians
from pathlib import Path
import bpy
from mathutils import Vector

name = sys.argv[-1]
assert name in ("relay", "survey")
relay = name == "relay"
directory = Path("renders") / name
directory.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 12
sc.cycles.max_bounces = 4
sc.cycles.use_denoising = True
sc.render.resolution_x = sc.render.resolution_y = 360
sc.render.film_transparent = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.world = bpy.data.worlds.new("Ambient")
sc.world.color = (0.015, 0.023, 0.052)


def place(data, position):
    obj = bpy.data.objects.new(data.name, data)
    sc.collection.objects.link(obj)
    obj.location = position
    obj.rotation_euler = (-obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


sc.camera = place(bpy.data.cameras.new("Camera"), (0, -17, 7.5))
sc.camera.data.type = "ORTHO"
sc.camera.data.ortho_scale = 6.3 if relay else 9.3
for pos, size, lum, tint in [
    ((-6, -2, 6), 0.55, 4600, (1, 0.935, 0.84)),
    ((2, 2, -4), 5, 125, (1, 0.52, 0.25) if relay else (0.28, 0.56, 1)),
    ((-1, -6, -2), 5, 34, (0.42, 0.62, 1)),
    ((4, 4, 1), 2, 360, (0.45, 0.7, 1)),
]:
    lamp = bpy.data.lights.new("Sunlight", "AREA")
    lamp.size, lamp.energy, lamp.color = size, lum, tint
    place(lamp, pos)


def surface(label, color, metal, rough, crinkle=False):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    if crinkle:
        bump = nodes.new("ShaderNodeBump")
        texture = nodes.new("ShaderNodeTexNoise")
        texture.inputs["Scale"].default_value = 10
        bump.inputs["Strength"].default_value = 0.86
        bump.inputs["Distance"].default_value = 0.12
        m.node_tree.links.new(texture.outputs["Fac"], bump.inputs["Height"])
        m.node_tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return m


foil = surface("Thermal blanket", (0.86, 0.41, 0.063), 0.81, 0.32, True)
white = surface("Radiator", (0.82, 0.81, 0.75), 0.22, 0.37)
black = surface("Carbon", (0.012, 0.011, 0.018), 0.39, 0.48)
steel = surface("Alloy", (0.47, 0.5, 0.54), 0.78, 0.28)
cell = surface("Silicon", (0.023, 0.053, 0.13), 0.48, 0.31)
base = bpy.data.objects.new("Vehicle", None)
sc.collection.objects.link(base)


def finish(mat, edge=0):
    obj = bpy.context.object
    obj.parent = base
    obj.data.materials.append(mat)
    if edge:
        bevel = obj.modifiers.new("Edge", "BEVEL")
        bevel.width = edge
        bevel.segments = 2
    return obj


def box(pos, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = finish(mat)
    obj.dimensions = size
    return obj


def rod(a, b, radius, mat=steel, sides=12):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=(b-a).length, location=(a+b)*0.5)
    obj = finish(mat, min(0.012, radius*0.1))
    obj.rotation_euler = (b-a).to_track_quat("Z", "Y").to_euler()
    return obj


def dish(x, z, r):
    # A paraboloid, with radial seams and a supported receiver at its focus.
    def point(a, d):
        return x+r*d*cos(a), r*d*sin(a), z+r*0.26*d*d
    count, rings = 80, 14
    vertices = [point(i*tau/count, j/rings) for j in range(rings+1) for i in range(count)]
    faces = []
    for j in range(rings):
        for i in range(count):
            u, v = j*count+i, j*count+(i+1)%count
            faces.append((u, v, v+count, u+count))
    mesh = bpy.data.meshes.new("Reflector")
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new("Antenna", mesh)
    obj.parent = base
    sc.collection.objects.link(obj)
    mesh.materials.append(white)
    for face in mesh.polygons:
        face.use_smooth = True
    for i in range(16):
        a = i*tau/16
        rod((x, 0, z-0.18*r),point(a, 0.97), 0.018*r, black)
        if i%4 == 1:
            rod(point(a, 0.86), (x, 0, z+0.87*r), 0.016*r, black)
    rod((x,0,z), (x,0,z+0.14*r), 0.17*r, black)
    rod((x,0,z+0.77*r), (x,0,z+0.99*r), 0.096*r, foil)
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.019*r, location=(x,0,z+0.26*r))
    finish(steel)


rod((0,0,-0.98),(0,0,0.5), 0.63, foil if relay else white, 10)
for h in [-0.98,-0.71,0.13,0.48]:
    rod((0,0,h),(0,0,h+0.055), 0.668, steel, 10)
for i in range(10):
    a = (i+0.5)*tau/10
    x,y = sin(a),cos(a)
    for z, m in [(-0.49,black),(-0.16,foil if i%2 else white)]:
        obj = box((x*0.65,y*0.65,z), (0.31,0.17,0.29),m)
        obj.rotation_euler.z = -a
    rod((x*0.62,y*0.62,-0.9), (x*0.62,y*0.62,0.46), 0.021)
    if i%2 == 0:
        rod((x*0.44,y*0.44,-1.23),(x*0.44,y*0.44,-0.95),0.107,black)
rod((0,0,0.5),(0,0,0.83), 0.27, black)
dish(0,0.81,1.22 if relay else 0.77)
if relay:
    # Triangulated magnetometer boom and optical instruments.
    for z in [0.2,0.45]:
        rod((0,0,z),(2.62,0,z),0.025)
    for i in range(10):
        rod((0.6+i*0.2,0,0.2+i%2*0.25),(0.8+i*0.2,0,0.45-i%2*0.25),0.016)
    box((2.49,0,0.31),(0.29,0.24,0.33),foil)
    rod((0,0,-0.35),(-2.39,0,-0.48),0.069)
    for i in range(9):
        x=-1.05-i*0.15
        rod((x,0,-0.45),(x+0.1,0,-0.45),0.2,steel if i%3==0 else black)
    box((-0.57,-0.57,0.26),(0.7,0.45,0.54),foil)
    for x in [-0.4,-0.72]:
        rod((x,-0.75,0.32),(x,-1.31,0.32),0.13,steel)
        rod((x,-1.31,0.32),(x,-1.45,0.32),0.15,black)
    rod((0,0,-1),(0.54,-0.46,-2.62),0.018)
else:
    for s in [-1,1]:
        rod((0,0,0),(s*4.32,0,0),0.072,foil)
        for i in range(3):
            x=s*(1.55+i*1.12)
            box((x,0,0),(1.095,0.08,1.45),steel)
            for k in range(4):
                box((x+(k-1.5)*0.264,-0.047,0),(0.249,0.03,1.39),cell)
            for k in range(-4,5):
                box((x,-0.068,k*0.154),(1.06,0.008,0.007),white)
        rod((s*0.34,0,0.44),(s*0.55,0,1.81),0.022)
    box((0,-0.47,-0.65),(0.9,0.5,0.74),foil)
    rod((0,-0.62,-0.62),(0,-1.19,-0.62),0.34,black)
    rod((0,-1.13,-0.62),(0,-1.2,-0.62),0.36,steel)
    rod((0,-1.2,-0.62),(0,-1.26,-0.62),0.3,cell)

for i in ([0,12,24] if os.getenv("DRAFT") else range(25)):
    u = i/24-0.5
    base.rotation_euler = tuple(map(radians, (16+u*26, -23-u*20, -17+u*50) if relay else (9-u*18, 19+u*21, 12-u*48)))
    sc.render.filepath = str((directory / f"{i:02d}.png").resolve())
    bpy.ops.render.render(write_still=True)
