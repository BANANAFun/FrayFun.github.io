# Финальный рендер на видеокарте (EEVEE). Запуск:
#   blender -b scene.blend --python render_final.py -- <полный путь к zimniy_vozduh> [f0 f1]
# Готовые кадры не пересчитываются (можно перезапускать / удалить кадры шота и перерендерить).
import bpy, sys, os, time
a = sys.argv[sys.argv.index("--") + 1:]
P = os.path.abspath(a[0]); sc = bpy.context.scene
f0 = int(a[1]) if len(a) > 1 else sc.frame_start; f1 = int(a[2]) if len(a) > 2 else sc.frame_end
out = os.path.join(P, "renders", "final"); os.makedirs(out, exist_ok=True)
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 94
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
except Exception:
    pass
t_all = time.time(); n = 0
for f in range(f0, f1 + 1):
    p = os.path.join(out, f"f_{f:04d}.jpg")
    if os.path.exists(p) and os.path.getsize(p) > 0: continue
    t = time.time(); sc.frame_set(f); sc.render.filepath = p
    bpy.ops.render.render(write_still=True); n += 1
    print(f"FRAME {f} {time.time() - t:.1f}s", flush=True)
print(f"DONE {f0}-{f1} rendered {n} in {time.time() - t_all:.0f}s")
