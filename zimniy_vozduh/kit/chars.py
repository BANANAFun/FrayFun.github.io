# Стилизованные мультяшные персонажи нормальных пропорций (дед, внук) и кошки. Иерархия пустышек = простой FK-скелет.
import bpy, bmesh, math, random
from mathutils import Vector as V
from . import toon as T

SKIN = (0.93, 0.66, 0.52)
D = math.radians

def hemisphere(name, r, mat, parent=None, loc=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    ob = T.mesh_from_bm(name, bm, mat)
    sm = ob.modifiers.new("Sol", "SOLIDIFY"); sm.thickness = r * 0.08
    ob.location = loc
    if parent: ob.parent = parent
    return ob

def mouth_mesh(name, w, h, mat, parent, loc, curve=0.6):
    """Плоский рот-диск с шейпкеями Open / Smile / Frown / O / Wide."""
    bm = bmesh.new()
    R, S = 5, 20
    center = bm.verts.new((0, 0, 0))
    rows = []
    for i in range(1, R + 1):
        row = []
        for k in range(S):
            t = 2 * math.pi * k / S
            row.append(bm.verts.new((math.cos(t) * i / R, 0, math.sin(t) * i / R)))
        rows.append(row)
    for k in range(S):
        bm.faces.new((center, rows[0][k], rows[0][(k + 1) % S]))
    for a, b in zip(rows[:-1], rows[1:]):
        for k in range(S):
            bm.faces.new((a[k], b[k], b[(k + 1) % S], a[(k + 1) % S]))
    ob = T.mesh_from_bm(name, bm, mat)
    me = ob.data
    unit = [V(v.co) for v in me.vertices]
    def place(fn):
        out = []
        for u in unit:
            x, z = fn(u.x, u.z)
            out.append(V((x, curve * x * x * 0.9 / max(w, 1e-3) * w * 0 + 0, z)))
        return out
    def geo(x, z):
        return V((x, 2.2 * x * x, z))
    ob.shape_key_add(name="Basis")
    for v, u in zip(me.vertices, unit):
        v.co = geo(u.x * w, u.z * h * 0.12)
    sk = me.shape_keys.key_blocks
    def add(nm, fn):
        k = ob.shape_key_add(name=nm, from_mix=False)
        for i, u in enumerate(unit):
            k.data[i].co = geo(*fn(u.x, u.z))
    add("Open", lambda x, z: (x * w * 0.9, z * h * (1.0 if z < 0 else 0.55) - h * 0.25))
    add("Smile", lambda x, z: (x * w * 1.12, z * h * 0.14 + h * 0.75 * x * x - h * 0.2))
    add("Frown", lambda x, z: (x * w * 0.85, z * h * 0.12 - h * 0.6 * x * x + h * 0.15))
    add("O", lambda x, z: (x * w * 0.5, z * h * 0.75))
    # базис записан через v.co — обновим ключ Basis
    for i, v in enumerate(me.vertices):
        sk["Basis"].data[i].co = v.co
    ob.parent = parent; ob.location = loc
    return ob

class Char:
    pass

def build(name, kind, loc=(0, 0, 0)):
    """kind: 'ded' | 'paren'"""
    c = Char(); c.name = name; c.kind = kind
    ded = kind == "ded"
    sc = 0.95 if ded else 1.0
    skin = T.toon("Skin_" + name, SKIN, shadow=(0.75, 0.5, 0.62), spec=0.0, rim=0.2)
    blush = T.toon("Blush_" + name, (0.98, 0.5, 0.5), spec=0.0)
    if ded:
        top = T.toon("Vest_" + name, (0.62, 0.16, 0.18), tex="knit", tex_scale=18, tex_col=(0.5, 0.11, 0.14), spec=0)
        sleeve = T.toon("Shirt_" + name, (0.74, 0.84, 0.95), tex="checker", tex_scale=14, tex_col=(0.62, 0.74, 0.9), spec=0)
        pants = T.toon("Pants_" + name, (0.36, 0.27, 0.2), spec=0.05)
        shoe = T.toon("Slip_" + name, (0.25, 0.32, 0.5), spec=0)
        hairm = T.toon("Hair_" + name, (0.93, 0.93, 0.95), shadow=(0.62, 0.66, 0.85), spec=0.2)
    else:
        top = T.toon("Hood_" + name, (0.98, 0.5, 0.12), spec=0.05)
        sleeve = top
        pants = T.toon("Pants_" + name, (0.16, 0.2, 0.3), spec=0.05)
        shoe = T.toon("Shoe_" + name, (0.96, 0.96, 0.96), spec=0.3)
        hairm = T.toon("Hair_" + name, (0.32, 0.18, 0.09), spec=0.35)
    white = T.toon("EyeW", (1, 1, 1), shadow=(0.75, 0.78, 0.95), spec=0.0, rim=0)
    iris = T.toon("Iris_" + name, (0.25, 0.45, 0.75) if ded else (0.35, 0.22, 0.1), spec=0.0)
    black = T.toon("Pupil", (0.02, 0.02, 0.03), spec=0.0, rim=0)
    hl = T.glow("EyeHL", (1, 1, 1), 2.0)
    mouthm = T.toon("Mouth", (0.35, 0.06, 0.08), spec=0, rim=0)
    browm = hairm if ded else T.toon("Brow_" + name, (0.22, 0.12, 0.06), spec=0)

    root = T.empty(name + "_root", loc)
    c.root = root
    hipz = 0.88 * sc
    hips = T.empty(name + "_hips", (0, 0, hipz), root)
    c.hips = hips
    # таз
    T.outline(T.box(name + "_pelvis", (0.3 * sc, 0.2, 0.18), (0, 0, -0.02), pants, bevel=0.07, parent=hips))
    spine = T.empty(name + "_spine", (0, 0, 0.04), hips); c.spine = spine
    tw = 0.36 * sc if not ded else 0.38
    torso = T.box(name + "_torso", (tw, 0.22 if not ded else 0.25, 0.5 * sc), (0, 0, 0.26 * sc), top, bevel=0.09, parent=spine)
    T.subsurf(torso, 1); T.outline(torso, 0.008)
    if ded:  # животик
        T.outline(T.sphere(name + "_belly", 0.17, (0, -0.05, 0.12), (1.05, 0.9, 0.95), top, parent=spine), 0.008)
        # воротник рубашки
        for s in (-1, 1):
            T.box(name + "_collar" + str(s), (0.07, 0.04, 0.05), (0.04 * s, -0.1, 0.5 * sc), sleeve, bevel=0.015, parent=spine, rot=(0, 0, D(-20 * s)))
        # пуговицы
        for i in range(3):
            T.sphere(name + "_btn%d" % i, 0.012, (0, -0.135 - (0.03 if i == 2 else 0.0), 0.38 - i * 0.11), (1, 0.5, 1), T.toon("Btn", (0.9, 0.82, 0.6)), parent=spine)
    else:
        # карман-кенгуру, капюшон, шнурки
        T.outline(T.box(name + "_pocket", (0.24, 0.03, 0.12), (0, -0.115, 0.1), T.toon("Hood2", (0.92, 0.42, 0.08)), bevel=0.02, parent=spine), 0.005)
        hood = T.torus(name + "_hood", 0.1, 0.045, (0, 0.03, 0.52 * sc), top, parent=spine, rot=(D(70), 0, 0))
        T.outline(hood, 0.006)
        for s in (-1, 1):
            T.capsule(name + "_str" + str(s), 0.006, 0.14, T.toon("Str", (0.97, 0.97, 0.97)), parent=spine, loc=(0.035 * s, -0.12, 0.47 * sc))
        # логотип-полоска
        T.box(name + "_logo", (0.12, 0.01, 0.025), (0, -0.112, 0.36), T.toon("Logo", (0.15, 0.3, 0.6)), parent=spine)
    neck = T.empty(name + "_neck", (0, 0, 0.5 * sc), spine); c.neck = neck
    T.cyl(name + "_neckm", 0.05, 0.1, (0, 0, 0.03), skin, parent=neck)
    head = T.empty(name + "_head", (0, 0, 0.065 if not ded else 0.08), neck); c.head = head
    HC = V((0, 0, 0.13))   # центр головы относительно пивота
    hr = 0.125
    sk = T.sphere(name + "_skull", hr, HC, (0.96, 1.0, 1.08), skin, parent=head); T.outline(sk, 0.008)
    T.outline(T.sphere(name + "_jaw", hr * 0.78, HC + V((0, -0.025, -0.055)), (0.95, 0.95, 0.8), skin, parent=head), 0.008)
    nose = T.sphere(name + "_nose", 0.026 if not ded else 0.032, HC + V((0, -0.128, -0.02)), (0.9, 1.0, 1.0), skin, parent=head)
    if ded: T.outline(nose, 0.004)
    for s in (-1, 1):
        T.outline(T.sphere(name + "_ear" + str(s), 0.035, HC + V((0.118 * s, 0.0, -0.005)), (0.45, 0.8, 1.15), skin, parent=head), 0.005)
        T.sphere(name + "_blush" + str(s), 0.022, HC + V((0.07 * s, -0.103, -0.035)), (1.2, 0.4, 0.75), blush, parent=head, rot=(0, 0, D(35 * s)))
    # глаза
    c.eyes, c.lids, c.brows, c.irises = [], [], [], []
    er = 0.03
    for s in (-1, 1):
        ec = HC + V((0.047 * s, -0.098, 0.018))
        piv = T.empty(name + "_eye" + str(s), ec, head)
        T.sphere(name + "_sclera" + str(s), er, (0, 0, 0), (1, 0.8, 1.15), white, parent=piv)
        look = T.empty(name + "_look" + str(s), (0, 0, 0), piv); c.irises.append(look)
        T.sphere(name + "_iris" + str(s), er * 0.62, (0, -er * 0.62, 0), (1, 0.45, 1.1), iris, parent=look)
        T.sphere(name + "_pup" + str(s), er * 0.34, (0, -er * 0.85, 0), (1, 0.4, 1.1), black, parent=look)
        T.sphere(name + "_hl" + str(s), er * 0.13, (er * 0.18, -er * 0.98, er * 0.25), (1, 0.4, 1), hl, parent=look)
        lid = T.empty(name + "_lidp" + str(s), (0, 0, 0), piv); c.lids.append(lid)
        hemisphere(name + "_lid" + str(s), er * 1.12, skin, parent=lid).scale = (1, 0.82, 1.12)
        lid.rotation_euler = (D(-40), 0, 0)
        b = T.capsule(name + "_brow" + str(s), 0.009 if not ded else 0.014, 0.05, browm, parent=head,
                      loc=HC + V((0.047 * s + 0.025 * s, -0.115, 0.07)), rot=(0, D(90 * s), 0))
        bp = T.empty(name + "_browp" + str(s), HC + V((0.047 * s, -0.112, 0.068)), head)
        b.parent = bp; b.location = (0.025 * s, 0, 0); b.rotation_euler = (0, D(90 * s), D(0))
        c.brows.append(bp)
    # рот
    c.mouth = mouth_mesh(name + "_mouth", 0.03, 0.03, mouthm, head, HC + V((0, -0.127, -0.064)))
    # волосы / борода / очки
    if ded:
        for s in (-1, 1):
            T.outline(T.sphere(name + "_side" + str(s), 0.06, HC + V((0.1 * s, 0.035, 0.0)), (0.55, 1.1, 0.9), hairm, parent=head), 0.005)
        T.outline(T.sphere(name + "_back", 0.08, HC + V((0, 0.085, -0.01)), (1.2, 0.55, 0.8), hairm, parent=head), 0.005)
        for s in (-1, 1):
            T.outline(T.sphere(name + "_must" + str(s), 0.03, HC + V((0.024 * s, -0.12, -0.045)), (1.2, 0.7, 0.55), hairm, parent=head, rot=(0, D(-25 * s), 0)), 0.004)
        T.outline(T.sphere(name + "_beard", 0.075, HC + V((0, -0.06, -0.1)), (1.15, 0.85, 0.9), hairm, parent=head), 0.006)
        c.mouth.location = HC + V((0, -0.128, -0.07))
        gm = T.toon("Glasses", (0.12, 0.1, 0.1), spec=0.4, rim=0)
        for s in (-1, 1):
            T.torus(name + "_glass" + str(s), 0.034, 0.0045, HC + V((0.047 * s, -0.127, 0.018)), gm, parent=head, rot=(D(90), 0, 0))
            T.cyl(name + "_temple" + str(s), 0.004, 0.13, HC + V((0.092 * s, -0.062, 0.025)), gm, parent=head, rot=(D(90), 0, 0))
        T.cyl(name + "_bridge", 0.004, 0.026, HC + V((0, -0.13, 0.025)), gm, parent=head, rot=(0, D(90), 0))
        gl = T.glow("GlassShine", (0.85, 0.95, 1.0), 0.25)
    else:
        cap = T.sphere(name + "_hair", hr * 1.07, HC + V((0, 0.012, 0.012)), (0.98, 1.02, 1.08), hairm, parent=head)
        bm = bmesh.new(); bm.from_mesh(cap.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v.co.z < 0.085 and v.co.y < -0.02) or (v.co.z < 0.03 and v.co.y < 0.04) or v.co.z < -0.07], context="VERTS")
        bm.to_mesh(cap.data); bm.free()
        T.outline(cap, 0.006)
        rnd = random.Random(3)
        for i in range(7):
            a = -0.9 + i * 0.3
            t = T.sphere(name + "_tuft%d" % i, 0.045, HC + V((math.sin(a) * 0.09, -0.07 + abs(a) * 0.03, 0.1 + rnd.uniform(-0.01, 0.01))),
                         (0.7, 1.4, 0.55), hairm, parent=head, rot=(D(-25), D(a * 30), D(rnd.uniform(-15, 15))))
            T.outline(t, 0.004)
    # руки
    c.sh, c.el, c.wr = {}, {}, {}
    for side, s in (("L", 1), ("R", -1)):
        shp = T.empty(name + "_sh" + side, (s * (tw / 2 + 0.02), 0, 0.44 * sc), spine)
        T.outline(T.sphere(name + "_shm" + side, 0.065, (0, 0, -0.01), (1, 1, 1), sleeve, parent=shp), 0.007)
        T.outline(T.capsule(name + "_ua" + side, 0.052, 0.27 * sc, sleeve, parent=shp, r_end=0.046), 0.007)
        elp = T.empty(name + "_el" + side, (0, 0, -0.27 * sc), shp)
        T.outline(T.capsule(name + "_fa" + side, 0.046, 0.23 * sc, sleeve, parent=elp, r_end=0.04), 0.007)
        if not ded:
            T.cyl(name + "_cuff" + side, 0.044, 0.04, (0, 0, -0.24 * sc), T.toon("Hood2", (0.92, 0.42, 0.08)), parent=elp)
        wr = T.empty(name + "_wr" + side, (0, 0, -0.26 * sc), elp)
        palm = T.box(name + "_palm" + side, (0.035, 0.075, 0.08), (0, 0, -0.045), skin, bevel=0.016, parent=wr); T.outline(palm, 0.005)
        for k in range(4):
            fz = -0.085
            fy = -0.026 + k * 0.018
            f = T.capsule(name + "_f%d" % k + side, 0.0095, 0.045 - abs(k - 1.5) * 0.006, skin, parent=wr, loc=(0, fy, fz), rot=(0, D(-12 * s), 0))
            T.outline(f, 0.004)
        th = T.capsule(name + "_th" + side, 0.011, 0.04, skin, parent=wr, loc=(-0.0 * s, -0.04, -0.03), rot=(D(30), D(-30 * s), 0))
        T.outline(th, 0.004)
        wr.rotation_euler = (0, 0, D(0))
        c.sh[side], c.el[side], c.wr[side] = shp, elp, wr
    # ноги
    c.hp, c.kn, c.an = {}, {}, {}
    for side, s in (("L", 1), ("R", -1)):
        hp = T.empty(name + "_hp" + side, (s * 0.085 * sc, 0, -0.04), hips)
        T.outline(T.capsule(name + "_th" + side + "g", 0.072 if not ded else 0.075, 0.38 * sc, pants, parent=hp, r_end=0.058), 0.007)
        kn = T.empty(name + "_kn" + side, (0, 0, -0.39 * sc), hp)
        T.outline(T.capsule(name + "_sn" + side, 0.058, 0.36 * sc, pants, parent=kn, r_end=0.05), 0.007)
        if not ded:
            T.box(name + "_stripe" + side, (0.012, 0.012, 0.66 * sc), (s * 0.065, 0, -0.0), T.toon("Str", (0.97, 0.97, 0.97)), parent=hp, rot=(0, 0, 0)).location = (s * 0.068, 0, -0.38 * sc)
        an = T.empty(name + "_an" + side, (0, 0, -0.4 * sc), kn)
        sh = T.box(name + "_shoe" + side, (0.1, 0.22, 0.09), (0, -0.04, -0.02), shoe, bevel=0.04, parent=an); T.subsurf(sh, 1); T.outline(sh, 0.007)
        if not ded:
            T.box(name + "_sole" + side, (0.105, 0.225, 0.025), (0, -0.04, -0.06), T.toon("Sole", (0.2, 0.55, 0.95)), bevel=0.01, parent=an)
        c.hp[side], c.kn[side], c.an[side] = hp, kn, an
    c.hipz = hipz
    c.height = hipz + 0.04 + 0.5 * sc + 0.08 + 0.26
    c.head_world_z = hipz + 0.04 + 0.5 * sc + 0.08 + 0.13
    c.blink_ok = True
    return c

