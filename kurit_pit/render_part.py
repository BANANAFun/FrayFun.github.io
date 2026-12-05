# Рендер диапазона кадров с удалением объектов, невидимых в этом диапазоне.
#   python run.py scene.blend render_part.py -- <PROJECT> <f0> <f1> [res_x res_y samples outdir]
import bpy, sys, time
from pathlib import Path
a = sys.argv[sys.argv.index("--") + 1:]
P = Path(a[0]); f0, f1 = int(a[1]), int(a[2])
rx, ry, smp = (int(a[3]), int(a[4]), int(a[5])) if len(a) > 5 else (720, 1280, 4)
out = P / "renders" / (a[6] if len(a) > 6 else "final")
out.mkdir(parents=True, exist_ok=True)
sc = bpy.context.scene

def fcs(ob):
    ad = ob.animation_data
    if not ad or not ad.action: return []
    act = ad.action
    r = []
    for layer in getattr(act, "layers", []):
        for st in layer.strips:
            for bag in st.channelbags:
                r.extend(bag.fcurves)
    return r

kill = []
for ob in bpy.data.objects:
    fc = next((c for c in fcs(ob) if c.data_path == "hide_render"), None)
    if fc is None:
        continue
    vis = any(fc.evaluate(f) < 0.5 for f in range(f0 - 1, f1 + 2))
    if not vis:
        kill.append(ob)
# камеры не удаляем
kill = [o for o in kill if o.type != "CAMERA"]
for o in kill:
    bpy.data.objects.remove(o, do_unlink=True)
print("PRUNED", len(kill), "left", len(bpy.data.objects))
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee
ee.taa_render_samples = smp
try: ee.use_raytracing = False
except Exception: pass
ee.use_shadows = True if hasattr(ee, "use_shadows") else None
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = rx, ry, 100
sc.render.use_motion_blur = False
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 93
for f in range(f0, f1 + 1):
    p = out / f"f_{f:04d}.jpg"
    if p.exists(): continue
    t = time.time()
    sc.frame_set(f)
    sc.render.filepath = str(p)
    bpy.ops.render.render(write_still=True)
    print("FRAME", f, round(time.time() - t, 1), flush=True)
print("PART_DONE", f0, f1)
