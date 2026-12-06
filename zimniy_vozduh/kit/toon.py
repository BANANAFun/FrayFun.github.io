# Мультяшный стиль: toon-материалы (ступенчатая светотень + цветные тени), обводка «inverted hull», примитивы.
import bpy, bmesh, math, random
from mathutils import Vector as V, Euler

SHADOW = (0.42, 0.45, 0.72)   # тени холодные (сиреневые), а не чёрные
_mats = {}

def _lin(c):
    return tuple(c[:3]) + (1.0,)

def toon(name, color, shadow=None, emit=0.0, spec=0.25, rim=0.25, tex=None, tex_scale=8.0, tex_col=None, steps=2):
    """Toon-материал: Diffuse → ShaderToRGB → ступенчатый ColorRamp → цвет×свет + блик + контур-свет (rim)."""
    key = name
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_fake_user = True
    m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    N.clear()
    out = N.new("ShaderNodeOutputMaterial")
    dif = N.new("ShaderNodeBsdfDiffuse")
    s2r = N.new("ShaderNodeShaderToRGB")
    L.new(dif.outputs[0], s2r.inputs[0])
    bw = N.new("ShaderNodeRGBToBW"); L.new(s2r.outputs[0], bw.inputs[0])
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.interpolation = "EASE"
    cr.elements[0].position = 0.0; cr.elements[0].color = (0, 0, 0, 1)
    cr.elements[1].position = 0.12; cr.elements[1].color = (1, 1, 1, 1)
    e = cr.elements.new(0.06); e.color = (0.55, 0.55, 0.55, 1)
    L.new(bw.outputs[0], ramp.inputs[0])
    # базовый цвет (с текстурой-узором при необходимости)
    base = N.new("ShaderNodeRGB"); base.outputs[0].default_value = _lin(color)
    col_sock = base.outputs[0]
    if tex:
        tc = N.new("ShaderNodeTexCoord")
        if tex == "stripes":
            t = N.new("ShaderNodeTexWave"); t.inputs["Scale"].default_value = tex_scale; t.inputs["Distortion"].default_value = 3
            t.wave_profile = "SAW"
        elif tex == "checker":
            t = N.new("ShaderNodeTexChecker"); t.inputs["Scale"].default_value = tex_scale
        elif tex == "noise":
            t = N.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = tex_scale; t.inputs["Detail"].default_value = 2
        elif tex == "brick":
            t = N.new("ShaderNodeTexBrick"); t.inputs["Scale"].default_value = tex_scale
            t.inputs["Mortar Size"].default_value = 0.03
        elif tex == "knit":
            t = N.new("ShaderNodeTexWave"); t.wave_type = "RINGS"; t.inputs["Scale"].default_value = tex_scale
        L.new(tc.outputs["Object"], t.inputs["Vector"])
        r2 = N.new("ShaderNodeValToRGB"); r2.color_ramp.interpolation = "CONSTANT"
        r2.color_ramp.elements[0].color = _lin(color)
        r2.color_ramp.elements[1].position = 0.5
        r2.color_ramp.elements[1].color = _lin(tex_col or tuple(min(1, c * 0.75) for c in color))
        fac = t.outputs[1] if tex in ("checker", "brick") else t.outputs[0]
        if tex == "noise":
            r2.color_ramp.interpolation = "EASE"; r2.color_ramp.elements[0].position = 0.35; r2.color_ramp.elements[1].position = 0.65
        L.new(fac, r2.inputs[0]); col_sock = r2.outputs[0]
    sh = N.new("ShaderNodeMix"); sh.data_type = "RGBA"; sh.blend_type = "MULTIPLY"
    sh.inputs[0].default_value = 1.0
    L.new(col_sock, sh.inputs[6]); sh.inputs[7].default_value = _lin(shadow or SHADOW)
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
    L.new(ramp.outputs[0], mix.inputs[0]); L.new(sh.outputs[2], mix.inputs[6]); L.new(col_sock, mix.inputs[7])
    # цвет света: добавляем часть «сырого» освещения (тёплые лампы окрашивают)
    lit = N.new("ShaderNodeMix"); lit.data_type = "RGBA"; lit.blend_type = "MULTIPLY"
    g = N.new("ShaderNodeGroup"); g.node_tree = globals_group()
    L.new(g.outputs["LitMix"], lit.inputs[0])
    L.new(mix.outputs[2], lit.inputs[6]); L.new(s2r.outputs[0], lit.inputs[7])
    # rim (свет по краю)
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.25
    rr = N.new("ShaderNodeMath"); rr.operation = "GREATER_THAN"; rr.inputs[1].default_value = 0.72
    L.new(lw.outputs["Facing"], rr.inputs[0])
    rm = N.new("ShaderNodeMath"); rm.operation = "MULTIPLY"; rm.inputs[1].default_value = rim
    L.new(rr.outputs[0], rm.inputs[0])
    rm2 = N.new("ShaderNodeMath"); rm2.operation = "MULTIPLY"; L.new(rm.outputs[0], rm2.inputs[0]); L.new(ramp.outputs[0], rm2.inputs[1])
    add = N.new("ShaderNodeMix"); add.data_type = "RGBA"; add.blend_type = "ADD"
    L.new(rm2.outputs[0], add.inputs[0]); L.new(lit.outputs[2], add.inputs[6]); add.inputs[7].default_value = (1, 0.95, 0.85, 1)
    em = N.new("ShaderNodeEmission")
    L.new(add.outputs[2], em.inputs[0]); em.inputs[1].default_value = 1.0 + emit
    # блик
    if spec > 0:
        gl = N.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = 0.25
        s2 = N.new("ShaderNodeShaderToRGB"); L.new(gl.outputs[0], s2.inputs[0])
        b2 = N.new("ShaderNodeRGBToBW"); L.new(s2.outputs[0], b2.inputs[0])
        st = N.new("ShaderNodeMath"); st.operation = "GREATER_THAN"; st.inputs[1].default_value = 0.6
        L.new(b2.outputs[0], st.inputs[0])
        sm = N.new("ShaderNodeMath"); sm.operation = "MULTIPLY"; sm.inputs[1].default_value = spec
        L.new(st.outputs[0], sm.inputs[0])
        a2 = N.new("ShaderNodeMix"); a2.data_type = "RGBA"; a2.blend_type = "ADD"
        L.new(sm.outputs[0], a2.inputs[0]); L.new(add.outputs[2], a2.inputs[6]); a2.inputs[7].default_value = (1, 1, 1, 1)
        L.new(a2.outputs[2], em.inputs[0])
    L.new(em.outputs[0], out.inputs[0])
    m.diffuse_color = _lin(color)
    _mats[key] = m
    return m