# ---------- позы ----------
# Углы в градусах. sh: (вперёд+, в сторону+, поворот), el: сгиб+, hp: (вперёд+, в сторону+), kn: сгиб+
POSES = {
    "stand":   dict(spine=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), shL=(4, 6, 0), shR=(4, 6, 0), elL=12, elR=12),
    "explain": dict(spine=(4, 0, 0), neck=(0, 0, 0), head=(-3, 0, 0), shL=(4, 8, 0), shR=(45, 12, -20), elL=15, elR=70),
    "explain2": dict(spine=(4, 0, 0), head=(0, 0, 0), shL=(40, 14, 20), shR=(40, 14, -20), elL=65, elR=65),
    "point":   dict(spine=(2, 0, 10), head=(0, 0, 10), shL=(4, 6, 0), shR=(80, 25, 0), elL=12, elR=8),
    "wide":    dict(spine=(-4, 0, 0), head=(-5, 0, 0), shL=(35, 45, 0), shR=(35, 45, 0), elL=25, elR=25),
    "shrug":   dict(spine=(-3, 0, 0), head=(0, 0, -8), shL=(20, 28, 30), shR=(20, 28, -30), elL=95, elR=95, lift=0.03),
    "surprise": dict(spine=(-8, 0, 0), head=(-10, 0, 0), shL=(30, 25, 0), shR=(30, 25, 0), elL=110, elR=110),
    "think":   dict(spine=(5, 0, 0), head=(6, 0, 8), shL=(20, 10, 40), shR=(50, 5, -20), elL=95, elR=140),
    "hips":    dict(spine=(-2, 0, 0), head=(0, 0, 0), shL=(-10, 35, -20), shR=(-10, 35, 20), elL=100, elR=100),
    "excited": dict(spine=(-5, 0, 0), head=(-8, 0, 0), shL=(10, 20, 0), shR=(70, 30, -10), elL=40, elR=120),
    "lean":    dict(spine=(10, 0, 0), head=(-8, 0, 0), shL=(30, 5, 0), shR=(30, 5, 0), elL=60, elR=60),
    "nod":     dict(spine=(3, 0, 0), head=(12, 0, 0), shL=(4, 6, 0), shR=(4, 6, 0), elL=12, elR=12),
    "phone":   dict(spine=(6, 0, 0), head=(18, 0, 0), shL=(40, 8, 30), shR=(40, 8, -30), elL=110, elR=110),
    "laugh":   dict(spine=(-8, 0, 0), head=(-14, 0, 0), shL=(12, 15, 0), shR=(55, 10, -40), elL=30, elR=130),
}

