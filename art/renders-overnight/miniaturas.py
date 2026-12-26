"""Render the five original construction miniatures into one transparent atlas."""
from math import pi
from pathlib import Path

import bpy
from mathutils import Vector


def material(name, color, metallic=0.0):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = 0.34
    shader.inputs["Metallic"].default_value = metallic
    return result


def piece(origin, location, size, finish, shape="cube", turn=0):
    position = Vector(origin) + Vector(location)
    if shape == "roof":
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=1, location=position)
        bpy.context.object.rotation_euler.z = pi / 4
    else:
        bpy.ops.mesh.primitive_cube_add(location=position)
        bpy.context.object.rotation_euler.z = turn
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(finish)
    bevel = obj.modifiers.new("Soft edges", "BEVEL")
    bevel.width = 0.045
    bevel.segments = 3
    obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
limestone = material("Shell limestone", (0.72, 0.55, 0.34))
verdigris = material("Verdigris", (0.07, 0.32, 0.29), 0.42)
timber = material("Oiled wood", (0.24, 0.105, 0.045))
brass = material("Cast brass", (0.74, 0.40, 0.10), 0.64)
linen = material("Linen sail", (0.80, 0.70, 0.45))
ink = material("Blue enamel", (0.035, 0.095, 0.13), 0.12)

direction = Vector((2.6, -4.4, 3.5))
rotation = (-direction).to_track_quat("-Z", "Y")
right = rotation @ Vector((1, 0, 0))
route, post, exchange, card, ship = [right * offset for offset in (-8, -4, 0, 4, 8)]

for y in (-0.62, 0.62):
    piece(route, (0, y, 0), (1.65, 0.27, 0.53), limestone)
for y in (-0.74, -0.37, 0, 0.37, 0.74):
    piece(route, (0, y, 0.32), (1.78, 0.34, 0.16), timber)
for x in (-0.75, 0.75):
    piece(route, (x, 0, 0.47), (0.11, 1.82, 0.16), brass)

piece(post, (0, 0, -0.48), (1.78, 1.45, 0.19), timber)
piece(post, (0, 0, 0.05), (1.3, 1.0, 0.95), limestone)
piece(post, (0, 0, 0.77), (1.68, 1.32, 0.55), verdigris, "roof")
piece(post, (-0.18, -0.51, -0.07), (0.39, 0.1, 0.59), ink)
piece(post, (0.31, -0.53, 0.17), (0.27, 0.11, 0.26), brass)

piece(exchange, (0, 0, -0.63), (1.91, 1.68, 0.22), limestone)
piece(exchange, (0, 0, -0.05), (1.53, 1.24, 1.01), ink)
for x in (-0.63, 0, 0.63):
    piece(exchange, (x, -0.65, -0.05), (0.19, 0.22, 1.05), limestone)
piece(exchange, (0, 0, 0.67), (1.91, 1.62, 0.47), verdigris, "roof")
piece(exchange, (0, 0, 1.01), (0.53, 0.49, 0.38), brass)

piece(card, (-0.16, 0.12, 0), (1.2, 1.77, 0.10), brass, -0.2)
piece(card, (0.12, 0, 0.15), (1.2, 1.77, 0.14), linen, 0.18)
piece(card, (0.12, 0, 0.23), (0.98, 1.55, 0.035), ink, 0.18)
piece(card, (0.12, 0, 0.27), (0.54, 0.54, 0.042), brass, pi / 4)
piece(card, (0.12, 0, 0.31), (0.27, 0.27, 0.047), verdigris, pi / 4)

piece(ship, (0, 0, -0.38), (2.12, 0.89, 0.35), timber)
piece(ship, (0, 0, -0.14), (2.27, 0.91, 0.18), verdigris)
piece(ship, (0.09, 0, 0.44), (0.13, 0.13, 1.21), brass)
piece(ship, (-0.34, 0.01, 0.51), (0.92, 0.19, 0.8), linen, "roof")

scene.world = bpy.data.worlds.new("Harbor studio")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.23, 0.32, 0.39, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.47
for position, power, color in [
    ((-3, -5, 8), 1900, (1, 0.78, 0.51)),
    ((3, 2, 6), 2100, (0.59, 0.83, 1)),
    ((10, -4, 6), 1550, (1, 0.89, 0.72)),
]:
    bpy.ops.object.light_add(type="AREA", location=position)
    light = bpy.context.object
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()
    light.data.energy = power
    light.data.color = color
    light.data.shape = "DISK"
    light.data.size = 8

bpy.ops.object.camera_add(location=direction * 5)
camera = bpy.context.object
camera.rotation_euler = rotation.to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = 20
scene.camera = camera
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.render.resolution_x = 800
scene.render.resolution_y = 160
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 90
scene.render.filepath = str(Path(__file__).resolve().with_name("miniaturas.webp"))
bpy.ops.render.render(write_still=True)
