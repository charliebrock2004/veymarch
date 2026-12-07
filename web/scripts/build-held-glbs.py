"""Builds the held weapon and tool models in web/public/models (shared_held_*.glb) from CC0 source packs.

Run with Blender's Python module (pip install bpy) and the extracted source packs in SRC (see SOURCES below):
    SRC=/path/to/sources python3 -I web/scripts/build-held-glbs.py [name ...]

For every model the script:
  1. imports one object from a source pack and bakes its transform;
  2. stands it on +Y (the engine's held-item axis: grip at the bottom, business end up), with the widest cross-section
     along X (along Z for axes), centred on X/Z with its lowest point at y = 0 (the asset gate's pivot rule);
  3. scales it so that it is `length` metres long and triangulates it;
  4. bakes the source's colour map into vertex colours (no texture image is shipped, so there is nothing for the KTX2
     rule to object to) and splits the faces by the source's metallic map into two materials: "metal", whose vertex
     colour is neutral light so the game can tint it by tier, and "trim" (wood, leather, brass) which keeps its colour.
The sources are not committed; Docs/art/ASSET_REGISTER.csv and THIRD-PARTY-NOTICES.md record where each came from.
"""
import os
import sys
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector

SRC = os.environ.get("SRC", "")
OUT = os.environ.get("OUT") or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/models"))

# Source packs, all CC0-1.0. 3dassets (AI-generated, CC0 1.0 per the pack) are the GLBs under vendor-assets/3dassets/weapons/ on the
# assets/free-packs branch ("Swords, Shields and Melee Arms", https://3dassets.dev); the OpenGameArt packs below are hand-made, with
# the licence read from each page (licence checked 2026-12-07); folder = where each is extracted under SRC.
#   melee      Tedium Interactive, "Melee Weapons"               https://opengameart.org/content/melee-weapons-0
#   swords     CC0 Game Assets, "3D swords lowpol (CC0)"          https://opengameart.org/content/3d-swords-lowpol-cc0
#   tools      SirDraco65, "Set of 18 PBR Tools"                  https://opengameart.org/content/set-of-18-pbr-tools
#   axe        Yevhen Ishchenko, "Low poly axe"                   https://opengameart.org/content/low-poly-axe-3
#   kite/round Lucian Pavel, "Kite Shield 1" / "Round Shield 1"   https://opengameart.org/content/kite-shield-1 , /round-shield-1
MELEE = ("melee_20weapons_2/weapons.fbx", "melee_20weapons_2/metal-wood.png", "melee_20weapons_2/metal-wood_specular.png")


def w3(name):
    """a 3dassets GLB under SRC/w3/: material colours, no textures; steel and iron parts are the tintable metal"""
    return (f"w3/{name}.glb",)


def tool(n):
    return ("Tools_20Pack/fbx/Tools Pack Low-Poly LODS FBX.fbx", f"Tools_20Pack/tex/{n}_diffuse.png", f"Tools_20Pack/tex/{n}_metallic.png")


# name -> (source files, object name, length in metres, family) ; family decides the cross-section axis
G = {"tris": 1400}
SPECS = {
    # swords: tier looks (see SWORD_BY_ID in src/game/play/weapons.ts)
    "sword_a": (w3("knightly-arming-sword-b557e86c"), None, 0.95, "blade", G),
    "sword_b": (w3("ring-pommel-sword-7ea4fa7d"), None, 0.9, "blade", G),
    "sword_c": (w3("arming-sword-38b19f2b"), None, 0.95, "blade", G),
    "sword_d": (w3("longsword-39b030d0"), None, 1.05, "blade", G),
    "sword_e": (w3("falchion-0854c2af"), None, 0.95, "blade", G),
    "sword_f": (w3("grosse-messer-f6e74508"), None, 0.95, "blade", G),
    "sword_g": (w3("bastard-sword-10675c11"), None, 1.0, "blade", G),
    "sword_h": (w3("coronation-arming-sword-40340fcf"), None, 0.97, "blade", G),
    "sword_i": (w3("cutlass-eb189908"), None, 0.92, "blade", G),
    "greatsword_a": (w3("zweihander-a80d138f"), None, 1.45, "blade", G),
    "greatsword_b": (w3("greatsword-8fe90729"), None, 1.4, "blade", G),
    "dagger_a": (w3("rondel-dagger-8ac725d0"), None, 0.43, "blade", G),
    "dagger_b": (w3("baselard-dagger-d07d114e"), None, 0.45, "blade", G),
    "dagger_c": (w3("seax-fd07fefe"), None, 0.4, "blade", G),
    "waraxe_a": (w3("dane-axe-9fec51b6"), None, 1.0, "axe", G),
    "waraxe_b": (w3("bearded-axe-1f257670"), None, 0.95, "axe", G),
    "mace_a": (w3("flanged-mace-f37a8bfa"), None, 0.74, "blade", G),
    "mace_b": (w3("knobbed-mace-0785d190"), None, 0.7, "blade", G),
    "spear_a": (w3("winged-spear-0e416a76"), None, 2.1, "blade", G),
    "spear_b": (w3("pike-16ec6bcc"), None, 2.3, "blade", G),
    "spear_c": (w3("glaive-57b96cbf"), None, 2.1, "blade", G),
    "spear_d": (w3("halberd-51cc2b29"), None, 2.0, "blade", G),
    "roundshield_a": (w3("round-shield-6c2a8164"), None, 0.66, "disc", G),
    "ironbound_a": (w3("round-shield-ironbound-46d29999"), None, 0.66, "disc", G),
    "buckler_a": (w3("buckler-wood-36f05695"), None, 0.42, "disc", {**G, "flipface": True}),
    "heater_a": (w3("heater-shield-81d557d5"), None, 0.8, "disc", {**G, "flipface": True}),
    "kite_a": (w3("kite-shield-2d0f381c"), None, 0.9, "disc", {**G, "flipface": True}),
    # tools and the club: OpenGameArt (hand-made, CC0)
    "axe_a": (tool("hatchet"), "Hatchet", 0.80, "axe", {"tris": 1400}),
    "pick_a": (tool("pickaxe"), "Pickaxe", 0.80, "blade", {"tris": 1400}),
    "club_a": (MELEE, "Club", 0.82, "blade"),
    "hammer_a": (tool("sledgehammer"), "Sledgehammer", 0.62, "axe", {"tris": 1400, "invert_metal": True}),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def pixels(path):
    img = bpy.data.images.load(os.path.join(SRC, path))
    w, h = img.size
    a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    return a


def sample(a, uv):
    h, w = a.shape[:2]
    x = np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int)
    y = np.clip((uv[:, 1] % 1.0) * h, 0, h - 1).astype(int)
    return a[y, x]


