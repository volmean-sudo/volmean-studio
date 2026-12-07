bl_info = {
    "name": "Volmean Studio Importer",
    "author": "Volmean Studio",
    "version": (2, 3, 0),
    "blender": (3, 6, 0),
    "location": "View3D > Sidebar (N) > Volmean Studio",
    "description": "Import 2.5D VFX passes (ProRes 4444 or 16-bit PNGs + PBR) as relightable 3D planes with live controls.",
    "category": "Import-Export",
}

import os
import re
import bpy
from bpy.props import BoolProperty, FloatProperty, IntProperty, PointerProperty, StringProperty
from bpy.types import Operator, Panel, PropertyGroup


PASS_SLOTS = (
    ("albedo", "Base Color / Albedo", "sRGB"),
    ("depth", "Z-Depth", "Non-Color"),
    ("normal", "Normals", "Non-Color"),
    ("roughness", "Roughness (PBR)", "Non-Color"),
    ("metallic", "Metallic (PBR)", "Non-Color"),
    ("specular", "Specular (PBR)", "Non-Color"),
    ("lineart", "Line Art", "Non-Color"),
    ("ao", "Ambient Occlusion", "Non-Color"),
    ("emissive", "Emissive / Glow", "sRGB"),
    ("alpha", "Alpha Matte", "Non-Color"),
    ("clean_plate", "2.5D Clean-Plate BG", "sRGB"),
)

# Aliases so the add-on auto-detects both Volmean Studio exports AND Beeble.ai folders!
FOLDER_ALIASES = {
    "albedo": ("albedo", "BaseColor", "basecolor", "beauty", "Source"),
    "depth": ("depth", "Depth"),
    "normal": ("normal", "Normal"),
    "roughness": ("roughness", "Roughness"),
    "metallic": ("metallic", "Metallic"),
    "specular": ("specular", "Specular"),
    "lineart": ("lineart", "LineArt"),
    "ao": ("ao", "AO"),
    "emissive": ("emissive", "Emissive"),
    "alpha": ("alpha", "Alpha"),
    "clean_plate": ("clean_plate", "CleanPlate"),
}

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff", ".exr", ".tga"}
VIDEO_EXTS = {".mov", ".mp4", ".webm", ".mkv", ".avi", ".m4v"}


def _abs(path: str) -> str:
    return bpy.path.abspath(path) if path else ""


def _natural_key(name: str):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", name)]


def _count_png_sequence(first_file: str) -> int:
    folder = os.path.dirname(first_file)
    if not os.path.isdir(folder):
        return 1
    base_name = os.path.basename(first_file)
    stem, ext = os.path.splitext(base_name)
    m = re.match(r"^(.*?)(\d+)$", stem)
    if not m:
        return 1
    prefix = m.group(1)
    ext_l = ext.lower()
    matched = [
        f
        for f in os.listdir(folder)
        if os.path.splitext(f)[1].lower() == ext_l
        and re.match(r"^" + re.escape(prefix) + r"\d+$", os.path.splitext(f)[0])
    ]
    return max(1, len(matched))


def _load_pass_file(filepath: str, colorspace: str = "sRGB"):
    """Load either a video (.mov/.mp4) or image/image-sequence into a Blender Image datablock."""
    fpath = _abs(filepath)
    if not fpath or not os.path.isfile(fpath):
        return None, 1

    ext = os.path.splitext(fpath)[1].lower()
    img = bpy.data.images.load(fpath, check_existing=False)

    frame_count = 1
    if ext in VIDEO_EXTS:
        img.source = "MOVIE"
        try:
            frame_count = max(1, int(img.frame_duration))
        except Exception:
            frame_count = 1
    elif ext in IMAGE_EXTS:
        seq_count = _count_png_sequence(fpath)
        if seq_count > 1 and re.search(r"\d+$", os.path.splitext(os.path.basename(fpath))[0]):
            img.source = "SEQUENCE"
            frame_count = seq_count
        else:
            img.source = "FILE"
            frame_count = 1

    # Critical: prevent Blender from unpremultiplying edge alpha into displacement spikes
    try:
        img.alpha_mode = "NONE"
    except Exception:
        pass

    try:
        img.colorspace_settings.name = colorspace
    except Exception:
        pass

    return img, frame_count


