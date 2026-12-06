# Тестовые кадры: blender -b scene.blend --python test_frames.py -- <папка> <scale%> <samples> f1 f2 ...
import bpy, sys, os, time
a = sys.argv[sys.argv.index("--") + 1:]
P = os.path.abspath(a[0]); pct = int(a[1]); smp = int(a[2]); frames = [int(x) for x in a[3:]]
sc = bpy.context.scene
sc.render.resolution_percentage = pct
sc.eevee.taa_render_samples = smp
out = os.path.join(P, "checks", "test"); os.makedirs(out, exist_ok=True)
sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 90
for f in frames:
    t = time.time(); sc.frame_set(f)
    sc.render.filepath = os.path.join(out, f"t_{f:04d}.jpg")
    bpy.ops.render.render(write_still=True)
    print("TIME", f, round(time.time() - t, 1), flush=True)
