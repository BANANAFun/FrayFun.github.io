# Постановка шортса №4 «Почему зимой воздух грязнее». Запуск:
#   blender -b --python film.py -- <папка zimniy_vozduh>      → scene.blend
import bpy, sys, os, json, math, random
from mathutils import Vector as V
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [os.path.dirname(os.path.abspath(__file__))]
P = os.path.abspath(argv[0]); sys.path.insert(0, P)
from kit import toon as T, chars as C, sets as S, fx as FX
D = math.radians

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
SH = json.load(open(os.path.join(P, "audio", "shots.json"), encoding="utf-8"))
FPS = 30; TOTAL = SH["total"]
sc.frame_start, sc.frame_end = 1, TOTAL
sc.render.fps = FPS
LN = {l["i"]: l for l in SH["lines"]}
def LF(i): return int(LN[i]["t0"] * FPS) + 1                 # кадр начала строки
def LE(i): return int(LN[i]["t1"] * FPS) + 1
def WF(i, w):                                                # кадр начала слова (по началу слова)
    for x in LN[i]["words"]:
        if x["w"].lower().startswith(w.lower()): return int(x["s"] * FPS) + 1
    raise KeyError(w)

# ---------------- ШОТЫ (кадры начала) ----------------
CUT = 4   # склейка за 4 кадра до начала реплики
cuts = [
 ("A_parenHook", 1),
 ("B_dedCU", LF(2) - CUT),
 ("C_window", WF(2, "чем") - 2),
 ("D_townUp", LF(3) - CUT),
 ("E_mug", WF(3, "как") - 3),
 ("F_lowSun", LF(4) - CUT),
 ("G_lid", WF(4, "Внизу") - 3),
 ("H_roofs", LF(5) - CUT),
 ("I_parenWin", LF(6) - CUT),
 ("J1_stack", LF(7) - CUT),
 ("J2_houses", WF(7, "печи") - 3),
 ("K_car", WF(7, "холодный") - 6),
 ("L_timelapse", LF(8) - CUT),
 ("M_parenDoubt", LF(9) - CUT),
 ("N_summer", LF(10) - CUT),
 ("O_wind", LF(11) - CUT),
 ("P_parenGym", LF(12) - CUT),
 ("Q1_dedPhone", LF(13) - CUT),
 ("Q2_phoneCU", WF(13, "неблагоприятные") - 3),
 ("R_catSleep", LF(14) - CUT),
]
SHOT = {}
for k, (n, f) in enumerate(cuts):
    e = cuts[k + 1][1] - 1 if k + 1 < len(cuts) else TOTAL
    SHOT[n] = (f, e)
def sp(n): return SHOT[n]
print("SHOTS", SHOT)
KITCHEN_SHOTS = ["A_parenHook", "B_dedCU", "C_window", "E_mug", "I_parenWin", "M_parenDoubt", "P_parenGym", "Q1_dedPhone", "Q2_phoneCU", "R_catSleep"]
TOWN_SHOTS = ["C_window", "D_townUp", "F_lowSun", "G_lid", "H_roofs", "I_parenWin", "J1_stack", "J2_houses", "K_car", "L_timelapse", "N_summer", "O_wind"]
WINTER_TOWN = [n for n in TOWN_SHOTS if n != "N_summer"]
def spans(names): return [SHOT[n] for n in names]

# ---------------- МИР, СВЕТ ----------------
world = bpy.data.worlds.new("World"); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]
DUSK = (0.16, 0.22, 0.42); SUMMER = (0.55, 0.75, 1.0); NIGHT = (0.03, 0.04, 0.1); DAY = (0.5, 0.62, 0.85)
def world_key(f, col, st=1.0):
    bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = st
    bg.inputs[0].keyframe_insert("default_value", frame=f); bg.inputs[1].keyframe_insert("default_value", frame=f)
sunL = bpy.data.lights.new("Sun", "SUN"); sunL.angle = D(3)
sun = bpy.data.objects.new("Sun", sunL); sc.collection.objects.link(sun)
sun.rotation_euler = (D(62), 0, D(200))
def sun_key(f, e, col, rot=None):
    sunL.energy = e; sunL.color = col
    sunL.keyframe_insert("energy", frame=f); sunL.keyframe_insert("color", frame=f)
    if rot:
        sun.rotation_euler = rot; sun.keyframe_insert("rotation_euler", frame=f)
world_key(1, DUSK); sun_key(1, 2.2, (0.75, 0.82, 1.0), (D(62), 0, D(200)))

# ---------------- ЛОКАЦИИ ----------------
K = S.kitchen()
TW = S.town()
fogC = S.coll("FX")
fog, fogm = FX.fog_box("Haze", (0, -28, 14), (110, 74, 28), (0.62, 0.58, 0.55), coll=fogC)

# сезоны: зима ↔ лето (шот N)
nf0, nf1 = sp("N_summer")
def season_vis():
    for ob in TW["summer"]:
        T.vis(ob, [(nf0, nf1)], TOTAL, children=False)
    for ob in TW["snow"]:
        objs = [ob] + list(ob.children_recursive)
        for o in objs:
            o.hide_render = False; o.keyframe_insert("hide_render", frame=1)
            o.hide_render = True; o.keyframe_insert("hide_render", frame=nf0)
            o.hide_render = False; o.keyframe_insert("hide_render", frame=nf1 + 1)
            for fc in T.fcurves(o):
                if fc.data_path == "hide_render":
                    for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
season_vis()