def _detect_folder_passes(folder_path: str):
    """Auto-detect passes inside an Volmean Studio export folder OR Beeble.ai folder."""
    base = _abs(folder_path)
    if os.path.isfile(base):
        base = os.path.dirname(base)
    if not os.path.isdir(base):
        return {}, "Anime_Scene"

    scene_name = os.path.basename(base.rstrip("\\/")) or "Anime_Scene"
    png_dir = os.path.join(base, "png_16bit")
    prores_dir = os.path.join(base, "prores_4444")

    found = {}

    for key, aliases in FOLDER_ALIASES.items():
        # 1. Check png_16bit/<alias>/... (Volmean Studio 16-bit PNGs)
        for alias in aliases:
            p_sub = os.path.join(png_dir, alias)
            if os.path.isdir(p_sub):
                imgs = sorted(
                    [f for f in os.listdir(p_sub) if os.path.splitext(f)[1].lower() in IMAGE_EXTS],
                    key=_natural_key,
                )
                if imgs:
                    found[key] = os.path.join(p_sub, imgs[0])
                    break
        if key in found:
            continue

        # 2. Check direct subfolders <base>/<alias>/... (Beeble.ai layout: BaseColor/, Normal/, Roughness/...)
        for alias in aliases:
            b_sub = os.path.join(base, alias)
            if os.path.isdir(b_sub):
                imgs = sorted(
                    [f for f in os.listdir(b_sub) if os.path.splitext(f)[1].lower() in IMAGE_EXTS],
                    key=_natural_key,
                )
                if imgs:
                    found[key] = os.path.join(b_sub, imgs[0])
                    break
        if key in found:
            continue

        # 3. Check prores_4444/*_<alias>.mov
        if os.path.isdir(prores_dir):
            for alias in aliases:
                a_low = alias.lower()
                for fname in sorted(os.listdir(prores_dir)):
                    low = fname.lower()
                    if low.endswith(f"_{a_low}.mov") or low == f"{a_low}.mov":
                        found[key] = os.path.join(prores_dir, fname)
                        break
                if key in found:
                    break
        if key in found:
            continue

        # 4. Flat files directly inside selected folder
        for alias in aliases:
            a_low = alias.lower()
            for fname in sorted(os.listdir(base)):
                full = os.path.join(base, fname)
                if not os.path.isfile(full):
                    continue
                stem, ext = os.path.splitext(fname)
                low_stem = stem.lower()
                if ext.lower() in (VIDEO_EXTS | IMAGE_EXTS):
                    if low_stem == a_low or low_stem.endswith(f"_{a_low}") or low_stem.startswith(f"{a_low}_"):
                        found[key] = full
                        break
            if key in found:
                break

    return found, scene_name


def _setup_image_node(nodes, img, label: str, frame_count: int, loc):
    if img is None:
        return None
    node = nodes.new("ShaderNodeTexImage")
    node.image = img
    node.label = label
    node.name = label
    node.extension = "EXTEND"
    node.location = loc
    if img.source in ("SEQUENCE", "MOVIE"):
        node.image_user.frame_duration = max(1, frame_count)
        node.image_user.frame_start = 1
        node.image_user.use_auto_refresh = True
        node.image_user.use_cyclic = True
    return node


def _add_color_mix(nodes, links, blend_type: str, factor: float, col_a, col_b, label: str, loc):
    """Blender 3.6 / 4.x / 5.x safe RGBA Mix node."""
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = blend_type
    mix.clamp_result = True
    mix.label = label
    mix.name = label
    mix.location = loc
    mix.inputs[0].default_value = factor
    rgba_in = [s for s in mix.inputs if s.type == "RGBA"]
    rgba_out = [s for s in mix.outputs if s.type == "RGBA"]
    links.new(col_a, rgba_in[0])
    links.new(col_b, rgba_in[1])
    return rgba_out[0]