def build(name):
    files, objname, length, kind, *rest = SPECS[name]
    opt = rest[0] if rest else {}
    reset()
    glb = files[0].endswith(".glb")
    if glb:
        bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, files[0]))
    else:
        bpy.ops.import_scene.fbx(filepath=os.path.join(SRC, files[0]))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if glb and len(meshes) > 1:  # several parts (blade, guard, grip...) become one mesh with several material slots
        for o in meshes:
            o.data.transform(o.matrix_world)
            o.parent = None
            o.matrix_world = Matrix.Identity(4)
        bpy.ops.object.select_all(action="DESELECT")
        for o in meshes:
            o.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.join()
        meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    obj = next((o for o in meshes if o.name == objname), None) if objname else meshes[0]
    if obj is None:
        raise SystemExit(f"{name}: no object {objname!r}; have {[o.name for o in meshes]}")
    for o in meshes:
        if o is not obj:
            bpy.data.objects.remove(o)
    obj.parent = None
    me = obj.data
    me.transform(obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    # triangulate
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris(quad_method="BEAUTY")
    bpy.ops.object.mode_set(mode="OBJECT")

    if opt.get("subdivide"):  # more corners to sample the colour map at (shields: painted faces on few polygons)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.subdivide(number_cuts=opt["subdivide"], smoothness=0)
        bpy.ops.mesh.quads_convert_to_tris(quad_method="BEAUTY")
        bpy.ops.object.mode_set(mode="OBJECT")
    me.calc_loop_triangles()
    if opt.get("tris") and len(me.loop_triangles) > opt["tris"]:
        mod = obj.modifiers.new("decimate", "DECIMATE")
        mod.ratio = opt["tris"] / len(me.loop_triangles)
        bpy.ops.object.modifier_apply(modifier=mod.name)
        me = obj.data
    co = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
    ext = co.max(0) - co.min(0)
    # Target frame (Blender): +Z is length (the exporter turns it into glTF +Y), X is width, -Y is glTF +Z.
    if kind == "disc":
        thin = int(np.argmin(ext))
        rest = [i for i in range(3) if i != thin]
        tall = max(rest, key=lambda i: ext[i])
        wide = [i for i in rest if i != tall][0]
        off = co[:, thin] - np.median(co[:, thin])
        boss_high = abs(off.max()) > abs(off.min())  # the dome of the shield faces glTF +Z
        basis = np.zeros((3, 3))
        basis[0, wide] = 1.0
        basis[1, thin] = (-1.0 if boss_high else 1.0) * (-1.0 if opt.get("flipface") else 1.0)
        basis[2, tall] = 1.0
        # a pointed shield hangs point down: the wider end goes up
        tt, ww = co[:, tall], co[:, wide]
        lo_, hi_ = np.quantile(tt, [0.2, 0.8])
        if np.ptp(ww[tt >= hi_]) < np.ptp(ww[tt <= lo_]):
            basis[2, tall] = -1.0
        if np.linalg.det(basis) < 0:
            basis[0] *= -1
    else:
        long = int(np.argmax(ext))
        others = [i for i in range(3) if i != long]
        t = co[:, long]
        mid = np.median(co[:, others], axis=0)
        rad = np.linalg.norm(co[:, others] - mid, axis=1)
        lo, hi = np.quantile(t, [0.22, 0.78])
        head_is_high = rad[t >= hi].mean() >= rad[t <= lo].mean()
        if glb:  # authored parts: the business end is where the detail (vertices) is
            head_is_high = t.mean() < (t.max() + t.min()) / 2
        basis = np.zeros((3, 3))
        basis[2, long] = 1.0 if head_is_high != bool(opt.get("flip")) else -1.0
        wide = max(others, key=lambda i: ext[i])
        narrow = [i for i in others if i != wide][0]
        if kind == "axe":  # the head projects toward glTF +Z (Blender -Y)
            basis[1, wide], basis[0, narrow] = -1.0, 1.0
        else:
            basis[0, wide], basis[1, narrow] = 1.0, 1.0
        if np.linalg.det(basis) < 0:
            basis[0] *= -1
    new = co @ basis.T
    new *= length / (new[:, 2].max() - new[:, 2].min())
    new[:, 2] -= new[:, 2].min()
    # centre on the shaft axis (the bulk of the lowest third), or on the box for a shield
    if kind == "disc":
        c = (new.max(0) + new.min(0)) / 2
    else:
        c = np.median(new[new[:, 2] < new[:, 2].max() * 0.35], axis=0)
    new[:, 0] -= c[0]
    new[:, 1] -= c[1]
    for i, v in enumerate(me.vertices):
        v.co = Vector(new[i])
    me.update()
    n = len(me.loops)
    if glb:
        # material colours: steel and iron are the tintable metal (iron stays darker than steel), the rest keeps its colour
        slot_col = []
        for m_ in me.materials:
            b_ = m_.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
            slot_col.append((b_[0], b_[1], b_[2], m_.name))
        rgba = np.ones((n, 4), dtype=np.float32)
        face_metal = np.zeros(len(me.polygons), bool)
        for p in me.polygons:
            r, g, b_, nm = slot_col[p.material_index]
            metal_ = nm.split(".")[0] in ("steel", "iron")
            face_metal[p.index] = metal_
            c = np.array([r, g, b_]) if not metal_ else np.full(3, min(1.0, (0.2126 * r + 0.7152 * g + 0.0722 * b_) / 0.75))
            rgba[p.loop_start:p.loop_start + p.loop_total, :3] = c
    else:
        tex = pixels(files[1])
        met = pixels(files[2])
        uvl = me.uv_layers.active
        uv = np.zeros((n, 2), dtype=np.float32)
        uvl.data.foreach_get("uv", uv.ravel())
        col = sample(tex, uv)[:, :3].copy()
        col = np.where(col <= 0.04045, col / 12.92, ((col + 0.055) / 1.055) ** 2.4)  # image pixels are sRGB; glTF vertex colours are linear
        m = sample(met, uv)[:, :3].mean(1)
        ismetal_loop = (m > 0.45) != bool(opt.get("invert_metal"))
        lum = col @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
        me.calc_loop_triangles()
        face_metal = np.zeros(len(me.polygons), bool)
        for p in me.polygons:
            face_metal[p.index] = ismetal_loop[p.loop_start:p.loop_start + p.loop_total].mean() >= 0.5
        if ismetal_loop.any():
            top = np.quantile(lum[ismetal_loop], 0.97) or 1.0
            col[ismetal_loop] = np.clip((lum[ismetal_loop] / top)[:, None] * 0.9 + 0.1, 0, 1)
        rgba = np.ones((n, 4), dtype=np.float32)
        rgba[:, :3] = col
    attr = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    attr.data.foreach_set("color", rgba.ravel())
    me.color_attributes.active_color = attr

    def mat(label, metallic, rough):
        mm = bpy.data.materials.new(label)
        mm.use_nodes = True
        b = mm.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (1, 1, 1, 1)
        b.inputs["Metallic"].default_value = metallic
        b.inputs["Roughness"].default_value = rough
        return mm
    me.materials.clear()
    me.materials.append(mat("metal", 0.7, 0.4))
    me.materials.append(mat("trim", 0.05, 0.75))
    for p in me.polygons:
        p.material_index = 0 if face_metal[p.index] else 1
        p.use_smooth = True
    me.update()
    out = os.path.join(OUT, f"shared_held_{name}.glb" if not name.startswith("cand_") else f"{name}.glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True,
                              export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True,
                              export_yup=True, export_image_format="NONE", export_materials="EXPORT")
    print("built", out, "tris", sum(len(p.vertices) - 2 for p in me.polygons), "metal faces", int(face_metal.sum()), "of", len(face_metal), flush=True)


if __name__ == "__main__":
    want = [a for a in sys.argv[1:] if not a.startswith("-")] or [k for k in SPECS if not k.startswith("cand_")]
    for n in want:
        build(n)