# ---------------- ГЕРОИ ----------------
ded = C.build("Ded", "ded", (-0.65, 11.55, S.KZ))
par = C.build("Paren", "paren", (0.55, 11.35, S.KZ))
def place(ch, keys):
    for (f, loc, rz) in keys:
        ch.root.location = loc; ch.root.rotation_euler = (0, 0, D(rz))
        ch.root.keyframe_insert("location", frame=f); ch.root.keyframe_insert("rotation_euler", frame=f)
    for fc in T.fcurves(ch.root):
        for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
KZ = S.KZ
DED_POS = (V((-0.65, 11.55, KZ)), 148)
PAR_POS = (V((0.55, 11.35, KZ)), 212)
place(ded, [(1, *DED_POS)])
place(par, [(1, *PAR_POS), (sp("I_parenWin")[0], V((0.33, 10.6, KZ)), 0), (sp("M_parenDoubt")[0], *PAR_POS),
            (sp("R_catSleep")[0], V((0.95, 11.0, KZ)), 200)])

# говорение: открытие рта по слогам
VOW = set("аеёиоуыэюяАЕЁИОУЫЭЮЯ")
def talk_curve(sp_code):
    a = [0.0] * (TOTAL + 2)
    for l in SH["lines"]:
        if l["sp"] != sp_code: continue
        for w in l["words"]:
            n = max(1, sum(ch in VOW for ch in w["w"]))
            s, e = w["s"] * FPS, w["e"] * FPS
            for f in range(int(s), int(e) + 2):
                t = (f - s) / max(1, e - s)
                if 0 <= t <= 1 and f < len(a):
                    a[f] = max(a[f], 0.25 + 0.6 * abs(math.sin(math.pi * n * t)))
    return a[1:]
TD, TP = talk_curve("D"), talk_curve("P")

A0 = sp("A_parenHook"); B0 = sp("B_dedCU")
# --- позы деда
C.pose_track(ded, [
    (1, "stand", 0), (LF(2) - 2, "lean", 6), (WF(2, "Сегодня"), "explain", 8), (WF(2, "Смотри"), "point", 6),
    (sp("I_parenWin")[0], "stand", 0), (LF(7), "explain2", 8), (LF(9), "hips", 8), (LF(10), "explain", 8),
    (LF(12), "stand", 8), (LF(13), "phone", 10), (WF(13, "меньше"), "phone", 1), (LF(14), "laugh", 10)], TOTAL, seed=1)
C.face_track(ded, [(1, "neutral", 1), (LF(2), "doubt", 6), (WF(2, "Сегодня"), "wise", 10), (WF(2, "Смотри"), "serious", 8),
                   (LF(6), "wise", 10), (LF(9), "smile", 10), (LF(12), "wise", 10), (LF(13), "serious", 8), (LF(14), "happy", 8)],
             TOTAL, talk=TD, seed=3)
# --- позы парня
C.walk_cycle(par, 1, LF(2) - 10, period=14)   # бег на месте
C.pose_track(par, [
    (LF(2) - 6, "stand", 8), (WF(2, "Смотри"), "stand", 1),
    (sp("I_parenWin")[0], "lean", 0), (WF(6, "дыма"), "surprise", 6),
    (sp("M_parenDoubt")[0], "hips", 0), (WF(9, "чисто"), "shrug", 6),
    (sp("P_parenGym")[0], "think", 0), (WF(12, "бегаем"), "explain", 8),
    (LF(13), "nod", 8), (sp("R_catSleep")[0], "laugh", 0)], TOTAL, seed=2)
C.face_track(par, [(1, "excited", 1), (LF(2), "surprise", 6), (WF(2, "Смотри"), "neutral", 8),
                   (sp("I_parenWin")[0], "worry", 1), (WF(6, "дыма"), "surprise", 5),
                   (sp("M_parenDoubt")[0], "doubt", 1), (sp("P_parenGym")[0], "serious", 1), (WF(12, "бегаем"), "smile", 8),
                   (LF(13), "neutral", 8), (sp("R_catSleep")[0], "happy", 1)], TOTAL, talk=TP, seed=4)
# взгляды (саккады): парень смотрит на деда, дед на парня
def gaze(ch, base_x, seed):
    rnd = random.Random(seed); keys = []
    f = 1
    while f < TOTAL:
        keys.append((f, base_x + rnd.uniform(-6, 6), rnd.uniform(-4, 4))); f += rnd.randint(25, 70)
    for (f, x, z) in keys:
        for ir in ch.irises:
            ir.rotation_euler = (D(z), 0, D(x)); ir.keyframe_insert("rotation_euler", frame=f)
    for ir in ch.irises:
        for fc in T.fcurves(ir):
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
gaze(ded, -8, 11); gaze(par, 8, 12)
# видимость героев: только в кухонных шотах
kit_sp = spans(KITCHEN_SHOTS)
for ch in (ded, par):
    T.vis(ch.root, kit_sp, TOTAL)

# ---------------- КОШКИ ----------------
ryz = C.cat("Ryzhik", "ginger", (-0.35, K["sill_top"].y, K["sill_top"].z), rot=D(180), scale=1.15)
C.cat_idle(ryz, 1, TOTAL, seed=1)
for (f, rz) in ((1, 180), (sp("C_window")[0], 0), (sp("D_townUp")[0], 160), (sp("I_parenWin")[0], 20), (sp("M_parenDoubt")[0], 190)):
    ryz.root.rotation_euler = (0, 0, D(rz)); ryz.root.keyframe_insert("rotation_euler", frame=f)
for fc in T.fcurves(ryz.root):
    for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
# кот поворачивает голову к говорящему
for (f, hz) in ((1, 0), (LF(2), -25), (LF(6), 30), (LF(9), 35), (LF(10), -20), (LF(12), 30), (LF(13), -25)):
    ryz.head.rotation_euler = (0, 0, D(hz)); ryz.head.keyframe_insert("rotation_euler", frame=f)