def globals_group():
    ng = bpy.data.node_groups.get("ToonGlobal")
    if ng: return ng
    ng = bpy.data.node_groups.new("ToonGlobal", "ShaderNodeTree")
    ng.interface.new_socket("LitMix", in_out="OUTPUT", socket_type="NodeSocketFloat")
    o = ng.nodes.new("NodeGroupOutput"); v = ng.nodes.new("ShaderNodeValue"); v.name = "LitMix"; v.outputs[0].default_value = 0.85
    ng.links.new(v.outputs[0], o.inputs[0])
    return ng

def glow(name, color, strength=4.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_fake_user = True; m.use_nodes = True
    N = m.node_tree.nodes; N.clear()
    o = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission")
    e.inputs[0].default_value = _lin(color); e.inputs[1].default_value = strength
    m.node_tree.links.new(e.outputs[0], o.inputs[0]); m.diffuse_color = _lin(color)
    _mats[name] = m; return m

def outline_mat():
    if "Outline" in _mats: return _mats["Outline"]
    m = bpy.data.materials.new("Outline"); m.use_fake_user = True; m.use_nodes = True
    N = m.node_tree.nodes; N.clear()
    o = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission")
    e.inputs[0].default_value = (0.05, 0.035, 0.06, 1); e.inputs[1].default_value = 1
    m.node_tree.links.new(e.outputs[0], o.inputs[0])
    m.use_backface_culling = True
    m.diffuse_color = (0.05, 0.035, 0.06, 1)
    _mats["Outline"] = m; return m

def outline(ob, w=0.012):
    if ob.type != "MESH": return
    if "Outline" not in [m.name for m in ob.data.materials if m]:
        if len(ob.data.materials) == 0:
            ob.data.materials.append(toon("Default", (0.8, 0.8, 0.8)))
        ob.data.materials.append(outline_mat())
    mo = ob.modifiers.new("Outline", "SOLIDIFY")
    mo.thickness = w; mo.offset = 1; mo.use_flip_normals = True; mo.use_rim = False
    mo.material_offset = len(ob.data.materials) - 1

# ---------- примитивы ----------
def _link(ob, coll=None):
    (coll or bpy.context.scene.collection).objects.link(ob)
    return ob

def mesh_from_bm(name, bm, mat=None, coll=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    if mat: me.materials.append(mat)
    return _link(ob, coll)

def sphere(name, r=1.0, loc=(0, 0, 0), scale=(1, 1, 1), mat=None, seg=24, rings=12, coll=None, parent=None, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    ob = mesh_from_bm(name, bm, mat, coll)
    ob.location = loc; ob.scale = scale; ob.rotation_euler = rot
    if parent: ob.parent = parent
    return ob

def box(name, size=(1, 1, 1), loc=(0, 0, 0), mat=None, bevel=0.0, coll=None, parent=None, rot=(0, 0, 0), seg=3, smooth=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = V((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    ob = mesh_from_bm(name, bm, mat, coll, smooth=False)
    ob.location = loc; ob.rotation_euler = rot
    if bevel > 0:
        b = ob.modifiers.new("Bevel", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "NONE"
        b.harden_normals = False
        for p in ob.data.polygons: p.use_smooth = True if smooth is None else smooth
    if parent: ob.parent = parent
    return ob

def cyl(name, r=0.5, depth=1.0, loc=(0, 0, 0), mat=None, seg=24, coll=None, parent=None, rot=(0, 0, 0), r2=None, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=(r if r2 is None else r2), depth=depth)
    ob = mesh_from_bm(name, bm, mat, coll, smooth=False)
    for p in ob.data.polygons:
        p.use_smooth = abs(p.normal.z) < 0.9
    ob.location = loc; ob.rotation_euler = rot
    if bevel > 0:
        b = ob.modifiers.new("Bevel", "BEVEL"); b.width = bevel; b.segments = 2; b.limit_method = "ANGLE"
    if parent: ob.parent = parent
    return ob

def capsule(name, r, length, mat=None, coll=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), r_end=None, seg=16):
    """Капсула вниз от начала координат (0,0,0) → (0,0,-length)."""
    r_end = r if r_end is None else r_end
    bm = bmesh.new()
    rings = 8
    verts_rows = []
    # верхняя полусфера, цилиндр, нижняя полусфера
    profile = []
    for i in range(rings + 1):
        a = math.pi / 2 * (1 - i / rings)
        profile.append((r * math.cos(a), r * math.sin(a)))
    for i in range(rings + 1):
        a = math.pi / 2 * (i / rings)
        profile.append((r_end * math.cos(a), -length - r_end * math.sin(a)))
    for (pr, pz) in profile:
        row = []
        for k in range(seg):
            t = 2 * math.pi * k / seg
            row.append(bm.verts.new((pr * math.cos(t), pr * math.sin(t), pz)))
        verts_rows.append(row)
    for a, b in zip(verts_rows[:-1], verts_rows[1:]):
        for k in range(seg):
            f = (a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k])
            try: bm.faces.new(f)
            except Exception: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_from_bm(name, bm, mat, coll)
    ob.location = loc; ob.rotation_euler = rot
    if parent: ob.parent = parent
    return ob

def torus(name, R=0.5, r=0.05, loc=(0, 0, 0), mat=None, coll=None, parent=None, rot=(0, 0, 0), seg=32, arc=1.0):
    bm = bmesh.new()
    rows = []
    n = seg if arc >= 1 else int(seg * arc) + 1
    for i in range(n):
        a = 2 * math.pi * arc * i / (seg if arc >= 1 else (n - 1))
        c = V((R * math.cos(a), R * math.sin(a), 0))
        row = []
        for k in range(10):
            t = 2 * math.pi * k / 10
            d = V((math.cos(a), math.sin(a), 0)) * (r * math.cos(t)) + V((0, 0, r * math.sin(t)))
            row.append(bm.verts.new(c + d))
        rows.append(row)
    pairs = list(zip(rows[:-1], rows[1:])) + ([(rows[-1], rows[0])] if arc >= 1 else [])
    for a, b in pairs:
        for k in range(10):
            bm.faces.new((a[k], a[(k + 1) % 10], b[(k + 1) % 10], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_from_bm(name, bm, mat, coll)
    ob.location = loc; ob.rotation_euler = rot
    if parent: ob.parent = parent
    return ob

def empty(name, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), coll=None):
    e = bpy.data.objects.new(name, None); e.empty_display_size = 0.1
    _link(e, coll); e.location = loc; e.rotation_euler = rot
    if parent: e.parent = parent
    return e

def subsurf(ob, lv=2):
    m = ob.modifiers.new("Sub", "SUBSURF"); m.levels = lv; m.render_levels = lv
    return ob

# ---------- анимация ----------
def key(ob, path, frame, value=None, interp=None, index=-1):
    if value is not None:
        if index >= 0:
            getattr(ob, path)[index] = value
        else:
            setattr(ob, path, value)
    ob.keyframe_insert(path, frame=frame, index=index)
    if interp:
        for fc in fcurves(ob):
            if fc.data_path == path:
                for kp in fc.keyframe_points:
                    if abs(kp.co.x - frame) < 0.01: kp.interpolation = interp

def fcurves(idb):
    ad = idb.animation_data
    if not ad or not ad.action: return []
    act = ad.action
    r = []
    for layer in getattr(act, "layers", []):
        for st in layer.strips:
            for bag in st.channelbags:
                r.extend(bag.fcurves)
    if not r and hasattr(act, "fcurves"):
        try: r = list(act.fcurves)
        except Exception: pass
    return r

def vis(ob, spans, total, children=True):
    """spans = [(f0,f1),...] — объект виден только в этих кадрах (включительно)."""
    objs = [ob] + (list(ob.children_recursive) if children else [])
    for o in objs:
        o.hide_render = True; o.keyframe_insert("hide_render", frame=1)
        o.hide_viewport = False
        for f0, f1 in spans:
            o.hide_render = False; o.keyframe_insert("hide_render", frame=f0)
            o.hide_render = True; o.keyframe_insert("hide_render", frame=f1 + 1)
        for fc in fcurves(o):
            if fc.data_path == "hide_render":
                for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"

def ease(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
