# Эффекты: мультяшный дым (клубы), дымка (объём), слои воздуха, гигантская крышка, стрелки тёплого воздуха, снегопад, пар над чаем.
import bpy, bmesh, math, random
from mathutils import Vector as V
from . import toon as T
D = math.radians

def smoke_mat(name="SmokePuff", col=(0.62, 0.6, 0.62)):
    return T.toon(name, col, shadow=(0.45, 0.45, 0.6), spec=0, rim=0.35)

def puff_mesh():
    me = bpy.data.meshes.get("PuffMesh")
    if me: return me
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    rnd = random.Random(1)
    for v in bm.verts:
        v.co *= 1.0 + 0.12 * math.sin(v.co.x * 5 + 1) * math.cos(v.co.y * 4)
    me = bpy.data.meshes.new("PuffMesh"); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return me

def smoke_source(name, origin, modes, frames, n=12, life=90, size=0.5, grow=3.0, coll=None, mat=None, seed=0, step=3, outline=True):
    """Клубы дыма из точки origin. modes(f) -> dict(kind='up'|'lid'|'wind', lid_z, wind=V, rise=скорость).
    frames: список (f0,f1) — когда считать ключи (в другие кадры клубы скрыты)."""
    rnd = random.Random(seed)
    mat = mat or smoke_mat()
    me = puff_mesh().copy(); me.name = name + "_mesh"
    me.materials.append(mat)
    if outline: me.materials.append(T.outline_mat())
    puffs = []
    for i in range(n):
        ob = bpy.data.objects.new(f"{name}_p{i}", me.copy() if False else me)
        (coll or bpy.context.scene.collection).objects.link(ob)
        if outline:
            # модификатор-обводка на каждом (общий меш — материал уже есть)
            mo = ob.modifiers.new("Outline", "SOLIDIFY"); mo.thickness = 0.04; mo.offset = 1; mo.use_flip_normals = True; mo.material_offset = 1
        off = i * life / n
        dx, dy = rnd.uniform(-1, 1), rnd.uniform(-1, 1)
        szk = rnd.uniform(0.7, 1.35)
        spin = rnd.uniform(-1, 1)
        ob.hide_render = True; ob.keyframe_insert("hide_render", frame=1)
        for (f0, f1) in frames:
            ob.hide_render = False; ob.keyframe_insert("hide_render", frame=f0)
            ob.hide_render = True; ob.keyframe_insert("hide_render", frame=f1 + 1)
            prev_age = None
            for f in range(f0, f1 + 1, step):
                age = ((f + off + seed * 13) % life) / life   # 0..1
                M = modes(f)
                p, s = _puff_pos(origin, age, M, dx, dy, size * szk, grow)
                if prev_age is not None and age < prev_age:
                    # «перерождение»: прыжок скрыт нулевым размером
                    ob.scale = (0.001,) * 3; ob.keyframe_insert("scale", frame=f - 1)
                    ob.location = p; ob.keyframe_insert("location", frame=f - 1)
                ob.location = p; ob.keyframe_insert("location", frame=f)
                ob.scale = (s, s, s * 0.9); ob.keyframe_insert("scale", frame=f)
                ob.rotation_euler = (0, 0, spin * f * 0.02); ob.keyframe_insert("rotation_euler", frame=f)
                prev_age = age
        for fc in T.fcurves(ob):
            if fc.data_path == "hide_render":
                for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
            else:
                for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
        puffs.append(ob)
    return puffs

def _puff_pos(o, age, M, dx, dy, size, grow):
    kind = M.get("kind", "up")
    rise = M.get("rise", 14.0)
    s = size * (0.25 + grow * age ** 0.7) if age > 0.04 else size * age / 0.04 * 0.3
    if age > 0.85: s *= max(0.001, (1 - age) / 0.15)
    if kind == "up":
        z = o.z + rise * age
        k = min(1.0, rise / 10.0)
        sway = 1.6 * age * k
        return V((o.x + dx * sway + 4.0 * age * age * M.get("drift", 0.6) * k, o.y + dy * sway, z)), s
    if kind == "lid":
        H = M["lid_z"] - 0.6 * size * grow
        h = H - o.z
        t_up = min(1.0, (rise * age) / max(h, 0.1))
        z = o.z + h * t_up
        r = 0.0
        if t_up >= 1.0:
            extra = age - h / rise
            r = extra * rise * 1.6
            z = H - extra * 3.0 * M.get("sink", 0.6)
        ang = math.atan2(dy, dx)
        return V((o.x + math.cos(ang) * (r + 0.3 * age), o.y + math.sin(ang) * (r + 0.3 * age), z)), s * (1.0 + (0.15 if t_up >= 1 else 0))
    if kind == "wind":
        w = M.get("wind", V((1, 0, 0)))
        z = o.z + rise * 0.35 * age
        return V((o.x + w.x * age * 30 + dx * age, o.y + w.y * age * 30 + dy * age, z)), s
    return o, s