def _build_25d_plane(context, pass_files: dict, scene_name: str, props):
    """Create a relightable 2.5D displaced plane from pass file paths without disturbing existing lights."""
    loaded = {}
    max_frames = 1
    img_w, img_h = 1920, 1080

    for key, _, cspace in PASS_SLOTS:
        fpath = pass_files.get(key, "")
        if fpath:
            img, fcount = _load_pass_file(fpath, cspace)
            if img is not None:
                loaded[key] = img
                max_frames = max(max_frames, fcount)
                if img.size[0] > 0 and img.size[1] > 0:
                    img_w, img_h = int(img.size[0]), int(img.size[1])

    if not loaded:
        return None, "No valid pass files found."

    scene = context.scene
    if props.match_timeline and max_frames > 1:
        scene.frame_start = 1
        scene.frame_end = max(scene.frame_end, max_frames)

    aspect = img_w / float(max(1, img_h))
    plane_h = 2.0
    plane_w = plane_h * aspect

    try:
        if context.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
    except Exception:
        pass

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, 0.0, plane_h * 0.5))
    plane = context.active_object
    plane.name = f"{scene_name}_25D"
    plane["anime_vfx_plane"] = True
    plane.scale = (plane_w, plane_h, 1.0)
    plane.rotation_euler = (1.5707963, 0.0, 0.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    for poly in plane.data.polygons:
        poly.use_smooth = True

    # Subdivision + Clamped Depth Displace + Smooth
    sub = plane.modifiers.new(name="Subdivide_25D", type="SUBSURF")
    sub.subdivision_type = "SIMPLE"
    sub.levels = props.subdiv_levels
    sub.render_levels = max(props.subdiv_levels, 8)

    if "depth" in loaded:
        depth_img = loaded["depth"]
        tex = bpy.data.textures.new(name=f"{scene_name}_DepthTex", type="IMAGE")
        tex.image = depth_img
        tex.use_alpha = False
        tex.use_clamp = True
        tex.extension = "EXTEND"
        if depth_img.source in ("SEQUENCE", "MOVIE"):
            tex.image_user.frame_duration = max_frames
            tex.image_user.frame_start = 1
            tex.image_user.use_auto_refresh = True
            tex.image_user.use_cyclic = True

        disp = plane.modifiers.new(name="Depth_Displace", type="DISPLACE")
        disp.texture = tex
        disp.texture_coords = "UV"
        disp.direction = "NORMAL"
        disp.mid_level = 0.5
        disp.strength = props.depth_strength

        sm = plane.modifiers.new(name="Smooth_25D", type="SMOOTH")
        sm.factor = 0.5
        sm.iterations = 6

    # Detect whether alpha actually contains transparent pixels (avoid skirt-cull holes on opaque footage!)
    has_real_alpha = False
    if "alpha" in loaded:
        try:
            a_img = loaded["alpha"]
            pix = a_img.pixels
            if len(pix) >= 16:
                step = max(4, (len(pix) // 2048) * 4)
                has_real_alpha = any(pix[i] < 0.99 for i in range(0, len(pix), step))
        except Exception:
            has_real_alpha = True

    # Material Node Tree
    mat = bpy.data.materials.new(name=f"{scene_name}_Relight_Mat")
    mat.use_nodes = True
    if has_real_alpha:
        try:
            mat.blend_method = "HASHED"
        except Exception:
            pass
        try:
            mat.shadow_method = "HASHED"
        except Exception:
            pass

    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out_node = nodes.new("ShaderNodeOutputMaterial")
    out_node.location = (640, 0)

    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.name = "Anime_BSDF"
    bsdf.location = (280, 0)
    bsdf.inputs["Roughness"].default_value = 0.72
    spec_sock = bsdf.inputs.get("Specular IOR Level") or bsdf.inputs.get("Specular")
    if spec_sock is not None:
        spec_sock.default_value = 0.25
    links.new(bsdf.outputs["BSDF"], out_node.inputs["Surface"])

    color_out = None
    if "albedo" in loaded:
        alb_node = _setup_image_node(nodes, loaded["albedo"], "ALBEDO", max_frames, (-720, 320))
        color_out = alb_node.outputs["Color"]

    if "ao" in loaded and color_out is not None:
        ao_node = _setup_image_node(nodes, loaded["ao"], "AO", max_frames, (-720, 40))
        color_out = _add_color_mix(nodes, links, "MULTIPLY", 0.45, color_out, ao_node.outputs["Color"], "AO_Strength", (-360, 220))

    if "lineart" in loaded and color_out is not None:
        line_node = _setup_image_node(nodes, loaded["lineart"], "LINEART", max_frames, (-720, -240))
        line_socket = line_node.outputs["Color"]
        if props.lineart_inverted:
            inv = nodes.new("ShaderNodeInvert")
            inv.location = (-440, -240)
            links.new(line_socket, inv.inputs["Color"])
            line_socket = inv.outputs["Color"]
        color_out = _add_color_mix(nodes, links, "MULTIPLY", 0.80, color_out, line_socket, "LineArt_Overlay", (-100, 220))

    if color_out is not None:
        links.new(color_out, bsdf.inputs["Base Color"])

    if "roughness" in loaded:
        rough_node = _setup_image_node(nodes, loaded["roughness"], "ROUGHNESS", max_frames, (-720, -480))
        rmul = nodes.new("ShaderNodeMath")
        rmul.name = "Roughness_Scale"
        rmul.operation = "MULTIPLY"
        rmul.use_clamp = True
        rmul.inputs[1].default_value = 1.0
        rmul.location = (-160, -340)
        links.new(rough_node.outputs["Color"], rmul.inputs[0])
        links.new(rmul.outputs["Value"], bsdf.inputs["Roughness"])

    if "metallic" in loaded and "Metallic" in bsdf.inputs:
        metal_node = _setup_image_node(nodes, loaded["metallic"], "METALLIC", max_frames, (-720, -720))
        links.new(metal_node.outputs["Color"], bsdf.inputs["Metallic"])

    if "normal" in loaded:
        norm_node = _setup_image_node(nodes, loaded["normal"], "NORMAL", max_frames, (-460, -560))
        nmap = nodes.new("ShaderNodeNormalMap")
        nmap.name = "Anime_NormalMap"
        nmap.location = (-100, -520)
        nmap.inputs["Strength"].default_value = 1.0
        links.new(norm_node.outputs["Color"], nmap.inputs["Color"])
        links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    em_sock = bsdf.inputs.get("Emission Color") or bsdf.inputs.get("Emission")
    if "emissive" in loaded and em_sock is not None:
        em_node = _setup_image_node(nodes, loaded["emissive"], "EMISSIVE", max_frames, (-460, -800))
        links.new(em_node.outputs["Color"], em_sock)
        if "Emission Strength" in bsdf.inputs:
            # Default 0.0 so pale anime faces never self-glow or wash out your 3D lighting!
            bsdf.inputs["Emission Strength"].default_value = 0.0

    if "alpha" in loaded and has_real_alpha:
        alpha_node = _setup_image_node(nodes, loaded["alpha"], "ALPHA", max_frames, (-760, -960))
        choke = nodes.new("ShaderNodeMapRange")
        choke.name = "Alpha_Edge_Clean"
        choke.label = "Alpha Edge Clean"
        choke.clamp = True
        choke.location = (-460, -900)
        choke.inputs["From Min"].default_value = 0.50
        choke.inputs["From Max"].default_value = 0.88
        links.new(alpha_node.outputs["Color"], choke.inputs["Value"])

        # Protect 100% solid interior pixels (chin/neck/scarf) so Side-Wall Cull NEVER punches holes inside the character
        interior = nodes.new("ShaderNodeMapRange")
        interior.label = "Solid Interior Protect"
        interior.clamp = True
        interior.location = (-460, -1100)
        interior.inputs["From Min"].default_value = 0.94
        interior.inputs["From Max"].default_value = 0.99
        links.new(alpha_node.outputs["Color"], interior.inputs["Value"])

        geom = nodes.new("ShaderNodeNewGeometry")
        geom.location = (-760, -1320)
        sep = nodes.new("ShaderNodeSeparateXYZ")
        sep.location = (-560, -1320)
        links.new(geom.outputs["True Normal"], sep.inputs["Vector"])

        flip_y = nodes.new("ShaderNodeMath")
        flip_y.operation = "MULTIPLY"
        flip_y.inputs[1].default_value = -1.0
        flip_y.location = (-380, -1320)
        links.new(sep.outputs["Y"], flip_y.inputs[0])

        cliff_mask = nodes.new("ShaderNodeMapRange")
        cliff_mask.name = "Edge_Skirt_Cull"
        cliff_mask.label = "Edge Skirt Cull"
        cliff_mask.clamp = True
        cliff_mask.location = (-200, -1320)
        cliff_mask.inputs["From Min"].default_value = 0.05
        cliff_mask.inputs["From Max"].default_value = 0.25
        links.new(flip_y.outputs["Value"], cliff_mask.inputs["Value"])

        # Only cull steep cliff faces outside the solid interior (max(interior, cliff_mask))
        safe_cull = nodes.new("ShaderNodeMath")
        safe_cull.operation = "MAXIMUM"
        safe_cull.use_clamp = True
        safe_cull.location = (-20, -1180)
        links.new(interior.outputs["Result"], safe_cull.inputs[0])
        links.new(cliff_mask.outputs["Result"], safe_cull.inputs[1])

        alpha_mul = nodes.new("ShaderNodeMath")
        alpha_mul.operation = "MULTIPLY"
        alpha_mul.use_clamp = True
        alpha_mul.location = (120, -980)
        links.new(choke.outputs["Result"], alpha_mul.inputs[0])
        links.new(safe_cull.outputs["Value"], alpha_mul.inputs[1])
        links.new(alpha_mul.outputs["Value"], bsdf.inputs["Alpha"])

    plane.data.materials.append(mat)

    if "clean_plate" in loaded:
        bg_y = 0.35
        cam_dist_est = max(0.5, plane_w * (50.0 / 36.0))
        bg_scale = max(1.15, ((cam_dist_est + bg_y) / cam_dist_est) * 1.04)
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, bg_y, plane_h * 0.5))
        bg_plane = context.active_object
        bg_plane.name = f"{scene_name}_CleanPlate_BG"
        bg_plane.scale = (plane_w * bg_scale, plane_h * bg_scale, 1.0)
        bg_plane.rotation_euler = (1.5707963, 0.0, 0.0)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bg_mat = bpy.data.materials.new(name=f"{scene_name}_CleanPlate_Mat")
        bg_mat.use_nodes = True
        bnodes = bg_mat.node_tree.nodes
        blinks = bg_mat.node_tree.links
        bnodes.clear()
        bout = bnodes.new("ShaderNodeOutputMaterial")
        bem = bnodes.new("ShaderNodeEmission")
        btex = _setup_image_node(bnodes, loaded["clean_plate"], "CLEAN_PLATE", max_frames, (-360, 0))
        blinks.new(btex.outputs["Color"], bem.inputs["Color"])
        blinks.new(bem.outputs["Emission"], bout.inputs["Surface"])
        bg_plane.data.materials.append(bg_mat)

    if props.frame_camera:
        scene.render.resolution_x = img_w
        scene.render.resolution_y = img_h
        cam = scene.camera or bpy.data.objects.get("Camera")
        if cam is None:
            cdata = bpy.data.cameras.new("Camera")
            cam = bpy.data.objects.new("Camera", cdata)
            context.collection.objects.link(cam)
        cam.data.lens = 50.0
        cam.data.sensor_width = 36.0
        cam.data.sensor_fit = "HORIZONTAL"
        cam_dist = plane_w * (cam.data.lens / cam.data.sensor_width)
        cam.location = (0.0, -cam_dist, plane_h * 0.5)
        cam.rotation_euler = (1.5707963, 0.0, 0.0)
        scene.camera = cam

    return plane, f"Imported {plane.name} ({len(loaded)} passes, {max_frames} frame(s))."


class AnimeVFXProps(PropertyGroup):
    export_folder: StringProperty(
        name="Export Folder",
        description="Pick an Volmean Studio export folder (auto-loads all passes)",
        subtype="DIR_PATH",
        default="",
    )
    scene_name: StringProperty(name="Name", default="Anime_Scene")
    path_albedo: StringProperty(name="Color / Albedo", subtype="FILE_PATH")
    path_depth: StringProperty(name="Depth", subtype="FILE_PATH")
    path_normal: StringProperty(name="Normal", subtype="FILE_PATH")
    path_roughness: StringProperty(name="Roughness", subtype="FILE_PATH")
    path_metallic: StringProperty(name="Metallic", subtype="FILE_PATH")
    path_specular: StringProperty(name="Specular", subtype="FILE_PATH")
    path_lineart: StringProperty(name="Line Art", subtype="FILE_PATH")
    path_ao: StringProperty(name="AO", subtype="FILE_PATH")
    path_emissive: StringProperty(name="Glow / Emissive", subtype="FILE_PATH")
    path_alpha: StringProperty(name="Alpha", subtype="FILE_PATH")

    depth_strength: FloatProperty(name="3D Depth", default=0.15, min=0.0, max=2.0)
    subdiv_levels: IntProperty(name="Mesh Detail", default=8, min=4, max=9)
    lineart_inverted: BoolProperty(name="White Lines on Black", default=False)
    frame_camera: BoolProperty(name="Frame Camera to Plane", default=True)
    match_timeline: BoolProperty(name="Match Timeline Length", default=True)
    show_manual: BoolProperty(name="Pick Passes Manually", default=False)


class ANIMEVFX_OT_import_folder(Operator):
    bl_idname = "animevfx.import_folder"
    bl_label = "Open Export Folder"
    bl_description = "Select an export folder from Volmean Studio to build a 2.5D plane automatically"
    bl_options = {"REGISTER", "UNDO"}

    directory: StringProperty(subtype="DIR_PATH")

    def invoke(self, context, event):
        context.window_manager.fileselect_add(self)
        return {"RUNNING_MODAL"}

    def execute(self, context):
        props = context.scene.anime_vfx_props
        props.export_folder = self.directory
        found, name = _detect_folder_passes(self.directory)
        if not found:
            self.report({"ERROR"}, "No VFX passes found in that folder.")
            return {"CANCELLED"}

        # Populate slots so user can also see/override what was loaded
        props.scene_name = name
        for key, _, _ in PASS_SLOTS:
            setattr(props, f"path_{key}", found.get(key, ""))

        plane, msg = _build_25d_plane(context, found, name, props)
        if plane is None:
            self.report({"ERROR"}, msg)
            return {"CANCELLED"}
        self.report({"INFO"}, msg)
        return {"FINISHED"}


class ANIMEVFX_OT_build_manual(Operator):
    bl_idname = "animevfx.build_manual"
    bl_label = "Build 2.5D Plane"
    bl_description = "Create a new 2.5D plane from the pass files selected above"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        props = context.scene.anime_vfx_props
        pass_files = {key: getattr(props, f"path_{key}") for key, _, _ in PASS_SLOTS}
        name = props.scene_name.strip() or "Anime_Scene"
        plane, msg = _build_25d_plane(context, pass_files, name, props)
        if plane is None:
            self.report({"ERROR"}, msg)
            return {"CANCELLED"}
        self.report({"INFO"}, msg)
        return {"FINISHED"}


class ANIMEVFX_OT_clear_slots(Operator):
    bl_idname = "animevfx.clear_slots"
    bl_label = "New / Clear"
    bl_description = "Clear all manual pass file slots"

    def execute(self, context):
        props = context.scene.anime_vfx_props
        props.export_folder = ""
        props.scene_name = "Anime_Scene"
        for key, _, _ in PASS_SLOTS:
            setattr(props, f"path_{key}", "")
        return {"FINISHED"}


class ANIMEVFX_OT_frame_camera(Operator):
    bl_idname = "animevfx.frame_camera"
    bl_label = "Frame Camera to Selected"
    bl_description = "Align the scene Camera straight onto the selected 2.5D plane"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        obj = context.active_object
        if obj is None:
            self.report({"WARNING"}, "Select a 2.5D plane first.")
            return {"CANCELLED"}
        cam = context.scene.camera or bpy.data.objects.get("Camera")
        if cam is None:
            cdata = bpy.data.cameras.new("Camera")
            cam = bpy.data.objects.new("Camera", cdata)
            context.collection.objects.link(cam)
        cam.data.lens = 50.0
        cam.data.sensor_width = 36.0
        cam.data.sensor_fit = "HORIZONTAL"
        plane_w = max(0.5, obj.dimensions.x)
        cam_dist = plane_w * (cam.data.lens / cam.data.sensor_width)
        cam.location = (obj.location.x, obj.location.y - cam_dist, obj.location.z)
        cam.rotation_euler = (1.5707963, 0.0, 0.0)
        context.scene.camera = cam
        return {"FINISHED"}


class ANIMEVFX_OT_add_studio_lights(Operator):
    bl_idname = "animevfx.add_studio_lights"
    bl_label = "Add 3-Point Studio Lights"
    bl_description = "Add Key, Rim, and Soft Fill lights positioned around the selected 2.5D plane"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        obj = context.active_object
        cx, cy, cz = (obj.location.x, obj.location.y, obj.location.z) if obj else (0.0, 0.0, 1.0)
        span = max(1.8, obj.dimensions.x if obj else 3.5)

        specs = [
            ("Key_Light_Warm", (1.0, 0.94, 0.86), 160.0, 0.5, (cx - span * 0.45, cy - 2.0, cz + 0.85)),
            ("Rim_Light_Cool", (0.72, 0.88, 1.0), 120.0, 0.6, (cx + span * 0.55, cy - 0.6, cz + 0.95)),
            ("Fill_Light_Soft", (0.88, 0.92, 1.0), 45.0, 1.2, (cx + span * 0.35, cy - 2.6, cz - 0.25)),
        ]
        for name, color, energy, radius, loc in specs:
            existing = bpy.data.objects.get(name)
            if existing is not None:
                bpy.data.objects.remove(existing, do_unlink=True)
            ldata = bpy.data.lights.new(name=name, type="POINT")
            ldata.color = color
            ldata.energy = energy
            ldata.shadow_soft_size = radius
            lobj = bpy.data.objects.new(name=name, object_data=ldata)
            lobj.location = loc
            context.collection.objects.link(lobj)

        self.report({"INFO"}, "Added 3-Point Studio Lights (Key, Rim, Fill).")
        return {"FINISHED"}


class ANIMEVFX_OT_set_engine(Operator):
    bl_idname = "animevfx.set_engine"
    bl_label = "Switch Render Engine"
    bl_description = "Switch between real-time EEVEE and path-traced Cycles"
    bl_options = {"REGISTER", "UNDO"}

    engine: StringProperty(default="EEVEE")

    def execute(self, context):
        scene = context.scene
        if self.engine == "CYCLES":
            scene.render.engine = "CYCLES"
            try:
                scene.cycles.device = "GPU"
            except Exception:
                pass
        else:
            for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
                try:
                    scene.render.engine = eng
                    break
                except Exception:
                    pass
        return {"FINISHED"}


class ANIMEVFX_PT_panel(Panel):
    bl_label = "Volmean Studio"
    bl_idname = "ANIMEVFX_PT_panel"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Volmean Studio"

    def draw(self, context):
        layout = self.layout
        props = context.scene.anime_vfx_props

        # 1. One-click Folder Import
        box = layout.box()
        box.label(text="Import Scene", icon="FILE_FOLDER")
        row = box.row(align=True)
        row.scale_y = 1.4
        row.operator("animevfx.import_folder", text="Open Export Folder…", icon="IMPORT")

        col = box.column(align=True)
        col.prop(props, "depth_strength")
        col.prop(props, "subdiv_levels")
        col.prop(props, "frame_camera")
        col.prop(props, "match_timeline")

        # Quick Engine & Studio Light tools
        erow = box.row(align=True)
        is_cycles = context.scene.render.engine == "CYCLES"
        op_e = erow.operator("animevfx.set_engine", text="EEVEE", depress=not is_cycles)
        op_e.engine = "EEVEE"
        op_c = erow.operator("animevfx.set_engine", text="Cycles", depress=is_cycles)
        op_c.engine = "CYCLES"
        box.operator("animevfx.add_studio_lights", icon="LIGHT_POINT")

        # 2. Manual Pass Picker (collapsible)
        mbox = layout.box()
        row = mbox.row()
        row.prop(
            props,
            "show_manual",
            icon="TRIA_DOWN" if props.show_manual else "TRIA_RIGHT",
            emboss=False,
        )
        if props.show_manual:
            mbox.prop(props, "scene_name")
            for key, label, _ in PASS_SLOTS:
                mbox.prop(props, f"path_{key}", text=label)
            mbox.prop(props, "lineart_inverted")
            btns = mbox.row(align=True)
            btns.scale_y = 1.25
            btns.operator("animevfx.build_manual", icon="MESH_PLANE")
            btns.operator("animevfx.clear_slots", text="", icon="X")

        # 3. Live Controls for currently selected 2.5D Plane
        obj = context.active_object
        if obj and obj.type == "MESH" and obj.get("anime_vfx_plane"):
            lbox = layout.box()
            lbox.label(text=f"Selected: {obj.name}", icon="MOD_DISPLACE")
            disp = obj.modifiers.get("Depth_Displace")
            if disp:
                lbox.prop(disp, "strength", text="3D Depth")
            sm = obj.modifiers.get("Smooth_25D")
            if sm:
                lbox.prop(sm, "iterations", text="Edge Smooth")

            mat = obj.active_material
            if mat and mat.use_nodes:
                nodes = mat.node_tree.nodes
                nmap = nodes.get("Anime_NormalMap")
                if nmap:
                    lbox.prop(nmap.inputs["Strength"], "default_value", text="Normal Relief")
                rmul = nodes.get("Roughness_Scale")
                if rmul:
                    lbox.prop(rmul.inputs[1], "default_value", text="Roughness")
                bsdf_n = nodes.get("Anime_BSDF")
                if bsdf_n and "Emission Strength" in bsdf_n.inputs:
                    lbox.prop(bsdf_n.inputs["Emission Strength"], "default_value", text="Glow / Emissive")
                line_mix = nodes.get("LineArt_Overlay")
                if line_mix:
                    lbox.prop(line_mix.inputs[0], "default_value", text="Line Art")
                ao_mix = nodes.get("AO_Strength")
                if ao_mix:
                    lbox.prop(ao_mix.inputs[0], "default_value", text="AO Shadows")
                choke = nodes.get("Alpha_Edge_Clean")
                if choke:
                    lbox.prop(choke.inputs["From Min"], "default_value", text="Edge Trim")
                cull = nodes.get("Edge_Skirt_Cull")
                if cull:
                    lbox.prop(cull.inputs["From Min"], "default_value", text="Side-Wall Cull")

            lbox.operator("animevfx.frame_camera", icon="CAMERA_DATA")


CLASSES = (
    AnimeVFXProps,
    ANIMEVFX_OT_import_folder,
    ANIMEVFX_OT_build_manual,
    ANIMEVFX_OT_clear_slots,
    ANIMEVFX_OT_frame_camera,
    ANIMEVFX_OT_add_studio_lights,
    ANIMEVFX_OT_set_engine,
    ANIMEVFX_PT_panel,
)


def register():
    for cls in CLASSES:
        bpy.utils.register_class(cls)
    bpy.types.Scene.anime_vfx_props = PointerProperty(type=AnimeVFXProps)


def unregister():
    if hasattr(bpy.types.Scene, "anime_vfx_props"):
        del bpy.types.Scene.anime_vfx_props
    for cls in reversed(CLASSES):
        bpy.utils.unregister_class(cls)


if __name__ == "__main__":
    register()
