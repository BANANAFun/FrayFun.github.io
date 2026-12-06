import bpy, sys, math
sys.path.insert(0, "/home/claude/repo/zimniy_vozduh")
from kit import toon as T, chars as C
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
d = C.build("Ded", "ded", (-0.45, 0, 0)); p = C.build("Paren", "paren", (0.45, 0, 0))
C._set(d, C.POSES["explain"]); C._set(p, C.POSES["shrug"])
k1 = C.cat("Ryzhik", "ginger", (0, -0.5, 0), rot=math.radians(20))
k2 = C.cat("Murka", "grey", (-1.1, -0.4, 0), pose="loaf", rot=math.radians(-30))
k3 = C.cat("Sleepy", "calico", (1.1, -0.4, 0), pose="sleep")
for s, ex in ((d, "wise"), (p, "doubt")):
    E = C.EXPR[ex]; sk = s.mouth.data.shape_keys.key_blocks
    for k in ("Smile", "Frown", "O", "Open"): sk[k].value = E.get(k, 0)
    for l in s.lids: l.rotation_euler.x = math.radians(E["lid"])
fl = T.box("Floor", (8, 8, 0.1), (0, 0, -0.05), T.toon("FloorM", (0.75, 0.6, 0.45)))
wl = T.box("Wall", (8, 0.1, 4), (0, 1.5, 2), T.toon("WallM", (0.55, 0.75, 0.7)))
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.3, 0.35, 0.5, 1)
sun = bpy.data.lights.new("Sun", "SUN"); sun.energy = 3.0; sun.color = (1, 0.92, 0.8)
so = bpy.data.objects.new("Sun", sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
cam = bpy.data.cameras.new("Cam"); cam.lens = 40
co = bpy.data.objects.new("Cam", cam); sc.collection.objects.link(co); sc.camera = co
mode = sys.argv[-1]
if mode == "face":
    co.location = (-0.45 + 0.35, -1.2, 1.55); cam.lens = 85
    co.rotation_euler = (math.radians(90), 0, math.radians(15))
else:
    co.location = (0, -4.2, 1.1); co.rotation_euler = (math.radians(88), 0, 0)
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 540, 960
sc.eevee.taa_render_samples = 8
sc.view_settings.view_transform = "Standard"
sc.render.filepath = f"/home/claude/repo/zimniy_vozduh/checks/lineup_{mode}.png"
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath="/tmp/lineup.blend")