def _set(c, P, s=1.0):
    def r(t): return tuple(D(x) for x in t)
    sp = P.get("spine", (0, 0, 0)); c.spine.rotation_euler = r((sp[0], sp[1], sp[2]))
    c.neck.rotation_euler = r(P.get("neck", (0, 0, 0)))
    c.head.rotation_euler = r(P.get("head", (0, 0, 0)))
    for side, sg in (("L", 1), ("R", -1)):
        f, o, tw = P.get("sh" + side, (0, 6, 0))
        c.sh[side].rotation_euler = (D(-f), D(-o * sg), D(tw))
        c.el[side].rotation_euler = (D(-P.get("el" + side, 10)), 0, 0)
        hf, ho = P.get("hp" + side, (0, 0))
        c.hp[side].rotation_euler = (D(-hf), D(-ho * sg), 0)
        c.kn[side].rotation_euler = (D(P.get("kn" + side, 0)), 0, 0)
        c.an[side].rotation_euler = (D(P.get("an" + side, 0)), 0, 0)
    c.hips.location.z = c.hipz + P.get("lift", 0.0) - P.get("drop", 0.0)

JOINTS = lambda c: [c.spine, c.neck, c.head] + list(c.sh.values()) + list(c.el.values()) + list(c.hp.values()) + list(c.kn.values()) + list(c.an.values())