def fog_box(name, center, size, color=(0.55, 0.52, 0.5), coll=None):
    ob = T.box(name, size, center, None, coll=coll)
    m = bpy.data.materials.new(name + "_vol"); m.use_nodes = True; m.use_fake_user = True
    N = m.node_tree.nodes; N.clear()
    o = N.new("ShaderNodeOutputMaterial"); pv = N.new("ShaderNodeVolumePrincipled")
    pv.inputs["Color"].default_value = (*color, 1); pv.inputs["Density"].default_value = 0.02
    pv.inputs["Anisotropy"].default_value = 0.3
    # плотность выше у земли
    tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ")
    m.node_tree.links.new(tc.outputs["Generated"], sep.inputs[0])
    mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = 0.0; mr.inputs[2].default_value = 1.0; mr.inputs[3].default_value = 1.0; mr.inputs[4].default_value = 0.15
    m.node_tree.links.new(sep.outputs[2], mr.inputs[0])
    val = N.new("ShaderNodeValue"); val.name = "Dens"; val.outputs[0].default_value = 0.02
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    m.node_tree.links.new(mr.outputs[0], mul.inputs[0]); m.node_tree.links.new(val.outputs[0], mul.inputs[1])
    m.node_tree.links.new(mul.outputs[0], pv.inputs["Density"])
    rgb = N.new("ShaderNodeRGB"); rgb.name = "Col"; rgb.outputs[0].default_value = (*color, 1)
    m.node_tree.links.new(rgb.outputs[0], pv.inputs["Color"])
    m.node_tree.links.new(pv.outputs[0], o.inputs["Volume"])
    ob.data.materials.append(m)
    ob.visible_shadow = False
    return ob, m

def fog_keys(m, keys):
    """keys = [(frame, density, (r,g,b) or None)]"""
    v = m.node_tree.nodes["Dens"].outputs[0]; c = m.node_tree.nodes["Col"].outputs[0]
    for f, d, col in keys:
        v.default_value = d; v.keyframe_insert("default_value", frame=f)
        if col:
            c.default_value = (*col, 1); c.keyframe_insert("default_value", frame=f)

def layer_mat(name, color, alpha=0.35, strength=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_fake_user = True
    N = m.node_tree.nodes; N.clear()
    o = N.new("ShaderNodeOutputMaterial"); tr = N.new("ShaderNodeBsdfTransparent"); em = N.new("ShaderNodeEmission")
    em.inputs[0].default_value = (*color, 1); em.inputs[1].default_value = strength
    mx = N.new("ShaderNodeMixShader"); val = N.new("ShaderNodeValue"); val.name = "Alpha"; val.outputs[0].default_value = alpha
    # край ярче (френель)
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.5
    add = N.new("ShaderNodeMath"); add.operation = "MULTIPLY_ADD"
    m.node_tree.links.new(lw.outputs["Facing"], add.inputs[0]); add.inputs[1].default_value = 0.5
    m.node_tree.links.new(val.outputs[0], add.inputs[2])
    mn = N.new("ShaderNodeMath"); mn.operation = "MULTIPLY"
    m.node_tree.links.new(add.outputs[0], mn.inputs[0]); m.node_tree.links.new(val.outputs[0], mn.inputs[1])
    mn2 = N.new("ShaderNodeMath"); mn2.operation = "MULTIPLY"; mn2.inputs[1].default_value = 2.0
    m.node_tree.links.new(mn.outputs[0], mn2.inputs[0])
    m.node_tree.links.new(mn2.outputs[0], mx.inputs[0])
    m.node_tree.links.new(tr.outputs[0], mx.inputs[1]); m.node_tree.links.new(em.outputs[0], mx.inputs[2])
    m.node_tree.links.new(mx.outputs[0], o.inputs[0])
    m.surface_render_method = "BLENDED"
    m.use_backface_culling = False
    return m

def alpha_keys(m, keys):
    v = m.node_tree.nodes["Alpha"].outputs[0]
    for f, a in keys:
        v.default_value = a; v.keyframe_insert("default_value", frame=f)

def lid(name, R=26.0, coll=None):
    """Гигантская стеклянная крышка от кастрюли: купол + металлический обод + ручка."""
    root = T.empty(name, (0, 0, 60), coll=coll)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1.0)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 0.0], context="VERTS")
    me = bpy.data.meshes.new(name + "_dome"); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    dome = bpy.data.objects.new(name + "_dome", me); (coll or bpy.context.scene.collection).objects.link(dome)
    dome.parent = root; dome.scale = (R, R, R * 0.22)
    gm = bpy.data.materials.new("LidGlass"); gm.use_nodes = True; gm.use_fake_user = True
    N = gm.node_tree.nodes; N.clear()
    o = N.new("ShaderNodeOutputMaterial"); tr = N.new("ShaderNodeBsdfTransparent"); em = N.new("ShaderNodeEmission")
    em.inputs[0].default_value = (0.75, 0.88, 1.0, 1); em.inputs[1].default_value = 1.4
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.35
    # полоски-блики
    tc = N.new("ShaderNodeTexCoord"); wv = N.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 1.2; wv.bands_direction = "DIAGONAL"
    gm.node_tree.links.new(tc.outputs["Object"], wv.inputs["Vector"])
    gt = N.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.975
    gm.node_tree.links.new(wv.outputs[1], gt.inputs[0])
    mx_ = N.new("ShaderNodeMath"); mx_.operation = "MAXIMUM"
    gm.node_tree.links.new(lw.outputs["Facing"], mx_.inputs[0]); gm.node_tree.links.new(gt.outputs[0], mx_.inputs[1])
    val = N.new("ShaderNodeValue"); val.name = "Alpha"; val.outputs[0].default_value = 0.0
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.use_clamp = True
    gm.node_tree.links.new(mx_.outputs[0], mul.inputs[0]); gm.node_tree.links.new(val.outputs[0], mul.inputs[1])
    mix = N.new("ShaderNodeMixShader")
    gm.node_tree.links.new(mul.outputs[0], mix.inputs[0]); gm.node_tree.links.new(tr.outputs[0], mix.inputs[1]); gm.node_tree.links.new(em.outputs[0], mix.inputs[2])
    gm.node_tree.links.new(mix.outputs[0], o.inputs[0])
    gm.surface_render_method = "BLENDED"; gm.use_backface_culling = False
    me.materials.append(gm)
    dome.visible_shadow = False
    metal = T.toon("LidMetal", (0.8, 0.82, 0.88), spec=0.9, rim=0.5)
    rim = T.torus(name + "_rim", R, 0.55, (0, 0, 0), metal, parent=root, seg=96, coll=coll); T.outline(rim, 0.1)
    T.outline(T.cyl(name + "_knobbase", 1.8, 0.6, (0, 0, R * 0.22 + 0.2), metal, parent=root, coll=coll), 0.08)
    knob = T.sphere(name + "_knob", 2.2, (0, 0, R * 0.22 + 1.5), (1, 1, 0.55), T.toon("LidKnob", (0.12, 0.12, 0.14), spec=0.6), parent=root, coll=coll); T.outline(knob, 0.1)
    return root, gm

