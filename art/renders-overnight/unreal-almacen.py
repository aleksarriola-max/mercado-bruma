"""Capture a lighting reference for cargo crates and the construction ledger."""
from pathlib import Path
import os
import unreal as ue

editor = ue.get_editor_subsystem(ue.UnrealEditorSubsystem)
actors = ue.get_editor_subsystem(ue.EditorActorSubsystem)
world = editor.get_editor_world()
cube = ue.load_asset("/Engine/BasicShapes/Cube.Cube")
material = ue.load_asset("/Engine/BasicShapes/BasicShapeMaterial")

def box(name, location, scale, color, yaw=0):
    actor = actors.spawn_actor_from_class(ue.StaticMeshActor, ue.Vector(location[0], location[1], location[2] + 25), ue.Rotator(yaw=yaw))
    actor.set_actor_label(name)
    actor.set_actor_scale3d(ue.Vector(*scale))
    component = actor.static_mesh_component
    component.set_static_mesh(cube)
    instance = component.create_dynamic_material_instance(0, material)
    instance.set_vector_parameter_value("Color", ue.LinearColor(*color))
    return actor

box("Ledger", (0, 0, -15), (28, 24, .18), (.025, .075, .082, 1))
for x in (-290, 290):
    box("Brass rule", (x, 0, -5), (.025, 6.5, .025), (.58, .27, .05, 1))
for x, y, scale in [(-95, 30, .86), (32, -12, 1.18), (126, 80, .65)]:
    box("Crate", (x, y, 50*scale), (scale, scale, scale), (.29, .12, .048, 1))
    for offset in (-.32, .32):
        box("Binding", (x+100*scale*offset, y, 101*scale),
            (.08*scale, scale, .025), (.58, .30, .095, 1))
        box("Binding", (x+100*scale*offset, y-50*scale, 50*scale),
            (.08*scale, .025, scale), (.58, .30, .095, 1))

for position, intensity, color in [
    ((-260, -240, 395), 1600, (255, 210, 145)),
    ((290, 155, 310), 1200, (127, 212, 235)),
]:
    light = actors.spawn_actor_from_class(ue.PointLight, ue.Vector(*position))
    light.point_light_component.set_intensity(intensity)
    light.point_light_component.set_light_color(ue.LinearColor(*(n/255 for n in color), 1))
    light.point_light_component.set_attenuation_radius(1150)

position = ue.Vector(380, -575, 405)
rotation = ue.MathLibrary.find_look_at_rotation(position, ue.Vector(0, 0, 45))
camera = actors.spawn_actor_from_class(ue.SceneCapture2D, position, rotation)
capture = camera.capture_component2d
target = ue.RenderingLibrary.create_render_target2d(world, 900, 500, ue.TextureRenderTargetFormat.RTF_RGBA8)
capture.set_editor_property("texture_target", target)
capture.set_editor_property("capture_source", ue.SceneCaptureSource.SCS_FINAL_COLOR_LDR)
capture.set_editor_property("fov_angle", 49)
sun = actors.spawn_actor_from_class(ue.DirectionalLight, ue.Vector(), ue.Rotator(pitch=-58, yaw=35))
sun.light_component.set_intensity(2.4)
output = Path(os.environ.get("MERCADO_UNREAL_RENDER_DIR", str(Path(__file__).resolve().parent)))
ticks = 0
def capture_when_ready(_delta):
    global ticks
    ticks += 1
    if ticks == 90:
        capture.capture_scene()
    if ticks == 105:
        try:
            ue.RenderingLibrary.export_render_target(world, target, str(output), "unreal-almacen.png")
        finally:
            ue.unregister_slate_post_tick_callback(handle)
            ue.SystemLibrary.quit_editor()

handle = ue.register_slate_post_tick_callback(capture_when_ready)
ue.EditorPythonScripting.set_keep_python_script_alive(True)
