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
    var SETTINGS_SECTION = "VolmeanStudio";
    var SETTINGS_LAST_FOLDER_KEY = "LastExportFolder";
    var RELIGHT_LAYER_NAME = "CONTROLS - 3D Relight (Ambient / Flip Y)";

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

    var CORE_IMPORT_ORDER = [
        "depth",
        "normal",
        "clean_plate",
        "albedo",
        "shading",
        "ao",
        "lineart",
        "edge_matte",
        "specular",
        "emissive"
    ];

    var EXTRA_IMPORT_ORDER = [
        "motion_vectors",
        "position",
        "curvature",
        "object_mask",
        "metallic",
        "roughness",
        "alpha",
        "beauty"
    ];

    var IMPORT_ORDER = CORE_IMPORT_ORDER.concat(EXTRA_IMPORT_ORDER);

    var IMAGE_EXT_RE = /\.(png|exr|tif|tiff|tga|jpg|jpeg|webp)$/i;
    var MOVIE_EXT_RE = /\.(mov|mp4|m4v|avi|mkv|webm)$/i;

    function trimStr(s) {
        return String(s || "").replace(/^\s+|\s+$/g, "");
    }

    function loadLastExportFolder() {
        try {
            if (app.settings && app.settings.haveSetting(SETTINGS_SECTION, SETTINGS_LAST_FOLDER_KEY)) {
                var saved = trimStr(app.settings.getSetting(SETTINGS_SECTION, SETTINGS_LAST_FOLDER_KEY));
                if (saved && new Folder(saved).exists) {
                    return saved;
                }
            }
        } catch (eLoad) {}
        return "";
    }

    function saveLastExportFolder(pathStr) {
        var clean = trimStr(pathStr);
        if (!clean) {
            return;
        }
        try {
            if (app.settings) {
                app.settings.saveSetting(SETTINGS_SECTION, SETTINGS_LAST_FOLDER_KEY, clean);
            }
        } catch (eSave) {}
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

    function scanFolderPasses(baseFolder, preferProres, includeExtra) {
        var sceneName = deriveSceneName(baseFolder);
        var corePasses = [];
        var extraPasses = [];
        var hasAlbedo = false;
        var maxFrames = 1;
        for (var i = 0; i < CORE_IMPORT_ORDER.length; i++) {
            var pid = CORE_IMPORT_ORDER[i];
            var asset = resolvePassAsset(baseFolder, sceneName, pid, preferProres);
            if (asset) {
                if (pid === "albedo") {
                    hasAlbedo = true;
                }
                corePasses.push(pid);
                if (asset.frameCount > maxFrames) {
                    maxFrames = asset.frameCount;
                }
            }
        }
        for (var j = 0; j < EXTRA_IMPORT_ORDER.length; j++) {
            var epid = EXTRA_IMPORT_ORDER[j];
            var easset = resolvePassAsset(baseFolder, sceneName, epid, preferProres);
            if (easset) {
                if (epid === "beauty" && !hasAlbedo) {
                    corePasses.push(epid);
                } else {
                    extraPasses.push(epid);
                }
                if (easset.frameCount > maxFrames) {
                    maxFrames = easset.frameCount;
                }
            }
        }
        var exrAsset = findExrAsset(baseFolder);
        if (exrAsset && exrAsset.frameCount > maxFrames) {
            maxFrames = exrAsset.frameCount;
        }
        return {
            sceneName: sceneName,
            passes: includeExtra ? corePasses.concat(extraPasses) : corePasses,
            coreCount: corePasses.length,
            extraCount: extraPasses.length,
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

    function findNormalLayerInComp(comp) {
        if (!comp) {
            return null;
        }
        for (var i = 1; i <= comp.numLayers; i++) {
            var lyr = comp.layers[i];
            var nm = String(lyr.name || "").toLowerCase();
            if (nm.indexOf("fx - 3d normal relight") === 0 || nm.indexOf("controls - 3d relight") === 0) {
                continue;
            }
            if (nm.indexOf("surface normals") !== -1 || nm.indexOf("normality") !== -1 || nm === "normal" || nm.indexOf("data - normal") !== -1) {
                return lyr;
            }
        }
        return null;
    }

    function findBaseLayerInComp(comp) {
        if (!comp) {
            return null;
        }
        for (var i = 1; i <= comp.numLayers; i++) {
            var lyr = comp.layers[i];
            var nm = String(lyr.name || "").toLowerCase();
            if (nm.indexOf("01 - base") === 0 || nm.indexOf("01 - beauty base") === 0) {
                return lyr;
            }
        }
        return null;
    }

    function findOrCreateKeyLight(comp) {
        for (var i = 1; i <= comp.numLayers; i++) {
            var lyr = comp.layers[i];
            if (lyr instanceof LightLayer) {
                return { layer: lyr, created: false };
            }
        }
        var light = comp.layers.addLight("Volmean 3D Key Light", [comp.width * 0.28, comp.height * 0.30]);
        light.lightType = LightType.POINT;
        try {
            light.property("Transform").property("Position").setValue([comp.width * 0.28, comp.height * 0.30, -450]);
        } catch (ePos) {}
        try {
            light.property("Light Options").property("Intensity").setValue(150);
            light.property("Light Options").property("Color").setValue([1.0, 0.90, 0.80]);
        } catch (eOpt) {}
        return { layer: light, created: true };
    }

    function buildLightDirExpr(lightName, coeffMode) {
        var safeName = String(lightName).replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
        var lines = [
            "var val = 0;",
            "try {",
            "  var L = thisComp.layer(\"" + safeName + "\");",
            "  var p = L.toWorld([0, 0, 0]);",
            "  var dx = p[0] - (thisComp.width * 0.5);",
            "  var dy = -(p[1] - (thisComp.height * 0.5));",
            "  var dz = -p[2];",
            "  var flipY = 0;",
            "  try { flipY = effect(\"Flip Normal Y (DirectX)\")(1); } catch (eF) {}",
            "  if (flipY > 0.5) { dy = -dy; }",
            "  var len = Math.sqrt(dx * dx + dy * dy + dz * dz);",
            "  if (len < 0.0001) { len = 1; }",
            "  var lx = dx / len;",
            "  var ly = dy / len;",
            "  var lz = dz / len;"
        ];
        if (coeffMode === "r") {
            lines.push("  val = 200.0 * lx;");
        } else if (coeffMode === "g") {
            lines.push("  val = 200.0 * ly;");
        } else if (coeffMode === "b") {
            lines.push("  val = 200.0 * lz;");
        } else {
            lines.push("  val = -100.0 * (lx + ly + lz);");
        }
        lines.push("} catch (err) {}");
        lines.push("val;");
        return lines.join("\n");
    }

    function addEffectSafe(parade, candidates) {
        if (!parade) {
            return null;
        }
        for (var i = 0; i < candidates.length; i++) {
            try {
                if (parade.canAddProperty(candidates[i])) {
                    return parade.addProperty(candidates[i]);
                }
            } catch (eCan) {}
            try {
                var fx = parade.addProperty(candidates[i]);
                if (fx) {
                    return fx;
                }
            } catch (eAdd) {}
        }
        return null;
    }

    function applyNormalRelightRig(comp) {
        if (!comp || !(comp instanceof CompItem)) {
            return "Open or select a target composition first.";
        }
        var normalLyr = findNormalLayerInComp(comp);
        if (!normalLyr) {
            return "No 'DATA - Surface Normals' layer found in '" + comp.name + "'. Import a pass folder with Normal first.";
        }

        // Remove any previous Volmean 3D Normal Relight control layer so repeated clicks stay clean
        for (var i = comp.numLayers; i >= 1; i--) {
            var oldNm = String(comp.layers[i].name || "");
            if (oldNm === "FX - 3D Normal Relight" || oldNm === RELIGHT_LAYER_NAME) {
                comp.layers[i].remove();
            }
        }

        var lightInfo = findOrCreateKeyLight(comp);
        var lightLyr = lightInfo.layer;
        try { lightLyr.label = 2; } catch (eLl) {}
        var baseLyr = findBaseLayerInComp(comp);

        var fxLyr = normalLyr.duplicate();
        fxLyr.name = RELIGHT_LAYER_NAME;
        fxLyr.enabled = true;
        fxLyr.shy = false;
        fxLyr.guideLayer = false;
        fxLyr.blendingMode = BlendingMode.MULTIPLY;
        try { fxLyr.label = 13; } catch (eLb) {}
        try { fxLyr.comment = "3D Relight Controls: select this layer and adjust Effect Controls -> Ambient Fill (%) & Flip Normal Y (DirectX)."; } catch (eCm) {}
        try {
            fxLyr.preserveTransparency = true;
        } catch (ePt) {}
        if (baseLyr) {
            try {
                fxLyr.moveBefore(baseLyr);
            } catch (eMove) {}
        }

        var parade = fxLyr.property("ADBE Effect Parade");
        var ambCtrl = parade.addProperty("ADBE Slider Control");
        ambCtrl.name = "Ambient Fill (%)";
        try {
            ambCtrl.property("ADBE Slider Control-0001").setValue(25);
        } catch (eAmb) {
            try { ambCtrl.property("Slider").setValue(25); } catch (eAmb2) {}
        }

        var flipCtrl = parade.addProperty("ADBE Checkbox Control");
        flipCtrl.name = "Flip Normal Y (DirectX)";
        try {
            flipCtrl.property("ADBE Checkbox Control-0001").setValue(0);
        } catch (eFlip) {
            try { flipCtrl.property("Checkbox").setValue(0); } catch (eFlip2) {}
        }

        // 1. Channel Mixer: dot(Normal, LightDir) using only built-in AE GPU effects
        var cm = addEffectSafe(parade, ["ADBE CHANNEL MIXER", "Channel Mixer", "ADBE Channel Mixer"]);
        if (cm) {
            try { cm.property("ADBE CHANNEL MIXER-0013").setValue(1); } catch (eMono) {
                try { cm.property("Monochrome").setValue(1); } catch (eMono2) {
                    try { cm.property(13).setValue(1); } catch (eMono3) {}
                }
            }
            var cmMap = [
                ["ADBE CHANNEL MIXER-0001", "Red-Red", 1, "r"],
                ["ADBE CHANNEL MIXER-0002", "Red-Green", 2, "g"],
                ["ADBE CHANNEL MIXER-0003", "Red-Blue", 3, "b"],
                ["ADBE CHANNEL MIXER-0004", "Red-Const", 4, "c"]
            ];
            for (var m = 0; m < cmMap.length; m++) {
                var prop = null;
                try { prop = cm.property(cmMap[m][0]); } catch (eP1) {}
                if (!prop) {
                    try { prop = cm.property(cmMap[m][1]); } catch (eP2) {}
                }
                if (!prop) {
                    try { prop = cm.property(cmMap[m][2]); } catch (eP3) {}
                }
                if (prop && prop.canSetExpression) {
                    prop.expression = buildLightDirExpr(lightLyr.name, cmMap[m][3]);
                }
            }
        }

        // 2. Levels: clamp negative N*L values to [0, 1] in 16 bpc & 32 bpc
        var lvl = addEffectSafe(parade, ["ADBE Easy Levels2", "ADBE Pro Levels2", "Levels"]);
        if (lvl) {
            try { lvl.property("Clip To Output Black").setValue(1); } catch (eCb) {}
            try { lvl.property("Clip To Output White").setValue(1); } catch (eCw) {}
        }

        // 3. Tint: apply 3D light color
        var safeLight = String(lightLyr.name).replace(/\\/g, "\\\\").replace(/"/g, "\\\"");
        var tint = addEffectSafe(parade, ["ADBE Tint", "Tint"]);
        if (tint) {
            try { tint.property("ADBE Tint-0001").setValue([0, 0, 0, 1]); } catch (eTb) {}
            try { tint.property("ADBE Tint-0003").setValue(100); } catch (eTa) {}
            var tintWhite = null;
            try { tintWhite = tint.property("ADBE Tint-0002"); } catch (eTw1) {}
            if (!tintWhite) {
                try { tintWhite = tint.property("Map White To"); } catch (eTw2) {}
            }
            if (tintWhite && tintWhite.canSetExpression) {
                tintWhite.expression = [
                    "var col = [1, 1, 1, 1];",
                    "try {",
                    "  var c = thisComp.layer(\"" + safeLight + "\").lightOption.color;",
                    "  col = [c[0], c[1], c[2], 1];",
                    "} catch (e) {}",
                    "col;"
                ].join("\n");
            }
        }

        // 4. Exposure: apply light intensity & Ambient Fill (%) offset
        var expFx = addEffectSafe(parade, ["ADBE Exposure2", "Exposure"]);
        if (expFx) {
            var expProp = null;
            try { expProp = expFx.property("ADBE Exposure2-0003"); } catch (eEx1) {}
            if (!expProp) {
                try { expProp = expFx.property("Exposure"); } catch (eEx2) {}
            }
            if (expProp && expProp.canSetExpression) {
                expProp.expression = [
                    "var stops = 0;",
                    "try {",
                    "  var L = thisComp.layer(\"" + safeLight + "\");",
                    "  var intens = L.active ? (L.lightOption.intensity / 100.0) : 0.0;",
                    "  if (intens <= 0.0001) { stops = -20.0; } else { stops = Math.log(intens) / Math.LN2; }",
                    "} catch (e) {}",
                    "stops;"
                ].join("\n");
            }

            var offProp = null;
            try { offProp = expFx.property("ADBE Exposure2-0004"); } catch (eOf1) {}
            if (!offProp) {
                try { offProp = expFx.property("Offset"); } catch (eOf2) {}
            }
            if (offProp && offProp.canSetExpression) {
                offProp.expression = [
                    "var amb = 0.25;",
                    "try { amb = Math.max(0.0, Math.min(2.0, effect(\"Ambient Fill (%)\")(1) / 100.0)); } catch (e) {}",
                    "amb;"
                ].join("\n");
            }
        }

        enable3DPassLayers(comp, baseLyr, fxLyr);
        try {
            for (var s = 1; s <= comp.numLayers; s++) {
                comp.layers[s].selected = (comp.layers[s] === fxLyr);
            }
        } catch (eSel) {}

        return (
            "Added '" + RELIGHT_LAYER_NAME + "' linked to '" + lightLyr.name + "'" +
            (lightInfo.created ? " (created new 3D Point Light)" : "") +
            ". Select it for Effect Controls, and move the 3D light in X/Y/Z!"
        );
    }

    function setLayerAcceptsLights(lyr, accepts) {
        try {
            var mat = lyr.property("ADBE Material Options Group");
            if (mat) {
                var acc = mat.property("ADBE Accepts Lights");
                if (acc) {
                    acc.setValue(accepts ? 1 : 0);
                }
            }
        } catch (eMat) {}
    }

    function enable3DPassLayers(comp, baseLyr, fxLyr) {
        if (!comp) {
            return;
        }
        if (baseLyr) {
            try {
                baseLyr.threeDLayer = true;
                setLayerAcceptsLights(baseLyr, true);
            } catch (eB3) {}
        }

        var overlayPrefixes = [
            "fx - 3d normal relight",
            "controls - 3d relight",
            "02 - ",
            "03 - ",
            "04 - ",
            "05 - ",
            "05b - ",
            "06 - "
        ];

        for (var i = 1; i <= comp.numLayers; i++) {
            var lyr = comp.layers[i];
            if (!lyr || lyr instanceof LightLayer || lyr instanceof CameraLayer) {
                continue;
            }
            var nm = String(lyr.name || "").toLowerCase();
            if (nm.indexOf("data -") === 0 || nm.indexOf("ref -") === 0 || nm.indexOf("fx - depth dof") === 0) {
                continue;
            }
            if (nm.indexOf("00 - 2.5d clean-plate") === 0) {
                try {
                    lyr.threeDLayer = true;
                    setLayerAcceptsLights(lyr, true);
                } catch (eCp) {}
                continue;
            }
            var isOverlay = (fxLyr && lyr === fxLyr);
            if (!isOverlay) {
                for (var p = 0; p < overlayPrefixes.length; p++) {
                    if (nm.indexOf(overlayPrefixes[p]) === 0) {
                        isOverlay = true;
                        break;
                    }
                }
            }
            if (isOverlay) {
                try {
                    lyr.threeDLayer = true;
                    setLayerAcceptsLights(lyr, false);
                    if (baseLyr && lyr !== baseLyr && lyr.parent !== baseLyr) {
                        lyr.parent = baseLyr;
                    }
                } catch (eOv) {}
            }
        }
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

            var importList = CORE_IMPORT_ORDER.slice(0);
            if (options.importExtraData) {
                importList = EXTRA_IMPORT_ORDER.concat(CORE_IMPORT_ORDER);
            }

            for (var i = 0; i < importList.length; i++) {
                var pid = importList[i];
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

            if (!options.importExtraData && !imported.albedo) {
                var beautyAsset = resolvePassAsset(baseFolder, sceneName, "beauty", options.preferProres);
                if (beautyAsset) {
                    var bItem = importAssetIntoBin(beautyAsset, "beauty", bin, fpsInput);
                    if (bItem) {
                        imported.beauty = bItem;
                        importedCount++;
                        if (!primaryItem) {
                            primaryItem = bItem;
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

            if (options.addNormalRelight && imported.normal) {
                applyNormalRelightRig(comp);
            }

            if (options.addDepthDof && imported.depth) {
                applyDepthDofLayer(comp);
            }

            comp.openInViewer();
            alert(
                "Volmean Studio Comp Ready!\n\n" +
                "Comp: " + comp.name + " (" + (options.is32Bpc ? "32 bpc" : "16 bpc") + ")\n" +
                "Imported Passes: " + importedCount + (exrItem ? " + Multi-Layer EXR" : "") + "\n" +
                "- Move the 3D Point Light in X/Y/Z to relight.\n" +
                "- Select '" + RELIGHT_LAYER_NAME + "' for Ambient Fill (%) & Flip Y.\n" +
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
        var chkExtraData = optPanel.add("checkbox", undefined, "Import extra DATA passes (PBR / RSMB / XYZ)");
        chkExtraData.value = false;
        var chkExr = optPanel.add("checkbox", undefined, "Import Multi-Layer EXR sequence into bin");
        chkExr.value = false;
        var chkInvertLine = optPanel.add("checkbox", undefined, "Invert Line Art (Screen blend)");
        chkInvertLine.value = false;
        var chkRelight = optPanel.add("checkbox", undefined, "Add 3D Normal Relight rig (no plugin)");
        chkRelight.value = true;
        var chkDof = optPanel.add("checkbox", undefined, "Add Camera Lens Blur DOF adjustment layer");
        chkDof.value = false;

        // Actions
        var buildBtn = win.add("button", undefined, "Build Relight Comp");
        buildBtn.preferredSize.height = 32;

        var utilGroup = win.add("panel", undefined, "Active Comp Helpers");
        utilGroup.orientation = "column";
        utilGroup.alignChildren = ["fill", "top"];
        utilGroup.spacing = 6;
        utilGroup.margins = 8;
        var relightBtn = utilGroup.add("button", undefined, "Add 3D Relight");
        var utilRow2 = utilGroup.add("group");
        utilRow2.orientation = "row";
        utilRow2.alignChildren = ["fill", "center"];
        utilRow2.spacing = 6;
        var dofBtn = utilRow2.add("button", undefined, "Add Depth DOF");
        var shyBtn = utilRow2.add("button", undefined, "Toggle DATA Shy");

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
            var res = scanFolderPasses(f, chkProres.value, chkExtraData.value);
            if (res.passes.length === 0 && !res.hasExr && res.extraCount === 0) {
                scanInfoTxt.text = "No Volmean Studio passes detected yet in '" + res.sceneName + "'.";
            } else {
                var skippedNotes = [];
                if (!chkExtraData.value && res.extraCount > 0) {
                    skippedNotes.push(res.extraCount + " extra skipped");
                }
                if (res.hasExr) {
                    skippedNotes.push(chkExr.value ? "+ EXR" : "EXR skipped");
                }
                scanInfoTxt.text = (
                    "Detected (" + res.passes.length + " AE passes" +
                    (skippedNotes.length ? "; " + skippedNotes.join(", ") : "") +
                    "): " + res.passes.join(", ")
                );
            }
            try { win.layout.layout(true); } catch (e) {}
        }

        function pickExportFolderDialog() {
            var cur = trimStr(folderEdit.text) || loadLastExportFolder();
            if (cur) {
                var curDir = new Folder(cur);
                if (curDir.exists) {
                    return curDir.selectDlg("Select Volmean Studio Export Folder");
                }
                if (curDir.parent && curDir.parent.exists) {
                    return curDir.parent.selectDlg("Select Volmean Studio Export Folder");
                }
            }
            return Folder.selectDialog("Select Volmean Studio Export Folder");
        }

        browseBtn.onClick = function () {
            var chosen = pickExportFolderDialog();
            if (chosen) {
                folderEdit.text = chosen.fsName;
                saveLastExportFolder(chosen.fsName);
                refreshScan();
            }
        };

        chkProres.onClick = refreshScan;
        chkExtraData.onClick = refreshScan;
        chkExr.onClick = refreshScan;
        folderEdit.onChange = function () {
            saveLastExportFolder(folderEdit.text);
            refreshScan();
        };

        buildBtn.onClick = function () {
            var p = trimStr(folderEdit.text);
            if (!p) {
                var picked = pickExportFolderDialog();
                if (!picked) return;
                p = picked.fsName;
                folderEdit.text = p;
                refreshScan();
            }
            saveLastExportFolder(p);
            buildRelightComposition({
                folderPath: p,
                footageMode: (modeDrop.selection && modeDrop.selection.index === 1) ? "real" : "anime",
                is32Bpc: Boolean(bpcDrop.selection && bpcDrop.selection.index === 1),
                fps: fpsEdit.text,
                preferProres: chkProres.value,
                importExtraData: chkExtraData.value,
                importExr: chkExr.value,
                invertLineart: chkInvertLine.value,
                addNormalRelight: chkRelight.value,
                addDepthDof: chkDof.value
            });
        };

        relightBtn.onClick = function () {
            app.beginUndoGroup("Volmean Studio - Add 3D Normal Relight");
            try {
                var msg = applyNormalRelightRig(app.project ? app.project.activeItem : null);
                scanInfoTxt.text = msg;
                alert(msg);
            } finally {
                app.endUndoGroup();
            }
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

        var savedFolder = loadLastExportFolder();
        if (savedFolder) {
            folderEdit.text = savedFolder;
            refreshScan();
        }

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