def arrow(name, color, coll=None, scale=1.0):
    root = T.empty(name, coll=coll)
    m = T.toon(name + "_m", color, spec=0.3, emit=0.6)
    s = T.cyl(name + "_shaft", 0.25 * scale, 1.6 * scale, (0, 0, 0.8 * scale), m, parent=root, coll=coll); T.outline(s, 0.04)
    h = T.cyl(name + "_head", 0.6 * scale, 0.9 * scale, (0, 0, 2.0 * scale), m, r2=0.0, parent=root, coll=coll); T.outline(h, 0.04)
    return root

def snowfall(name, center, size, f0, f1, count=1500, wind=(0, 0, 0), coll=None, seed=1):
    """Снег частицами: эмиттер-плоскость над областью, частица — маленькая сфера."""
    em = T.box(name, (size[0], size[1], 0.1), (center[0], center[1], center[2]), None, coll=coll)
    flake = T.sphere(name + "_flake", 0.05, (0, 0, -200), (1, 1, 1), T.toon("Flake", (1, 1, 1), emit=0.4, spec=0), coll=coll, seg=6, rings=4)
    ps = em.modifiers.new("PS", "PARTICLE_SYSTEM").particle_system
    st = ps.settings
    st.count = count; st.frame_start = f0 - 60; st.frame_end = f1; st.lifetime = 120
    st.emit_from = "FACE"; st.normal_factor = 0.0; st.object_align_factor = (wind[0], wind[1], -2.5 + wind[2])
    st.effector_weights.gravity = 0.05
    st.brownian_factor = 0.4
    st.render_type = "OBJECT"; st.instance_object = flake; st.particle_size = 1.0; st.size_random = 0.6
    st.use_rotations = False
    ps.seed = seed
    em.show_instancer_for_render = False
    return em, flake

def steam(name, origin, f_spans, coll=None, n=8, scale=0.04, height=0.35, seed=0):
    """Пар над кружкой: белые полупрозрачные клубочки."""
    m = T.toon("Steam", (0.97, 0.97, 1.0), shadow=(0.8, 0.82, 0.95), spec=0, rim=0.3, emit=0.15)
    return smoke_source(name, origin, lambda f: {"kind": "up", "rise": height, "drift": 0.02}, f_spans, n=n, life=60, size=scale, grow=2.0,
                        coll=coll, mat=m, seed=seed, step=2, outline=False)
