# Локации: кухня деда (внутри панельного дома), двор с частным сектором и котельной; сезоны зима/лето.
import bpy, bmesh, math, random
from mathutils import Vector as V
from . import toon as T
D = math.radians
KZ = 3.2          # пол кухни (2-й этаж)
KY0, KY1 = 10.0, 13.4   # стена с окном (y=10) … задняя стена
WIN = dict(x0=-0.7, x1=0.7, z0=KZ + 0.95, z1=KZ + 2.2)

def coll(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c

# ---------------- КУХНЯ ----------------
def kitchen():
    C = coll("Kitchen")
    O = {}
    wallU = T.toon("WallUp", (0.98, 0.9, 0.72), tex="stripes", tex_scale=3.0, tex_col=(0.95, 0.84, 0.64), spec=0)
    wallL = T.toon("WallLow", (0.45, 0.72, 0.68), spec=0.05)
    floor = T.toon("Lino", (0.85, 0.7, 0.5), tex="checker", tex_scale=6, tex_col=(0.75, 0.58, 0.4), spec=0.15)
    white = T.toon("WhitePaint", (0.96, 0.96, 0.94), spec=0.3)
    ceil = T.toon("Ceil", (0.97, 0.95, 0.9), spec=0)
    W, H = 2.2, 2.7
    T.box("K_floor", (2 * W, KY1 - KY0, 0.1), (0, (KY0 + KY1) / 2, KZ - 0.05), floor, coll=C)
    T.box("K_ceil", (2 * W, KY1 - KY0, 0.1), (0, (KY0 + KY1) / 2, KZ + H + 0.05), ceil, coll=C)
    for s in (-1, 1):
        T.box("K_wallS%d" % s, (0.1, KY1 - KY0, H * 0.45), (s * W, (KY0 + KY1) / 2, KZ + H * 0.225), wallL, coll=C)
        T.box("K_wallSU%d" % s, (0.1, KY1 - KY0, H * 0.55), (s * W, (KY0 + KY1) / 2, KZ + H * 0.725), wallU, coll=C)
    T.box("K_wallB", (2 * W, 0.1, H * 0.45), (0, KY1, KZ + H * 0.225), wallL, coll=C)
    T.box("K_wallBU", (2 * W, 0.1, H * 0.55), (0, KY1, KZ + H * 0.725), wallU, coll=C)
    # стена с окном (кусками вокруг проёма)
    x0, x1, z0, z1 = WIN["x0"], WIN["x1"], WIN["z0"], WIN["z1"]
    T.box("K_winL", (W + x0, 0.25, H), ((-W + x0) / 2, KY0, KZ + H / 2), wallU, coll=C)
    T.box("K_winR", (W - x1, 0.25, H), ((W + x1) / 2, KY0, KZ + H / 2), wallU, coll=C)
    T.box("K_winB", (x1 - x0, 0.25, z0 - KZ), (0, KY0, (KZ + z0) / 2), wallL, coll=C)
    T.box("K_winT", (x1 - x0, 0.25, KZ + H - z1), (0, KY0, (z1 + KZ + H) / 2), wallU, coll=C)
    # нижняя панель окрашена — полоса-бордюр
    T.box("K_border", (2 * W, 0.02, 0.05), (0, KY0 + 0.135, KZ + H * 0.45), T.toon("Border", (0.3, 0.5, 0.48)), coll=C)
    # рама
    fr = []
    t = 0.06
    fr.append(T.box("K_fr1", (x1 - x0, 0.1, t), (0, KY0 + 0.02, z0), white, bevel=0.01, coll=C))
    fr.append(T.box("K_fr2", (x1 - x0, 0.1, t), (0, KY0 + 0.02, z1), white, bevel=0.01, coll=C))
    for x in (x0, 0, x1):
        fr.append(T.box("K_frv%.1f" % x, (t, 0.1, z1 - z0), (x, KY0 + 0.02, (z0 + z1) / 2), white, bevel=0.01, coll=C))
    fr.append(T.box("K_frh", (x1 - x0, 0.1, t * 0.8), (0, KY0 + 0.02, z0 + (z1 - z0) * 0.7), white, bevel=0.01, coll=C))
    for f in fr: T.outline(f, 0.006)
    # стекло — лёгкий блик (прозрачное)
    glass = bpy.data.materials.new("Glass"); glass.use_nodes = True; glass.use_fake_user = True
    N = glass.node_tree.nodes; N.clear(); o = N.new("ShaderNodeOutputMaterial"); tr = N.new("ShaderNodeBsdfTransparent")
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.1
    em = N.new("ShaderNodeEmission"); em.inputs[0].default_value = (0.8, 0.9, 1, 1); em.inputs[1].default_value = 0.6
    ad = N.new("ShaderNodeMixShader")
    glass.node_tree.links.new(lw.outputs["Facing"], ad.inputs[0]); glass.node_tree.links.new(tr.outputs[0], ad.inputs[1]); glass.node_tree.links.new(em.outputs[0], ad.inputs[2])
    glass.node_tree.links.new(ad.outputs[0], o.inputs[0])
    glass.surface_render_method = "BLENDED"
    gl = T.box("K_glass", (x1 - x0, 0.005, z1 - z0), (0, KY0 + 0.0, (z0 + z1) / 2), glass, coll=C)
    gl.visible_shadow = False
    # иней по углам стекла
    frost = T.toon("Frost", (0.92, 0.97, 1.0), spec=0, rim=0, emit=0.2)
    rnd = random.Random(5)
    for cx in (x0 + 0.05, x1 - 0.05):
        for k in range(9):
            T.sphere("K_frost", rnd.uniform(0.03, 0.07), (cx + rnd.uniform(-0.05, 0.05) * (1 if cx < 0 else -1) + (0.04 if cx < 0 else -0.04) * (k % 3),
                     KY0 + 0.012, z0 + 0.06 + rnd.uniform(0, 0.12) + 0.02 * k), (1, 0.15, 1), frost, coll=C)
    # подоконник
    sill = T.box("K_sill", (x1 - x0 + 0.3, 0.38, 0.05), (0, KY0 + 0.27, z0 - 0.01), white, bevel=0.015, coll=C); T.outline(sill, 0.006)
    O["sill_top"] = V((0, KY0 + 0.3, z0 + 0.015))
    # батарея (чугунная, рёбра)
    rad = T.toon("Radiator", (0.93, 0.93, 0.9), spec=0.35)
    for i in range(10):
        r = T.box("K_rad%d" % i, (0.07, 0.12, 0.42), (-0.36 + i * 0.08, KY0 + 0.24, KZ + 0.38), rad, bevel=0.025, coll=C); T.outline(r, 0.004)
    T.cyl("K_radpipe", 0.02, 0.9, (0, KY0 + 0.16, KZ + 0.12), rad, rot=(0, D(90), 0), coll=C)
    O["radiator_top"] = V((0, KY0 + 0.24, KZ + 0.59))
    # шторы
    cur = T.toon("Curtain", (0.99, 0.82, 0.45), tex="stripes", tex_scale=10, tex_col=(0.95, 0.65, 0.35), spec=0)
    for s in (-1, 1):
        for k in range(5):
            c = T.cyl("K_cur%d%d" % (s, k), 0.06, 1.75, (s * (0.82 + k * 0.08), KY0 + 0.25 + (k % 2) * 0.03, KZ + 1.5), cur, seg=12, coll=C)
            T.outline(c, 0.004)
        T.outline(T.cyl("K_tie%d" % s, 0.09, 0.05, (s * 0.98, KY0 + 0.27, KZ + 1.25), T.toon("Tie", (0.85, 0.3, 0.25)), coll=C), 0.004)
    T.cyl("K_rod", 0.015, 2.6, (0, KY0 + 0.28, KZ + 2.4), T.toon("Brass", (0.85, 0.65, 0.3), spec=0.6), rot=(0, D(90), 0), coll=C)
    # гирлянда над окном
    cols = [(1, 0.3, 0.3), (1, 0.85, 0.3), (0.3, 1, 0.45), (0.35, 0.6, 1), (1, 0.45, 0.9)]
    O["garland"] = []
    for i in range(22):
        x = -1.05 + i * 0.1
        z = KZ + 2.33 - 0.08 * math.sin(math.pi * ((i % 11) / 10.0))
        g = T.sphere("K_bulb%d" % i, 0.022, (x, KY0 + 0.2, z), (1, 1, 1.3), T.glow("Bulb%d" % (i % 5), cols[i % 5], 6.0), coll=C, seg=10, rings=6)
        O["garland"].append(g)
    # цветы на подоконнике
    pot = T.toon("Pot", (0.8, 0.4, 0.25), spec=0.1)
    leaf = T.toon("Leaf", (0.3, 0.7, 0.3), spec=0.1)
    for x in (0.45,):
        T.outline(T.cyl("K_pot", 0.07, 0.12, (x, KY0 + 0.3, z0 + 0.07), pot, r2=0.09, coll=C), 0.004)
        for k in range(7):
            a = k / 7 * 2 * math.pi
            T.outline(T.sphere("K_leaf%d" % k, 0.05, (x + 0.06 * math.cos(a), KY0 + 0.3 + 0.06 * math.sin(a), z0 + 0.2 + 0.03 * (k % 2)), (0.6, 1, 0.35), leaf, rot=(D(30), 0, a), coll=C), 0.003)
        T.sphere("K_flower", 0.025, (x, KY0 + 0.3, z0 + 0.26), (1, 1, 0.6), T.toon("Violet", (0.65, 0.35, 0.9)), coll=C)
    # кактус
    T.outline(T.cyl("K_pot2", 0.05, 0.09, (-0.5, KY0 + 0.32, z0 + 0.055), T.toon("Pot2", (0.3, 0.55, 0.85)), r2=0.06, coll=C), 0.004)
    T.outline(T.capsule("K_cactus", 0.035, 0.08, T.toon("Cactus", (0.35, 0.65, 0.35), spec=0.1), loc=(-0.5, KY0 + 0.32, z0 + 0.2), coll=C), 0.004)
    # стол со скатертью
    cloth = T.toon("Cloth", (0.95, 0.95, 0.95), tex="checker", tex_scale=9, tex_col=(0.85, 0.25, 0.25), spec=0)
    wood = T.toon("Wood", (0.62, 0.4, 0.22), tex="noise", tex_scale=8, tex_col=(0.52, 0.32, 0.17), spec=0.2)
    TX, TY = -1.25, 11.2
    tab = T.box("K_table", (0.9, 0.7, 0.06), (TX, TY, KZ + 0.76), cloth, bevel=0.02, coll=C); T.outline(tab, 0.006)
    T.box("K_cloth", (0.94, 0.74, 0.12), (TX, TY, KZ + 0.7), cloth, bevel=0.03, coll=C)
    for sx in (-1, 1):
        for sy in (-1, 1):
            T.outline(T.cyl("K_leg", 0.025, 0.66, (TX + sx * 0.38, TY + sy * 0.28, KZ + 0.33), wood, coll=C), 0.004)
    O["table_top"] = V((TX, TY, KZ + 0.79))
    # чайник, кружки, бублики, варенье, сахарница
    tea = T.toon("Teapot", (0.95, 0.95, 0.95), tex="checker", tex_scale=0, spec=0.45)
    tp = T.sphere("K_teapot", 0.11, (TX - 0.25, TY + 0.1, KZ + 0.89), (1, 1, 0.85), T.toon("TeapotRed", (0.85, 0.2, 0.2), spec=0.5), coll=C); T.outline(tp, 0.005)
    for k in range(5):
        T.sphere("K_dot%d" % k, 0.018, (TX - 0.25 + 0.1 * math.cos(k * 1.2 - 1.5), TY + 0.1 + 0.1 * math.sin(k * 1.2 - 1.5) * 0 - 0.09, KZ + 0.9 + 0.03 * math.sin(k)), (1, 0.4, 1), white, coll=C)
    T.outline(T.cyl("K_spout", 0.02, 0.14, (TX - 0.37, TY + 0.1, KZ + 0.92), T.toon("TeapotRed", (0.85, 0.2, 0.2)), r2=0.012, rot=(0, D(-50), 0), coll=C), 0.004)
    T.outline(T.torus("K_handle", 0.05, 0.012, (TX - 0.14, TY + 0.1, KZ + 0.9), T.toon("TeapotRed", (0.85, 0.2, 0.2)), rot=(D(90), 0, 0), coll=C), 0.004)
    T.outline(T.sphere("K_lidknob", 0.02, (TX - 0.25, TY + 0.1, KZ + 0.99), (1, 1, 0.8), white, coll=C), 0.003)
    mugs = []
    for i, (mx, my, col) in enumerate(((TX + 0.1, TY - 0.15, (0.3, 0.55, 0.9)), (TX + 0.3, TY + 0.12, (0.98, 0.75, 0.2)))):
        m = T.cyl("K_mug%d" % i, 0.045, 0.1, (mx, my, KZ + 0.84), T.toon("Mug%d" % i, col, spec=0.5), coll=C); T.outline(m, 0.004)
        T.cyl("K_tea%d" % i, 0.04, 0.005, (mx, my, KZ + 0.885), T.toon("Tea", (0.55, 0.28, 0.1), spec=0.6), coll=C)
        T.outline(T.torus("K_mh%d" % i, 0.028, 0.008, (mx + 0.05, my, KZ + 0.84), T.toon("Mug%d" % i, col), rot=(D(90), 0, 0), coll=C), 0.003)
        mugs.append(V((mx, my, KZ + 0.89)))
    O["mugs"] = mugs
    plate = T.cyl("K_plate", 0.12, 0.015, (TX + 0.05, TY + 0.15, KZ + 0.8), white, coll=C); T.outline(plate, 0.003)
    bub = T.toon("Bublik", (0.85, 0.55, 0.25), spec=0.25)
    for k in range(4):
        T.outline(T.torus("K_bub%d" % k, 0.04, 0.017, (TX + 0.05 + 0.04 * math.cos(k * 1.6), TY + 0.15 + 0.04 * math.sin(k * 1.6), KZ + 0.82 + k * 0.012), bub, rot=(D(10 * k), D(5 * k), 0), coll=C), 0.003)
    T.outline(T.cyl("K_jar", 0.045, 0.1, (TX - 0.32, TY - 0.2, KZ + 0.84), T.toon("Jam", (0.75, 0.1, 0.25), spec=0.6), coll=C), 0.004)
    T.cyl("K_jarlid", 0.05, 0.03, (TX - 0.32, TY - 0.2, KZ + 0.9), T.toon("JarLid", (0.95, 0.85, 0.75), tex="checker", tex_scale=40, tex_col=(0.85, 0.2, 0.2)), coll=C)
    # стулья
    for (cx, cy, rz) in ((TX - 0.3, TY + 0.6, 0), (TX + 0.65, TY + 0.1, 90)):
        st = T.box("K_seat", (0.4, 0.4, 0.05), (cx, cy, KZ + 0.46), wood, bevel=0.01, coll=C); T.outline(st, 0.004)
        T.box("K_back", (0.4, 0.04, 0.45), (cx, cy + 0.18, KZ + 0.72), wood, bevel=0.01, coll=C)
    # холодильник с магнитами
    fx, fy = 1.75, 12.6
    fr_ = T.box("K_fridge", (0.6, 0.6, 1.75), (fx, fy, KZ + 0.875), T.toon("Fridge", (0.95, 0.96, 0.98), spec=0.5), bevel=0.06, coll=C); T.outline(fr_, 0.006)
    T.box("K_fridgeH", (0.03, 0.04, 0.3), (fx - 0.3, fy - 0.2, KZ + 1.2), T.toon("Chrome", (0.75, 0.78, 0.82), spec=0.8), bevel=0.01, coll=C)
    T.box("K_fridgeL", (0.62, 0.62, 0.015), (fx, fy, KZ + 1.15), T.toon("Gap", (0.6, 0.6, 0.65)), coll=C)
    rnd = random.Random(9)
    for k in range(9):
        T.box("K_mag%d" % k, (0.012, rnd.uniform(0.05, 0.1), rnd.uniform(0.05, 0.1)), (fx - 0.305, fy + rnd.uniform(-0.2, 0.2), KZ + rnd.uniform(1.25, 1.65)),
              T.toon("Mag%d" % (k % 5), cols[k % 5]), bevel=0.005, coll=C)
    # плита с чайником, шкафчики
    T.outline(T.box("K_stove", (0.6, 0.6, 0.85), (1.75, 11.6, KZ + 0.425), white, bevel=0.03, coll=C), 0.005)
    for (bx, by) in ((1.6, 11.45), (1.9, 11.75), (1.6, 11.75), (1.9, 11.45)):
        T.cyl("K_burner", 0.07, 0.02, (bx, by, KZ + 0.86), T.toon("Burner", (0.15, 0.15, 0.18)), coll=C)
    T.outline(T.sphere("K_kettle", 0.13, (1.6, 11.45, KZ + 0.97), (1, 1, 0.8), T.toon("Kettle", (0.25, 0.6, 0.85), spec=0.6), coll=C), 0.005)
    T.outline(T.box("K_cab", (0.6, 2.0, 0.6), (1.85, 11.9, KZ + 2.0), T.toon("Cab", (0.65, 0.85, 0.8)), bevel=0.03, coll=C), 0.005)
    tile = T.toon("Tile", (0.95, 0.97, 1.0), tex="checker", tex_scale=30, tex_col=(0.55, 0.75, 0.95), spec=0.4)
    T.box("K_tiles", (0.02, 1.4, 0.75), (W - 0.06, 11.6, KZ + 1.25), tile, coll=C)
    # часы, календарь, полка с банками
    T.outline(T.cyl("K_clock", 0.17, 0.04, (-W + 0.07, 12.0, KZ + 2.0), T.toon("ClockW", (0.98, 0.97, 0.93)), rot=(0, D(90), 0), coll=C), 0.006)
    hm = T.toon("Hands", (0.1, 0.1, 0.12))
    O["clock_hand"] = T.box("K_hand1", (0.01, 0.01, 0.12), (-W + 0.1, 12.0, KZ + 2.05), hm, coll=C)
    T.box("K_hand2", (0.01, 0.09, 0.012), (-W + 0.1, 12.03, KZ + 2.0), hm, coll=C)
    T.outline(T.box("K_cal", (0.01, 0.32, 0.45), (-W + 0.06, 11.0, KZ + 1.8), T.toon("Cal", (0.98, 0.98, 0.98)), coll=C), 0.004)
    T.box("K_calpic", (0.012, 0.28, 0.2), (-W + 0.065, 11.0, KZ + 1.9), T.toon("CalPic", (0.4, 0.65, 0.95), tex="stripes", tex_scale=4, tex_col=(0.95, 0.95, 1.0)), coll=C)
    T.box("K_calred", (0.013, 0.28, 0.03), (-W + 0.067, 11.0, KZ + 1.62), T.toon("CalRed", (0.9, 0.2, 0.2)), coll=C)
    T.outline(T.box("K_shelf", (0.22, 0.9, 0.03), (-W + 0.13, 12.8, KZ + 1.6), wood, coll=C), 0.004)
    for k in range(5):
        T.outline(T.cyl("K_can%d" % k, 0.05, 0.14, (-W + 0.13, 12.45 + k * 0.18, KZ + 1.69), T.toon("Can%d" % k, cols[k], spec=0.4), coll=C), 0.003)
    # абажур + лампа
    T.outline(T.cyl("K_shade", 0.3, 0.22, (TX, TY, KZ + 2.15), T.toon("Shade", (0.98, 0.55, 0.3), emit=0.3), r2=0.1, coll=C), 0.006)
    T.cyl("K_cord", 0.008, 0.45, (TX, TY, KZ + 2.48), hm, coll=C)
    T.sphere("K_bulbL", 0.05, (TX, TY, KZ + 2.03), (1, 1, 1), T.glow("Lamp", (1, 0.85, 0.55), 12), coll=C)
    L = bpy.data.lights.new("K_lamp", "POINT"); L.energy = 160; L.color = (1, 0.8, 0.55); L.shadow_soft_size = 0.2
    lo = bpy.data.objects.new("K_lamp", L); C.objects.link(lo); lo.location = (TX, TY, KZ + 1.98)
    L2 = bpy.data.lights.new("K_fill", "AREA"); L2.energy = 180; L2.size = 3; L2.color = (1, 0.88, 0.75)
    lo2 = bpy.data.objects.new("K_fill", L2); C.objects.link(lo2); lo2.location = (0.5, 12.9, KZ + 2.5); lo2.rotation_euler = (D(-30), 0, 0)
    # окно даёт холодный контровой
    L3 = bpy.data.lights.new("K_window", "AREA"); L3.energy = 120; L3.size = 1.4; L3.color = (0.55, 0.65, 1.0)
    lo3 = bpy.data.objects.new("K_window", L3); C.objects.link(lo3); lo3.location = (0, KY0 + 0.15, KZ + 1.6); lo3.rotation_euler = (D(-90), 0, 0)
    # сумка и кроссовки парня
    bag = T.box("K_bag", (0.5, 0.25, 0.25), (0.9, 12.9, KZ + 0.13), T.toon("Bag", (0.2, 0.3, 0.7), spec=0.2), bevel=0.08, coll=C); T.outline(bag, 0.006)
    T.box("K_bagstripe", (0.51, 0.26, 0.04), (0.9, 12.9, KZ + 0.16), T.toon("Str", (0.97, 0.97, 0.97)), bevel=0.02, coll=C)
    T.torus("K_bagh", 0.12, 0.012, (0.9, 12.9, KZ + 0.26), T.toon("Bag", (0.2, 0.3, 0.7)), rot=(D(90), 0, 0), coll=C, arc=0.5)
    # коврик
    T.cyl("K_rug", 0.7, 0.01, (0.3, 11.4, KZ + 0.005), T.toon("Rug", (0.75, 0.3, 0.35), tex="knit", tex_scale=6, tex_col=(0.9, 0.6, 0.35)), seg=32, coll=C).scale = (1.3, 1, 1)
    # кошачья миска
    T.outline(T.cyl("K_bowl", 0.09, 0.05, (-0.9, 12.9, KZ + 0.025), T.toon("Bowl", (0.95, 0.4, 0.55), spec=0.4), r2=0.07, coll=C), 0.004)
    O["coll"] = C
    return O

# ---------------- ДВОР / ГОРОД ----------------
def house(name, loc, rz, wall, roof, C, rnd, chimney=True):
    x, y = loc
    w, d, h = rnd.uniform(4.0, 5.0), rnd.uniform(4.0, 5.0), rnd.uniform(2.6, 3.0)
    root = T.empty(name, (x, y, 0), coll=C, rot=(0, 0, rz))
    wl = T.box(name + "_walls", (w, d, h), (0, 0, h / 2), wall, bevel=0.06, parent=root, coll=C); T.outline(wl, 0.03)
    # бревенчатые полоски
    for k in range(6):
        T.box(name + "_log%d" % k, (w + 0.04, d + 0.04, 0.05), (0, 0, 0.3 + k * h / 6.5), T.toon(wall.name + "_dk", tuple(c * 0.8 for c in wall.diffuse_color[:3])), parent=root, coll=C)
    # крыша (двускатная)
    rh = rnd.uniform(1.6, 2.1)
    bm = bmesh.new()
    ov = 0.45
    pts = [(-w / 2 - ov, -d / 2 - ov, h - 0.1), (w / 2 + ov, -d / 2 - ov, h - 0.1), (w / 2 + ov, d / 2 + ov, h - 0.1), (-w / 2 - ov, d / 2 + ov, h - 0.1),
           (-w / 2 - ov, 0, h + rh), (w / 2 + ov, 0, h + rh)]
    vv = [bm.verts.new(p) for p in pts]
    bm.faces.new((vv[0], vv[1], vv[5], vv[4])); bm.faces.new((vv[2], vv[3], vv[4], vv[5]))
    bm.faces.new((vv[0], vv[4], vv[3])); bm.faces.new((vv[1], vv[2], vv[5]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    rf = T.mesh_from_bm(name + "_roof", bm, roof, C, smooth=False); rf.parent = root
    s = rf.modifiers.new("S", "SOLIDIFY"); s.thickness = 0.18; T.outline(rf, 0.03)
    # снег на крыше (сезонный)
    bm = bmesh.new()
    pts2 = [(p[0] * 1.0, p[1] * 0.97, p[2] + 0.17) for p in pts]
    vv = [bm.verts.new(p) for p in pts2]
    bm.faces.new((vv[0], vv[1], vv[5], vv[4])); bm.faces.new((vv[2], vv[3], vv[4], vv[5]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    sn = T.mesh_from_bm(name + "_roofsnow", bm, T.toon("Snow", (0.97, 0.98, 1.0), shadow=(0.55, 0.65, 0.95), spec=0.15), C, smooth=False); sn.parent = root
    s = sn.modifiers.new("S", "SOLIDIFY"); s.thickness = 0.16; T.outline(sn, 0.025)
    snows = [sn]
    # фронтон-треугольник цветной
    # окна с наличниками
    lit = T.glow("WinWarm", (1.0, 0.75, 0.4), 3.0)
    trim = T.toon("Trim", (0.97, 0.97, 0.95), spec=0.2)
    for k, wx in enumerate((-w / 4, w / 4)):
        T.box(name + "_win%d" % k, (0.8, 0.05, 0.9), (wx, -d / 2 - 0.02, h * 0.5), lit if rnd.random() < 0.85 else T.toon("WinDark", (0.15, 0.2, 0.35)), parent=root, coll=C)
        T.box(name + "_wfv%d" % k, (0.06, 0.07, 0.9), (wx, -d / 2 - 0.04, h * 0.5), trim, parent=root, coll=C)
        T.box(name + "_wfh%d" % k, (0.8, 0.07, 0.06), (wx, -d / 2 - 0.04, h * 0.55), trim, parent=root, coll=C)
        n = T.box(name + "_nal%d" % k, (1.1, 0.1, 0.25), (wx, -d / 2 - 0.05, h * 0.5 + 0.58), trim, bevel=0.05, parent=root, coll=C); T.outline(n, 0.015)
        T.box(name + "_nalb%d" % k, (1.0, 0.25, 0.08), (wx, -d / 2 - 0.1, h * 0.5 - 0.5), trim, parent=root, coll=C)
        for s_ in (-1, 1):
            T.box(name + "_shut%d%d" % (k, s_), (0.3, 0.06, 0.95), (wx + s_ * 0.58, -d / 2 - 0.05, h * 0.5), T.toon("Shutter", (0.3, 0.55, 0.8)), parent=root, coll=C)
    # дверь
    T.box(name + "_door", (0.9, 0.08, 1.9), (w / 2 + 0.01, 0, 0.95), T.toon("Door", (0.5, 0.3, 0.15)), parent=root, coll=C, rot=(0, 0, D(90)))
    ch = None
    if chimney:
        cx = rnd.uniform(-w / 4, w / 4)
        ch = T.box(name + "_chim", (0.5, 0.5, rh + 1.2), (cx, 0.6, h + rh / 2 + 0.5), T.toon("Brick", (0.75, 0.35, 0.25), tex="brick", tex_scale=6, tex_col=(0.6, 0.25, 0.18)), parent=root, coll=C)
        T.outline(ch, 0.02)
        T.box(name + "_chcap", (0.65, 0.65, 0.12), (cx, 0.6, h + rh + 1.1), T.toon("Brick", (0.75, 0.35, 0.25)), parent=root, coll=C)
        snows.append(T.box(name + "_chsnow", (0.62, 0.62, 0.1), (cx, 0.6, h + rh + 1.2), T.toon("Snow", (0.97, 0.98, 1.0)), bevel=0.04, parent=root, coll=C))
        top = root.matrix_world @ V((cx, 0.6, h + rh + 1.25))
        bpy.context.view_layer.update()
        mw = root.matrix_world
        top = mw @ V((cx, 0.6, h + rh + 1.25))
    else:
        top = None
    root["dims"] = (w, d, h, rh)
    return root, top, snows

def tree_birch(name, loc, C, rnd, summer_list):
    x, y = loc
    bark = T.toon("Birch", (0.95, 0.95, 0.92), tex="noise", tex_scale=12, tex_col=(0.2, 0.2, 0.2), spec=0)
    h = rnd.uniform(5, 7)
    tr = T.cyl(name, 0.13, h, (x, y, h / 2), bark, r2=0.06, seg=10, coll=C); T.outline(tr, 0.02)
    br = T.toon("Twig", (0.35, 0.25, 0.2))
    for k in range(6):
        a = rnd.uniform(0, 6.28); z = h * rnd.uniform(0.45, 0.9)
        b = T.cyl(name + "_b%d" % k, 0.035, 1.6, (x + 0.6 * math.cos(a), y + 0.6 * math.sin(a), z + 0.4), br, seg=6, r2=0.01,
                  rot=(D(50) * math.sin(a), -D(50) * math.cos(a), 0), coll=C)
    # летняя крона
    leaf = T.toon("LeafS", (0.45, 0.78, 0.3), shadow=(0.4, 0.6, 0.6), spec=0)
    for k in range(5):
        s = T.sphere(name + "_crown%d" % k, rnd.uniform(1.0, 1.4), (x + rnd.uniform(-0.8, 0.8), y + rnd.uniform(-0.8, 0.8), h * 0.75 + rnd.uniform(-0.5, 1.0)), (1, 1, 0.85), leaf, coll=C, seg=16, rings=8)
        T.outline(s, 0.03); summer_list.append(s)

def spruce(name, loc, C, rnd, snow_list, s=1.0):
    x, y = loc
    g = T.toon("Spruce", (0.15, 0.45, 0.35), shadow=(0.3, 0.4, 0.7), spec=0)
    T.cyl(name + "_tr", 0.15 * s, 1.0 * s, (x, y, 0.5 * s), T.toon("Trunk", (0.4, 0.25, 0.15)), coll=C)
    for k in range(4):
        r = (1.6 - k * 0.35) * s; z = (0.8 + k * 1.1) * s
        c = T.cyl(name + "_t%d" % k, r, 1.7 * s, (x, y, z + 0.85 * s), g, r2=0.05, seg=14, coll=C); T.outline(c, 0.025)
        sn = T.cyl(name + "_sn%d" % k, r * 0.75, 0.5 * s, (x, y, z + 1.25 * s), T.toon("Snow", (0.97, 0.98, 1.0)), r2=r * 0.3, seg=14, coll=C)
        snow_list.append(sn)

def lamp_post(name, loc, C, lights):
    x, y = loc
    m = T.toon("Post", (0.25, 0.3, 0.4), spec=0.3)
    p = T.cyl(name, 0.08, 4.5, (x, y, 2.25), m, seg=10, coll=C); T.outline(p, 0.02)
    T.cyl(name + "_arm", 0.05, 0.9, (x, y - 0.4, 4.45), m, rot=(D(90), 0, 0), coll=C)
    T.outline(T.cyl(name + "_hood", 0.3, 0.2, (x, y - 0.8, 4.4), m, r2=0.1, coll=C), 0.015)
    T.sphere(name + "_bulb", 0.16, (x, y - 0.8, 4.27), (1, 1, 0.6), T.glow("StreetLamp", (1.0, 0.75, 0.4), 8), coll=C)
    L = bpy.data.lights.new(name + "_L", "SPOT"); L.energy = 900; L.color = (1, 0.72, 0.4); L.spot_size = D(110); L.spot_blend = 0.6
    L.shadow_soft_size = 0.3
    try: L.volume_factor = 1.2
    except Exception: pass
    lo = bpy.data.objects.new(name + "_L", L); C.objects.link(lo); lo.location = (x, y - 0.8, 4.15)
    lights.append(lo)

def car(name, loc, rz, col, C):
    root = T.empty(name, (loc[0], loc[1], 0), coll=C, rot=(0, 0, rz))
    m = T.toon("Car_" + name, col, spec=0.6)
    b = T.box(name + "_body", (1.7, 3.9, 0.7), (0, 0, 0.65), m, bevel=0.25, parent=root, coll=C); T.subsurf(b, 1); T.outline(b, 0.02)
    cab = T.box(name + "_cab", (1.5, 2.0, 0.6), (0, 0.25, 1.2), m, bevel=0.22, parent=root, coll=C); T.subsurf(cab, 1); T.outline(cab, 0.02)
    gl = T.toon("CarGlass", (0.35, 0.5, 0.75), spec=0.9)
    T.box(name + "_ws", (1.4, 0.05, 0.45), (0, -0.78, 1.22), gl, bevel=0.05, parent=root, coll=C, rot=(D(-30), 0, 0))
    for s in (-1, 1):
        T.box(name + "_sw%d" % s, (0.05, 1.7, 0.4), (s * 0.76, 0.25, 1.22), gl, bevel=0.05, parent=root, coll=C)
    tyre = T.toon("Tyre", (0.1, 0.1, 0.12))
    for sx in (-1, 1):
        for sy in (-1, 1):
            w = T.cyl(name + "_wh", 0.33, 0.25, (sx * 0.82, sy * 1.25, 0.33), tyre, rot=(0, D(90), 0), parent=root, coll=C); T.outline(w, 0.015)
    for s in (-1, 1):
        T.sphere(name + "_hl%d" % s, 0.12, (s * 0.6, -1.95, 0.75), (1, 0.4, 0.7), T.glow("HeadL", (1, 0.95, 0.8), 2), parent=root, coll=C)
        T.sphere(name + "_tl%d" % s, 0.1, (s * 0.65, 1.95, 0.78), (1, 0.4, 0.6), T.glow("TailL", (1, 0.1, 0.1), 2), parent=root, coll=C)
    sn = T.box(name + "_snowroof", (1.3, 1.6, 0.12), (0, 0.25, 1.55), T.toon("Snow", (0.97, 0.98, 1.0)), bevel=0.06, parent=root, coll=C)
    bpy.context.view_layer.update()
    exhaust = root.matrix_world @ V((0.5, 2.05, 0.35))
    return root, exhaust, [sn]

def town():
    C = coll("Town")
    rnd = random.Random(42)
    O = {"snow": [], "summer": [], "chimneys": [], "lights": []}
    snow = T.toon("Snow", (0.97, 0.98, 1.0), shadow=(0.55, 0.65, 0.95), spec=0.15)
    grass = T.toon("Grass", (0.45, 0.75, 0.3), tex="noise", tex_scale=0.3, tex_col=(0.38, 0.66, 0.25), shadow=(0.4, 0.55, 0.65), spec=0)
    g1 = T.box("T_groundSnow", (160, 160, 0.2), (0, 0, -0.1), snow, coll=C); O["snow"].append(g1)
    g2 = T.box("T_groundGrass", (160, 160, 0.2), (0, 0, -0.12), grass, coll=C); O["summer"].append(g2)
    # сугробы
    for k in range(40):
        p = (rnd.uniform(-30, 30), rnd.uniform(-30, 8))
        s = T.sphere("T_drift%d" % k, rnd.uniform(0.6, 1.6), (p[0], p[1], -0.3), (1.6, 1.0, 0.45), snow, coll=C, seg=16, rings=8)
        O["snow"].append(s)
    # дорожки (асфальт видно летом, зимой — утоптанный снег)
    O["snow"].append(T.box("T_path", (3.0, 50, 0.04), (0, -5, 0.01), T.toon("PathSnow", (0.82, 0.86, 0.95), spec=0), coll=C))
    O["summer"].append(T.box("T_pathS", (3.0, 50, 0.04), (0, -5, 0.012), T.toon("Asphalt", (0.45, 0.45, 0.5), spec=0), coll=C))
    for k in range(60):
        fl = T.sphere("T_flower%d" % k, 0.12, (rnd.uniform(-20, 20), rnd.uniform(-8, 5), 0.1), (1, 1, 0.6), T.toon("FlowerS%d" % (k % 3), [(1, 0.4, 0.5), (1, 0.9, 0.3), (0.95, 0.95, 1)][k % 3]), coll=C, seg=8, rings=4)
        O["summer"].append(fl)
    # панельный дом (с кухней внутри) — фасад y=10
    panel = T.toon("Panel", (0.82, 0.78, 0.7), tex="checker", tex_scale=0.0, spec=0)
    pan2 = T.toon("PanelLine", (0.7, 0.65, 0.58))
    bx0, bx1, by0, by1, bh = -16, 16, 10.0, 14.0, 16.0
    # блоки вокруг кухни (x -2.2..2.2, z KZ..KZ+2.7)
    T.box("T_bL", (-2.2 - bx0, by1 - by0, bh), ((bx0 - 2.2) / 2, (by0 + by1) / 2 + 0.13, bh / 2), panel, coll=C)
    T.box("T_bR", (bx1 - 2.2, by1 - by0, bh), ((bx1 + 2.2) / 2, (by0 + by1) / 2 + 0.13, bh / 2), panel, coll=C)
    T.box("T_bD", (4.4, by1 - by0, KZ), (0, (by0 + by1) / 2 + 0.13, KZ / 2), panel, coll=C)
    T.box("T_bU", (4.4, by1 - by0, bh - KZ - 2.8), (0, (by0 + by1) / 2 + 0.13, (bh + KZ + 2.8) / 2), panel, coll=C)
    winlit = [T.glow("WinA", (1.0, 0.78, 0.45), 2.5), T.glow("WinB", (1.0, 0.9, 0.7), 2.2), T.glow("WinC", (0.6, 0.75, 1.0), 1.5), T.toon("WinOff", (0.2, 0.25, 0.4), spec=0.6)]
    for fl in range(5):
        z = fl * 3.2 + 1.55
        T.box("T_line%d" % fl, (bx1 - bx0, 0.05, 0.06), (0, by0 - 0.0, fl * 3.2 + 3.15), pan2, coll=C)
        for i in range(-7, 8):
            x = i * 2.1
            if fl == 1 and i == 0: continue
            m = winlit[rnd.choices([0, 1, 2, 3], [5, 3, 1, 4])[0]]
            T.box("T_w", (1.2, 0.05, 1.3), (x, by0 - 0.01, z), m, coll=C)
            T.box("T_wf", (1.3, 0.06, 0.06), (x, by0 - 0.02, z - 0.68), T.toon("WhitePaint", (0.96, 0.96, 0.94)), coll=C)
            if rnd.random() < 0.25 and fl > 0:  # балкон
                b = T.box("T_balc", (1.9, 0.9, 0.9), (x, by0 - 0.45, z - 1.1), T.toon("Balc", (0.75, 0.55, 0.45)), coll=C); T.outline(b, 0.015)
    # подъезд + козырёк
    T.box("T_porch", (2.0, 1.2, 0.15), (-6.3, by0 - 0.6, 2.6), T.toon("Concrete", (0.7, 0.7, 0.72)), coll=C)
    T.box("T_door", (1.2, 0.05, 2.2), (-6.3, by0 - 0.02, 1.1), T.toon("DoorM", (0.3, 0.45, 0.55)), coll=C)
    T.sphere("T_porchlamp", 0.12, (-6.3, by0 - 0.1, 2.4), (1, 0.6, 1), T.glow("StreetLamp", (1.0, 0.75, 0.4), 8), coll=C)
    # частный сектор: ряд домов за двором (y -9…-16), трубы
    walls = [T.toon("HouseRed", (0.78, 0.3, 0.25), spec=0.05), T.toon("HouseGreen", (0.35, 0.62, 0.42), spec=0.05),
             T.toon("HouseBlue", (0.38, 0.55, 0.78), spec=0.05), T.toon("HouseYellow", (0.95, 0.75, 0.35), spec=0.05),
             T.toon("HouseWood", (0.62, 0.42, 0.26), spec=0.05)]
    roofs = [T.toon("RoofGrey", (0.45, 0.48, 0.55), spec=0.2), T.toon("RoofBrown", (0.5, 0.3, 0.22), spec=0.1), T.toon("RoofGreen", (0.25, 0.45, 0.4), spec=0.1)]
    O["houses"] = []
    for k, (hx, hy) in enumerate(((-17, -12), (-10.5, -13), (-4, -12.5), (3, -13.2), (9.5, -12.4), (16, -13), (-13, -21), (-5, -22), (6, -21.5), (13, -22))):
        r, top, sn = house("H%d" % k, (hx, hy), D(rnd.uniform(-8, 8)), walls[k % 5], roofs[k % 3], C, rnd)
        O["snow"] += sn
        if top: O["chimneys"].append(top)
        O["houses"].append(r)
    # заборы
    fence = T.toon("Fence", (0.55, 0.38, 0.22), spec=0)
    for i in range(70):
        x = -22 + i * 0.65
        p = T.box("T_fence", (0.12, 0.05, 1.2), (x, -9.0 + 0.15 * math.sin(i * 0.5), 0.6), fence, coll=C)
        if i % 3 == 0:
            O["snow"].append(T.box("T_fsnow", (0.16, 0.08, 0.06), (x, -9.0 + 0.15 * math.sin(i * 0.5), 1.22), snow, coll=C))
    T.box("T_rail", (46, 0.06, 0.08), (0.6, -9.05, 0.9), fence, coll=C)
    T.box("T_rail2", (46, 0.06, 0.08), (0.6, -9.05, 0.35), fence, coll=C)
    # поленницы и куча угля
    logm = T.toon("LogEnd", (0.85, 0.6, 0.35), spec=0)
    for (wx, wy) in ((-8, -10.2), (6.2, -10.4)):
        for r_ in range(4):
            for c_ in range(8):
                l = T.cyl("T_log", 0.13, 1.0, (wx + c_ * 0.27 + (r_ % 2) * 0.13, wy, 0.15 + r_ * 0.24), logm, seg=8, rot=(D(90), 0, 0), coll=C)
        O["snow"].append(T.box("T_wpsnow", (2.4, 1.1, 0.15), (wx + 1.0, wy, 1.12), snow, bevel=0.06, coll=C))
    coal = T.toon("Coal", (0.12, 0.12, 0.15), spec=0.6)
    for k in range(30):
        T.sphere("T_coal%d" % k, rnd.uniform(0.15, 0.3), (12 + rnd.uniform(-0.9, 0.9), -10.4 + rnd.uniform(-0.5, 0.5), rnd.uniform(0.0, 0.5) * (1 - abs(k - 15) / 20)), (1, 1, 0.8), coal, coll=C, seg=6, rings=4)
    # котельная с высокой трубой
    bh_ = T.box("T_boiler", (9, 6, 6), (14, -32, 3), T.toon("BoilerBrick", (0.72, 0.4, 0.3), tex="brick", tex_scale=1.5, tex_col=(0.6, 0.3, 0.22)), coll=C); T.outline(bh_, 0.05)
    O["snow"].append(T.box("T_boilersnow", (9.2, 6.2, 0.2), (14, -32, 6.1), snow, coll=C))
    for i in range(4):
        T.box("T_bwin%d" % i, (1.2, 0.05, 1.5), (10.5 + i * 2.2, -35.02, 3.5), T.glow("WinA", (1.0, 0.78, 0.45), 2.5), coll=C)
    stack = T.cyl("T_stack", 1.0, 11, (18, -30, 5.5), T.toon("Stack", (0.92, 0.92, 0.92), spec=0.1), r2=0.75, seg=20, coll=C); T.outline(stack, 0.05)
    for k in range(3):
        z = 7.0 + k * 1.4
        T.cyl("T_stackred%d" % k, 0.93 - k * 0.05, 0.7, (18, -30, z), T.toon("StackRed", (0.9, 0.2, 0.2), spec=0.1), r2=0.9 - k * 0.05, seg=20, coll=C)
    T.sphere("T_stacklight", 0.2, (18, -30, 11.2), (1, 1, 1), T.glow("RedLight", (1, 0.15, 0.1), 15), coll=C)
    O["stack_top"] = V((18, -30, 11.3))
    # дальние панельки и холмы (силуэты)
    for k in range(9):
        x = -40 + k * 10 + rnd.uniform(-2, 2)
        h = rnd.uniform(12, 25)
        b = T.box("T_far%d" % k, (7, 5, h), (x, -55 - rnd.uniform(0, 6), h / 2), T.toon("Far", (0.55, 0.6, 0.75), spec=0), coll=C)
        for j in range(int(h / 3)):
            for i in range(3):
                if rnd.random() < 0.5:
                    T.box("T_fw", (0.9, 0.05, 1.0), (x - 2 + i * 2, b.location.y - 2.55, 1.6 + j * 3), T.glow("WinA", (1.0, 0.78, 0.45), 2.5), coll=C)
    for k in range(6):
        T.sphere("T_hill%d" % k, rnd.uniform(18, 30), (-60 + k * 25, -80, -10), (1.6, 1, 0.55), T.toon("Hill", (0.75, 0.8, 0.95), spec=0), coll=C, seg=24, rings=10)
    # деревья
    for k in range(10):
        tree_birch("T_birch%d" % k, (rnd.uniform(-22, 22), rnd.choice([rnd.uniform(-8, -5), rnd.uniform(4, 7)])), C, rnd, O["summer"])
    for k, p in enumerate(((-20, -7), (18, -6), (-12, -18), (10, -18), (22, -24), (-24, -26), (0, -19), (-18, 4), (20, 3))):
        spruce("T_spruce%d" % k, p, C, rnd, O["snow"], s=rnd.uniform(0.9, 1.4))
    # двор: фонари, лавки, качели, горка, снеговик, машины
    for k, p in enumerate(((-9, 3), (-3, -6), (5, 3), (10, -6))):
        lamp_post("T_lamp%d" % k, p, C, O["lights"])
    bench = T.toon("Bench", (0.3, 0.55, 0.35))
    for (bx, by) in ((-4, 1.5), (3.5, -3)):
        T.outline(T.box("T_bench", (1.8, 0.45, 0.08), (bx, by, 0.5), bench, coll=C), 0.015)
        T.box("T_benchb", (1.8, 0.06, 0.4), (bx, by + 0.22, 0.8), bench, coll=C)
        O["snow"].append(T.box("T_bsnow", (1.7, 0.4, 0.06), (bx, by, 0.57), snow, bevel=0.02, coll=C))
    O["bench_pos"] = V((3.5, -3, 0))
    sw = T.toon("Swing", (0.95, 0.35, 0.3), spec=0.3)
    for s in (-1, 1):
        T.cyl("T_swl%d" % s, 0.06, 2.6, (-12 + s * 1.0, -2, 1.3), sw, rot=(D(12 * s) * 0, 0, 0), coll=C)
    T.cyl("T_swtop", 0.06, 2.2, (-12, -2, 2.6), sw, rot=(0, D(90), 0), coll=C)
    T.box("T_swseat", (0.6, 0.3, 0.05), (-12, -2, 0.6), T.toon("SwSeat", (0.95, 0.8, 0.2)), coll=C)
    for s in (-1, 1):
        T.cyl("T_swch%d" % s, 0.01, 2.0, (-12 + s * 0.28, -2, 1.6), T.toon("Chain", (0.6, 0.6, 0.65)), coll=C)
    sl = T.box("T_slide", (0.8, 3.2, 0.1), (-7, -4, 1.0), T.toon("Slide", (0.3, 0.65, 0.95), spec=0.5), rot=(D(30), 0, 0), coll=C); T.outline(sl, 0.015)
    T.box("T_slidetop", (1.0, 1.0, 0.1), (-7, -2.2, 1.9), T.toon("Slide", (0.3, 0.65, 0.95)), coll=C)
    # снеговик
    sm = T.toon("Snowman", (0.97, 0.98, 1.0), shadow=(0.55, 0.65, 0.95), spec=0.15)
    sman = []
    for k, (r, z) in enumerate(((0.55, 0.45), (0.4, 1.2), (0.28, 1.75))):
        s = T.sphere("T_sman%d" % k, r, (1.5, -1.0, z), (1, 1, 1), sm, coll=C); T.outline(s, 0.015); sman.append(s)
    sman.append(T.cyl("T_carrot", 0.05, 0.3, (1.5, -1.38, 1.75), T.toon("Carrot", (1, 0.5, 0.1)), r2=0.005, rot=(D(90), 0, 0), coll=C))
    sman.append(T.cyl("T_bucket", 0.2, 0.25, (1.5, -1.0, 2.05), T.toon("Bucket", (0.3, 0.55, 0.9), spec=0.5), r2=0.16, coll=C))
    for k in range(2):
        sman.append(T.sphere("T_seye%d" % k, 0.04, (1.42 + k * 0.16, -1.24, 1.83), (1, 1, 1), coal, coll=C))
    sman.append(T.torus("T_scarf", 0.33, 0.07, (1.5, -1.0, 1.5), T.toon("Scarf", (0.9, 0.2, 0.25)), coll=C))
    O["snow"] += sman
    cars = []
    for k, (cx, cy, col) in enumerate(((-2.5, 6.5, (0.9, 0.25, 0.2)), (2.5, 6.6, (0.3, 0.5, 0.85)), (7.5, 6.4, (0.95, 0.85, 0.85)), (-8, 6.6, (0.4, 0.7, 0.45)))):
        r, ex, sn = car("T_car%d" % k, (cx, cy), D(180 + rnd.uniform(-4, 4)), col, C)
        cars.append((r, ex)); O["snow"] += sn
    O["cars"] = cars
    # следы лап на снегу
    pm = T.toon("Paw", (0.78, 0.84, 0.96), spec=0)
    for k in range(26):
        x = -1 + k * 0.32; y = -2.0 + 0.6 * math.sin(k * 0.35) + (0.08 if k % 2 else -0.08)
        p = T.cyl("T_paw%d" % k, 0.05, 0.02, (x, y, 0.005), pm, seg=8, coll=C)
        O["snow"].append(p)
    # гаражи
    for k in range(5):
        g = T.box("T_garage%d" % k, (3.2, 5.5, 2.6), (-33 + k * 3.3, -1, 1.3), T.toon("Garage%d" % (k % 3), [(0.45, 0.55, 0.7), (0.65, 0.5, 0.4), (0.5, 0.6, 0.5)][k % 3], spec=0.3), coll=C)
        T.outline(g, 0.02)
        O["snow"].append(T.box("T_gsnow", (3.3, 5.6, 0.18), (-33 + k * 3.3, -1, 2.68), snow, coll=C))
    O["coll"] = C
    return O
