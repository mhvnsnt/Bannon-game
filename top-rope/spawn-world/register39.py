# Blender world asset preparation: blender -b -P register39.py -- input.fbx /workspace/guest.glb
import sys,bpy,shutil
src,dst=sys.argv[-2:]
if src.lower().endswith('.glb'):shutil.copyfile(src,dst)
else:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 if src.lower().endswith('.fbx'):bpy.ops.import_scene.fbx(filepath=src,use_anim=True,ignore_leaf_bones=False)
 else:bpy.ops.import_scene.gltf(filepath=src)
 assert any(o.type=='ARMATURE' for o in bpy.context.scene.objects)
 bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_skins=True,export_morph=True,export_animations=True,export_def_bones=False,export_all_influences=True)