T.vis(ryz.root, spans(["A_parenHook", "B_dedCU", "C_window", "I_parenWin", "M_parenDoubt", "P_parenGym", "Q1_dedPhone"]), TOTAL)
sleepy = C.cat("RyzhikSleep", "ginger", (0.0, K["radiator_top"].y, K["radiator_top"].z + 0.01), rot=D(170), scale=0.85, pose="sleep")
C.cat_sleep_breath(sleepy, sp("R_catSleep")[0], TOTAL)
T.vis(sleepy.root, [sp("R_catSleep")], TOTAL)
# уличные кошки
H2 = TW["houses"][2]; w_, d_, h_, rh_ = H2["dims"]
bpy.context.view_layer.update()
ridge = H2.matrix_world @ V((-0.9, 0.0, h_ + rh_ + 0.12))
blackcat = C.cat("Ugolek", "black", tuple(ridge), rot=H2.rotation_euler.z + D(180), scale=2.0)
C.cat_idle(blackcat, sp("H_roofs")[0], sp("H_roofs")[1], seed=5)
# чихает/морщится, когда дым стелется
bc0 = WF(5, "стелется")
for lid in blackcat.lids:
    lid.rotation_euler = (D(-40), 0, 0); lid.keyframe_insert("rotation_euler", frame=bc0 - 3)
    lid.rotation_euler = (D(35), 0, 0); lid.keyframe_insert("rotation_euler", frame=bc0 + 4)
blackcat.head.keyframe_insert("rotation_euler", frame=bc0 + 2)
blackcat.head.rotation_euler = (D(25), 0, D(15)); blackcat.head.keyframe_insert("rotation_euler", frame=bc0 + 8)
blackcat.head.rotation_euler = (D(-10), 0, D(10)); blackcat.head.keyframe_insert("rotation_euler", frame=bc0 + 14)
T.vis(blackcat.root, [sp("H_roofs"), sp("O_wind")], TOTAL)
car1 = TW["cars"][1][0]
greycat = C.cat("Dymka", "grey", (car1.location.x, car1.location.y - 0.3, 1.62), rot=D(150), scale=2.1, pose="loaf")
C.cat_idle(greycat, sp("K_car")[0], sp("K_car")[1], seed=6)
kb = WF(7, "дымит")
greycat.head.keyframe_insert("rotation_euler", frame=kb)
greycat.head.rotation_euler = (D(10), 0, D(-60)); greycat.head.keyframe_insert("rotation_euler", frame=kb + 5)
for lid in greycat.lids:
    lid.keyframe_insert("rotation_euler", frame=kb + 2); lid.rotation_euler = (D(40), 0, 0); lid.keyframe_insert("rotation_euler", frame=kb + 6)
for ep in greycat.ears:
    ep.keyframe_insert("rotation_euler", frame=kb + 1); ep.rotation_euler.y += D(-60) if ep.location.x > 0 else D(60); ep.keyframe_insert("rotation_euler", frame=kb + 5)
T.vis(greycat.root, [sp("K_car"), sp("L_timelapse")], TOTAL)
calico = C.cat("Pyatnashka", "calico", (-3.0, -9.0, 1.27), rot=D(200), scale=2.0)
C.cat_idle(calico, 1, TOTAL, seed=7)
T.vis(calico.root, spans(["J2_houses", "L_timelapse", "O_wind", "D_townUp"]), TOTAL)
shadecat = C.cat("Ten", "white", (3.6, -3.05, 0.0), rot=D(140), scale=2.0, pose="sleep")
C.cat_sleep_breath(shadecat, nf0, nf1)
T.vis(shadecat.root, [sp("N_summer")], TOTAL)

# ---------------- ДЫМ ----------------
LIDC = V((0, -18, 0)); LIDZ = 13.0; LIDR = 26.0
g0 = WF(4, "крышка")
lid_down = g0 + 10
o0 = sp("O_wind")[0]; o_blow = WF(11, "срывает")
def lid_height(f):
    if f < g0: return 60.0
    if f < lid_down: return 60 - (60 - LIDZ) * T.ease((f - g0) / (lid_down - g0))
    return LIDZ
def mode(f):
    if sp("D_townUp")[0] <= f <= sp("F_lowSun")[1]: return {"kind": "up", "rise": 14, "drift": 0.8}
    if sp("G_lid")[0] <= f < g0: return {"kind": "up", "rise": 14, "drift": 0.8}
    if sp("N_summer")[0] <= f <= sp("N_summer")[1]: return {"kind": "up", "rise": 16, "drift": 1.2}
    if f >= o_blow and f <= sp("O_wind")[1]: return {"kind": "wind", "wind": V((0.9, -0.2, 0)), "rise": 6}
    if f < sp("D_townUp")[0]: return {"kind": "lid", "lid_z": LIDZ, "rise": 9}
    return {"kind": "lid", "lid_z": min(lid_height(f), 40), "rise": 9}
town_frames = spans(WINTER_TOWN + ["N_summer"])
for k, top in enumerate(TW["chimneys"]):
    FX.smoke_source("Smoke%d" % k, top, mode, town_frames, n=22, life=130, size=0.4, grow=2.3, coll=fogC, seed=k + 1, step=3)
FX.smoke_source("StackSmoke", TW["stack_top"], mode, town_frames, n=26, life=140, size=0.9, grow=2.8, coll=fogC, seed=77, step=3,
                mat=FX.smoke_mat("StackPuff", (0.8, 0.8, 0.82)))
