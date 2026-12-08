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
        "emissive",
        "beauty"
    ];

    var EXTRA_IMPORT_ORDER = [
        "motion_vectors",
        "position",
        "curvature",
        "object_mask",
        "metallic",
        "roughness",
        "alpha"
    ];

    var EXPORT_INFO_FILE = "volmean_export.json";
    // 28 px app icon (PNG bytes) for the panel header
    var ICON_PNG = "\x89\x50\x4E\x47\x0D\x0A\x1A\x0A\x00\x00\x00\x0D\x49\x48\x44\x52\x00\x00\x00\x1C\x00\x00\x00\x1C\x08\x06\x00\x00\x00\x72\x0D\xDF\x94\x00\x00\x05\xCB\x49\x44\x41\x54\x78\xDA\x6D\x96\xDF\x6F\x1C\x57\x15\xC7\x3F\xE7\xCE\xCC\xCE\xEE\xDA\xB5\x6B\xDC\x24\xA6\x75\xAC\xA8\x6E\x08\x75\x5C\x84\xF0\x03\xE2\x97\xE0\xA1\x84\x8A\x26\x02\x8A\x4A\x50\xA5\x0A\x55\x8A\xC2\x1B\x12\xFC\x03\x56\xDE\x78\xE7\xA1\x4A\x5F\xA8\x2A\xAA\x56\x34\x21\x88\x08\xA8\xD4\x8A\x36\xC9\x43\x5B\x21\xA3\x28\x52\xC2\x8F\xA4\x91\x8A\xAC\x20\xA8\x12\xDB\xF1\x8F\xDD\x99\xB9\xF7\x1C\x1E\x66\x76\x67\xD6\xF1\x48\xA3\x7B\xF7\xCC\xDD\xFB\x3D\xDF\xEF\xF9\x71\xAF\x50\x3F\x52\x8D\x06\xE0\x9C\xE3\xD4\xCB\x2F\x27\xAC\x00\x4B\xC0\x4A\xF5\x75\xA9\x1E\x56\xA8\xED\xC3\xDF\x4B\x70\xF6\xF4\x69\x2F\x22\xB6\xD7\xBE\xD2\x30\x9A\x00\xF3\x5F\xF8\xF6\x89\xAC\x9F\xBD\xE0\xBD\x5F\x50\xD5\x4E\xB9\x50\x05\xB3\xFA\x7F\x56\xFD\x1B\x63\x60\xB7\xD2\x58\xAE\x15\xE9\x45\x2E\xFA\x7B\x9A\xB6\xDE\xFC\xF7\xCD\x0F\x7E\x5F\x2D\x19\x62\x08\x20\xCF\x3F\xFF\xF3\xF4\x83\xAB\x7F\xFB\x75\xE1\xFD\xC9\x10\x3C\xA6\x3A\x70\x0A\xCC\x46\x00\xAC\xB2\x0D\x1C\xB0\x11\x67\xAA\xEF\x22\x44\x22\xA4\xAD\xF8\xFC\xE2\xE7\x16\x7E\xF2\xCE\x3B\xBF\xD9\x01\x88\x60\xD9\x89\x5C\xD2\x8D\x3C\x79\x3D\x2F\xFC\x49\xEF\xF3\x02\x53\x44\x40\x44\x4C\xC0\x10\x4C\x04\x13\xCA\x91\x6A\x14\x31\xC3\xD4\x6A\x24\x6B\xCC\x55\x55\x43\x08\xC1\x16\xEF\xDE\xFB\xF4\xE8\xCE\xE6\xFF\xDE\x04\x9C\x00\x1C\x5E\x7C\xFA\xBB\xF7\xB7\x7B\x7F\xF4\x45\x56\x00\x89\x88\xE0\x8B\x8C\xE0\x8B\x4A\xF4\x81\x86\x35\x3B\xA9\xF8\x47\x49\x5A\x2D\xB1\xEA\x6B\xBD\x16\x40\x35\x14\x71\xDC\x4A\xC6\xBA\x9D\xE7\x56\x6F\xFF\xF5\x42\x0C\xD0\xCB\xB2\x97\x42\x08\x06\x26\x22\x8E\x22\xEF\x31\x35\x35\xCD\x67\xE7\x0E\xE3\xC4\x61\xAA\xD5\x56\x03\x22\xA5\x1F\x5B\x9B\xF7\x58\xFD\xE4\x5F\x98\x09\xB2\xCB\xB1\xD2\x07\x43\x44\x24\x84\xA0\x59\xD6\x7F\x09\xB8\x10\x9B\x99\x7B\xF4\xF1\xAF\x3E\x69\x1A\x44\x44\x9C\x2F\x32\xA6\xA6\xA6\x59\xFA\xDA\xB3\xE0\x62\x2C\x28\xCE\x39\x82\x81\x99\x62\x5A\xB2\x51\x53\x66\xA2\x98\xF1\x89\x47\xB8\x7E\xF5\x32\x71\x92\x42\x08\x58\x03\xAC\x72\xC0\x19\xEA\x7C\x08\x47\x96\x97\xDF\x8B\xE3\x9F\xBE\xF2\x4A\xA4\x66\xAD\xD2\x2B\x21\x84\x82\x47\xE7\x0E\x23\x2E\xA6\xBF\xB3\x0D\xE2\xD8\xDC\xBE\x8F\x33\x5F\xCA\x38\x08\x95\x19\x0A\x74\xC6\x26\x68\xB7\x53\xD6\x36\xEE\xD3\x6D\x77\x11\x19\x01\xAB\x13\x0F\x4B\x56\x56\xDE\x68\xC5\xE5\x0F\x1D\x66\x63\x99\x60\x82\x06\x05\x71\xF4\xB6\xD7\xF8\xD6\xA1\xFD\xCC\x1F\xD8\x47\x08\x8A\xDA\x20\x27\x0C\xAD\x58\xE7\x47\x1E\xE3\xDA\xED\x9B\x9C\xBB\x72\x89\xA0\x55\x7C\x87\x31\xAF\x81\x3B\x9D\x31\x8B\x87\x65\x6F\x56\x16\x09\xE5\x66\xCE\x95\xCC\xBE\x79\x68\x3F\xC7\x9E\x5A\x64\x63\xA7\x07\x40\xF0\x81\x2C\xCF\x50\xB5\x21\x78\xDF\x8C\x67\x96\xBE\x42\x96\xE7\xBC\xF6\xEE\xDB\x7C\xE6\xA1\x49\xBC\x6A\xA5\x44\xA3\xB5\xB0\x4A\xCC\x4A\x5D\x67\xD2\x50\x20\x98\xE1\xCC\xF3\xC4\xFE\x7D\x6C\xEC\xF4\xE8\xE7\x39\xF7\x36\xD6\x58\xDF\x5C\x27\x6D\xB5\x4A\x05\x2A\x79\x8B\x22\xE7\xEE\xBA\x30\x3F\x33\xC3\xE2\xDC\x1C\xB7\xEE\xDC\x21\x8A\x13\x22\xE7\x06\x1C\x41\x0D\x98\xA5\x66\xD8\xA0\xAE\x55\x31\x0B\x10\x54\x01\xE1\xDE\xC6\x1A\x3E\x64\x9C\x3C\x76\x8C\x89\xEE\x18\x16\x14\x53\xAB\x47\x55\x34\x28\x3F\xFB\xDE\x8F\xB8\xF8\xE1\x15\x7E\x71\xF6\x57\xF4\xBD\x47\xC4\x35\x9A\xC4\x2A\xAE\xEC\x8D\x83\x16\x55\xD7\x99\x69\x09\xAA\x66\x04\xEF\x59\xDF\x5C\xE7\xD9\xAF\x7F\x83\xD9\x47\x66\x88\xCD\x91\x48\xF4\xC0\xDB\x92\x88\x50\x04\x5E\x7C\xFA\x04\xA7\xBE\x73\x9C\xAD\x9D\x6D\x9C\x0C\xBA\xA7\x36\x18\x36\x13\xAA\xD2\xBD\x0C\x4F\x39\xC9\xF2\x8C\xB4\xD5\x62\xB2\x3B\xCE\xCE\xF6\x36\xAA\x0A\xAA\x58\x30\x54\x47\x99\x06\xEF\xE9\x6F\x6D\xB1\x70\xF0\x10\xCE\xB9\x46\x13\x2A\x61\xDD\xD2\x20\x6C\x83\x54\xAE\xDA\xAC\x99\xD6\xD9\xA8\x86\x06\x25\x84\x50\xAE\xD3\x4A\x01\x2D\xE7\xF5\x5B\x26\x8A\x18\x84\x10\xAA\x3E\x66\x8D\xBC\x59\xC5\xAD\xD0\xAC\x95\xF2\xD9\xBA\xBF\x46\x1C\xC5\x28\xF5\x5E\x25\x50\x83\x4D\x28\xE3\x56\xB3\x53\x54\xAD\xB4\x07\xAD\x5B\x61\x2D\x5D\x25\xE9\x4A\xCD\xCE\xD4\x88\xE2\x94\xD5\x4F\xFE\xC9\xF8\xC4\x34\x9D\xB1\x89\x8A\x69\xE9\xB9\x05\xC3\x44\x2B\x49\x6D\x0F\x30\xAD\x9C\xD0\x61\x68\x1A\xF1\xA9\xCA\x62\x58\x86\x25\xA8\x08\x98\xC2\xF5\xAB\x97\x69\xB7\xDB\xE4\x47\x1E\x23\xAB\x52\xDF\xD4\x30\xA9\xA5\xDC\x13\x2C\x58\xCD\x9E\xDD\x75\x08\x6E\x54\x65\xA3\x3C\x9A\x84\x24\x49\x59\xDB\xD8\xE0\xDA\xED\x9B\x8C\x77\xBA\x38\x64\xE8\x7D\x29\xE9\x6E\xB0\x1A\x48\x07\x45\x4F\xDD\x6D\xB4\xC2\xD8\x55\x87\xF5\x41\xAB\x21\xD0\x6D\x77\x39\x7F\xE5\x12\x59\x9E\x33\x3F\x33\x53\x6E\x2C\x52\x31\xDC\x0D\xA6\x23\x31\x1D\x76\xCB\xA1\xA4\x0D\x86\x98\x36\xA8\x0F\xAE\x10\xA5\xBC\x5E\x8D\xD7\xDE\x7D\x9B\xB7\x2E\xFF\x85\xD8\x45\x78\x1F\xF0\x45\x41\xE1\x3D\xBE\xF0\xF8\xE6\xE8\x03\x45\x51\x20\x06\x59\x91\x57\x59\x5D\xEF\xDB\xEB\xF5\xC4\x9D\x3D\x7B\x3A\x80\xE4\xB6\xAB\xD1\xD6\xE7\x19\x4C\x3D\x34\xC9\xAD\x3B\x77\xB8\xF8\xE1\x15\xA6\xA7\xA6\x99\xE8\x8C\xF1\x70\x67\x9C\x87\x3B\x63\xC3\x77\xB2\x33\xC6\x64\xBB\xCB\xBE\xF1\x49\x7A\x79\xC6\xB9\x8F\xDE\x27\x72\x51\x9D\x1B\x66\xC5\xD2\xD2\x52\x2E\x00\x07\xE6\xBE\x74\xBE\x9F\x17\xDF\x47\xBD\x0E\x64\x1E\x39\x62\x04\x42\x28\xE8\xC4\x11\xA7\x9E\x39\xC1\xD1\xD9\x43\xF8\x81\xF7\x56\x25\x88\x19\x68\xC9\xEC\xDC\x47\xEF\x73\xE9\xC6\x35\x3A\xAD\x14\x35\x0B\x80\xA4\xAD\xD6\x9F\xD7\x3F\xFD\xF8\x78\x0C\xD0\xED\xB4\x5E\x2D\x8A\xF0\x9C\x37\x0B\x22\xF2\xC0\x79\x66\x66\x44\x2E\xA2\xEF\x03\xBF\x7C\xEB\x75\x9C\xB8\x61\x51\x8F\xDC\xE0\x30\x82\x2A\x4E\x22\xBA\x69\x8A\x56\x57\x1B\x17\xC7\x49\xDA\x49\x5F\x1D\x1C\x10\x4E\x44\xF4\xC0\xC1\x2F\xFE\xAE\x9F\x17\x3F\x08\xBE\x28\x44\x70\x18\xC2\x1E\x32\x97\xBD\xD1\x46\x8B\x7A\xD7\xD9\x57\xF6\x60\x35\x53\x55\x5C\x94\x74\xD2\xE4\x4F\x77\xFF\x7B\xEB\xB8\x88\x88\x2B\xD5\x33\xF7\xD4\x91\xA3\x2F\xA6\xAD\xE4\x42\x1C\x27\x09\x48\x64\xE0\x0C\x1C\x86\xA3\x9A\x9B\x99\x0B\xAA\x2E\x04\x75\x3E\xD4\xF3\xA0\xEA\x7C\x63\xAE\xA6\xCE\x4C\x22\x17\xC5\x49\x27\x4D\x2E\x7E\xFE\x89\xA3\x3F\x96\xEA\xD2\x33\x7A\x11\x16\x38\x38\xFF\xE5\x1F\xF6\xFB\xFD\x17\x8A\x50\x3C\x89\x59\x7B\x98\x66\x6A\xC3\xAE\x6F\x36\x5A\x4A\x95\x75\xC8\x54\x8C\xCC\x45\xD1\x3F\x3A\xED\xF6\x1B\xFF\x59\xBD\xFE\xDB\xAA\x26\xA5\x09\xF8\xC0\x95\x7C\x79\xF9\xBD\xF8\xC6\x8D\x3F\x24\xB0\x5A\x99\x67\x29\xE7\xB3\xC3\x46\x5C\xDB\x46\x9F\x85\x85\x85\xE2\xCC\x99\x33\x7E\xAF\x7D\xFF\x0F\xF3\x79\x91\x20\x65\x22\x21\xAE\x00\x00\x00\x00\x49\x45\x4E\x44\xAE\x42\x60\x82";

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

    // Export info written by Volmean Studio next to the passes (fps, footage mode, normal format...).
    // ExtendScript has no JSON object, so the file (plain JSON, numbers/strings/booleans only) is evaluated.
    function readExportInfo(baseFolder) {
        try {
            var f = new File(baseFolder.fsName + "/" + EXPORT_INFO_FILE);
            if (!f.exists) {
                return null;
            }
            f.encoding = "UTF-8";
            if (!f.open("r")) {
                return null;
            }
            var txt = trimStr(f.read());
            f.close();
            if (txt.charAt(0) !== "{" || /[;()=]/.test(txt.replace(/"(?:[^"\\]|\\.)*"/g, ""))) {
                return null;
            }
            var info = eval("(" + txt + ")");
            return (info && typeof info === "object") ? info : null;
        } catch (eInfo) {
            return null;
        }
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
        var maxFrames = 1;
        for (var i = 0; i < CORE_IMPORT_ORDER.length; i++) {
            var pid = CORE_IMPORT_ORDER[i];
            var asset = resolvePassAsset(baseFolder, sceneName, pid, preferProres);
            if (asset) {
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
                extraPasses.push(epid);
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
            info: readExportInfo(baseFolder),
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
        // PNG alpha is always straight (unmatted); don't let AE guess premultiplied
        if (!asset.isMovie && item.mainSource && /\.png$/i.test(asset.file.name)) {
            try {
                if (item.mainSource.hasAlpha) {
                    item.mainSource.alphaMode = AlphaMode.STRAIGHT;
                }
            } catch (eAlpha) {}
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

    function applyNormalRelightRig(comp, flipYDefault) {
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
        var flipVal = flipYDefault ? 1 : 0;
        try {
            flipCtrl.property("ADBE Checkbox Control-0001").setValue(flipVal);
        } catch (eFlip) {
            try { flipCtrl.property("Checkbox").setValue(flipVal); } catch (eFlip2) {}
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
        // The rig does all the lighting from the normals. A layer that also accepts AE's own lights would be lit
        // twice (as a flat card facing the camera), so every pass layer ignores the light.
        if (baseLyr) {
            try {
                baseLyr.threeDLayer = true;
                setLayerAcceptsLights(baseLyr, false);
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
                    setLayerAcceptsLights(lyr, false);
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

    // Walk an effect's properties (groups included) and return the first leaf that passes test(prop)
    function findEffectProp(group, test) {
        for (var i = 1; i <= group.numProperties; i++) {
            var p = group.property(i);
            if (!p) {
                continue;
            }
            if (p.propertyType === PropertyType.PROPERTY) {
                if (test(p)) {
                    return p;
                }
            } else {
                var hit = findEffectProp(p, test);
                if (hit) {
                    return hit;
                }
            }
        }
        return null;
    }

    function applyDepthDofLayer(comp, depthNearIsWhite) {
        if (!comp || !(comp instanceof CompItem)) {
            return "Open or select a target composition first.";
        }
        var depthLyr = findDepthLayerInComp(comp);
        if (!depthLyr) {
            return "No Z-Depth layer found in '" + comp.name + "'. Import a pass folder with Depth first.";
        }
        if (depthNearIsWhite === undefined || depthNearIsWhite === null) {
            depthNearIsWhite = true;  // Volmean Studio's default depth: near = white
        }
        for (var o = comp.numLayers; o >= 1; o--) {
            if (String(comp.layers[o].name || "") === "FX - Depth DOF (Camera Lens Blur)") {
                comp.layers[o].remove();
            }
        }
        var adj = comp.layers.addSolid([1, 1, 1], "FX - Depth DOF (Camera Lens Blur)", comp.width, comp.height, comp.pixelAspect, comp.duration);
        adj.adjustmentLayer = true;
        adj.moveToBeginning();
        var fx = null;
        try {
            fx = adj.property("ADBE Effect Parade").addProperty("ADBE Camera Lens Blur");
        } catch (eFx) {}
        if (!fx) {
            return "Created '" + adj.name + "', but Camera Lens Blur could not be added.";
        }
        var radius = findEffectProp(fx, function (p) { return /radius/i.test(p.name) || p.matchName === "ADBE Camera Lens Blur-0001"; });
        if (radius) {
            try { radius.setValue(8); } catch (eRad) {}
        }
        var mapLayer = findEffectProp(fx, function (p) { return p.propertyValueType === PropertyValueType.LAYER_INDEX; });
        if (!mapLayer) {
            return "Added '" + adj.name + "', but its Blur Map could not be linked. Set Blur Map > Layer to '" + depthLyr.name + "'.";
        }
        mapLayer.setValue(depthLyr.index);
        // Camera Lens Blur keeps black sharp at Focal Distance 0. Near = white in the depth pass, so invert the
        // map: the nearest surfaces stay sharp and the background blurs (raise Blur Focal Distance to refocus).
        var inv = findEffectProp(fx, function (p) { return /invert/i.test(p.name) && p.propertyValueType === PropertyValueType.OneD; });
        var inverted = false;
        if (inv) {
            try { inv.setValue(depthNearIsWhite ? 1 : 0); inverted = depthNearIsWhite; } catch (eInv) {}
        }
        return "Added 'FX - Depth DOF' using '" + depthLyr.name + "'" +
            (depthNearIsWhite && !inverted ? " (could not invert the map: tick Blur Map > Invert so the subject stays sharp)" : "") + ".";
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

            // 4. Original Shading (off by default). Base Color x Shading at 100% rebuilds the original frame.
            // Real Footage shading is HDR stored at 1/4 in PNG / ProRes: +2 stops undoes it (32 bpc keeps the
            // highlights above 1; 16 bpc clips them).
            var shLyr = addCompLayer(comp, imported.shading, "02 - Original Shading (Multiply)", BlendingMode.MULTIPLY, false, 100, false);
            if (shLyr && options.footageMode === "real") {
                try {
                    var shExp = shLyr.property("ADBE Effect Parade").addProperty("ADBE Exposure2");
                    shExp.property("ADBE Exposure2-0003").setValue(2.0);
                } catch (eExp) {
                    try { shExp.property("Exposure").setValue(2.0); } catch (eExp2) {}
                }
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
                applyNormalRelightRig(comp, options.normalDirectX);
            }

            if (options.addDepthDof && imported.depth) {
                applyDepthDofLayer(comp, options.depthNearIsWhite);
            }

            comp.openInViewer();
            if (!options.quiet) {
                alert(
                    "Volmean Studio Comp Ready!\n\n" +
                    "Comp: " + comp.name + " (" + (options.is32Bpc ? "32 bpc" : "16 bpc") + ")\n" +
                    "Imported Passes: " + importedCount + (exrItem ? " + Multi-Layer EXR" : "") + "\n" +
                    (imported.normal && options.addNormalRelight
                        ? "- Move the 3D Point Light in X/Y/Z to relight.\n- Select '" + RELIGHT_LAYER_NAME + "' for Ambient Fill (%) & Flip Y.\n"
                        : "") +
                    (imported.depth ? "- Use 'DATA - Z-Depth' for Camera Lens Blur DOF.\n" : "") +
                    (options.footageMode === "real" && !options.is32Bpc && imported.shading
                        ? "- Real Footage shading is HDR: switch the project to 32 bpc to keep its highlights.\n"
                        : "")
                );
            }
        } catch (err) {
            if (options.quiet) {
                $.global.VOLMEAN_LAST_ERROR = err.toString() + " (line " + err.line + ")";
            } else {
                alert("Volmean Studio AE Panel Error:\n" + err.toString());
            }
        } finally {
            app.endUndoGroup();
        }
    }

    function buildUI(containerObj) {
        var win = (containerObj instanceof Panel)
            ? containerObj
            : new Window("palette", PANEL_TITLE, undefined, { resizeable: true });

        // ---------- Look: Volmean Studio "Midnight Rose" (same colours as the app) ----------
        var C = {
            bg: [0.039, 0.059, 0.110, 1],         // #0a0f1c
            card: [0.067, 0.094, 0.157, 1],       // #111828
            cardBorder: [0.129, 0.157, 0.224, 1], // #212839
            field: [0.043, 0.063, 0.118, 1],      // #0b101e
            fieldLine: [0.165, 0.196, 0.271, 1],  // #2a3245
            tx1: [0.914, 0.929, 0.965, 1],        // #e9edf6
            tx2: [0.639, 0.675, 0.769, 1],        // #a3acc4
            // The app's --tx-3 (#6a7493) is only 3.8:1 on these cards, too faint for 11 px text: raised to 5.6:1
            tx3: [0.529, 0.565, 0.678, 1],        // #8790ad
            acc2: [0.518, 0.612, 0.839, 1],       // --acc-2 #849cd6 (geometry passes)
            roseTop: [0.478, 0.329, 0.447, 1],    // primary button: rose-glass, lighter at the top
            roseBot: [0.337, 0.243, 0.333, 1],
            roseTopHover: [0.553, 0.384, 0.510, 1],
            roseBotHover: [0.400, 0.286, 0.388, 1],
            glow: [0.886, 0.541, 0.706, 1],       // --glow-rgb 226,138,180
            clear: [0, 0, 0, 0],
            cardHi: [0.161, 0.188, 0.255, 1],     // inset top light edge of the app's cards (white 6% over the card)
            acc: [0.941, 0.659, 0.784, 1],        // #f0a8c8
            accHi: [0.973, 0.776, 0.863, 1],      // #f8c6dc
            onAcc: [0.165, 0.078, 0.133, 1],      // #2a1422
            rose: [0.290, 0.235, 0.322, 1],       // rose-glass over the card
            roseHover: [0.361, 0.282, 0.388, 1],
            roseDown: [0.247, 0.208, 0.286, 1],
            roseLine: [0.973, 0.776, 0.863, 0.55],
            roseTx: [0.992, 0.949, 0.969, 1],     // #fdf2f7
            ghost: [0.090, 0.118, 0.184, 1],
            ghostHover: [0.122, 0.153, 0.224, 1],
            chip: [0.098, 0.125, 0.192, 1],
            trackOff: [0.153, 0.180, 0.251, 1],
            ok: [0.204, 0.827, 0.600, 1]          // #34d399
        };
        function mkFont(style, size) {
            try { return ScriptUI.newFont("Segoe UI", style, size); } catch (eF) {}
            try { return ScriptUI.newFont("dialog", style, size); } catch (eF2) {}
            return null;
        }
        var F_BODY = mkFont("REGULAR", 12);
        var F_SMALL = mkFont("REGULAR", 11);
        var F_BOLD = mkFont("BOLD", 12);
        var F_CAPS = mkFont("BOLD", 10);
        var F_TITLE = mkFont("BOLD", 14);

        function setBg(ctrl, rgba) {
            try { ctrl.graphics.backgroundColor = ctrl.graphics.newBrush(ctrl.graphics.BrushType.SOLID_COLOR, rgba); } catch (eB) {}
        }
        function setText(ctrl, rgba, font) {
            try { ctrl.graphics.foregroundColor = ctrl.graphics.newPen(ctrl.graphics.PenType.SOLID_COLOR, rgba, 1); } catch (eT) {}
            if (font) {
                try { ctrl.graphics.font = font; } catch (eTf) {}
            }
        }
        function redraw(ctrl) {
            try { ctrl.hide(); ctrl.show(); } catch (eR) {}
        }
        function pen(g, rgba) { return g.newPen(g.PenType.SOLID_COLOR, rgba, 1); }
        // Rounded rectangle path (ScriptUI has no arcs: quarter circles from short segments)
        function roundRectPath(g, x, y, w, h, r) {
            r = Math.max(0, Math.min(r, w / 2, h / 2));
            g.newPath();
            g.moveTo(x + r, y);
            function arc(cx, cy, a0, a1) {
                for (var s = 1; s <= 5; s++) {
                    var a = (a0 + (a1 - a0) * s / 5) * Math.PI / 180;
                    g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
                }
            }
            g.lineTo(x + w - r, y);
            arc(x + w - r, y + r, -90, 0);
            g.lineTo(x + w, y + h - r);
            arc(x + w - r, y + h - r, 0, 90);
            g.lineTo(x + r, y + h);
            arc(x + r, y + h - r, 90, 180);
            g.lineTo(x, y + r);
            arc(x + r, y + r, 180, 270);
            g.closePath();
        }
        function fillRound(g, x, y, w, h, r, fill, line) {
            if (fill) {
                roundRectPath(g, x, y, w, h, r);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, fill));
            }
            if (line) {
                roundRectPath(g, x, y, w, h, r);
                g.strokePath(pen(g, line));
            }
        }
        // Shorten text with an ellipsis until it fits maxW
        function fitText(g, text, font, maxW) {
            var t = String(text);
            if (g.measureString(t, font)[0] <= maxW) {
                return t;
            }
            while (t.length > 1 && g.measureString(t + "…", font)[0] > maxW) {
                t = t.substring(0, t.length - 1);
            }
            return t + "…";
        }
        function textH(g, font) {
            return g.measureString("Ag", font)[1];
        }

        // Card like the app's step cards: rounded, hairline border, light top edge. A container's own onDraw would
        // hide its children in ScriptUI, so the card is a "stack": a drawn background layer under the content.
        function addCard(parent, num, title) {
            var frame = parent.add("group");
            frame.orientation = "stack";
            frame.alignment = ["fill", "top"];
            frame.alignChildren = ["fill", "fill"];
            var bgLayer = frame.add("group");
            bgLayer.alignment = ["fill", "fill"];
            bgLayer.onDraw = function () {
                var g = this.graphics;
                var w = this.size[0], h = this.size[1];
                fillRound(g, 0.5, 0.5, w - 1, h - 1, 12, C.card, C.cardBorder);
                g.newPath();
                g.moveTo(12, 1.5);
                g.lineTo(w - 12, 1.5);
                g.strokePath(pen(g, C.cardHi));
            };
            var card = frame.add("group");
            card.orientation = "column";
            card.alignment = ["fill", "fill"];
            card.alignChildren = ["fill", "top"];
            card.spacing = 6;
            card.margins = [10, 9, 10, 10];
            // Children inherit the window's background brush; a clear brush lets the drawn card show through
            setBg(card, C.clear);
            if (!title) {
                return card;
            }
            var head = card.add("group");
            head.orientation = "row";
            head.alignChildren = ["left", "center"];
            head.spacing = 8;
            if (num) {
                var badge = head.add("group");
                badge.preferredSize = [18, 18];
                badge.label = String(num);
                badge.onDraw = function () {
                    var g = this.graphics;
                    fillRound(g, 0, 0, 18, 18, 5, C.acc, null);
                    fillRound(g, 0, 0, 18, 8, 5, C.accHi, null);
                    fillRound(g, 0, 4, 18, 5, 0, C.acc, null);
                    var m = g.measureString(this.label, F_CAPS);
                    g.drawString(this.label, pen(g, C.onAcc), Math.round((18 - m[0]) / 2), Math.round((18 - m[1]) / 2), F_CAPS);
                };
            }
            card.titleLabel = addLabel(head, String(title).toUpperCase(), C.tx2, F_CAPS);
            card.head = head;
            return card;
        }

        // Label sized by its own font (ScriptUI measures with the default font, so bigger fonts would overflow)
        function addLabel(parent, text, color, font) {
            var st = parent.add("statictext", undefined, text);
            setText(st, color || C.tx2, font || F_BODY);
            try {
                var m = st.graphics.measureString(text, font || F_BODY);
                st.preferredSize = [Math.ceil(m[0]) + 2, Math.ceil(m[1]) + 2];
            } catch (eM) {}
            return st;
        }

        function addDivider(parent) {
            var d = parent.add("group");
            d.alignment = ["fill", "top"];
            d.preferredSize = [10, 1];
            setBg(d, C.cardBorder);
            return d;
        }

        // Wire hover / press / click on a custom-drawn group
        function makeClickable(ctrl, onPress) {
            ctrl.hover = false;
            ctrl.down = false;
            ctrl.addEventListener("mouseover", function () { ctrl.hover = true; redraw(ctrl); });
            ctrl.addEventListener("mouseout", function () { ctrl.hover = false; ctrl.down = false; redraw(ctrl); });
            ctrl.addEventListener("mousedown", function () { ctrl.down = true; redraw(ctrl); });
            ctrl.addEventListener("mouseup", function (ev) {
                var fire = ctrl.down;
                ctrl.down = false;
                redraw(ctrl);
                if (fire) { onPress(ev); }
            });
        }

        // Button: "primary" = the app's rose-glass button, "ghost" = quiet secondary button
        function mix(a, b, t) {
            return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 1];
        }
        // Vertical gradient inside a rounded rect, drawn as 1 px rows inset to follow the corners
        function gradientRound(g, x, y, w, h, r, top, bot) {
            for (var row = 0; row < h; row++) {
                var dy = Math.min(row + 0.5, h - row - 0.5);
                var inset = dy < r ? r - Math.sqrt(Math.max(0, r * r - (r - dy) * (r - dy))) : 0;
                g.newPath();
                g.rectPath(x + inset, y + row, w - 2 * inset, 1);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, mix(top, bot, row / Math.max(1, h - 1))));
            }
        }

        // Small line icons for the helper buttons (drawn, so they follow the theme colours)
        function drawIcon(g, kind, x, y, col) {
            var p = g.newPen(g.PenType.SOLID_COLOR, col, 1.4);
            if (kind === "light") {          // sun: circle + rays
                g.newPath(); g.ellipsePath(x + 3.5, y + 3.5, 7, 7); g.strokePath(p);
                var rays = [[7, 0, 7, 1.8], [7, 12.2, 7, 14], [0, 7, 1.8, 7], [12.2, 7, 14, 7],
                    [2, 2, 3.2, 3.2], [10.8, 10.8, 12, 12], [12, 2, 10.8, 3.2], [3.2, 10.8, 2, 12]];
                for (var i = 0; i < rays.length; i++) {
                    g.newPath(); g.moveTo(x + rays[i][0], y + rays[i][1]); g.lineTo(x + rays[i][2], y + rays[i][3]); g.strokePath(p);
                }
            } else if (kind === "lens") {    // aperture: circle + inner circle
                g.newPath(); g.ellipsePath(x + 0.5, y + 0.5, 13, 13); g.strokePath(p);
                g.newPath(); g.ellipsePath(x + 4.5, y + 4.5, 5, 5); g.strokePath(p);
            } else if (kind === "eye") {     // eye: lens shape + pupil
                g.newPath();
                g.moveTo(x, y + 7);
                for (var a = 0; a <= 8; a++) { var t = a / 8; g.lineTo(x + 14 * t, y + 7 - 4.5 * Math.sin(Math.PI * t)); }
                for (var b2 = 0; b2 <= 8; b2++) { var u = b2 / 8; g.lineTo(x + 14 - 14 * u, y + 7 + 4.5 * Math.sin(Math.PI * u)); }
                g.strokePath(p);
                g.newPath(); g.ellipsePath(x + 5, y + 5, 4, 4);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, col));
            }
        }

        function addButton(parent, text, kind, height, tip, icon) {
            var b = parent.add("group");
            b.label = text;
            b.kind = kind || "ghost";
            b.icon = icon || null;
            b.alignment = ["fill", "center"];
            b.minimumSize = [40, height || 28];
            b.preferredSize = [60, height || 28];
            b.onClick = null;
            if (tip) { b.helpTip = tip; }
            b.onDraw = function () {
                var g = this.graphics;
                var w = this.size[0], h = this.size[1];
                var primary = this.kind === "primary";
                var f = primary ? F_BOLD : F_SMALL;
                if (primary) {
                    // the app's .btn-primary: rose glass, light top edge, soft pink glow underneath
                    var bh = h - 6;
                    fillRound(g, 3, bh - 6, w - 6, 9, 5, mix(C.bg, C.glow, 0.10), null);
                    fillRound(g, 1.5, bh - 4, w - 3, 7, 5, mix(C.bg, C.glow, 0.18), null);
                    var top = this.down ? C.roseBot : (this.hover ? C.roseTopHover : C.roseTop);
                    var bot = this.down ? C.roseBot : (this.hover ? C.roseBotHover : C.roseBot);
                    gradientRound(g, 0, 0, w, bh, 10, top, bot);
                    fillRound(g, 0.5, 0.5, w - 1, bh - 1, 10, null, this.hover ? C.accHi : C.roseLine);
                    g.newPath();
                    g.moveTo(11, 1.5);
                    g.lineTo(w - 11, 1.5);
                    g.strokePath(pen(g, mix(top, [1, 1, 1, 1], 0.45)));
                    var plabel = fitText(g, this.label, f, w - 16);
                    var pm = g.measureString(plabel, f);
                    g.drawString(plabel, pen(g, C.roseTx), Math.round((w - pm[0]) / 2), Math.round((bh - pm[1]) / 2), f);
                    return;
                }
                fillRound(g, 0.5, 0.5, w - 1, h - 1, 8, this.hover ? C.ghostHover : C.ghost, this.hover ? C.fieldLine : C.cardBorder);
                var tc = this.hover ? C.tx1 : C.tx2;
                var iconW = this.icon ? 20 : 0;
                var label = fitText(g, this.label, f, w - 12 - iconW);
                var m = g.measureString(label, f);
                var x0 = Math.round((w - m[0] - iconW) / 2);
                if (this.icon) {
                    drawIcon(g, this.icon, x0, Math.round((h - 14) / 2), this.hover ? C.acc : C.tx2);
                }
                g.drawString(label, pen(g, tc), x0 + iconW, Math.round((h - m[1]) / 2), f);
            };
            makeClickable(b, function () {
                if (typeof b.onClick === "function") { b.onClick(); }
            });
            return b;
        }

        // Segmented control (replaces a dropdown): .index, .onChange
        function addSegmented(parent, items, index, tip) {
            var s = parent.add("group");
            s.items = items;
            s.index = index || 0;
            s.onChange = null;
            s.alignment = ["fill", "center"];
            s.minimumSize = [120, 26];
            s.preferredSize = [150, 26];
            if (tip) { s.helpTip = tip; }
            s.onDraw = function () {
                var g = this.graphics;
                var w = this.size[0], h = this.size[1];
                fillRound(g, 0.5, 0.5, w - 1, h - 1, 7, C.field, C.fieldLine);
                var n = this.items.length;
                var sw = (w - 4) / n;
                for (var i = 0; i < n; i++) {
                    var x = 2 + i * sw;
                    var on = i === this.index;
                    if (on) {
                        fillRound(g, x + 0.5, 2.5, sw - 1, h - 5, 5, C.rose, C.roseLine);
                    }
                    var f = on ? F_BOLD : F_SMALL;
                    var label = fitText(g, this.items[i], f, sw - 8);
                    var m = g.measureString(label, f);
                    g.drawString(label, pen(g, on ? C.roseTx : (this.hover ? C.tx1 : C.tx2)), Math.round(x + (sw - m[0]) / 2), Math.round((h - m[1]) / 2), f);
                }
            };
            makeClickable(s, function (ev) {
                var n = s.items.length;
                var i = Math.max(0, Math.min(n - 1, Math.floor((ev.clientX - 2) / ((s.size[0] - 4) / n))));
                if (i !== s.index) {
                    s.index = i;
                    redraw(s);
                    if (typeof s.onChange === "function") { s.onChange(); }
                }
            });
            return s;
        }
        function setSegmented(s, i) {
            s.index = i;
            redraw(s);
        }

        // Pill switch (replaces a checkbox): .value, .onClick
        function addToggle(parent, text, value, tip) {
            var t = parent.add("group");
            t.label = text;
            t.value = Boolean(value);
            t.onClick = null;
            t.alignment = ["fill", "center"];
            var m = t.graphics.measureString(text, F_SMALL);
            t.preferredSize = [Math.ceil(m[0]) + 40, 20];
            if (tip) { t.helpTip = tip; }
            t.onDraw = function () {
                var g = this.graphics;
                var on = this.value;
                var ty = Math.round((this.size[1] - 14) / 2);
                fillRound(g, 0, ty, 26, 14, 7, on ? C.acc : C.trackOff, null);
                g.newPath();
                g.ellipsePath(on ? 14 : 2, ty + 2, 10, 10);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, on ? C.onAcc : C.tx3));
                var label = fitText(g, this.label, F_SMALL, this.size[0] - 36);
                var mm = g.measureString(label, F_SMALL);
                g.drawString(label, pen(g, on || this.hover ? C.tx1 : C.tx2), 34, Math.round((this.size[1] - mm[1]) / 2), F_SMALL);
            };
            makeClickable(t, function () {
                t.value = !t.value;
                redraw(t);
                if (typeof t.onClick === "function") { t.onClick(); }
            });
            return t;
        }
        function setToggle(t, v) {
            t.value = Boolean(v);
            redraw(t);
        }

        // ---------- Layout ----------
        win.orientation = "column";
        win.alignChildren = ["fill", "top"];
        win.spacing = 6;
        win.margins = [8, 8, 8, 8];
        setBg(win, C.bg);

        // Header like the app's brand bar: icon, name, and a pill on the right
        var header = win.add("group");
        header.orientation = "row";
        header.alignment = ["fill", "top"];
        header.alignChildren = ["left", "center"];
        header.spacing = 8;
        header.margins = [2, 0, 2, 0];
        try { header.add("image", undefined, ScriptUI.newImage(ICON_PNG)); } catch (eIcon) {}
        var titleCol = header.add("group");
        titleCol.orientation = "column";
        titleCol.alignChildren = ["left", "top"];
        titleCol.spacing = 0;
        addLabel(titleCol, "Volmean Studio", C.tx1, F_TITLE);
        var pill = header.add("group");
        pill.alignment = ["right", "center"];
        pill.label = "After Effects";
        var pm0 = pill.graphics.measureString(pill.label, F_CAPS);
        pill.preferredSize = [Math.ceil(pm0[0]) + 18, 20];
        pill.onDraw = function () {   // the app's .version-pill
            var g = this.graphics;
            fillRound(g, 0.5, 0.5, this.size[0] - 1, this.size[1] - 1, 10, C.chip, C.fieldLine);
            var m = g.measureString(this.label, F_CAPS);
            g.drawString(this.label, pen(g, C.tx2), Math.round((this.size[0] - m[0]) / 2), Math.round((this.size[1] - m[1]) / 2), F_CAPS);
        };

        // 1. Source: the export folder as one clickable field, then what was found in it
        var srcCard = addCard(win, 0, null);
        var folderChip = srcCard.add("group");
        folderChip.alignment = ["fill", "top"];
        folderChip.preferredSize = [200, 36];
        folderChip.minimumSize = [140, 36];
        folderChip.text = "";
        folderChip.helpTip = "Click to choose a Volmean Studio export folder";
        folderChip.onDraw = function () {
            var g = this.graphics;
            var w = this.size[0], h = this.size[1];
            fillRound(g, 0.5, 0.5, w - 1, h - 1, 8, C.field, this.hover ? C.roseLine : C.fieldLine);
            // folder glyph
            var gx = 12, gy = Math.round(h / 2 - 7);
            g.newPath();
            g.moveTo(gx, gy + 2); g.lineTo(gx + 6, gy + 2); g.lineTo(gx + 8, gy + 4); g.lineTo(gx + 16, gy + 4);
            g.lineTo(gx + 16, gy + 14); g.lineTo(gx, gy + 14); g.closePath();
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, C.acc));
            var action = this.text ? "Change" : "Browse";
            var am = g.measureString(action, F_SMALL);
            g.drawString(action, pen(g, this.hover ? C.accHi : C.acc), w - am[0] - 12, Math.round((h - am[1]) / 2), F_SMALL);
            var tx = 38, maxW = w - tx - am[0] - 22;
            if (this.text) {
                var f = new Folder(this.text);
                var name = fitText(g, f.displayName || f.name, F_BOLD, maxW);
                var parentPath = f.parent ? f.parent.fsName : "";
                var sub = fitText(g, parentPath, F_SMALL, maxW);
                var h1 = textH(g, F_BOLD), h2 = textH(g, F_SMALL);
                var top = Math.round((h - h1 - h2) / 2);
                g.drawString(name, pen(g, C.tx1), tx, top, F_BOLD);
                g.drawString(sub, pen(g, C.tx3), tx, top + h1, F_SMALL);
            } else {
                var hint = fitText(g, "Choose an export folder", F_BODY, maxW);
                g.drawString(hint, pen(g, C.tx2), tx, Math.round((h - textH(g, F_BODY)) / 2), F_BODY);
            }
        };
        // Same interface the logic below uses for the old edit field (.text)
        var folderEdit = folderChip;
        var browseBtn = { onClick: null };
        makeClickable(folderChip, function () {
            if (typeof browseBtn.onClick === "function") { browseBtn.onClick(); }
        });

        var metaTxt = { text: "" };

        // What the folder holds, in one line: a green dot when the passes the chosen options need are there,
        // a pink one naming what is missing. The full list is in the tooltip.
        var passLine = srcCard.add("group");
        passLine.alignment = ["fill", "top"];
        passLine.preferredSize = [200, 16];
        passLine.label = "";
        passLine.warn = false;
        passLine.onDraw = function () {
            if (!this.label) {
                return;
            }
            var g = this.graphics;
            var h = this.size[1];
            g.newPath();
            g.ellipsePath(2, Math.round(h / 2) - 3, 6, 6);
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, this.warn ? C.acc : C.ok));
            var t = fitText(g, this.label, F_SMALL, this.size[0] - 16);
            g.drawString(t, pen(g, this.warn ? C.acc : C.tx2), 14, Math.round((h - textH(g, F_SMALL)) / 2), F_SMALL);
        };
        var lastRes = null;

        var scanInfoTxt = srcCard.add("statictext", undefined, "", { multiline: true });
        scanInfoTxt.alignment = ["fill", "top"];
        scanInfoTxt.preferredSize = [200, 30];
        setText(scanInfoTxt, C.tx2, F_SMALL);

        // 2. Settings
        var setCard = addCard(win, 0, null);
        function fieldRow(parent, label) {
            var g = parent.add("group");
            g.orientation = "row";
            g.alignment = ["fill", "top"];
            g.alignChildren = ["fill", "center"];
            g.spacing = 8;
            var st = addLabel(g, label, C.tx2, F_SMALL);
            st.alignment = ["left", "center"];
            st.preferredSize.width = 46;
            return g;
        }
        var row1 = fieldRow(setCard, "Profile");
        var modeDrop = addSegmented(row1, ["Anime / 2D", "Real Footage"], 0, "Read from the export when it has volmean_export.json");
        var row2 = fieldRow(setCard, "Color");
        var bpcDrop = addSegmented(row2, ["16 bpc", "32 bpc"], 0, "Real Footage shading is HDR: 32 bpc keeps its highlights");
        var fpsLbl = addLabel(row2, "FPS", C.tx2, F_SMALL);
        fpsLbl.alignment = ["right", "center"];
        // FPS: a borderless edit field inside a drawn field that matches the segmented controls
        var fpsBox = row2.add("group");
        fpsBox.orientation = "stack";
        fpsBox.alignment = ["right", "center"];
        fpsBox.alignChildren = ["fill", "fill"];
        var fpsBg = fpsBox.add("group");
        fpsBg.preferredSize = [52, 26];
        fpsBg.onDraw = function () {
            fillRound(this.graphics, 0.5, 0.5, this.size[0] - 1, this.size[1] - 1, 7, C.field, C.fieldLine);
        };
        var fpsWrap = fpsBox.add("group");
        setBg(fpsWrap, C.clear);
        fpsWrap.alignChildren = ["fill", "center"];
        fpsWrap.margins = [8, 5, 6, 4];
        var fpsEdit = fpsWrap.add("edittext", undefined, "24", { borderless: true });
        fpsEdit.characters = 4;
        setBg(fpsEdit, C.field);
        setText(fpsEdit, C.tx1, F_SMALL);
        fpsEdit.helpTip = "Frame rate for PNG sequences (ProRes files carry their own)";
        // The export's info file carries the frame rate; the field is only for older exports without it
        function setFpsVisible(show) {
            fpsLbl.visible = show;
            fpsBox.visible = show;
            fpsLbl.maximumSize = show ? [1000, 1000] : [0, 0];
            fpsBox.maximumSize = show ? [1000, 1000] : [0, 0];
        }

        var togGroup = setCard.add("group");
        togGroup.orientation = "row";
        togGroup.alignment = ["fill", "top"];
        togGroup.alignChildren = ["left", "center"];
        togGroup.spacing = 6;
        var chkRelight = addToggle(togGroup, "Relight", true, "3D Normal Relight rig: point light + normals, built-in AE effects only (no plugin)");
        var chkDof = addToggle(togGroup, "DOF", false, "Depth DOF (Camera Lens Blur)");
        var chkInvertLine = addToggle(togGroup, "Invert line", false, "Invert Line Art (Screen blend)");

        // Rarely changed import options live in a closed section
        var impHead = setCard.add("group");
        impHead.alignment = ["fill", "top"];
        impHead.preferredSize = [200, 18];
        impHead.open = false;
        impHead.helpTip = "ProRes / PNG, extra DATA passes, multi-layer EXR";
        var impGroup = setCard.add("group");
        impGroup.orientation = "column";
        impGroup.alignment = ["fill", "top"];
        impGroup.alignChildren = ["fill", "top"];
        impGroup.spacing = 4;
        impGroup.margins = [0, 0, 0, 0];
        var chkProres = addToggle(impGroup, "Prefer ProRes 4444 over PNG", true);
        var chkExtraData = addToggle(impGroup, "Extra DATA passes (PBR / RSMB / XYZ)", false);
        var chkExr = addToggle(impGroup, "Multi-layer EXR into the bin", false);
        function importSummary() {
            var on = [];
            on.push(chkProres.value ? "ProRes" : "PNG");
            if (chkExtraData.value) on.push("DATA");
            if (chkExr.value) on.push("EXR");
            return on.join(" + ");
        }
        impHead.onDraw = function () {
            var g = this.graphics;
            var h = this.size[1];
            var col = this.hover ? C.tx1 : C.tx2;
            // chevron: right when closed, down when open
            g.newPath();
            var cy = Math.round(h / 2);
            if (this.open) {
                g.moveTo(3, cy - 2); g.lineTo(7, cy + 2); g.lineTo(11, cy - 2);
            } else {
                g.moveTo(5, cy - 4); g.lineTo(9, cy); g.lineTo(5, cy + 4);
            }
            g.strokePath(g.newPen(g.PenType.SOLID_COLOR, this.hover ? C.acc : C.tx3, 1.5));
            var m = g.measureString("Import options", F_SMALL);
            g.drawString("Import options", pen(g, col), 18, Math.round((h - m[1]) / 2), F_SMALL);
            var s = importSummary();
            var sm = g.measureString(s, F_SMALL);
            g.drawString(s, pen(g, C.tx3), this.size[0] - sm[0] - 2, Math.round((h - sm[1]) / 2), F_SMALL);
        };
        // A floating palette keeps its first size; grow / shrink it to the content (a docked panel is sized by AE)
        function fitWindow() {
            if (!(win instanceof Window)) {
                return;
            }
            try {
                win.layout.layout(true);
                var need = win.preferredSize;
                var mh = 0;
                for (var k = 0; k < win.children.length; k++) {
                    var ch = win.children[k];
                    if (ch.visible) { mh += ch.preferredSize[1] + win.spacing; }
                }
                mh += win.margins.top + win.margins.bottom - win.spacing;
                if (mh > 0) {
                    win.size = [Math.max(win.size[0], need ? need[0] : 0), mh];
                    win.layout.layout(true);
                }
            } catch (eFit) {}
        }
        function setImportOpen(open) {
            impHead.open = open;
            impGroup.visible = open;
            impGroup.maximumSize.height = open ? 1000 : 0;
            redraw(impHead);
            try { win.layout.layout(true); } catch (eL) {}
            fitWindow();
        }
        makeClickable(impHead, function () { setImportOpen(!impHead.open); });

        // Main action
        var buildBtn = addButton(win, "Build Relight Comp", "primary", 38);

        // Helpers for the comp that is open now
        var utilRow = win.add("group");
        utilRow.orientation = "row";
        utilRow.alignment = ["fill", "top"];
        utilRow.alignChildren = ["fill", "center"];
        utilRow.spacing = 6;
        var relightBtn = addButton(utilRow, "+ Relight", "ghost", 26, "Add 3D Relight rig to the open comp", "light");
        var dofBtn = addButton(utilRow, "+ DOF", "ghost", 26, "Add Depth DOF (Camera Lens Blur) to the open comp", "lens");
        var shyBtn = addButton(utilRow, "DATA", "ghost", 26, "Toggle DATA Shy: hide / show the DATA and REF layers", "eye");

        var lastInfo = null;

        function updateMeta() {
            var parts = [modeDrop.index === 1 ? "Real Footage" : "Anime / 2D", bpcDrop.index === 1 ? "32 bpc" : "16 bpc", trimStr(fpsEdit.text) + " fps"];
            metaTxt.text = parts.join("  ·  ") + (lastInfo ? "  ·  from export" : "");
        }

        // Fill Profile / bit depth / FPS from the export's own info file (older exports have none)
        function applyExportInfo(info) {
            if (!info) {
                return;
            }
            var isReal = info.footage_mode === "real";
            setSegmented(modeDrop, isReal ? 1 : 0);
            if (isReal) {
                setSegmented(bpcDrop, 1);  // real shading is HDR: 32 bpc keeps it
            }
            var fpsVal = parseFloat(info.fps);
            if (!isNaN(fpsVal) && fpsVal > 0) {
                fpsEdit.text = String(Math.round(fpsVal * 1000) / 1000);
            }
            if (info.lineart_inverted !== undefined) {
                setToggle(chkInvertLine, info.lineart_inverted);
            }
        }

        // Status line takes no room when there is nothing to say
        function setStatus(msg) {
            scanInfoTxt.text = msg || "";
            scanInfoTxt.preferredSize = [200, msg ? 30 : 0];
            scanInfoTxt.maximumSize.height = msg ? 1000 : 0;
            scanInfoTxt.visible = Boolean(msg);
            try { win.layout.layout(true); } catch (eS) {}
        }

        function hasPass(res, id) {
            return res && arrayContains(res.passes, id);
        }
        function updatePassLine() {
            var res = lastRes;
            if (!res || (res.passes.length === 0 && !res.hasExr && res.extraCount === 0)) {
                passLine.label = "";
                passLine.helpTip = "";
                passLine.maximumSize.height = 0;
            } else {
                var missing = [];
                if (chkRelight.value && !hasPass(res, "normal")) missing.push("normal (Relight)");
                if (chkDof.value && !hasPass(res, "depth")) missing.push("depth (DOF)");
                var fpsTxt = lastInfo && parseFloat(lastInfo.fps) > 0 ? "  ·  " + trimStr(fpsEdit.text) + " fps" : "";
                var extra = (!chkExtraData.value && res.extraCount > 0) ? " + " + res.extraCount + " extra" : "";
                passLine.warn = missing.length > 0;
                passLine.label = missing.length ? "Missing: " + missing.join(", ")
                    : res.passes.length + " passes" + extra + (res.hasExr && chkExr.value ? " + EXR" : "") + fpsTxt;
                passLine.helpTip = "Found: " + res.passes.join(", ") + (res.extraCount ? " (+" + res.extraCount + " extra DATA)" : "") + (res.hasExr ? ", EXR" : "");
                passLine.maximumSize.height = 1000;
            }
            redraw(passLine);
            try { win.layout.layout(true); } catch (eP) {}
        }

        function refreshScan() {
            var p = trimStr(folderEdit.text);
            redraw(folderChip);
            redraw(impHead);
            lastInfo = null;
            lastRes = null;
            if (!p) {
                updatePassLine();
                setFpsVisible(true);
                setStatus("Pick the folder Volmean Studio exported (png_16bit, prores_4444 or EXR).");
                updateMeta();
                try { win.layout.layout(true); } catch (e0) {}
                return;
            }
            var f = new Folder(p);
            if (!f.exists) {
                updatePassLine();
                setFpsVisible(true);
                setStatus("Folder not found on disk.");
                updateMeta();
                try { win.layout.layout(true); } catch (e1) {}
                return;
            }
            var res = scanFolderPasses(f, chkProres.value, chkExtraData.value);
            lastInfo = res.info;
            lastRes = res;
            applyExportInfo(res.info);
            setFpsVisible(!(res.info && parseFloat(res.info.fps) > 0));
            updateMeta();
            updatePassLine();
            setStatus(res.passes.length === 0 && !res.hasExr && res.extraCount === 0 ? "No Volmean Studio passes in this folder yet." : "");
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
        chkRelight.onClick = updatePassLine;
        chkDof.onClick = updatePassLine;
        modeDrop.onChange = updateMeta;
        bpcDrop.onChange = updateMeta;
        fpsEdit.onChange = updateMeta;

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
            lastInfo = readExportInfo(new Folder(p));
            buildRelightComposition({
                folderPath: p,
                footageMode: modeDrop.index === 1 ? "real" : "anime",
                is32Bpc: bpcDrop.index === 1,
                fps: fpsEdit.text,
                preferProres: chkProres.value,
                importExtraData: chkExtraData.value,
                importExr: chkExr.value,
                invertLineart: chkInvertLine.value,
                addNormalRelight: chkRelight.value,
                addDepthDof: chkDof.value,
                normalDirectX: Boolean(lastInfo && lastInfo.normal_format === "directx"),
                depthNearIsWhite: lastInfo ? lastInfo.depth_near_white !== false : true
            });
        };

        relightBtn.onClick = function () {
            app.beginUndoGroup("Volmean Studio - Add 3D Normal Relight");
            try {
                var msg = applyNormalRelightRig(app.project ? app.project.activeItem : null);
                setStatus(msg);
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
                setStatus(toggleDataShyLayers(app.project ? app.project.activeItem : null));
            } finally {
                app.endUndoGroup();
            }
        };

        setImportOpen(false);
        var savedFolder = loadLastExportFolder();
        folderEdit.text = savedFolder || "";
        refreshScan();

        win.onResizing = win.onResize = function () {
            win.layout.resize();
        };

        if (win instanceof Window) {
            win.layout.layout(true);
            win.center();
            win.show();
            fitWindow();
        } else {
            win.layout.layout(true);
            win.layout.resize();
        }
        return win;
    }

    // Per-export load_in_after_effects.jsx sets $.global.VOLMEAN_AUTO_BUILD and evaluates this file:
    // build the comp for that folder straight away instead of showing the panel.
    var auto = null;
    try { auto = $.global.VOLMEAN_AUTO_BUILD; } catch (eAuto) {}
    if (auto && auto.folderPath) {
        $.global.VOLMEAN_AUTO_BUILD = null;
        var autoInfo = readExportInfo(new Folder(auto.folderPath)) || {};
        var autoReal = (autoInfo.footage_mode || auto.footageMode) === "real";
        buildRelightComposition({
            folderPath: auto.folderPath,
            footageMode: autoReal ? "real" : "anime",
            is32Bpc: autoReal,
            fps: autoInfo.fps || auto.fps || 24,
            preferProres: true,
            importExtraData: true,
            importExr: true,
            invertLineart: Boolean(autoInfo.lineart_inverted),
            addNormalRelight: true,
            normalDirectX: autoInfo.normal_format === "directx",
            depthNearIsWhite: autoInfo.depth_near_white !== false,
            addDepthDof: Boolean(auto.addDepthDof),
            quiet: Boolean(auto.quiet)
        });
        return;
    }

    buildUI(thisObj);
})(this);
