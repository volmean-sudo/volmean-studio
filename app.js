/**
 * Volmean Studio Website Logic (Pure Vanilla JS)
 */
(function () {
  "use strict";

  var cfg = window.VOLMEAN_SITE_CONFIG || {};
  var links = cfg.links || {};
  var pricing = cfg.pricing || {};
  var installer = cfg.installer || {};

  var MODE_DATA = {
    anime: {
      title: "Anime / 2D Profile \u2014 Rotoscoped Characters",
      desc: "Shadow-lifted albedo estimation while keeping original Lab chroma, dark paint, and ink strokes intact.",
      bullets: [
        "AI + classic edge ink detection",
        "2s/3s held-frame handling & cut protection",
        "Smoothed normals to suppress patch artifacts"
      ]
    },
    real: {
      title: "Real Footage Profile \u2014 Live-Action Plates",
      desc: "80% AI-guided delighting, HDR lightmap shading, and metric World Position for real scenes.",
      bullets: [
        "Focused specular highlight separation",
        "Silhouette-clean AO & foreground Edge Matte",
        "Optical-flow motion vectors for comp retime/blur"
      ]
    }
  };

  var VIEW_META = {
    overview: {
      title: "Volmean Studio \u2014 AI VFX Passes & 3D Relighting for Windows",
      label: "Overview",
      hash: "#overview",
      subnav: []
    },
    passes: {
      title: "Volmean Studio \u2014 15 VFX Passes & Profiles",
      label: "Passes",
      hash: "#passes",
      subnav: [
        { key: "lighting", label: "Lighting & PBR", icon: "bulb" },
        { key: "geometry", label: "Geometry & Depth", icon: "cube" },
        { key: "utility", label: "Matte & Motion", icon: "motion" },
        { key: "all", label: "All 15", icon: "layers" }
      ]
    },
    ecosystem: {
      title: "Volmean Studio \u2014 Plugins, Setup Guide & AI Models",
      label: "Plugins & Guide",
      hash: "#plugins",
      subnav: [
        { key: "plugins", label: "Plugins & Downloads", icon: "plug", hash: "#plugins" },
        { key: "guide", label: "Setup Guide", icon: "book", hash: "#setup-guide" },
        { key: "models", label: "AI Models", icon: "shield", hash: "#models" }
      ]
    },
    specs: {
      title: "Volmean Studio \u2014 System Specs & VRAM Modes",
      label: "Specs",
      hash: "#specs",
      subnav: [
        { key: "hardware", label: "Requirements", icon: "monitor", targetId: "specs", hash: "#specs" },
        { key: "vram", label: "VRAM Modes", icon: "chip", targetId: "vramTiers", hash: "#vram" }
      ]
    },
    pricing: {
      title: "Volmean Studio \u2014 Pricing, Download & FAQ",
      label: "Pricing & FAQ",
      hash: "#pricing",
      subnav: [
        { key: "plans", label: "Plans & Installer", icon: "tag", targetId: "download", hash: "#pricing" },
        { key: "faq", label: "FAQ & Legal", icon: "help", targetId: "faq", hash: "#faq" }
      ]
    }
  };

  var INLINE_EULA_FALLBACK = [
    "VOLMEAN STUDIO (COMMERCIAL EDITION) - END-USER LICENSE AGREEMENT (EULA)",
    "Version 1.0 - Seller: Volmean Studio | Contact: volmean@gmail.com | Republic of Turkey",
    "",
    "1. SUBSCRIPTION LICENSE: Requires an active paid Monthly or Annual subscription on up to two (2) Windows PCs (non-concurrent use). Access locks when cancelled/expired.",
    "2. ACTIVATION & OFFLINE GRACE: Periodic online check every 7 days and on period expiry; up to 14 days offline grace within an active paid term.",
    "3. UPDATES: All minor and major updates released while your subscription is active are included at no extra cost.",
    "4. AI MODELS & OPENRAIL++-M: AI weights download from official public repositories under THIRD_PARTY_NOTICES.md. Marigold weights carry CreativeML OpenRAIL++-M restrictions.",
    "5. FFMPEG & OUTPUTS: FFmpeg runs as a separate GPLv3 executable (https://ffmpeg.org). Exported passes, meshes, and relit renders belong to you permanently.",
    "",
    "Open EULA.txt alongside this page on HTTP/HTTPS to view the complete verbatim agreement."
  ].join("\n");

  var activeBilling = (pricing.defaultBilling === "monthly") ? "monthly" : "annual";
  var activeView = "overview";
  var currentAovCat = "lighting";
  var currentWfTab = "plugins";
  var navigateToFn = null;
  var setAovCatFn = null;
  var activateWfTabFn = null;
  var updateContextBarFn = null;

  function byId(id) {
    return document.getElementById(id);
  }

  function formatVer(ver) {
    var s = String(ver || "3.10.26").trim();
    return s.charAt(0).toLowerCase() === "v" ? s : "v" + s;
  }

  function getActivePlan() {
    var plan = (pricing && pricing[activeBilling]) ? pricing[activeBilling] : null;
    if (plan && typeof plan === "object") return plan;
    return {
      amount: pricing.amount || "$59",
      period: activeBilling === "monthly" ? "/ month" : "/ year",
      badge: "",
      note: pricing.label || "Billed automatically \u00b7 cancel anytime via Merchant of Record.",
      buyUrl: links.buyUrl || ""
    };
  }

  function applyBillingUI() {
    var mBtn = byId("billingMonthlyBtn");
    var aBtn = byId("billingAnnualBtn");
    if (mBtn) mBtn.setAttribute("aria-pressed", activeBilling === "monthly" ? "true" : "false");
    if (aBtn) aBtn.setAttribute("aria-pressed", activeBilling === "annual" ? "true" : "false");

    var plan = getActivePlan();
    var priceRow = byId("priceRow");
    var heroBuyBtn = byId("heroBuyBtn");
    if (pricing.showPrice === false) {
      if (priceRow) priceRow.style.display = "none";
      if (heroBuyBtn) heroBuyBtn.textContent = "Start Subscription";
    } else {
      if (priceRow) priceRow.style.display = "";
      if (byId("priceAmount") && plan.amount) byId("priceAmount").textContent = plan.amount;
      if (byId("pricePeriod")) byId("pricePeriod").textContent = plan.period || "";
      if (byId("priceCurrency") && pricing.currency) byId("priceCurrency").textContent = pricing.currency;

      var badgeEl = byId("priceBadge");
      if (badgeEl) {
        if (plan.badge) {
          badgeEl.textContent = plan.badge;
          badgeEl.hidden = false;
        } else {
          badgeEl.hidden = true;
        }
      }
      var heroSpan = byId("heroPriceSpan");
      if (heroSpan && plan.amount) {
        heroSpan.textContent = plan.amount + (activeBilling === "monthly" ? "/mo" : "/yr");
      }
    }

    if (byId("priceLabel") && plan.note) {
      byId("priceLabel").textContent = plan.note;
    }
    bindActionUrls();
  }

  function hydrateConfig() {
    var verTag = formatVer(cfg.version || "3.10.26");
    var supportEmail = links.supportEmail || "volmean@gmail.com";

    ["headerVerBadge", "heroVersionTag", "installerVersion", "footerVersion"].forEach(function (id) {
      var el = byId(id);
      if (el) el.textContent = verTag;
    });

    if (byId("installerDate") && cfg.released) {
      byId("installerDate").textContent = cfg.released;
    }
    if (byId("installerFilename") && installer.filename) {
      byId("installerFilename").textContent = installer.filename;
    }
    if (byId("installerNote") && installer.note) {
      byId("installerNote").textContent = installer.note;
    }

    var shaVal = (installer.sha256 || "").trim();
    var shaBox = byId("shaBox");
    var hasRealSha = /^[0-9a-f]{64}$/i.test(shaVal);
    if (shaBox) shaBox.hidden = !hasRealSha;
    if (byId("installerSha") && hasRealSha) {
      byId("installerSha").textContent = shaVal;
    }

    if (byId("licenseSeats") && pricing.seats) byId("licenseSeats").textContent = pricing.seats;
    if (byId("licenseGrace") && pricing.offlineGrace) byId("licenseGrace").textContent = pricing.offlineGrace;
    if (byId("licenseUpdates") && pricing.updates) byId("licenseUpdates").textContent = pricing.updates;

    var blenderBtn = byId("downloadBlenderBtn");
    if (blenderBtn && links.blenderPluginUrl) {
      blenderBtn.href = links.blenderPluginUrl;
    }
    var aeBtn = byId("downloadAeBtn");
    if (aeBtn && links.afterEffectsPluginUrl) {
      aeBtn.href = links.afterEffectsPluginUrl;
    }

    var footerSupport = byId("footerSupportLink");
    if (footerSupport) {
      footerSupport.href = "mailto:" + supportEmail;
    }

    var mailBtn = byId("noticeMailBtn");
    if (mailBtn) {
      mailBtn.href = "mailto:" + supportEmail + "?subject=" + encodeURIComponent("Volmean Studio " + verTag + " Launch Notification");
    }

    applyBillingUI();
  }

  function openLinkNotice(kind) {
    var modal = byId("linkNoticeModal");
    var title = byId("noticeTitle");
    var body = byId("noticeBody");
    var mailBtn = byId("noticeMailBtn");
    if (!modal || !title || !body) return;

    var verTag = formatVer(cfg.version || "3.10.26");
    var supportEmail = links.supportEmail || "volmean@gmail.com";
    var plan = getActivePlan();
    var planDesc = activeBilling === "monthly"
      ? "Monthly (" + (plan.amount || "$7") + "/mo)"
      : "Annual (" + (plan.amount || "$59") + "/yr)";

    if (kind === "buy") {
      title.textContent = "Subscriptions Opening Soon";
      body.textContent = "Public checkout for the " + planDesc + " Commercial Edition plan is preparing for launch. While we finalize merchant checkout, you can request a launch notification or early access by email.";
      if (mailBtn) {
        mailBtn.href = "mailto:" + supportEmail + "?subject=" + encodeURIComponent("Volmean Studio " + verTag + " Subscription Early Access (" + planDesc + ")");
      }
    } else {
      title.textContent = "Installer Release Preparing";
      body.textContent = "The Windows installer for Volmean Studio " + verTag + " is currently finishing final pre-release GPU packaging and will go live for direct download shortly. Request a launch alert to be notified first.";
      if (mailBtn) {
        mailBtn.href = "mailto:" + supportEmail + "?subject=" + encodeURIComponent("Volmean Studio " + verTag + " Windows Installer Notification");
      }
    }

    if (window.__volmeanOpenModal) {
      window.__volmeanOpenModal(modal, byId("closeNoticeBtn"));
    } else {
      modal.hidden = false;
      var closeBtn = byId("closeNoticeBtn");
      if (closeBtn) closeBtn.focus();
    }
  }

  function bindActionUrls() {
    var plan = getActivePlan();
    var buyUrl = (plan.buyUrl || links.buyUrl || "").trim();
    var dlUrl = (links.downloadInstallerUrl || "").trim();

    ["navBuyBtn", "heroBuyBtn", "buyLicenseBtn"].forEach(function (id) {
      var el = byId(id);
      if (!el) return;
      if (buyUrl) {
        el.href = buyUrl;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
        el.onclick = null;
      } else {
        el.removeAttribute("target");
        el.removeAttribute("rel");
        el.href = "#download";
        el.onclick = function (e) {
          e.preventDefault();
          openLinkNotice("buy");
        };
      }
    });

    ["heroDownloadBtn", "downloadInstallerBtn"].forEach(function (id) {
      var el = byId(id);
      if (!el) return;
      if (dlUrl) {
        el.href = dlUrl;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
        el.onclick = null;
      } else {
        el.removeAttribute("target");
        el.removeAttribute("rel");
        el.href = "#download";
        el.onclick = function (e) {
          e.preventDefault();
          openLinkNotice("download");
        };
      }
    });
  }

  function trySyncManifest() {
    var url = (links.manifestUrl || "").trim();
    if (!url || typeof window.fetch !== "function") return;
    fetch(url, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || typeof data !== "object") return;
        if (data.version) cfg.version = data.version;
        if (data.released) cfg.released = data.released;
        if (data.installer_sha256) installer.sha256 = data.installer_sha256;
        if (data.installer_url && !links.downloadInstallerUrl) {
          links.downloadInstallerUrl = data.installer_url;
        }
        hydrateConfig();
      })
      .catch(function () {
        /* Keep static site-config defaults if manifest is offline */
      });
  }

  function hexToRgb01(hex) {
    var h = String(hex || "#f4a7c9").replace(/[^0-9a-f]/gi, "");
    if (h.length === 3) {
      h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    }
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0xf4a7c9;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function formatSigned(val) {
    var n = Number(val) || 0;
    if (Math.abs(n) < 0.005) n = 0;
    return (n >= 0 ? "+" : "") + n.toFixed(2);
  }

  function initPipelineShowcase() {
    var canvas = byId("relightDemoCanvas");
    var tabs = document.querySelectorAll(".pass-tab[data-shader-mode]");
    var swatches = document.querySelectorAll(".light-swatch[data-light-color]");
    var badgeEl = byId("relightStageBadge");
    var readoutEl = byId("relightReadout");
    var footNoteEl = byId("pipelineFootNote");
    var pipeSteps = document.querySelectorAll(".pipe-step");

    pipeSteps.forEach(function (stepEl) {
      stepEl.addEventListener("click", function (e) {
        if (e.target && e.target.closest("a")) return;
        pipeSteps.forEach(function (s) { s.classList.remove("is-active"); });
        stepEl.classList.add("is-active");
      });
    });

    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var W = canvas.width;
    var H = canvas.height;
    var imgData = ctx.createImageData(W, H);
    var pixels = imgData.data;

    var count = W * H;
    var bufBaseR = new Float32Array(count);
    var bufBaseG = new Float32Array(count);
    var bufBaseB = new Float32Array(count);
    var bufInk = new Float32Array(count);
    var bufNx = new Float32Array(count);
    var bufNy = new Float32Array(count);
    var bufNz = new Float32Array(count);
    var bufRelitNx = new Float32Array(count);
    var bufRelitNy = new Float32Array(count);
    var bufRelitNz = new Float32Array(count);
    var bufDepth = new Float32Array(count);
    var bufAo = new Float32Array(count);
    var bufAlpha = new Float32Array(count);

    var cx = W * 0.5;
    var cy = H * 0.5;
    var reachX = W * 0.44;
    var reachY = H * 0.44;
    var texturesReady = false;

    var state = {
      mode: "relit",
      lightColor: "#f4a7c9",
      lx: -0.79,
      ly: 0.36,
      lz: 0.50,
      dragging: false
    };

    var MODE_COPY = {
      relit: {
        badge: "3D RELIT \u00b7 DRAG LIGHT",
        foot: "<strong>Interactive Anime Shader</strong> &mdash; Drag light across character or switch passes."
      },
      normal: {
        badge: "OPENGL NORMAL (+Y UP)",
        foot: "<strong>OpenGL Normal (+Y up)</strong> &mdash; Per-pixel 3D surface vectors for relighting."
      },
      depth: {
        badge: "LINEAR Z-DEPTH (16-BIT)",
        foot: "<strong>Linear Z-Depth</strong> &mdash; Camera-space depth map for 2.5D &amp; DOF."
      },
      ao: {
        badge: "AMBIENT OCCLUSION",
        foot: "<strong>Ambient Occlusion</strong> &mdash; Soft cavity &amp; contact shadows ready for comp."
      }
    };

    function buildSphereFallback() {
      var R = Math.min(W, H) * 0.365;
      var invR = 1 / R;
      for (var py = 0; py < H; py++) {
        var yUp = (cy - py) * invR;
        for (var px = 0; px < W; px++) {
          var idx = py * W + px;
          var x = (px - cx) * invR;
          var r2 = x * x + yUp * yUp;
          var r = Math.sqrt(r2);
          if (r >= 1.0) {
            bufAlpha[idx] = 0;
            bufAo[idx] = 1.0;
            continue;
          }
          var edgePx = (1.0 - r) * R;
          bufAlpha[idx] = Math.min(1.0, Math.max(0.0, edgePx / 1.5));
          var z = Math.sqrt(Math.max(0.0001, 1.0 - r2));
          var nLen = Math.sqrt(x * x + yUp * yUp + z * z) || 1;
          var nx = x / nLen;
          var ny = yUp / nLen;
          var nz = z / nLen;
          bufNx[idx] = nx;
          bufNy[idx] = ny;
          bufNz[idx] = nz;
          bufRelitNx[idx] = nx;
          bufRelitNy[idx] = ny;
          bufRelitNz[idx] = nz;
          bufBaseR[idx] = r < 0.52 ? 0.24 : 0.17;
          bufBaseG[idx] = r < 0.52 ? 0.27 : 0.21;
          bufBaseB[idx] = r < 0.52 ? 0.38 : 0.31;
          bufInk[idx] = 0;
          bufAo[idx] = Math.max(0.25, 0.72 + 0.28 * Math.pow(nz, 0.45));
          bufDepth[idx] = Math.max(0.05, Math.min(1.0, 0.28 + 0.68 * z));
        }
      }
      texturesReady = true;
    }

    function updateReadout() {
      if (badgeEl && MODE_COPY[state.mode]) {
        badgeEl.textContent = MODE_COPY[state.mode].badge;
      }
      if (footNoteEl && MODE_COPY[state.mode]) {
        footNoteEl.innerHTML = MODE_COPY[state.mode].foot;
      }
      if (!readoutEl) return;
      if (state.mode === "relit") {
        readoutEl.textContent = "Key Light (" + formatSigned(state.lx) + ", " + formatSigned(state.ly) + ", " + formatSigned(state.lz) + ")";
      } else if (state.mode === "normal") {
        readoutEl.textContent = "Normal Vectors: X=Red  Y=Green (+Up)  Z=Blue";
      } else if (state.mode === "depth") {
        readoutEl.textContent = "Linear Z-Depth: Near White -> Far Slate";
      } else {
        readoutEl.textContent = "Ambient Occlusion: Crevice & Rim Contact";
      }
    }

    function renderFrame() {
      var lRgb = hexToRgb01(state.lightColor);
      var lx = state.lx;
      var ly = state.ly;
      var lz = state.lz;
      var gx = cx + lx * reachX;
      var gy = cy - ly * reachY;
      var ptZ = lz * W * 0.65;

      for (var i = 0; i < count; i++) {
        var p = i * 4;
        var py = Math.floor(i / W);
        var px = i - py * W;

        var bgR, bgG, bgB;
        if (state.mode === "normal") {
          bgR = 11; bgG = 15; bgB = 28;
        } else if (state.mode === "depth") {
          bgR = 8; bgG = 12; bgB = 22;
        } else if (state.mode === "ao") {
          bgR = 16; bgG = 21; bgB = 34;
        } else {
          var gDist = Math.max(0.0, 1.0 - Math.hypot(px - gx, py - gy) / (W * 0.68));
          var gGlow = gDist * gDist * 0.24;
          bgR = 10 + gGlow * lRgb[0] * 170;
          bgG = 14 + gGlow * lRgb[1] * 170;
          bgB = 26 + gGlow * lRgb[2] * 195;
        }

        if (!texturesReady) {
          pixels[p] = Math.min(255, bgR);
          pixels[p + 1] = Math.min(255, bgG);
          pixels[p + 2] = Math.min(255, bgB);
          pixels[p + 3] = 255;
          continue;
        }

        var a = bufAlpha[i];
        if (a <= 0.004) {
          pixels[p] = Math.min(255, bgR);
          pixels[p + 1] = Math.min(255, bgG);
          pixels[p + 2] = Math.min(255, bgB);
          pixels[p + 3] = 255;
          continue;
        }

        var outR, outG, outB;
        if (state.mode === "normal") {
          outR = (bufNx[i] * 0.5 + 0.5) * 255;
          outG = (bufNy[i] * 0.5 + 0.5) * 255;
          outB = (bufNz[i] * 0.5 + 0.5) * 255;
        } else if (state.mode === "depth") {
          var dv = Math.pow(bufDepth[i], 0.92) * 246;
          outR = dv;
          outG = dv * 0.99;
          outB = dv * 1.02;
        } else if (state.mode === "ao") {
          var av = Math.pow(bufAo[i], 1.15) * 246;
          outR = av;
          outG = av;
          outB = av;
        } else {
          var rx = bufRelitNx[i];
          var ry = bufRelitNy[i];
          var rz = bufRelitNz[i];
          var ao = bufAo[i];
          var ink = bufInk[i];

          var pdx = gx - px;
          var pdy = py - gy;
          var pdz = ptZ - bufDepth[i] * W * 0.28;
          var pDist = Math.hypot(pdx, pdy, pdz) || 1;
          var effLx = lx * 0.55 + (pdx / pDist) * 0.45;
          var effLy = ly * 0.55 + (pdy / pDist) * 0.45;
          var effLz = lz * 0.55 + (pdz / pDist) * 0.45;
          var effLen = Math.hypot(effLx, effLy, effLz) || 1;
          effLx /= effLen;
          effLy /= effLen;
          effLz /= effLen;

          var hx = effLx;
          var hy = effLy;
          var hz = effLz + 1.0;
          var hLen = Math.hypot(hx, hy, hz) || 1;
          hx /= hLen;
          hy /= hLen;
          hz /= hLen;

          var atten = Math.max(0.72, Math.min(1.28, 1.24 - (pDist / W) * 0.56));
          var nDotL = rx * effLx + ry * effLy + rz * effLz;
          var wrapDiff = Math.pow(Math.max(0.0, (nDotL + 0.22) / 1.22), 1.15) * (0.42 + 0.58 * ao) * atten;
          var nDotH = Math.max(0.0, rx * hx + ry * hy + rz * hz);
          var spec = Math.pow(nDotH, 26.0) * 0.42 * ao * atten * (1.0 - ink * 0.85);

          var fresnel = Math.pow(Math.max(0.0, 1.0 - rz), 2.4);
          var rimBias = Math.max(0.0, 0.25 + 0.75 * (rx * lx + ry * ly + 0.35));
          var rim = fresnel * rimBias * 0.62 * atten * (1.0 - ink * 0.75);

          var bR = bufBaseR[i];
          var bG = bufBaseG[i];
          var bB = bufBaseB[i];
          var inkKeep = 1.0 - ink * 0.35;
          var diffGain = wrapDiff * 1.48;

          var cR = (bR * 0.26 * ao + bR * diffGain * lRgb[0]) * inkKeep + spec * lRgb[0] + rim * lRgb[0];
          var cG = (bG * 0.30 * ao + bG * diffGain * lRgb[1]) * inkKeep + spec * lRgb[1] + rim * lRgb[1];
          var cB = (bB * 0.40 * ao + bB * diffGain * lRgb[2]) * inkKeep + spec * lRgb[2] + rim * lRgb[2];

          cR = Math.pow(cR / (1.0 + cR * 0.32), 0.92);
          cG = Math.pow(cG / (1.0 + cG * 0.32), 0.92);
          cB = Math.pow(cB / (1.0 + cB * 0.32), 0.92);

          outR = cR * 255;
          outG = cG * 255;
          outB = cB * 255;
        }

        pixels[p] = Math.min(255, Math.max(0, outR * a + bgR * (1 - a)));
        pixels[p + 1] = Math.min(255, Math.max(0, outG * a + bgG * (1 - a)));
        pixels[p + 2] = Math.min(255, Math.max(0, outB * a + bgB * (1 - a)));
        pixels[p + 3] = 255;
      }

      ctx.putImageData(imgData, 0, 0);

      if (state.mode === "relit") {
        ctx.save();
        var grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, 18);
        grad.addColorStop(0, state.lightColor);
        grad.addColorStop(0.45, "rgba(255, 255, 255, 0.45)");
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(gx, gy, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = state.lightColor;
        ctx.stroke();
        ctx.restore();
      }
    }

    function decodeAnimeTextures(albedoImg, normalImg, mapsImg) {
      try {
        var off = document.createElement("canvas");
        off.width = W;
        off.height = H;
        var octx = off.getContext("2d", { willReadFrequently: true }) || off.getContext("2d");
        if (!octx) throw new Error("No 2d context");

        octx.clearRect(0, 0, W, H);
        octx.drawImage(albedoImg, 0, 0, W, H);
        var aData = octx.getImageData(0, 0, W, H).data;

        octx.clearRect(0, 0, W, H);
        octx.drawImage(normalImg, 0, 0, W, H);
        var nData = octx.getImageData(0, 0, W, H).data;

        octx.clearRect(0, 0, W, H);
        octx.drawImage(mapsImg, 0, 0, W, H);
        var mData = octx.getImageData(0, 0, W, H).data;

        for (var i = 0; i < count; i++) {
          var p = i * 4;
          var br = aData[p] / 255;
          var bg = aData[p + 1] / 255;
          var bb = aData[p + 2] / 255;
          bufBaseR[i] = br;
          bufBaseG[i] = bg;
          bufBaseB[i] = bb;
          var lum = 0.299 * br + 0.587 * bg + 0.114 * bb;
          bufInk[i] = lum < 0.16 ? Math.min(1.0, (0.16 - lum) / 0.12) : 0.0;

          var nx = (nData[p] / 127.5) - 1.0;
          var ny = (nData[p + 1] / 127.5) - 1.0;
          var nz = Math.max(0.08, (nData[p + 2] / 127.5) - 1.0);
          var nLen = Math.hypot(nx, ny, nz) || 1;
          nx /= nLen;
          ny /= nLen;
          nz /= nLen;
          bufNx[i] = nx;
          bufNy[i] = ny;
          bufNz[i] = nz;

          var rnx = nx * 1.38;
          var rny = ny * 1.38;
          var rLen = Math.hypot(rnx, rny, nz) || 1;
          bufRelitNx[i] = rnx / rLen;
          bufRelitNy[i] = rny / rLen;
          bufRelitNz[i] = nz / rLen;

          bufDepth[i] = mData[p] / 255;
          bufAo[i] = mData[p + 1] / 255;
          bufAlpha[i] = mData[p + 2] / 255;
        }
        texturesReady = true;
        renderFrame();
      } catch (err) {
        buildSphereFallback();
        renderFrame();
      }
    }

    function loadAnimeTextures() {
      var inlineAssets = window.__VOLMEAN_DEMO_ASSETS__ || {};
      var srcs = {
        albedo: inlineAssets.albedo || "./assets/demo-anime-albedo.jpg?v=3.10.26-3",
        normal: inlineAssets.normal || "./assets/demo-anime-normal.png?v=3.10.26-3",
        maps: inlineAssets.maps || "./assets/demo-anime-maps.png?v=3.10.26-3"
      };
      var imgs = {};
      var loaded = 0;
      var failed = false;

      function onDone(key, ok) {
        if (failed) return;
        if (!ok) {
          failed = true;
          buildSphereFallback();
          renderFrame();
          return;
        }
        loaded++;
        if (loaded === 3) {
          decodeAnimeTextures(imgs.albedo, imgs.normal, imgs.maps);
        }
      }

      ["albedo", "normal", "maps"].forEach(function (key) {
        var im = new Image();
        im.decoding = "async";
        im.onload = function () { onDone(key, true); };
        im.onerror = function () { onDone(key, false); };
        imgs[key] = im;
        im.src = srcs[key];
      });
    }

    function setShaderMode(mode) {
      if (!MODE_COPY[mode]) mode = "relit";
      state.mode = mode;
      tabs.forEach(function (t) {
        t.setAttribute("aria-selected", t.getAttribute("data-shader-mode") === mode ? "true" : "false");
      });
      updateReadout();
      renderFrame();
    }

    function updateLightFromPointer(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = ((clientX - rect.left) / rect.width) * W;
      var py = ((clientY - rect.top) / rect.height) * H;
      var dx = (px - cx) / reachX;
      var dyUp = (cy - py) / reachY;

      var r = Math.hypot(dx, dyUp);
      if (r > 0.94) {
        dx = (dx / r) * 0.94;
        dyUp = (dyUp / r) * 0.94;
      }
      var dz = Math.sqrt(Math.max(0.08, 1.0 - (dx * dx + dyUp * dyUp)));
      var len = Math.hypot(dx, dyUp, dz) || 1;
      state.lx = dx / len;
      state.ly = dyUp / len;
      state.lz = dz / len;

      if (state.mode !== "relit") {
        setShaderMode("relit");
      } else {
        updateReadout();
        renderFrame();
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        setShaderMode(tab.getAttribute("data-shader-mode"));
      });
    });

    swatches.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var col = btn.getAttribute("data-light-color") || "#f4a7c9";
        state.lightColor = col;
        swatches.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        if (state.mode !== "relit") {
          setShaderMode("relit");
        } else {
          renderFrame();
        }
      });
    });

    canvas.addEventListener("pointerdown", function (e) {
      state.dragging = true;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      updateLightFromPointer(e.clientX, e.clientY);
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!state.dragging) return;
      updateLightFromPointer(e.clientX, e.clientY);
    });

    function endDrag(e) {
      if (!state.dragging) return;
      state.dragging = false;
      if (canvas.releasePointerCapture) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    updateReadout();
    renderFrame();
    loadAnimeTextures();
  }

  function initModeSwitcher() {
    var buttons = document.querySelectorAll(".mode-btn");
    var titleEl = byId("modeSummaryTitle");
    var descEl = byId("modeSummaryDesc");
    var listEl = byId("modeHighlights");
    if (!buttons.length || !titleEl || !descEl || !listEl) return;

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-mode");
        var info = MODE_DATA[key];
        if (!info) return;
        buttons.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        titleEl.textContent = info.title;
        descEl.textContent = info.desc;
        listEl.innerHTML = "";
        info.bullets.forEach(function (item) {
          var li = document.createElement("li");
          li.textContent = item;
          listEl.appendChild(li);
        });
      });
    });
  }

  function copyToClipboard(text, btn, idleLabel) {
    var val = String(text || "").trim();
    if (!val || !btn) return;
    var label = idleLabel || "Copy";
    function showCopied() {
      btn.textContent = "Copied";
      setTimeout(function () { btn.textContent = label; }, 1600);
    }
    function fallbackCopy() {
      try {
        var ta = document.createElement("textarea");
        ta.value = val;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showCopied();
      } catch (err) {
        btn.textContent = label;
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(showCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function initCopyButtons() {
    var shaBtn = byId("copyShaBtn");
    var shaEl = byId("installerSha");
    if (shaBtn && shaEl) {
      var shaIdle = shaBtn.textContent || "Copy";
      shaBtn.addEventListener("click", function () {
        copyToClipboard(shaEl.textContent, shaBtn, shaIdle);
      });
    }

    document.querySelectorAll("[data-copy-target], [data-copy-text]").forEach(function (btn) {
      var idle = btn.textContent || "Copy";
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-copy-target");
        var rawText = btn.getAttribute("data-copy-text");
        var txt = targetId && byId(targetId) ? byId(targetId).textContent : rawText;
        copyToClipboard(txt, btn, idle);
      });
    });
  }

  function initModals() {
    var eulaModal = byId("eulaModal");
    var eulaBody = byId("eulaBody");
    var infoModal = byId("infoModal");
    var noticeModal = byId("linkNoticeModal");
    var infoTabs = document.querySelectorAll(".modal-tab[data-info-tab]");
    var infoPanels = {
      changelog: byId("infoPanelChangelog"),
      privacy: byId("infoPanelPrivacy"),
      refund: byId("infoPanelRefund")
    };
    var eulaLoaded = false;
    var lastFocusedEl = null;

    function openModal(modal, focusTarget) {
      if (!modal) return;
      [eulaModal, infoModal, noticeModal].forEach(function (m) {
        if (m && m !== modal) m.hidden = true;
      });
      if (!lastFocusedEl || !document.body.classList.contains("modal-open")) {
        lastFocusedEl = document.activeElement;
      }
      modal.hidden = false;
      document.body.classList.add("modal-open");
      if (focusTarget && focusTarget.focus) {
        focusTarget.focus();
      }
    }

    function closeAllModals() {
      var wasOpen = false;
      [eulaModal, infoModal, noticeModal].forEach(function (m) {
        if (m && !m.hidden) {
          m.hidden = true;
          wasOpen = true;
        }
      });
      document.body.classList.remove("modal-open");
      if (wasOpen && lastFocusedEl && lastFocusedEl.focus) {
        try { lastFocusedEl.focus(); } catch (err) {}
      }
      lastFocusedEl = null;
    }

    window.__volmeanOpenModal = openModal;

    function selectInfoTab(key) {
      if (!infoPanels[key]) key = "changelog";
      infoTabs.forEach(function (t) {
        t.setAttribute("aria-selected", t.getAttribute("data-info-tab") === key ? "true" : "false");
      });
      Object.keys(infoPanels).forEach(function (k) {
        if (infoPanels[k]) infoPanels[k].hidden = k !== key;
      });
    }

    function openInfo(tabKey) {
      selectInfoTab(tabKey || "changelog");
      openModal(infoModal, byId("closeInfoBtn"));
    }

    function openEula() {
      openModal(eulaModal, byId("closeEulaBtn"));
      if (!eulaLoaded && eulaBody) {
        if (typeof window.__VOLMEAN_INLINE_EULA__ === "string" && window.__VOLMEAN_INLINE_EULA__.length > 100) {
          eulaBody.textContent = window.__VOLMEAN_INLINE_EULA__;
          eulaLoaded = true;
          return;
        }
        fetch("./EULA.txt")
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.text();
          })
          .then(function (txt) {
            eulaBody.textContent = txt;
            eulaLoaded = true;
          })
          .catch(function () {
            eulaBody.textContent = INLINE_EULA_FALLBACK;
          });
      }
    }

    ["openEulaBtn", "footerEulaBtn"].forEach(function (id) {
      var btn = byId(id);
      if (btn) btn.addEventListener("click", openEula);
    });

    document.querySelectorAll("[data-open-info]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openInfo(btn.getAttribute("data-open-info"));
      });
    });

    infoTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        selectInfoTab(tab.getAttribute("data-info-tab"));
      });
    });

    ["closeEulaBtn", "closeInfoBtn", "closeNoticeBtn", "noticeDismissBtn"].forEach(function (id) {
      var btn = byId(id);
      if (btn) btn.addEventListener("click", closeAllModals);
    });

    [eulaModal, infoModal, noticeModal].forEach(function (backdrop) {
      if (!backdrop) return;
      backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) closeAllModals();
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAllModals();
    });
  }

  function initMobileNav() {
    var toggle = byId("navMenuBtn");
    var nav = byId("siteNav");
    var header = byId("siteHeader");
    if (!toggle || !nav) return;

    function closeNav() {
      if (nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    }

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeNav);
    });

    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("open")) return;
      if (header && !header.contains(e.target)) {
        closeNav();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
  }

  function initAovFilter() {
    var buttons = document.querySelectorAll(".aov-filter-btn[data-aov-cat]");
    var items = document.querySelectorAll(".aov-item[data-cat]");
    if (!items.length) return;

    setAovCatFn = function (cat, syncHistory) {
      if (cat !== "lighting" && cat !== "geometry" && cat !== "utility" && cat !== "all") {
        cat = "lighting";
      }
      currentAovCat = cat;
      buttons.forEach(function (b) {
        b.setAttribute("aria-selected", b.getAttribute("data-aov-cat") === cat ? "true" : "false");
      });
      items.forEach(function (item) {
        var show = cat === "all" || item.getAttribute("data-cat") === cat;
        item.hidden = !show;
      });
      if (activeView === "passes" && updateContextBarFn) {
        updateContextBarFn("passes", cat);
      }
      if (syncHistory && activeView === "passes") {
        try {
          if (window.history && window.history.replaceState) {
            window.history.replaceState({ view: "passes", sub: cat }, "");
          }
        } catch (err) {}
      }
    };

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setAovCatFn(btn.getAttribute("data-aov-cat") || "lighting", true);
      });
    });
  }

  function initWorkflowTabs() {
    var tabs = document.querySelectorAll(".wf-tab[data-wf-tab]");
    var panels = {
      plugins: byId("wfPanelPlugins"),
      guide: byId("wfPanelGuide"),
      models: byId("wfPanelModels")
    };
    if (!panels.plugins || !panels.guide || !panels.models) return;

    activateWfTabFn = function (key, updateUrl) {
      if (!panels[key]) key = "plugins";
      currentWfTab = key;
      tabs.forEach(function (t) {
        t.setAttribute("aria-selected", t.getAttribute("data-wf-tab") === key ? "true" : "false");
      });
      Object.keys(panels).forEach(function (k) {
        panels[k].hidden = k !== key;
      });
      if (activeView === "ecosystem" && updateContextBarFn) {
        updateContextBarFn("ecosystem", key);
      }
      if (updateUrl && activeView === "ecosystem") {
        try {
          if (window.history && window.history.replaceState) {
            window.history.replaceState({ view: "ecosystem", sub: key }, "");
          }
        } catch (err) {}
      }
    };

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activateWfTabFn(tab.getAttribute("data-wf-tab"), true);
      });
    });
  }

  function initViewRouter() {
    var viewEls = document.querySelectorAll(".view-page[data-view]");
    var navLinks = document.querySelectorAll(".site-nav a[data-route]");
    var contextBar = byId("viewContextBar");
    var crumbParent = byId("crumbParent");
    var crumbSubSep = byId("crumbSubSep");
    var crumbChild = byId("crumbChild");
    var viewSubnav = byId("viewSubnav");
    var nav = byId("siteNav");
    var toggle = byId("navMenuBtn");
    var header = byId("siteHeader");

    if (!viewEls.length) return;

    function getStickyOffset() {
      var h = header ? header.offsetHeight : 68;
      var c = (contextBar && !contextBar.hidden) ? contextBar.offsetHeight : 0;
      return h + c + 16;
    }

    function scrollToElement(id) {
      var el = byId(id);
      if (!el) return;
      requestAnimationFrame(function () {
        var top = window.scrollY + el.getBoundingClientRect().top - getStickyOffset();
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      });
    }

    function createIconSvg(iconName) {
      var svgNS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("class", "ic");
      svg.setAttribute("aria-hidden", "true");
      var use = document.createElementNS(svgNS, "use");
      use.setAttribute("href", "#i-" + iconName);
      svg.appendChild(use);
      return svg;
    }

    function updateContextBar(viewKey, activeSubKey) {
      var meta = VIEW_META[viewKey];
      if (!contextBar || !meta || viewKey === "overview") {
        if (contextBar) contextBar.hidden = true;
        return;
      }
      contextBar.hidden = false;
      if (crumbParent) crumbParent.textContent = meta.label;

      var subItems = meta.subnav || [];
      var activeItem = subItems[0] || null;
      subItems.forEach(function (item) {
        if (item.key === activeSubKey) activeItem = item;
      });

      if (crumbChild && crumbSubSep) {
        if (activeItem) {
          crumbSubSep.hidden = false;
          crumbChild.hidden = false;
          crumbChild.textContent = activeItem.label;
        } else {
          crumbSubSep.hidden = true;
          crumbChild.hidden = true;
        }
      }

      if (viewSubnav) {
        viewSubnav.innerHTML = "";
        subItems.forEach(function (item) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "subnav-pill" + (activeItem && item.key === activeItem.key ? " is-active" : "");
          if (item.icon) {
            btn.appendChild(createIconSvg(item.icon));
          }
          btn.appendChild(document.createTextNode(item.label));
          btn.setAttribute("aria-pressed", activeItem && item.key === activeItem.key ? "true" : "false");
          btn.addEventListener("click", function () {
            if (viewKey === "passes" && setAovCatFn) {
              setAovCatFn(item.key, true);
            } else if (viewKey === "ecosystem" && activateWfTabFn) {
              activateWfTabFn(item.key, true);
            } else {
              updateContextBar(viewKey, item.key);
              try {
                if (window.history && window.history.replaceState) {
                  window.history.replaceState({
                    view: viewKey,
                    sub: item.key,
                    scrollTargetId: item.targetId || ""
                  }, "");
                }
              } catch (err) {}
              if (item.targetId) scrollToElement(item.targetId);
            }
          });
          viewSubnav.appendChild(btn);
        });
      }
    }

    updateContextBarFn = updateContextBar;

    function navigateTo(viewKey, opts) {
      if (!VIEW_META[viewKey]) viewKey = "overview";
      opts = opts || {};
      activeView = viewKey;
      var meta = VIEW_META[viewKey];

      viewEls.forEach(function (el) {
        el.hidden = el.getAttribute("data-view") !== viewKey;
      });

      navLinks.forEach(function (a) {
        var match = a.getAttribute("data-route") === viewKey;
        a.classList.toggle("is-active", match);
        if (match) {
          a.setAttribute("aria-current", "page");
        } else {
          a.removeAttribute("aria-current");
        }
      });

      var subKey = opts.subKey || "";
      if (viewKey === "passes") {
        subKey = subKey || currentAovCat;
        if (setAovCatFn) setAovCatFn(subKey, false);
      } else if (viewKey === "ecosystem") {
        subKey = subKey || currentWfTab;
        if (activateWfTabFn) activateWfTabFn(subKey, false);
      } else if (viewKey === "specs") {
        subKey = subKey || (opts.scrollTargetId === "vramTiers" ? "vram" : "hardware");
      } else if (viewKey === "pricing") {
        subKey = subKey || (opts.scrollTargetId === "faq" ? "faq" : "plans");
      }

      updateContextBar(viewKey, subKey);

      if (nav && nav.classList.contains("open")) {
        nav.classList.remove("open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }

      document.title = meta.title;

      if (opts.pushHistory) {
        try {
          if (window.history && window.history.pushState) {
            window.history.pushState({
              view: viewKey,
              sub: subKey,
              scrollTargetId: opts.scrollTargetId || ""
            }, "");
          }
        } catch (err) {}
      }

      if (opts.scrollTargetId) {
        scrollToElement(opts.scrollTargetId);
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    }

    navigateToFn = navigateTo;

    function resolveHash(hashStr) {
      var h = String(hashStr || "").toLowerCase();
      if (!h || h === "#" || h === "#overview" || h === "#hero") {
        return { view: "overview" };
      }
      if (h === "#limitations") {
        return { view: "overview", scrollTargetId: "limitations" };
      }
      if (h === "#explore") {
        return { view: "overview", scrollTargetId: "explore" };
      }
      if (h === "#passes") {
        return { view: "passes" };
      }
      if (h === "#plugins" || h === "#workflow") {
        return { view: "ecosystem", subKey: "plugins" };
      }
      if (h === "#setup-guide" || h === "#guide") {
        return { view: "ecosystem", subKey: "guide" };
      }
      if (h === "#models") {
        return { view: "ecosystem", subKey: "models" };
      }
      if (h === "#specs") {
        return { view: "specs", subKey: "hardware" };
      }
      if (h === "#vram") {
        return { view: "specs", subKey: "vram", scrollTargetId: "vramTiers" };
      }
      if (h === "#pricing" || h === "#download") {
        return { view: "pricing", subKey: "plans" };
      }
      if (h === "#faq") {
        return { view: "pricing", subKey: "faq", scrollTargetId: "faq" };
      }
      return { view: "overview" };
    }

    function resolveQueryRoute() {
      var page = "";
      try {
        var params = new URLSearchParams(window.location.search || "");
        page = (params.get("page") || params.get("view") || "").trim().toLowerCase();
      } catch (err) {}
      if (!page || page === "overview" || page === "home") {
        return { view: "overview" };
      }
      if (page === "passes") return { view: "passes" };
      if (page === "plugins" || page === "ecosystem" || page === "workflow") {
        return { view: "ecosystem", subKey: "plugins" };
      }
      if (page === "guide" || page === "setup-guide") {
        return { view: "ecosystem", subKey: "guide" };
      }
      if (page === "models") {
        return { view: "ecosystem", subKey: "models" };
      }
      if (page === "specs") {
        return { view: "specs", subKey: "hardware" };
      }
      if (page === "vram") {
        return { view: "specs", subKey: "vram", scrollTargetId: "vramTiers" };
      }
      if (page === "pricing" || page === "download") {
        return { view: "pricing", subKey: "plans" };
      }
      if (page === "faq") {
        return { view: "pricing", subKey: "faq", scrollTargetId: "faq" };
      }
      return { view: "overview" };
    }

    function stripStaleHash(stateObj) {
      if (!window.history || !window.history.replaceState) return;
      try {
        var proto = window.location.protocol;
        if (window.location.hash && (proto === "http:" || proto === "https:")) {
          window.history.replaceState(stateObj, "", window.location.pathname + window.location.search);
        } else {
          window.history.replaceState(stateObj, "");
        }
      } catch (err) {
        try { window.history.replaceState(stateObj, ""); } catch (err2) {}
      }
    }

    document.querySelectorAll("[data-route]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        var viewKey = el.getAttribute("data-route");
        if (!VIEW_META[viewKey]) return;
        e.preventDefault();
        navigateTo(viewKey, { pushHistory: true });
      });
    });

    document.querySelectorAll("[data-open-wf]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        var wfKey = el.getAttribute("data-open-wf") || "plugins";
        e.preventDefault();
        navigateTo("ecosystem", { subKey: wfKey, pushHistory: true });
      });
    });

    function syncFromHash() {
      var res = resolveHash(window.location.hash);
      navigateTo(res.view, {
        subKey: res.subKey,
        scrollTargetId: res.scrollTargetId,
        pushHistory: false
      });
      stripStaleHash({
        view: res.view,
        sub: res.subKey || "",
        scrollTargetId: res.scrollTargetId || ""
      });
    }

    var initial = resolveQueryRoute();
    navigateTo(initial.view, {
      subKey: initial.subKey,
      scrollTargetId: initial.scrollTargetId,
      pushHistory: false
    });
    stripStaleHash({
      view: initial.view,
      sub: initial.subKey || "",
      scrollTargetId: initial.scrollTargetId || ""
    });

    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("popstate", function (e) {
      var st = e && e.state;
      if (st && st.view && VIEW_META[st.view]) {
        navigateTo(st.view, {
          subKey: st.sub || "",
          scrollTargetId: st.scrollTargetId || "",
          pushHistory: false
        });
      } else {
        navigateTo("overview", { pushHistory: false });
      }
    });
  }

  function initBillingSwitch() {
    var buttons = document.querySelectorAll(".billing-btn");
    if (!buttons.length) return;
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var plan = btn.getAttribute("data-billing");
        if (plan !== "monthly" && plan !== "annual") return;
        activeBilling = plan;
        applyBillingUI();
      });
    });
  }

  function boot() {
    if (window.history && "scrollRestoration" in window.history) {
      try { window.history.scrollRestoration = "manual"; } catch (err) {}
    }
    hydrateConfig();
    trySyncManifest();
    initBillingSwitch();
    initPipelineShowcase();
    initModeSwitcher();
    initAovFilter();
    initWorkflowTabs();
    initViewRouter();
    initCopyButtons();
    initModals();
    initMobileNav();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
