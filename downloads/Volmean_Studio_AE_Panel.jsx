/*
 * Volmean Studio — Dockable After Effects ScriptUI Panel
 * Compatible with Adobe After Effects CC 2019 - 2025+ (ES3 ExtendScript)
 *
 * Installation (Dockable Panel):
 *   1. Copy this file to After Effects' ScriptUI Panels folder:
 *      C:\Program Files\Adobe\Adobe After Effects <Version>\Support Files\Scripts\ScriptUI Panels\
 *   2. Restart After Effects and open: Window -> Volmean_Studio_AE_Panel.jsx
 *
 * One-off Run (Without Installing):
 *   File -> Scripts -> Run Script File... -> pick this file.
 */

(function (thisObj) {
    var PANEL_TITLE = "Volmean Studio";

    var PASS_ALIASES = {
        albedo: ["albedo", "BaseColor", "basecolor"],
        depth: ["depth", "Depth"],
        normal: ["normal", "Normal"],
        roughness: ["roughness", "Roughness"],
        metallic: ["metallic", "Metallic"],
        specular: ["specular", "Specular"],
        shading: ["shading", "Shading"],
        lineart: ["lineart", "LineArt"],
        ao: ["ao", "AO"],
        emissive: ["emissive", "Emissive"],
        edge_matte: ["edge_matte", "EdgeMatte"],
        motion_vectors: ["motion_vectors", "MotionVectors"],
        position: ["position", "Position"],
        curvature: ["curvature", "Curvature"],
        alpha: ["alpha", "Alpha"],
        object_mask: ["object_mask", "ObjectMask"],
        clean_plate: ["clean_plate", "CleanPlate"],
        beauty: ["beauty", "Beauty", "Source"]
    };

    var IMPORT_ORDER = [
        "motion_vectors",
        "position",
        "curvature",
        "object_mask",
        "metallic",
        "roughness",
        "alpha",
        "depth",
        "normal",
        "beauty",
        "clean_plate",
        "albedo",
        "shading",
        "ao",
        "lineart",
        "edge_matte",
        "specular",
        "emissive"
    ];

    var IMAGE_EXT_RE = /\.(png|exr|tif|tiff|tga|jpg|jpeg|webp)$/i;
    var MOVIE_EXT_RE = /\.(mov|mp4|m4v|avi|mkv|webm)$/i;

    function trimStr(s) {
        return String(s || "").replace(/^\s+|\s+$/g, "");
    }

    function arrayContains(arr, val) {
        for (var i = 0; i < arr.length; i++) {
            if (arr[i] === val) {
                return true;
            }
        }
        return false;
    }

    function endsWithStr(str, suffix) {
        var s = String(str).toLowerCase();
        var suf = String(suffix).toLowerCase();
        if (s.length < suf.length) {
            return false;
        }
        return s.substring(s.length - suf.length) === suf;
    }

    function naturalSortFiles(files) {
        var copy = [];
        for (var i = 0; i < files.length; i++) {
            copy.push(files[i]);
        }
        copy.sort(function (a, b) {
            var na = a.name.toLowerCase();
            var nb = b.name.toLowerCase();
            if (na < nb) return -1;
            if (na > nb) return 1;
            return 0;
        });
        return copy;
    }

    function listFilesMatching(folder, regex) {
        var out = [];
        if (!folder || !folder.exists) {
            return out;
        }
        var items = folder.getFiles();
        if (!items) {
            return out;
        }
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it instanceof File && regex.test(it.name)) {
                out.push(it);
            }
        }
        return naturalSortFiles(out);
    }

    function deriveSceneName(baseFolder) {
        var name = trimStr(baseFolder ? baseFolder.displayName || baseFolder.name : "");
        if (!name || name === "." || name === "..") {
            return "Volmean_Scene";
        }
        return name.replace(/["'\/\\:]/g, "_");
    }

    function findProresForPass(proresDir, sceneName, aliases) {
        if (!proresDir || !proresDir.exists) {
            return null;
        }
        var movs = listFilesMatching(proresDir, MOVIE_EXT_RE);
        for (var a = 0; a < aliases.length; a++) {
            var al = aliases[a].toLowerCase();
            var exactScene = (sceneName + "_" + al + ".mov").toLowerCase();
            for (var i = 0; i < movs.length; i++) {
                var fname = decodeURIComponent(movs[i].name).toLowerCase();
                if (fname === exactScene || endsWithStr(fname, "_" + al + ".mov") || fname === al + ".mov") {
                    return movs[i];
                }
            }
        }
        return null;
    }

    function findImageSeqInDir(dirObj) {
        if (!dirObj || !dirObj.exists) {
            return null;
        }
        var imgs = listFilesMatching(dirObj, IMAGE_EXT_RE);
        if (imgs.length > 0) {
            return {
                file: imgs[0],
                isSequence: imgs.length > 1,
                isMovie: false,
                frameCount: imgs.length
            };
        }
        var movs = listFilesMatching(dirObj, MOVIE_EXT_RE);
        if (movs.length > 0) {
            return {
                file: movs[0],
                isSequence: false,
                isMovie: true,
                frameCount: 1
            };
        }
        return null;
    }

    function resolvePassAsset(baseFolder, sceneName, passId, preferProres) {
        var aliases = PASS_ALIASES[passId] || [passId];
        var proresDir = new Folder(baseFolder.fsName + "/prores_4444");
        var pngDir = new Folder(baseFolder.fsName + "/png_16bit");

        if (preferProres) {
            var mov = findProresForPass(proresDir, sceneName, aliases);
            if (mov) {
                return {
                    file: mov,
                    isSequence: false,
                    isMovie: true,
                    frameCount: 1
                };
            }
        }

        for (var a = 0; a < aliases.length; a++) {
            var subPng = new Folder(pngDir.fsName + "/" + aliases[a]);
            var hit = findImageSeqInDir(subPng);
            if (hit) {
                return hit;
            }
        }

        if (!preferProres) {
            var movFallback = findProresForPass(proresDir, sceneName, aliases);
            if (movFallback) {
                return {
                    file: movFallback,
                    isSequence: false,
                    isMovie: true,
                    frameCount: 1
                };
            }
        }

        for (var j = 0; j < aliases.length; j++) {
            var flatDir = new Folder(baseFolder.fsName + "/" + aliases[j]);
            var flatHit = findImageSeqInDir(flatDir);
            if (flatHit) {
                return flatHit;
            }
        }

        var rootMovs = listFilesMatching(baseFolder, MOVIE_EXT_RE);
        for (var r = 0; r < aliases.length; r++) {
            var alr = aliases[r].toLowerCase();
            for (var m = 0; m < rootMovs.length; m++) {
                var rname = rootMovs[m].name.toLowerCase();
                if (endsWithStr(rname, "_" + alr + ".mov") || rname === alr + ".mov") {
                    return {
                        file: rootMovs[m],
                        isSequence: false,
                        isMovie: true,
                        frameCount: 1
                    };
                }
            }
        }

        return null;
    }

    function findExrAsset(baseFolder) {
        var exrDir = new Folder(baseFolder.fsName + "/exr_multilayer");
        var exrs = listFilesMatching(exrDir, /\.exr$/i);
        if (exrs.length > 0) {
            return {
                file: exrs[0],
                isSequence: exrs.length > 1,
                isMovie: false,
                frameCount: exrs.length
            };
        }
        return null;
    }

    function scanFolderPasses(baseFolder, preferProres) {
        var sceneName = deriveSceneName(baseFolder);
        var foundPasses = [];
        var maxFrames = 1;
        for (var i = 0; i < IMPORT_ORDER.length; i++) {
            var pid = IMPORT_ORDER[i];
            var asset = resolvePassAsset(baseFolder, sceneName, pid, preferProres);
            if (asset) {
                foundPasses.push(pid);
                if (asset.frameCount > maxFrames) {
                    maxFrames = asset.frameCount;
                }
            }
        }
        var exrAsset = findExrAsset(baseFolder);
        if (exrAsset && exrAsset.frameCount > maxFrames) {
            maxFrames = exrAsset.frameCount;
        }
        return {
            sceneName: sceneName,
            passes: foundPasses,
            hasExr: Boolean(exrAsset),
            maxFrames: maxFrames
        };
    }

    function importAssetIntoBin(asset, nameLabel, binFolder, fps) {
        if (!asset || !asset.file || !asset.file.exists) {
            return null;
        }
        var io = new ImportOptions(asset.file);
        if (!io.canImportAs(ImportAsType.FOOTAGE)) {
            return null;
        }
        io.importAs = ImportAsType.FOOTAGE;
        if (asset.isSequence) {
            io.sequence = true;
        }
        var item = app.project.importFile(io);
        if (!item) {
            return null;
        }
        if (asset.isSequence && item.mainSource) {
            try {
                item.mainSource.conformFrameRate = fps;
            } catch (e) {}
        }
        item.parentFolder = binFolder;
        item.name = nameLabel;
        return item;
    }

    function addCompLayer(comp, footageItem, labelName, blendMode, enabled, opacity, isGuide) {
        if (!footageItem) {
            return null;
        }
        var lyr = comp.layers.add(footageItem);
        lyr.name = labelName;
        if (blendMode !== null && blendMode !== undefined) {
            lyr.blendingMode = blendMode;
        }
        lyr.enabled = enabled;
        if (opacity !== null && opacity !== undefined) {
            try {
                lyr.property("Transform").property("Opacity").setValue(opacity);
            } catch (e) {}
        }
        if (isGuide) {
            lyr.guideLayer = true;
        }
        return lyr;
    }

    function findDepthLayerInComp(comp) {
        if (!comp) {
            return null;
        }
        for (var i = 1; i <= comp.numLayers; i++) {
            var lyr = comp.layers[i];
            var nm = String(lyr.name || "").toLowerCase();
            if (nm.indexOf("z-depth") !== -1 || nm === "depth" || nm.indexOf("data - z-depth") !== -1) {
                return lyr;
            }
        }
        return null;
    }

    function applyDepthDofLayer(comp) {
        if (!comp || !(comp instanceof CompItem)) {
            return "Open or select a target composition first.";
        }
        var depthLyr = findDepthLayerInComp(comp);
        if (!depthLyr) {
            return "No Z-Depth layer found in '" + comp.name + "'. Import a pass folder with Depth first.";
        }
        var adj = comp.layers.addSolid([1, 1, 1], "FX - Depth DOF (Camera Lens Blur)", comp.width, comp.height, comp.pixelAspect, comp.duration);
        adj.adjustmentLayer = true;
        adj.moveToBeginning();
        try {
            var fx = adj.property("ADBE Effect Parade").addProperty("ADBE Camera Lens Blur");
            if (fx) {
                try {
                    fx.property("ADBE Camera Lens Blur-0001").setValue(8);
                } catch (eRad) {
                    try {
                        fx.property("Blur Radius").setValue(8);
                    } catch (eRad2) {}
                }
                try {
                    fx.property("Blur Map").property("Layer").setValue(depthLyr.index);
                } catch (eMap) {
                    try {
                        fx.property("ADBE Camera Lens Blur-0005").setValue(depthLyr.index);
                    } catch (eMap2) {}
                }
            }
        } catch (eFx) {
            return "Created adjustment layer '" + adj.name + "', but could not attach Camera Lens Blur automatically.";
        }
        return "Added 'FX - Depth DOF' linked to layer #" + depthLyr.index + " (" + depthLyr.name + ").";
    }

    function toggleDataShyLayers(comp) {
        if (!comp || !(comp instanceof CompItem)) {
            return "Open or select a target composition first.";
        }
        var dataLayers = [];
        var anyUnshy = false;
        for (var i = 1; i <= comp.numLayers; i++) {
            var lyr = comp.layers[i];
            if (String(lyr.name || "").indexOf("DATA -") === 0 || String(lyr.name || "").indexOf("REF -") === 0) {
                dataLayers.push(lyr);
                if (!lyr.shy) {
                    anyUnshy = true;
                }
            }
        }
        if (dataLayers.length === 0) {
            return "No 'DATA -' or 'REF -' utility layers found in '" + comp.name + "'.";
        }
        var targetShy = anyUnshy;
        for (var j = 0; j < dataLayers.length; j++) {
            dataLayers[j].shy = targetShy;
        }
        comp.hideShyLayers = targetShy;
        return (targetShy ? "Hidden " : "Revealed ") + dataLayers.length + " DATA/REF layers via Comp Shy switch.";
    }

    function buildRelightComposition(options) {
        var baseFolder = new Folder(options.folderPath);
        if (!baseFolder.exists) {
            alert("Export folder does not exist:\n" + options.folderPath);
            return;
        }

        if (!app.project) {
            app.newProject();
        }

        var sceneName = deriveSceneName(baseFolder);
        var fpsInput = parseFloat(options.fps);
        if (isNaN(fpsInput) || fpsInput <= 0) {
            fpsInput = 24.0;
        }

        app.beginUndoGroup("Volmean Studio - Build " + sceneName);
        try {
            app.project.bitsPerChannel = options.is32Bpc ? 32 : 16;

            var bin = app.project.items.addFolder("VFX_" + sceneName);
            var imported = {};
            var importedCount = 0;
            var primaryItem = null;

            for (var i = 0; i < IMPORT_ORDER.length; i++) {
                var pid = IMPORT_ORDER[i];
                var asset = resolvePassAsset(baseFolder, sceneName, pid, options.preferProres);
                if (asset) {
                    var fItem = importAssetIntoBin(asset, pid, bin, fpsInput);
                    if (fItem) {
                        imported[pid] = fItem;
                        importedCount++;
                        if (pid === "albedo") {
                            primaryItem = fItem;
                        } else if (!primaryItem && pid === "beauty") {
                            primaryItem = fItem;
                        } else if (!primaryItem) {
                            primaryItem = fItem;
                        }
                    }
                }
            }

            var exrItem = null;
            if (options.importExr) {
                var exrAsset = findExrAsset(baseFolder);
                if (exrAsset) {
                    exrItem = importAssetIntoBin(exrAsset, sceneName + "_MultiLayer_EXR", bin, fpsInput);
                    if (!primaryItem && exrItem) {
                        primaryItem = exrItem;
                    }
                }
            }

            if (importedCount === 0 && !exrItem) {
                alert("No Volmean Studio passes were found in:\n" + baseFolder.fsName);
                return;
            }

            var compW = (primaryItem && primaryItem.width > 0) ? primaryItem.width : 1920;
            var compH = (primaryItem && primaryItem.height > 0) ? primaryItem.height : 1080;
            var compFps = fpsInput;
            var compDur = 5.0;
            if (primaryItem) {
                if (primaryItem.frameRate && primaryItem.frameRate > 0) {
                    compFps = primaryItem.frameRate;
                }
                if (primaryItem.duration && primaryItem.duration > 0) {
                    compDur = primaryItem.duration;
                } else {
                    compDur = 1.0 / Math.max(1.0, compFps);
                }
            }
            if (compDur < (1.0 / Math.max(1.0, compFps))) {
                compDur = 1.0 / Math.max(1.0, compFps);
            }

            var comp = app.project.items.addComp(
                sceneName + "_VFX_Relight",
                compW,
                compH,
                1.0,
                compDur,
                compFps
            );
            comp.parentFolder = bin;

            // 1. Utility / Data Driver Layers (bottom of comp, disabled by default)
            addCompLayer(comp, imported.motion_vectors, "DATA - Motion Vectors (RSMB)", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.position, "DATA - 3D Position (XYZ)", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.curvature, "DATA - Curvature / Cavity", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.object_mask, "DATA - Object Isolation Mask (SAM)", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.metallic, "DATA - Metallic (PBR)", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.roughness, "DATA - Roughness (PBR)", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.alpha, "DATA - Alpha Matte", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.depth, "DATA - Z-Depth (DOF / Camera Lens Blur)", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.normal, "DATA - Surface Normals (Normality)", BlendingMode.NORMAL, false, 100, false);

            // 2. Reference Beauty & Clean-Plate Background
            addCompLayer(comp, imported.beauty, "REF - Original Beauty", BlendingMode.NORMAL, false, 100, false);
            addCompLayer(comp, imported.clean_plate, "00 - 2.5D Clean-Plate Background", BlendingMode.NORMAL, true, 100, false);

            // 3. Base Color / Albedo
            if (imported.albedo) {
                addCompLayer(comp, imported.albedo, "01 - Base Color / Albedo (Apply Relighting)", BlendingMode.NORMAL, true, 100, false);
            } else if (imported.beauty) {
                addCompLayer(comp, imported.beauty, "01 - Beauty Base", BlendingMode.NORMAL, true, 100, false);
            }

            // 4. Optional Original Shading restore layer (+2 stop gain for Real Footage 1/4 scale HDR PNGs)
            var shLyr = addCompLayer(comp, imported.shading, "02 - Original Shading (Multiply)", BlendingMode.MULTIPLY, false, 50, false);
            if (shLyr && options.footageMode === "real" && !options.is32Bpc) {
                try {
                    var shExp = shLyr.property("ADBE Effect Parade").addProperty("ADBE Exposure2");
                    shExp.property("Exposure").setValue(2.0);
                } catch (eExp) {}
            }

            // 5. AO crevices
            addCompLayer(comp, imported.ao, "03 - Ambient Occlusion (AO)", BlendingMode.MULTIPLY, true, 50, false);

            // 6. Line Art
            if (imported.lineart) {
                var lineEnabled = (options.footageMode !== "real");
                var lineBlend = options.invertLineart ? BlendingMode.SCREEN : BlendingMode.MULTIPLY;
                addCompLayer(comp, imported.lineart, "04 - Line Art / Ink", lineBlend, lineEnabled, 85, false);
            }

            // 7. Edge Matte & Specular
            addCompLayer(comp, imported.edge_matte, "05 - Rim / Edge Matte (Tint + Screen)", BlendingMode.SCREEN, false, 60, false);
            addCompLayer(comp, imported.specular, "05b - Specular / Reflections (Screen)", BlendingMode.SCREEN, false, 65, false);

            // 8. Emissive / Glow
            addCompLayer(comp, imported.emissive, "06 - Emissive / Glow (Add)", BlendingMode.ADD, true, 100, false);

            // EXR-only fallback
            if (importedCount === 0 && exrItem) {
                addCompLayer(comp, exrItem, "01 - Multi-Layer EXR (Use EXtractoR)", BlendingMode.NORMAL, true, 100, false);
            }

            if (options.addDepthDof && imported.depth) {
                applyDepthDofLayer(comp);
            }

            comp.openInViewer();
            alert(
                "Volmean Studio Comp Ready!\n\n" +
                "Comp: " + comp.name + " (" + (options.is32Bpc ? "32 bpc" : "16 bpc") + ")\n" +
                "Imported Passes: " + importedCount + (exrItem ? " + Multi-Layer EXR" : "") + "\n" +
                "- Use 'DATA - Surface Normals' with Normality / Relight plugins.\n" +
                "- Use 'DATA - Z-Depth' for Camera Lens Blur DOF."
            );
        } catch (err) {
            alert("Volmean Studio AE Panel Error:\n" + err.toString());
        } finally {
            app.endUndoGroup();
        }
    }

    function buildUI(containerObj) {
        var win = (containerObj instanceof Panel)
            ? containerObj
            : new Window("palette", PANEL_TITLE + " — AE Panel", undefined, { resizeable: true });

        win.orientation = "column";
        win.alignChildren = ["fill", "top"];
        win.spacing = 8;
        win.margins = 10;

        // Export Folder Picker
        var folderPanel = win.add("panel", undefined, "Export Folder");
        folderPanel.orientation = "column";
        folderPanel.alignChildren = ["fill", "top"];
        folderPanel.spacing = 6;
        folderPanel.margins = 8;

        var pathRow = folderPanel.add("group");
        pathRow.orientation = "row";
        pathRow.alignChildren = ["fill", "center"];
        pathRow.spacing = 6;
        var folderEdit = pathRow.add("edittext", undefined, "");
        folderEdit.alignment = ["fill", "center"];
        folderEdit.helpTip = "Path to a Volmean Studio export directory";
        var browseBtn = pathRow.add("button", undefined, "Browse...");
        browseBtn.preferredSize.width = 76;

        var scanRow = folderPanel.add("group");
        scanRow.orientation = "row";
        scanRow.alignChildren = ["fill", "center"];
        var scanInfoTxt = scanRow.add("statictext", undefined, "Pick an export folder containing prores_4444, png_16bit, or EXR passes.", { multiline: true });
        scanInfoTxt.alignment = ["fill", "top"];

        // Settings
        var optPanel = win.add("panel", undefined, "Comp Settings");
        optPanel.orientation = "column";
        optPanel.alignChildren = ["fill", "top"];
        optPanel.spacing = 6;
        optPanel.margins = 8;

        var row1 = optPanel.add("group");
        row1.orientation = "row";
        row1.alignChildren = ["left", "center"];
        row1.spacing = 8;
        row1.add("statictext", undefined, "Profile:");
        var modeDrop = row1.add("dropdownlist", undefined, ["Anime / 2D", "Real Footage"]);
        modeDrop.selection = 0;

        row1.add("statictext", undefined, "Depth:");
        var bpcDrop = row1.add("dropdownlist", undefined, ["16 bpc", "32 bpc HDR"]);
        bpcDrop.selection = 0;

        var row2 = optPanel.add("group");
        row2.orientation = "row";
        row2.alignChildren = ["left", "center"];
        row2.spacing = 8;
        row2.add("statictext", undefined, "Seq FPS:");
        var fpsEdit = row2.add("edittext", undefined, "24");
        fpsEdit.characters = 6;

        var chkProres = optPanel.add("checkbox", undefined, "Prefer ProRes 4444 (.mov) over PNG sequence");
        chkProres.value = true;
        var chkExr = optPanel.add("checkbox", undefined, "Import Multi-Layer EXR sequence into bin");
        chkExr.value = true;
        var chkInvertLine = optPanel.add("checkbox", undefined, "Invert Line Art (Screen blend)");
        chkInvertLine.value = false;
        var chkDof = optPanel.add("checkbox", undefined, "Add Camera Lens Blur DOF adjustment layer");
        chkDof.value = false;

        // Actions
        var buildBtn = win.add("button", undefined, "Build Relight Comp");
        buildBtn.preferredSize.height = 32;

        var utilGroup = win.add("panel", undefined, "Active Comp Helpers");
        utilGroup.orientation = "row";
        utilGroup.alignChildren = ["fill", "center"];
        utilGroup.spacing = 6;
        utilGroup.margins = 8;
        var dofBtn = utilGroup.add("button", undefined, "Add Depth DOF");
        var shyBtn = utilGroup.add("button", undefined, "Toggle DATA Shy");

        function refreshScan() {
            var p = trimStr(folderEdit.text);
            if (!p) {
                scanInfoTxt.text = "Pick an export folder containing prores_4444, png_16bit, or EXR passes.";
                return;
            }
            var f = new Folder(p);
            if (!f.exists) {
                scanInfoTxt.text = "Folder not found on disk.";
                return;
            }
            var res = scanFolderPasses(f, chkProres.value);
            if (res.passes.length === 0 && !res.hasExr) {
                scanInfoTxt.text = "No Volmean Studio passes detected yet in '" + res.sceneName + "'.";
            } else {
                scanInfoTxt.text = "Detected (" + res.passes.length + " passes" + (res.hasExr ? " + EXR" : "") + "): " + res.passes.join(", ");
            }
            try { win.layout.layout(true); } catch (e) {}
        }

        browseBtn.onClick = function () {
            var chosen = Folder.selectDialog("Select Volmean Studio Export Folder");
            if (chosen) {
                folderEdit.text = chosen.fsName;
                refreshScan();
            }
        };

        chkProres.onClick = refreshScan;
        folderEdit.onChange = refreshScan;

        buildBtn.onClick = function () {
            var p = trimStr(folderEdit.text);
            if (!p) {
                var picked = Folder.selectDialog("Select Volmean Studio Export Folder");
                if (!picked) return;
                p = picked.fsName;
                folderEdit.text = p;
                refreshScan();
            }
            buildRelightComposition({
                folderPath: p,
                footageMode: (modeDrop.selection && modeDrop.selection.index === 1) ? "real" : "anime",
                is32Bpc: Boolean(bpcDrop.selection && bpcDrop.selection.index === 1),
                fps: fpsEdit.text,
                preferProres: chkProres.value,
                importExr: chkExr.value,
                invertLineart: chkInvertLine.value,
                addDepthDof: chkDof.value
            });
        };

        dofBtn.onClick = function () {
            app.beginUndoGroup("Volmean Studio - Add Depth DOF");
            try {
                var msg = applyDepthDofLayer(app.project ? app.project.activeItem : null);
                alert(msg);
            } finally {
                app.endUndoGroup();
            }
        };

        shyBtn.onClick = function () {
            app.beginUndoGroup("Volmean Studio - Toggle DATA Shy");
            try {
                var msg = toggleDataShyLayers(app.project ? app.project.activeItem : null);
                scanInfoTxt.text = msg;
            } finally {
                app.endUndoGroup();
            }
        };

        win.onResizing = win.onResize = function () {
            win.layout.resize();
        };

        if (win instanceof Window) {
            win.center();
            win.show();
        } else {
            win.layout.layout(true);
            win.layout.resize();
        }
        return win;
    }

    buildUI(thisObj);
})(this);