def pose_track(c, keys, total, breathe=True, seed=0):
    """keys = [(frame, pose_name|dict, ease_frames)] — плавные переходы + дыхание/покачивание."""
    rnd = random.Random(seed)
    for (f, p, e) in keys:
        P = dict(POSES[p]) if isinstance(p, str) else p
        f0 = max(1, f - e) if e > 0 else f
        # держим предыдущую позу до начала перехода
        if f0 != f and f0 > 1:
            for j in JOINTS(c): j.keyframe_insert("rotation_euler", frame=f0)
            c.hips.keyframe_insert("location", frame=f0)
        _set(c, P)
        for j in JOINTS(c): j.keyframe_insert("rotation_euler", frame=f)
        c.hips.keyframe_insert("location", frame=f)
    if breathe:
        # лёгкое покачивание: модификатор шума на кривых
        for j in (c.spine, c.head):
            for fc in T.fcurves(j):
                if fc.data_path == "rotation_euler":
                    n = fc.modifiers.new("NOISE"); n.scale = 40; n.strength = 0.035 if j is c.spine else 0.06
                    n.phase = rnd.uniform(0, 100)

def walk_cycle(c, f0, f1, period=16):
    """Шаги на месте (для движения добавь ключи root.location)."""
    for f in range(f0, f1 + 1, period // 2):
        ph = ((f - f0) // (period // 2)) % 2
        s = 1 if ph == 0 else -1
        c.hp["L"].rotation_euler = (D(-25 * s), 0, 0); c.hp["R"].rotation_euler = (D(25 * s), 0, 0)
        c.kn["L"].rotation_euler = (D(10 if s > 0 else 35), 0, 0); c.kn["R"].rotation_euler = (D(35 if s > 0 else 10), 0, 0)
        c.sh["L"].rotation_euler = (D(35 * s), D(-10), 0); c.sh["R"].rotation_euler = (D(-35 * s), D(10), 0)
        c.el["L"].rotation_euler = (D(-85), 0, 0); c.el["R"].rotation_euler = (D(-85), 0, 0)
        for j in list(c.hp.values()) + list(c.kn.values()) + list(c.sh.values()) + list(c.el.values()):
            j.keyframe_insert("rotation_euler", frame=f)
        c.hips.location.z = c.hipz; c.hips.keyframe_insert("location", frame=f)
        c.hips.location.z = c.hipz + 0.05; c.hips.keyframe_insert("location", frame=f + period // 4)

# ---------- лицо ----------
EXPR = {  # lid (угол века: -40 открыт, 88 закрыт), brow (высота, наклон°), mouth shape-keys
    "neutral": dict(lid=-38, by=0.0, br=0, Smile=0.2),
    "smile":   dict(lid=-25, by=0.004, br=-5, Smile=1.0),
    "happy":   dict(lid=5, by=0.008, br=-8, Smile=1.0, Open=0.35),
    "surprise": dict(lid=-60, by=0.02, br=-8, O=0.8),
    "doubt":   dict(lid=-15, by=0.006, br=15, Frown=0.4, asym=1),
    "worry":   dict(lid=-35, by=0.012, br=-22, Frown=0.6),
    "serious": dict(lid=-20, by=-0.006, br=14, Frown=0.2),
    "wise":    dict(lid=-12, by=0.002, br=-4, Smile=0.55),
    "excited": dict(lid=-48, by=0.015, br=-10, Smile=1.0, Open=0.4),
    "disgust": dict(lid=0, by=-0.004, br=18, Frown=0.8),
}

def face_track(c, keys, total, talk=None, seed=1, blink=True, look=None):
    """keys=[(frame, expr, ease)]; talk = список амплитуд по кадрам (0..1) для открытия рта."""
    rnd = random.Random(seed)
    sk = c.mouth.data.shape_keys.key_blocks
    shapes = ["Open", "Smile", "Frown", "O"]
    for (f, ex, e) in keys:
        E = EXPR[ex]
        f0 = max(1, f - e)
        for k in shapes:
            sk[k].keyframe_insert("value", frame=f0) if f0 > 1 and f0 != f else None
        for b in c.brows: b.keyframe_insert("location", frame=f0) if f0 > 1 and f0 != f else None; b.keyframe_insert("rotation_euler", frame=f0) if f0 > 1 and f0 != f else None
        for k in shapes:
            sk[k].value = E.get(k, 0.0) if k != "Open" else E.get("Open", 0.0)
            sk[k].keyframe_insert("value", frame=f)
        for i, b in enumerate(c.brows):
            s = -1 if i == 0 else 1
            base = b.get("base")
            if base is None:
                b["base"] = tuple(b.location); base = b["base"]
            up = E["by"] + (0.006 * (1 if i == 1 else -1) if E.get("asym") else 0)
            b.location = (base[0], base[1], base[2] + up)
            b.rotation_euler = (0, D(E["br"] * s), 0)
            b.keyframe_insert("location", frame=f); b.keyframe_insert("rotation_euler", frame=f)
    # веки: базовые значения по выражениям + моргание
    lidv = {}
    for (f, ex, e) in keys:
        lidv[f] = EXPR[ex]["lid"]
    fr = sorted(lidv)
    def lid_at(t):
        v = lidv[fr[0]]
        for f in fr:
            if f <= t: v = lidv[f]
        return v
    blinks = []
    t = rnd.randint(20, 60)
    while t < total:
        blinks.append(t); t += rnd.randint(55, 120)
    for lid in c.lids:
        for f in fr:
            lid.rotation_euler = (D(lidv[f]), 0, 0); lid.keyframe_insert("rotation_euler", frame=f)
        if blink:
            for b in blinks:
                base = lid_at(b)
                lid.rotation_euler = (D(base), 0, 0); lid.keyframe_insert("rotation_euler", frame=b)
                lid.rotation_euler = (D(90), 0, 0); lid.keyframe_insert("rotation_euler", frame=b + 2)
                lid.rotation_euler = (D(base), 0, 0); lid.keyframe_insert("rotation_euler", frame=b + 5)
    # саккады / направление взгляда
    if look:
        for (f, x, z) in look:
            for ir in c.irises:
                ir.rotation_euler = (D(z), 0, D(x)); ir.keyframe_insert("rotation_euler", frame=f)
                for fc in T.fcurves(ir):
                    for kp in fc.keyframe_points:
                        if abs(kp.co.x - f) < .1: kp.interpolation = "CONSTANT" if False else "BEZIER"
    # говорение: Open поверх выражения
    if talk:
        k = sk["Open"]
        base_open = {}
        for (f, ex, e) in keys: base_open[f] = EXPR[ex].get("Open", 0.0)
        bf = sorted(base_open)
        def bo(t):
            v = base_open[bf[0]]
            for f in bf:
                if f <= t: v = base_open[f]
            return v
        for fc in T.fcurves(c.mouth.data.shape_keys):
            if fc.data_path == 'key_blocks["Open"].value':
                fc.keyframe_points.clear()
        prev = None
        for f in range(1, total + 1):
            a = talk[f - 1] if f - 1 < len(talk) else 0.0
            v = max(bo(f), min(1.0, a))
            if prev is None or abs(v - prev) > 0.04 or f % 6 == 0:
                k.value = v; k.keyframe_insert("value", frame=f); prev = v

# ---------- кошки ----------
CAT_COLORS = {
    "ginger": ((0.98, 0.55, 0.18), (0.85, 0.38, 0.08), (0.99, 0.95, 0.88)),
    "grey":   ((0.55, 0.58, 0.66), (0.4, 0.42, 0.5), (0.95, 0.95, 0.97)),
    "black":  ((0.12, 0.12, 0.15), (0.06, 0.06, 0.08), (0.95, 0.95, 0.97)),
    "calico": ((0.97, 0.94, 0.88), (0.85, 0.5, 0.2), (0.25, 0.22, 0.22)),
    "white":  ((0.97, 0.97, 0.98), (0.88, 0.88, 0.92), (0.99, 0.85, 0.85)),
}

class Cat: pass

def cat(name, color="ginger", loc=(0, 0, 0), rot=0.0, scale=1.0, pose="sit"):
    """Мультяшная кошка. pose: sit | loaf | sleep | walk. Возвращает объект с root, head, tail[], lids."""
    c = Cat(); c.name = name
    base, stripe, belly = CAT_COLORS[color]
    tex = None if color in ("black", "white", "grey") else ("stripes" if color == "ginger" else "noise")
    fur = T.toon("Fur_" + name, base, tex=tex, tex_scale=7 if tex == "stripes" else 4, tex_col=stripe, spec=0.0, rim=0.35,
                 shadow=(0.6, 0.5, 0.75))
    bel = T.toon("Belly_" + name, belly, spec=0, rim=0.3)
    pink = T.toon("CatPink", (0.98, 0.55, 0.62), spec=0.2)
    eye = T.toon("CatEye_" + color, (0.55, 0.85, 0.25) if color != "black" else (0.98, 0.8, 0.15), spec=0)
    black = T.toon("Pupil", (0.02, 0.02, 0.03), spec=0.0, rim=0)
    hl = T.glow("EyeHL", (1, 1, 1), 2.0)
    wh = T.toon("Whisker", (0.98, 0.98, 0.98), spec=0, rim=0)
    root = T.empty(name + "_root", loc, rot=(0, 0, rot)); root.scale = (scale, scale, scale); c.root = root
    body = T.empty(name + "_body", (0, 0, 0), root); c.body = body
    W = 0.006
    if pose in ("sit",):
        T.outline(T.sphere(name + "_torso", 0.11, (0, 0.02, 0.12), (0.85, 0.9, 1.15), fur, parent=body, rot=(D(-15), 0, 0)), W)
        T.outline(T.sphere(name + "_chest", 0.07, (0, -0.06, 0.14), (0.9, 0.6, 1.2), bel, parent=body), W)
        T.outline(T.sphere(name + "_haunch", 0.1, (0, 0.06, 0.06), (1.05, 1.0, 0.65), fur, parent=body), W)
        for s in (-1, 1):
            T.outline(T.capsule(name + "_leg" + str(s), 0.025, 0.1, fur, parent=body, loc=(0.04 * s, -0.06, 0.13)), W)
            T.outline(T.sphere(name + "_paw" + str(s), 0.03, (0.04 * s, -0.08, 0.012), (0.9, 1.2, 0.6), bel, parent=body), W)
        hz = V((0, -0.05, 0.3))
    elif pose in ("loaf", "walk"):
        T.outline(T.sphere(name + "_torso", 0.12, (0, 0.06, 0.1), (0.8, 1.45, 0.8), fur, parent=body), W)
        T.outline(T.sphere(name + "_chest", 0.06, (0, -0.1, 0.09), (0.9, 0.6, 1.1), bel, parent=body), W)
        c.legs = []
        for i, (x, y) in enumerate(((0.05, -0.08), (-0.05, -0.08), (0.05, 0.17), (-0.05, 0.17))):
            lp = T.empty(name + "_lp%d" % i, (x, y, 0.1), body)
            T.outline(T.capsule(name + "_leg%d" % i, 0.026, 0.07 if pose == "walk" else 0.05, fur, parent=lp), W)
            T.outline(T.sphere(name + "_paw%d" % i, 0.028, (0, -0.01, -0.085 if pose == "walk" else -0.07), (0.9, 1.2, 0.6), bel, parent=lp), W)
            c.legs.append(lp)
        if pose == "walk":
            body.location.z = 0.03
        hz = V((0, -0.16, 0.2))
    else:  # sleep — клубочек
        T.outline(T.sphere(name + "_torso", 0.14, (0, 0, 0.08), (1.2, 1.0, 0.6), fur, parent=body), W)
        hz = V((0.07, -0.1, 0.1))
    headp = T.empty(name + "_head", hz, body); c.head = headp
    T.outline(T.sphere(name + "_skull", 0.085, (0, 0, 0), (1.12, 0.95, 0.92), fur, parent=headp), W)
    T.outline(T.sphere(name + "_muzzle", 0.04, (0, -0.07, -0.022), (1.3, 0.7, 0.8), bel, parent=headp), W)
    T.sphere(name + "_nose", 0.012, (0, -0.1, -0.005), (1.3, 0.8, 0.8), pink, parent=headp)
    c.ears = []
    for s in (-1, 1):
        ep = T.empty(name + "_earp" + str(s), (0.055 * s, 0.0, 0.06), headp, rot=(D(-5), D(18 * s), 0))
        e = T.cyl(name + "_ear" + str(s), 0.038, 0.07, (0, 0, 0.03), fur, seg=12, r2=0.004, parent=ep); e.scale = (1, 0.5, 1)
        T.outline(e, W)
        T.cyl(name + "_earin" + str(s), 0.025, 0.05, (0, -0.012, 0.025), pink, seg=12, r2=0.003, parent=ep).scale = (1, 0.3, 1)
        c.ears.append(ep)
    c.lids = []
    sleeping = pose == "sleep"
    for s in (-1, 1):
        ec = (0.038 * s, -0.068, 0.012)
        piv = T.empty(name + "_eye" + str(s), ec, headp)
        if sleeping:
            T.torus(name + "_closed" + str(s), 0.02, 0.004, (0, -0.012, 0), black, parent=piv, rot=(D(90), 0, 0), arc=0.5).rotation_euler = (D(90), D(180), 0)
            continue
        T.sphere(name + "_ew" + str(s), 0.026, (0, 0, 0), (1, 0.6, 1.1), eye, parent=piv)
        T.sphere(name + "_ep" + str(s), 0.012, (0, -0.014, 0), (0.55, 0.5, 1.5), black, parent=piv)
        T.sphere(name + "_eh" + str(s), 0.005, (0.006, -0.02, 0.008), (1, 0.5, 1), hl, parent=piv)
        lid = T.empty(name + "_lidp" + str(s), (0, 0, 0), piv)
        hemisphere(name + "_lid" + str(s), 0.029, fur, parent=lid).scale = (1, 0.7, 1.1)
        lid.rotation_euler = (D(-40), 0, 0); c.lids.append(lid)
    for s in (-1, 1):
        for k in range(3):
            T.cyl(name + "_wh%d%d" % (k, s), 0.0018, 0.11, (0.06 * s, -0.085, -0.02 - k * 0.008), wh, seg=6, parent=headp,
                  rot=(0, D(90 + (k - 1) * 10 * s), D(-15 * s)))
    # хвост — цепочка
    c.tail = []
    par = body
    tl = V((0, 0.16, 0.06)) if pose == "sit" else (V((0, 0.24, 0.12)) if pose != "sleep" else V((-0.12, 0.08, 0.05)))
    for i in range(6):
        tp = T.empty(name + "_t%d" % i, tl if i == 0 else (0, 0.05, 0), par)
        if i == 0:
            tp.rotation_euler = (D(70 if pose == "walk" else (-10 if pose == "sit" else 10)), 0, D(0 if pose != "sleep" else 100))
        seg = T.capsule(name + "_ts%d" % i, 0.024 - i * 0.002, 0.05, fur, parent=tp, rot=(D(-90), 0, 0))
        T.outline(seg, W)
        c.tail.append(tp); par = tp
    if pose == "sit":  # хвост обвивает лапы
        for i, tp in enumerate(c.tail[1:]):
            tp.rotation_euler = (0, 0, D(28))
    c.pose = pose
    return c

def cat_idle(c, f0, f1, seed=0, tail_amp=18, ear_twitch=True, blink=True):
    rnd = random.Random(seed)
    for i, tp in enumerate(c.tail[1:]):
        for f in range(f0, f1 + 1, 12):
            a = math.sin((f + i * 5 + seed * 7) / 14.0) * tail_amp * (0.5 + i * 0.15)
            base = tp.get("bz")
            if base is None: tp["bz"] = tp.rotation_euler.z; base = tp["bz"]
            tp.rotation_euler.z = base + D(a); tp.keyframe_insert("rotation_euler", frame=f)
    if blink:
        t = f0 + rnd.randint(10, 50)
        while t < f1:
            for lid in c.lids:
                lid.rotation_euler = (D(-40), 0, 0); lid.keyframe_insert("rotation_euler", frame=t)
                lid.rotation_euler = (D(90), 0, 0); lid.keyframe_insert("rotation_euler", frame=t + 2)
                lid.rotation_euler = (D(-40), 0, 0); lid.keyframe_insert("rotation_euler", frame=t + 6)
            t += rnd.randint(50, 110)
    if ear_twitch:
        t = f0 + rnd.randint(20, 70)
        while t < f1:
            ep = c.ears[rnd.randint(0, 1)]
            r0 = ep.rotation_euler.copy()
            ep.keyframe_insert("rotation_euler", frame=t)
            ep.rotation_euler.x = r0.x - D(25); ep.keyframe_insert("rotation_euler", frame=t + 3)
            ep.rotation_euler = r0; ep.keyframe_insert("rotation_euler", frame=t + 8)
            t += rnd.randint(60, 140)
    # дыхание
    for f in range(f0, f1 + 1, 20):
        s = 1.0 + 0.025 * math.sin(f / 20 * math.pi)
        c.body.scale = (1, 1, s); c.body.keyframe_insert("scale", frame=f)

def cat_sleep_breath(c, f0, f1):
    for f in range(f0, f1 + 1, 25):
        s = 1.0 + 0.05 * math.sin(f / 25 * math.pi)
        c.body.scale = (s, s, s); c.body.keyframe_insert("scale", frame=f)
