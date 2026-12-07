import bpy
import os
import math
from mathutils import Vector

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../public/models"))

def material(name, color, metallic=0.0, roughness=0.6):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return m

WOOD = material("Weapon wood", (0.22, 0.11, 0.045))
LEATHER = material("Weapon leather", (0.08, 0.035, 0.018))
IRON = material("Weapon iron", (0.23, 0.26, 0.29), 0.8, 0.3)
STEEL = material("Weapon steel", (0.55, 0.60, 0.66), 0.9, 0.2)
BRONZE = material("Weapon bronze", (0.55, 0.25, 0.08), 0.75, 0.3)
GOLD = material("Weapon brass", (0.65, 0.40, 0.10), 0.8, 0.25)
GLOW = material("Lantern glow", (1.0, 0.35, 0.04), 0.0, 0.3)

def reset(name):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for block in list(datablocks):
            if block.users == 0 and block.name not in {m.name for m in (WOOD, LEATHER, IRON, STEEL, BRONZE, GOLD, GLOW)}:
                datablocks.remove(block)
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    return root

def cube(root, name, loc, scale, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = o.modifiers.new("small bevel", "BEVEL"); mod.width = bevel; mod.segments = 1
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.materials.append(mat); o.parent = root; return o

def cyl(root, name, loc, radius, depth, mat, vertices=8, rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot or (0,0,0))
    o = bpy.context.object; o.name = name; o.data.materials.append(mat); o.parent = root; return o

def cone(root, name, loc, r1, r2, depth, mat, vertices=6, rot=None):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot or (0,0,0))
    o = bpy.context.object; o.name = name; o.data.materials.append(mat); o.parent = root; return o

def torus(root, name, loc, major, minor, mat, rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=12, minor_segments=5, location=loc, rotation=rot or (0,0,0))
    o = bpy.context.object; o.name = name; o.data.materials.append(mat); o.parent = root; return o

def blade(root, name, length, width, mat):
    # A tapered, double-edged blade with a readable point, standing on the grip axis.
    verts = [(-width/2,0,-0.025),(width/2,0,-0.025),(width*0.32,length*0.82,-0.025),(0,length,-0.025),(-width*0.32,length*0.82,-0.025),
             (-width/2,0,0.025),(width/2,0,0.025),(width*0.32,length*0.82,0.025),(0,length,0.025),(-width*0.32,length*0.82,0.025)]
    faces = [(0,1,2,3,4),(9,8,7,6,5),(0,5,6,1),(1,6,7,2),(2,7,8,3),(3,8,9,4),(4,9,5,0)]
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.materials.append(mat)
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.parent=root; return o

def make(name, kind):
    print("BUILD", name, flush=True)
    root=reset(name)
    if kind in ("sword","greatsword","dagger"):
        big=kind=="greatsword"; dagger=kind=="dagger"; grip=0.15 if dagger else (0.34 if big else 0.22)
        cyl(root,"grip",(0,grip/2,0),0.025 if not big else 0.035,grip,LEATHER)
        cube(root,"guard",(0,grip+0.035,0),(0.12 if big else 0.09,0.018,0.025),GOLD,0.01)
        blade(root,"blade",1.15 if big else (0.32 if dagger else 0.82),0.095 if big else (0.055 if dagger else 0.07),STEEL)
    elif kind=="axe":
        cyl(root,"haft",(0,0.38,0),0.025,0.8,WOOD)
        cube(root,"axe head",(0,0.78,0.04),(0.025,0.16,0.18),IRON,0.02)
        cone(root,"axe edge",(0,0.78,0.21),0.13,0.02,0.28,STEEL,8,(math.pi/2,0,0))
    elif kind=="mace":
        cyl(root,"haft",(0,0.3,0),0.025,0.6,WOOD)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=0.11,location=(0,0.68,0)); o=bpy.context.object; o.name="mace head"; o.data.materials.append(IRON); o.parent=root
        for i in range(6):
            a=i*math.tau/6; cone(root,"mace fluke",(math.cos(a)*0.11,0.68,math.sin(a)*0.11),0.035,0,0.16,STEEL,5,(0,-a,math.pi/2))
    elif kind=="spear":
        cyl(root,"shaft",(0,0.65,0),0.018,1.3,WOOD)
        cone(root,"spear head",(0,1.42,0),0.055,0,0.32,STEEL,5)
    elif kind=="pick":
        cyl(root,"haft",(0,0.34,0),0.025,0.68,WOOD)
        cyl(root,"pick head",(0,0.73,0),0.025,0.48,IRON,6,(0,math.pi/2,0))
    elif kind in ("club","bigclub"):
        depth=1.18 if kind=="bigclub" else 0.7; cyl(root,"club",(0,depth/2,0),0.07 if kind=="bigclub" else 0.045,depth,WOOD,7)
        for y in ([0.9,1.0,1.1] if kind=="bigclub" else [0.68]): cone(root,"iron stud",(0,y,0.08),0.035,0,0.12,IRON,5,(math.pi/2,0,0))
    elif kind=="musket":
        cube(root,"stock",(0,0.46,0),(0.045,0.46,0.055),WOOD,0.02); cyl(root,"barrel",(0,1.02,0.02),0.018,0.55,IRON,6); cube(root,"lock",(0,0.78,0.07),(0.05,0.07,0.025),GOLD,0.01)
    elif kind=="hammer":
        cyl(root,"handle",(0,0.25,0),0.022,0.5,WOOD); cube(root,"hammer head",(0,0.56,0),(0.13,0.07,0.07),IRON,0.015)
    elif kind=="shield":
        cyl(root,"shield",(0,0,0),0.34,0.07,WOOD,12,(math.pi/2,0,0)); torus(root,"rim",(0,0,0),0.31,0.025,IRON,(math.pi/2,0,0)); cyl(root,"boss",(0,0,0.06),0.07,0.06,GOLD,8,(math.pi/2,0,0))
    elif kind=="lantern":
        cube(root,"lantern",(0,0,0),(0.08,0.1,0.08),GLOW,0.01); torus(root,"handle",(0,0.14,0),0.08,0.012,IRON)
    bpy.context.view_layer.update()
    # Blender's glTF exporter rotates Z-up into the engine's Y-up frame, so the
    # source Z extent becomes the asset-gate Y extent.
    low = min((obj.matrix_world @ Vector(corner)).z for obj in root.children_recursive if obj.type == "MESH" for corner in obj.bound_box)
    for obj in root.children_recursive:
        if obj.type == "MESH":
            for vertex in obj.data.vertices:
                vertex.co.z -= low
    bpy.context.view_layer.update()
    low = min((obj.matrix_world @ Vector(corner)).z for obj in root.children_recursive if obj.type == "MESH" for corner in obj.bound_box)
    for obj in root.children_recursive:
        if obj.type == "MESH":
            obj.matrix_world.translation.z -= low
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name+".glb"), export_format="GLB", use_selection=False, export_apply=True)

print("START BUILDS", flush=True)
for name, kind in [("shared_weapon_sword_a","sword"),("shared_weapon_greatsword_a","greatsword"),("shared_weapon_dagger_a","dagger"),("shared_weapon_axe_a","axe"),("shared_weapon_mace_a","mace"),("shared_weapon_spear_a","spear"),("shared_weapon_pick_a","pick"),("shared_weapon_club_a","club"),("shared_weapon_bigclub_a","bigclub"),("shared_weapon_musket_a","musket"),("shared_weapon_hammer_a","hammer"),("shared_weapon_shield_a","shield"),("shared_weapon_lantern_a","lantern")]: make(name,kind)