# выхлоп машин
k0, k1 = sp("K_car")
car0, ex0 = TW["cars"][0]
FX.smoke_source("Exhaust", ex0, lambda f: {"kind": "wind", "wind": V((0.03, -0.05, 0)), "rise": 2.0}, [(WF(7, "дымит") - 1, k1)], n=14, life=45,
                size=0.09, grow=3.5, coll=fogC, seed=5, step=2, mat=FX.smoke_mat("ExhaustPuff", (0.5, 0.52, 0.6)))
for c_, ex in TW["cars"][2:3]:
    FX.smoke_source("Exhaust2", ex, lambda f: {"kind": "wind", "wind": V((0.05, 0.06, 0)), "rise": 2.0}, spans(["L_timelapse"]), n=10, life=50,
                    size=0.08, grow=3, coll=fogC, seed=6, step=2, mat=FX.smoke_mat("ExhaustPuff", (0.5, 0.52, 0.6)))
# машина «вздрагивает» при запуске
for f in range(kb - 3, kb + 15, 2):
    car0.location.z = 0.03 * ((f // 2) % 2); car0.keyframe_insert("location", frame=f)
# пар над чаем
FX.steam("Steam0", K["mugs"][1], spans(["E_mug", "A_parenHook", "B_dedCU"]), coll=fogC, n=18, scale=0.011, height=0.26, seed=2)
FX.steam("Steam1", K["mugs"][0], spans(["E_mug", "A_parenHook", "B_dedCU"]), coll=fogC, n=14, scale=0.01, height=0.24, seed=3)

# ---------------- ИНВЕРСИЯ: слои + крышка ----------------
f0F = sp("F_lowSun")[0]; f0G = sp("G_lid")[0]
cold = T.cyl("ColdLayer", LIDR - 0.6, 8.0, (LIDC.x, LIDC.y, 4.0), FX.layer_mat("ColdM", (0.35, 0.6, 1.0), 0.0, 1.2), seg=64, coll=fogC)
warm = T.cyl("WarmLayer", LIDR - 0.6, 5.0, (LIDC.x, LIDC.y, 10.5), FX.layer_mat("WarmM", (1.0, 0.55, 0.2), 0.0, 1.2), seg=64, coll=fogC)
for o in (cold, warm): o.visible_shadow = False
FX.alpha_keys(bpy.data.materials["ColdM"], [(1, 0.0), (WF(4, "снег"), 0.0), (WF(4, "снег") + 25, 0.22), (lid_down + 20, 0.16), (sp("H_roofs")[0], 0.07)])
FX.alpha_keys(bpy.data.materials["WarmM"], [(1, 0.0), (WF(4, "сверху"), 0.0), (WF(4, "сверху") + 15, 0.22), (lid_down + 20, 0.14), (sp("H_roofs")[0], 0.06)])
T.vis(cold, spans(["F_lowSun", "G_lid"]), TOTAL); T.vis(warm, spans(["G_lid"]), TOTAL)
lidR, lidm = FX.lid("PotLid", LIDR, coll=fogC)
lidR.location = (LIDC.x, LIDC.y, 60)
for f in range(g0, lid_down + 1, 2):
    lidR.location.z = lid_height(f); lidR.keyframe_insert("location", frame=f)
lidR.location.z = LIDZ + 0.8; lidR.keyframe_insert("location", frame=lid_down + 3)
lidR.location.z = LIDZ; lidR.keyframe_insert("location", frame=lid_down + 7)
# срыв ветром
lidR.keyframe_insert("location", frame=o_blow); lidR.keyframe_insert("rotation_euler", frame=o_blow)
lidR.location = (LIDC.x + 6, LIDC.y + 2, LIDZ + 4); lidR.rotation_euler = (D(-8), D(18), 0); lidR.keyframe_insert("location", frame=o_blow + 10); lidR.keyframe_insert("rotation_euler", frame=o_blow + 10)
lidR.location = (LIDC.x + 90, LIDC.y - 10, LIDZ + 45); lidR.rotation_euler = (D(-30), D(70), D(40)); lidR.keyframe_insert("location", frame=o_blow + 45); lidR.keyframe_insert("rotation_euler", frame=o_blow + 45)
FX.alpha_keys(lidm, [(1, 0.0), (g0, 0.55), (sp("H_roofs")[0], 0.45)])
T.vis(lidR, [(g0, sp("H_roofs")[1]), (sp("I_parenWin")[0], sp("L_timelapse")[1]), (o0, sp("O_wind")[1])], TOTAL)
# стрелки тёплого воздуха (шот D)
d0, d1 = sp("D_townUp")
rnd = random.Random(3)
for k in range(9):
    a = FX.arrow("WarmArrow%d" % k, (1.0, 0.55, 0.15), coll=fogC, scale=2.2)
    x, y = rnd.uniform(-14, 14), rnd.uniform(-20, -4)
    off = rnd.randint(0, 40)
    for f in range(d0, d1 + 1, 2):
        t = ((f - d0 + off) % 45) / 45.0
        a.location = (x, y, -1 + t * 16); s = min(1, t * 5) * min(1, (1 - t) * 4) + 0.001
        a.scale = (s, s, s); a.keyframe_insert("location", frame=f); a.keyframe_insert("scale", frame=f)
    T.vis(a, [(d0, d1)], TOTAL)
# синие стрелки вниз у земли (шот F, «снег остужает землю»)
f_sn = WF(4, "снег")
for k in range(7):
    a = FX.arrow("ColdArrow%d" % k, (0.3, 0.6, 1.0), coll=fogC, scale=1.8)
    a.rotation_euler = (D(180), 0, 0)
    x, y = rnd.uniform(-14, 14), rnd.uniform(-22, -4); off = rnd.randint(0, 30)
    for f in range(f_sn, sp("F_lowSun")[1] + 1, 2):
        t = ((f - f_sn + off) % 40) / 40.0
        a.location = (x, y, 9 - t * 8); s = min(1, t * 5) * min(1, (1 - t) * 4) + 0.001
        a.scale = (s, s, s); a.keyframe_insert("location", frame=f); a.keyframe_insert("scale", frame=f)
    T.vis(a, [(f_sn, sp("F_lowSun")[1])], TOTAL)
# солнце-диск
sund = T.sphere("SunDisc", 6, (0, -150, 9), (1, 0.2, 1), T.glow("SunPale", (1.0, 0.85, 0.6), 3.0), coll=fogC)
T.vis(sund, [sp("F_lowSun")], TOTAL)
sunS = T.sphere("SunSummer", 8, (-30, -140, 55), (1, 0.2, 1), T.glow("SunHot", (1.0, 0.9, 0.5), 8.0), coll=fogC)
T.vis(sunS, [sp("N_summer")], TOTAL)
# снегопад с ветром (шот O)
em, flake = FX.snowfall("Snowfall", (-10, -10, 22), (70, 50), o0, sp("O_wind")[1], count=5000, wind=(3.0, -0.5, 0), coll=fogC)
T.vis(em, [sp("O_wind")], TOTAL, children=False)
# лёгкий снег в кухонном окне и во дворе всю зиму
em2, fl2 = FX.snowfall("SnowLight", (0, -8, 18), (60, 40), 1, TOTAL, count=6000, wind=(0.2, 0, 0), coll=fogC, seed=3)
T.vis(em2, spans([n for n in WINTER_TOWN if n != "O_wind"]), TOTAL, children=False)

# ---------------- ДЫМКА (плотность по шотам) ----------------
GREY = (0.5, 0.48, 0.47); BROWN = (0.55, 0.47, 0.4); BLUE = (0.55, 0.7, 0.98)
def fk(n, d0_, d1_=None, col=GREY):
    f0, f1 = sp(n); FX.fog_keys(fogm, [(f0, d0_, col), (f1, d1_ if d1_ is not None else d0_, col)])
fk("A_parenHook", 0.03); fk("B_dedCU", 0.03); fk("C_window", 0.035, 0.04)
fk("D_townUp", 0.006); fk("E_mug", 0.006); fk("F_lowSun", 0.008, 0.012); fk("G_lid", 0.012, 0.022)
fk("H_roofs", 0.025, 0.035, BROWN); fk("I_parenWin", 0.035, 0.035, BROWN); fk("J1_stack", 0.03, 0.035, BROWN); fk("J2_houses", 0.035, 0.04, BROWN)
fk("K_car", 0.04, 0.045, BROWN)
l0, l1 = sp("L_timelapse")
FX.fog_keys(fogm, [(l0, 0.02, BROWN), (l0 + (l1 - l0) // 3, 0.04, BROWN), (l0 + 2 * (l1 - l0) // 3, 0.05, BROWN), (l1, 0.065, BROWN)])
fk("M_parenDoubt", 0.04, 0.04, BROWN); fk("N_summer", 0.012, 0.016, BLUE)
FX.fog_keys(fogm, [(o0, 0.05, BROWN), (o_blow, 0.05, BROWN), (o_blow + 30, 0.004, GREY), (sp("O_wind")[1], 0.002, GREY)])
fk("P_parenGym", 0.003); fk("Q1_dedPhone", 0.003); fk("Q2_phoneCU", 0.003); fk("R_catSleep", 0.003)
for fc in T.fcurves(fogm.node_tree):
    for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

# ---------------- СВЕТ ПО ШОТАМ ----------------
for n in ("D_townUp", "E_mug", "F_lowSun", "G_lid"):
    f0, _ = sp(n); world_key(f0, (0.3, 0.38, 0.6)); sun_key(f0, 2.6, (1.0, 0.85, 0.7), (D(80), 0, D(185)))
for n in ("H_roofs", "I_parenWin", "J1_stack", "J2_houses", "K_car"):
    f0, _ = sp(n); world_key(f0, DUSK); sun_key(f0, 2.2, (0.75, 0.82, 1.0), (D(62), 0, D(200)))
# таймлапс: ночь-день-ночь-день-ночь
cyc = [(0.0, NIGHT, 0.5), (0.2, DAY, 3.0), (0.4, NIGHT, 0.5), (0.6, DAY, 3.0), (0.8, NIGHT, 0.5), (1.0, DUSK, 2.2)]
for t, col, e in cyc:
    f = int(l0 + t * (l1 - l0)); world_key(f, col); sun_key(f, e, (0.9, 0.9, 1.0), (D(55 + 30 * math.sin(t * 9)), 0, D(160 + 60 * t)))
for lo in TW["lights"]:
    for t, col, e in cyc:
        f = int(l0 + t * (l1 - l0)); lo.data.energy = 900 if e < 1 else 50; lo.data.keyframe_insert("energy", frame=f)
world_key(sp("M_parenDoubt")[0], DUSK); sun_key(sp("M_parenDoubt")[0], 2.2, (0.75, 0.82, 1.0), (D(62), 0, D(200)))
world_key(nf0, SUMMER, 1.3); sun_key(nf0, 4.5, (1.0, 0.93, 0.8), (D(40), 0, D(210)))
for lo in TW["lights"]:
    lo.data.energy = 900; lo.data.keyframe_insert("energy", frame=nf0 - 1)
    lo.data.energy = 0; lo.data.keyframe_insert("energy", frame=nf0)
    lo.data.energy = 900; lo.data.keyframe_insert("energy", frame=nf1 + 1)
world_key(o0, DUSK); sun_key(o0, 2.2, (0.75, 0.82, 1.0), (D(62), 0, D(200)))
world_key(o_blow + 30, (0.25, 0.35, 0.6)); sun_key(o_blow + 30, 3.0, (0.85, 0.9, 1.0))
world_key(sp("P_parenGym")[0], DUSK); sun_key(sp("P_parenGym")[0], 2.2, (0.75, 0.82, 1.0), (D(62), 0, D(200)))
for idb in (world.node_tree, sunL, sun):
    for fc in T.fcurves(idb):
        for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
# в таймлапсе — плавно
for fc in T.fcurves(world.node_tree) + T.fcurves(sunL):
    for kp in fc.keyframe_points:
        if l0 <= kp.co.x <= l1: kp.interpolation = "BEZIER"

# ---------------- ТЕЛЕФОН (Q2) + Zzz ----------------
font = bpy.data.fonts.load(os.path.join(P, "assets", "Montserrat-900.ttf"))
def text(name, s, loc, size, mat, rot=(D(90), 0, 0), parent=None, align="CENTER"):
    cu = bpy.data.curves.new(name, "FONT"); cu.body = s; cu.font = font; cu.size = size; cu.align_x = align; cu.align_y = "CENTER"
    cu.extrude = 0.0
    ob = bpy.data.objects.new(name, cu); sc.collection.objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot; cu.materials.append(mat)
    if parent: ob.parent = parent
    return ob
ph = T.empty("PhoneRoot", (-0.85, 12.45, KZ + 1.45), rot=(D(-12), 0, D(180)))
T.outline(T.box("Phone", (0.075, 0.012, 0.15), (0, 0, 0), T.toon("PhoneBody", (0.12, 0.12, 0.16), spec=0.6), bevel=0.01, parent=ph), 0.003)
T.box("Screen", (0.066, 0.003, 0.138), (0, -0.0065, 0), T.glow("ScreenBG", (0.95, 0.96, 1.0), 1.4), parent=ph)
T.box("Banner", (0.064, 0.002, 0.04), (0, -0.0085, 0.035), T.glow("ScreenWarn", (1.0, 0.45, 0.15), 1.6), parent=ph)
text("TxtNMU", "НМУ", (0, -0.0105, 0.035), 0.022, T.glow("TxtWhite", (1, 1, 1), 1.5), parent=ph, rot=(D(90), 0, 0))
text("TxtL1", "Неблагоприятные", (0, -0.0095, 0.0), 0.0085, T.glow("TxtDark", (0.1, 0.1, 0.15), 1.0), parent=ph)
text("TxtL2", "метеоусловия", (0, -0.0095, -0.011), 0.0085, T.glow("TxtDark", (0.1, 0.1, 0.15), 1.0), parent=ph)
text("TxtL3", "меньше нагрузок", (0, -0.0095, -0.033), 0.0075, T.glow("TxtBlue", (0.15, 0.35, 0.8), 1.0), parent=ph)
text("TxtL4", "на улице", (0, -0.0095, -0.043), 0.0075, T.glow("TxtBlue", (0.15, 0.35, 0.8), 1.0), parent=ph)
for s_ in (-1, 1):
    T.outline(T.capsule("Thumb%d" % s_, 0.012, 0.05, T.toon("Skin_Ded", C.SKIN), parent=ph, loc=(s_ * 0.045, 0.004, -0.02), rot=(0, D(-30 * s_), 0)), 0.003)
T.outline(T.box("HoldHand", (0.09, 0.03, 0.08), (0, 0.025, -0.05), T.toon("Skin_Ded", C.SKIN), bevel=0.02, parent=ph), 0.003)
T.vis(ph, [sp("Q2_phoneCU")], TOTAL)
hp_ = T.box("DedPhone", (0.075, 0.15, 0.012), (0, -0.06, -0.11), T.toon("PhoneBody", (0.12, 0.12, 0.16)), bevel=0.008, parent=ded.wr["R"])
T.outline(hp_, 0.003)
T.box("DedPhoneScr", (0.066, 0.138, 0.003), (0, -0.06, -0.104), T.glow("ScreenBG", (0.95, 0.96, 1.0), 1.4), parent=ded.wr["R"])
T.vis(hp_, [sp("Q1_dedPhone")], TOTAL); T.vis(bpy.data.objects["DedPhoneScr"], [sp("Q1_dedPhone")], TOTAL)
# Zzz над спящим котом
r0, r1 = sp("R_catSleep")
zm = T.glow("Zcol", (0.7, 0.85, 1.0), 2.0)
for k in range(3):
    z = text("Z%d" % k, "z", (0, 0, 0), 0.07 + 0.02 * k, zm, rot=(D(90), 0, D(200)))
    for f in range(r0, r1 + 1, 3):
        t = ((f - r0 + k * 20) % 60) / 60.0
        z.location = (0.1 + 0.1 * t + 0.03 * math.sin(t * 6), K["radiator_top"].y + 0.02, K["radiator_top"].z + 0.2 + 0.35 * t)
        s_ = min(1, t * 4) * min(1, (1 - t) * 4) + 0.001
        z.scale = (s_, s_, s_); z.keyframe_insert("location", frame=f); z.keyframe_insert("scale", frame=f)
    T.vis(z, [(r0, r1)], TOTAL)

# ---------------- КАМЕРЫ ----------------
def cam(name, keys, lens, focus=None, fstop=2.8, shake=0.4):
    """keys = [(frame, loc, target)] — камера с целью Track To."""
    cd = bpy.data.cameras.new(name); cd.lens = lens if not isinstance(lens, list) else lens[0][1]
    cd.sensor_width = 36; cd.clip_start = 0.02; cd.clip_end = 400
    co = bpy.data.objects.new(name, cd); sc.collection.objects.link(co)
    tg = T.empty(name + "_tgt")
    con = co.constraints.new("TRACK_TO"); con.target = tg; con.track_axis = "TRACK_NEGATIVE_Z"; con.up_axis = "UP_Y"
    for (f, loc, tgt) in keys:
        co.location = loc; co.keyframe_insert("location", frame=f)
        tg.location = tgt; tg.keyframe_insert("location", frame=f)
    if isinstance(lens, list):
        for (f, l) in lens:
            cd.lens = l; cd.keyframe_insert("lens", frame=f)
    if fstop:
        cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
        cd.dof.focus_object = focus if focus else tg
    if shake > 0:
        for fc in T.fcurves(co):
            if fc.data_path == "location":
                n = fc.modifiers.new("NOISE"); n.scale = 35; n.strength = 0.012 * shake * (1 + (lens if isinstance(lens, (int, float)) else 30) / 50)
                n.phase = random.uniform(0, 100)
    return co
def HEAD(ch, f=1):
    bpy.context.view_layer.update()
    return V(ch.root.location) + V((0, 0, ch.head_world_z))
dh = V((-0.65, 11.55, KZ + 1.58)); phd = V((0.55, 11.35, KZ + 1.66))
CAMS = {}
a0, a1 = sp("A_parenHook")
CAMS["A_parenHook"] = cam("CamA", [(a0, (0.05, 13.1, KZ + 1.3), phd + V((-0.1, 0, -0.3))), (a1, (0.15, 12.45, KZ + 1.5), phd + V((-0.05, 0, -0.08)))], 30, fstop=4.0, shake=0.6)
b0, b1 = sp("B_dedCU")
CAMS["B_dedCU"] = cam("CamB", [(b0, (0.05, 12.55, KZ + 1.62), dh), (b1, (-0.3, 12.35, KZ + 1.6), dh + V((0, 0, 0.02)))], 50, fstop=2.8, shake=0.3)
c0, c1 = sp("C_window")
CAMS["C_window"] = cam("CamC", [(c0, (0.35, 11.0, KZ + 1.45), V((0.0, -12, 4.5))), (c1, (0.18, 10.42, KZ + 1.42), V((0.5, -12, 4.0)))], 26, fstop=0, shake=0.3)
d0, d1 = sp("D_townUp")
CAMS["D_townUp"] = cam("CamD", [(d0, (-8, 7, 6), V((1, -16, 5))), (d1, (-9, 8, 12), V((1, -16, 9)))], 22, fstop=0, shake=0.3)
e0, e1 = sp("E_mug")
mug = K["mugs"][1]
CAMS["E_mug"] = cam("CamE", [(e0, mug + V((-0.3, -0.28, 0.26)), mug + V((0, 0, 0.06))), (e1, mug + V((-0.24, -0.22, 0.22)), mug + V((0, 0, 0.12)))], 60, fstop=2.0, shake=0.2)
f0, f1 = sp("F_lowSun")
CAMS["F_lowSun"] = cam("CamF", [(f0, (-6, 8.5, 15), V((0, -40, 4))), (f1, (4, 8.5, 14), V((0, -40, 3)))], 22, fstop=0, shake=0.2)
g0_, g1_ = sp("G_lid")
CAMS["G_lid"] = cam("CamG", [(g0_, (-34, 9, 7), V((0, -18, 9))), (g1_, (-36, 11, 9), V((0, -18, 11)))], 22, fstop=0, shake=0.4)
h0, h1 = sp("H_roofs")
CAMS["H_roofs"] = cam("CamH", [(h0, (-12, -6, 6.5), V((-6, -13, 6.5))), (h1, (-4.5, -6.5, 7.0), V((-2.5, -14, 7.2)))], 30, fstop=0, shake=0.5)
i0, i1 = sp("I_parenWin")
CAMS["I_parenWin"] = cam("CamI", [(i0, (0.36, 9.35, KZ + 1.45), V((0.3, 10.6, KZ + 1.5))), (i1, (0.36, 9.6, KZ + 1.52), V((0.3, 10.6, KZ + 1.58)))], 30, fstop=2.8, shake=0.4)
j0, j1 = sp("J1_stack")
CAMS["J1_stack"] = cam("CamJ1", [(j0, (25.5, -25.5, 1.8), V((17, -31, 4))), (j1, (25.0, -25.2, 2.0), V((18, -30, 12.5)))], 22, fstop=0, shake=0.4)
j20, j21 = sp("J2_houses")
CAMS["J2_houses"] = cam("CamJ2", [(j20, (-10, -3.5, 3.4), V((-7, -12, 2.8))), (j21, (-4, -3.8, 3.7), V((-1, -12.5, 3.4)))], 26, fstop=0, shake=0.4)
k0, k1 = sp("K_car")
CAMS["K_car"] = cam("CamK", [(k0, (0.6, 1.2, 1.2), V((-2.6, 4.9, 0.85))), (k1, (0.2, 1.8, 1.15), V((-2.7, 4.8, 0.8)))], [(k0, 26), (kb - 2, 28), (kb + 6, 50), (k1, 52)], fstop=0, shake=0.6)
CAMS["L_timelapse"] = cam("CamL", [(l0, (-15, 7.5, 3), V((0, -14, 5))), (l1, (-12.5, 5.5, 3.3), V((0, -14, 5.5)))], 22, fstop=0, shake=0.1)
m0, m1 = sp("M_parenDoubt")
CAMS["M_parenDoubt"] = cam("CamM", [(m0, (1.05, 12.6, KZ + 1.45), phd + V((0, 0, -0.1))), (m1, (0.9, 12.4, KZ + 1.5), phd + V((0, 0, -0.05)))], 34, fstop=3.2, shake=0.4)
n0, n1 = sp("N_summer")
nup = WF(10, "Но")
CAMS["N_summer"] = cam("CamN", [(n0, (-6, 2.5, 2.4), V((2, -12, 3))), (nup, (-2.5, 2.5, 2.6), V((2, -12, 4))), (n1, (-1.5, 2.5, 3.0), V((4, -16, 14)))], 24, fstop=0, shake=0.3)
CAMS["O_wind"] = cam("CamO", [(o0, (-30, 9, 8), V((0, -18, 10))), (sp("O_wind")[1], (-31, 9.5, 9), V((5, -18, 14)))], 22, fstop=0, shake=0.8)
p0, p1 = sp("P_parenGym")
CAMS["P_parenGym"] = cam("CamP", [(p0, (0.2, 12.8, KZ + 1.55), phd), (p1, (0.4, 12.5, KZ + 1.6), phd)], 40, fstop=3.0, shake=0.3)
q0, q1 = sp("Q1_dedPhone")
CAMS["Q1_dedPhone"] = cam("CamQ1", [(q0, (-0.05, 12.8, KZ + 1.45), dh + V((0, 0, -0.15))), (q1, (-0.25, 12.6, KZ + 1.5), dh + V((0, 0, -0.1)))], 38, fstop=3.0, shake=0.3)
q20, q21 = sp("Q2_phoneCU")
phl = V(ph.location)
CAMS["Q2_phoneCU"] = cam("CamQ2", [(q20, phl + V((0.03, 0.42, 0.06)), phl), (q21, phl + V((0.0, 0.3, 0.04)), phl)], 50, fstop=2.0, shake=0.3)
rt = K["radiator_top"]
CAMS["R_catSleep"] = cam("CamR", [(r0, (-0.75, 10.95, KZ + 0.8), rt + V((0.1, 0, 0.1))), (r1, (-0.42, 10.68, KZ + 0.74), rt + V((0.05, 0, 0.09)))], 42, fstop=2.2, shake=0.2)
# убрать берёзы, которые стоят вплотную к уличным камерам
ext_cam_pos = []
for n in TOWN_SHOTS:
    co = CAMS[n]
    for fc in T.fcurves(co):
        pass
    f0_, f1_ = SHOT[n]
    for f in (f0_, (f0_ + f1_) // 2, f1_):
        sc.frame_set(f); ext_cam_pos.append(V(co.matrix_world.translation))
sc.frame_set(1)
for ob in list(bpy.data.objects):
    if ob.name.startswith("T_birch") and ob.type == "MESH":
        base = ob.name.split("_")[1] if "_" in ob.name else ob.name
        p = V(ob.matrix_world.translation)
        if any((V((p.x, p.y)) - V((c.x, c.y))).length < 3.5 for c in ext_cam_pos):
            for o2 in [o for o in bpy.data.objects if o.name.startswith("T_" + base)]:
                o2.hide_render = True; o2.hide_viewport = True
                if o2.animation_data: o2.animation_data_clear()
# маркеры переключения камер
for n, (f, e) in SHOT.items():
    m = sc.timeline_markers.new(n, frame=f); m.camera = CAMS[n]
sc.camera = CAMS["A_parenHook"]

# ---------------- РЕНДЕР ----------------
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 100
ee = sc.eevee
ee.taa_render_samples = 24
ee.volumetric_tile_size = "8"; ee.volumetric_samples = 48; ee.volumetric_end = 160; ee.use_volumetric_shadows = False
try: ee.use_raytracing = False
except Exception: pass
try: ee.use_shadows = True
except Exception: pass
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.35
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.view_settings.exposure = 0.0
sc.render.film_transparent = False
# компоновщик: свечение (bloom) + лёгкая виньетка
try:
    tree = bpy.data.node_groups.new("Comp", "CompositorNodeTree")
    sc.compositing_node_group = tree
    rl = tree.nodes.new("CompositorNodeRLayers")
    gl = tree.nodes.new("CompositorNodeGlare")
    try:
        gl.inputs["Type"].default_value = "Bloom"
    except Exception:
        gl.glare_type = "BLOOM"
    for nm, v in (("Threshold", 1.0), ("Strength", 0.45), ("Size", 0.6)):
        try: gl.inputs[nm].default_value = v
        except Exception: pass
    out = tree.nodes.new("NodeGroupOutput") if hasattr(tree, "interface") else tree.nodes.new("CompositorNodeComposite")
    if hasattr(tree, "interface"):
        tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    tree.links.new(rl.outputs["Image"], gl.inputs[0])
    hs = tree.nodes.new("CompositorNodeHueSat")
    try: hs.inputs["Saturation"].default_value = 1.18
    except Exception: pass
    bc = tree.nodes.new("CompositorNodeBrightContrast")
    try:
        bc.inputs["Contrast"].default_value = 14; bc.inputs["Bright"].default_value = -3
    except Exception: pass
    tree.links.new(gl.outputs[0], hs.inputs["Image"]); tree.links.new(hs.outputs[0], bc.inputs["Image"])
    tree.links.new(bc.outputs[0], out.inputs[0])
    print("COMPOSITOR_OK")
except Exception as ex:
    print("COMPOSITOR_FAIL", ex)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(P, "scene.blend"), relative_remap=False)
print("SCENE_OK", TOTAL, "frames")
