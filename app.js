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
      title: "Anime / 2D Profile \u2014 Built for Rotoscoped Characters",
      desc: "Estimates shadow-lifted base brightness from AI appearance models while keeping your character's original Lab chroma, dark paint, and ink strokes intact.",
      bullets: [
        "AI ink detection combined with classic edge line extraction",
        "2s & 3s held-frame motion handling with fast-pan cut protection",
        "Smoothed surface normals tuned to reduce patch-grid artifacts"
      ]
    },
    real: {
      title: "Real Footage Profile \u2014 Calibrated for Camera Plates",
      desc: "Uses 80% AI-guided delighting, HDR lightmap Shading (photo / albedo), and camera-FOV metric World Position so walls and floors track evenly.",
      bullets: [
        "Focused specular highlight separation without broad bounce bleed",
        "Silhouette-aware AO and foreground-locked Edge Matte",
        "Optical flow motion vectors (heavy motion blur still needs comp prep)"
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
  var refreshScrollSpyFn = null;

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

    ["footerSupportLink", "noticeSupportLink"].forEach(function (id) {
      var el = byId(id);
      if (el) {
        el.textContent = supportEmail;
        el.href = "mailto:" + supportEmail;
      }
    });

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

    // Precompute analytical look-dev geometry buffer (OpenGL +Y up normals)
    var count = W * H;
    var bufNx = new Float32Array(count);
    var bufNy = new Float32Array(count);
    var bufNz = new Float32Array(count);
    var bufDepth = new Float32Array(count);
    var bufAo = new Float32Array(count);
    var bufAlpha = new Float32Array(count);
    var bufCore = new Uint8Array(count);

    var cx = W * 0.5;
    var cy = H * 0.49;
    var R = Math.min(W, H) * 0.365;
    var invR = 1 / R;

    for (var py = 0; py < H; py++) {
      // OpenGL +Y points upward; screen py increases downward
      var yUp = (cy - py) * invR;
      for (var px = 0; px < W; px++) {
        var idx = py * W + px;
        var x = (px - cx) * invR;
        var r2 = x * x + yUp * yUp;
        var r = Math.sqrt(r2);

        // Floor shadow proxy under the sphere for subtle depth framing
        if (r >= 1.0) {
          var sx = (px - cx) / (R * 1.15);
          var sy = (py - (cy + R * 1.08)) / (R * 0.24);
          var sDist = Math.sqrt(sx * sx + sy * sy);
          bufAlpha[idx] = 0;
          bufAo[idx] = sDist < 1.0 ? Math.max(0.28, 1.0 - (1.0 - sDist * sDist) * 0.62) : 1.0;
          continue;
        }

        // Anti-aliased silhouette edge (~1.5px feather)
        var edgePx = (1.0 - r) * R;
        bufAlpha[idx] = Math.min(1.0, Math.max(0.0, edgePx / 1.5));

        var z = Math.sqrt(Math.max(0.0001, 1.0 - r2));
        var nx = x;
        var ny = yUp;
        var nz = z;

        // Sculpted machined bevel ring around r ~ 0.60 with proud inner satin-chrome dome
        var grooveCenter = 0.60;
        var grooveWidth = 0.085;
        var dGroove = (r - grooveCenter) / grooveWidth;
        var ao = 0.86 + 0.14 * nz;
        var zOffset = 0;

        if (r < 0.52) {
          bufCore[idx] = 1;
          zOffset = 0.035;
        }

        if (Math.abs(dGroove) < 1.0 && r > 0.001) {
          var gProfile = Math.cos(dGroove * Math.PI * 0.5);
          var gSlope = -Math.sin(dGroove * Math.PI * 0.5) * 0.62;
          var rx = x / r;
          var ry = yUp / r;
          nx += rx * gSlope;
          ny += ry * gSlope;
          nz = Math.max(0.15, nz - gProfile * 0.18);
          ao *= 1.0 - gProfile * gProfile * 0.44;
          zOffset -= gProfile * 0.06;
        }

        var nLen = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        bufNx[idx] = nx / nLen;
        bufNy[idx] = ny / nLen;
        bufNz[idx] = nz / nLen;

        // Subtle cavity AO darkening near outer rim contact
        ao *= 0.72 + 0.28 * Math.pow(nz, 0.45);
        bufAo[idx] = Math.max(0.14, Math.min(1.0, ao));

        // Linear Z-Depth in [0..1] (brighter = closer to camera)
        bufDepth[idx] = Math.max(0.05, Math.min(1.0, 0.28 + 0.68 * z + zOffset));
      }
    }

    var state = {
      mode: "relit",
      lightColor: "#f4a7c9",
      lx: -0.42,
      ly: 0.44,
      lz: 0.79,
      dragging: false
    };

    var MODE_COPY = {
      relit: {
        badge: "3D RELIT \u00b7 DRAG LIGHT",
        foot: "<strong>Interactive Shader Demo</strong> &mdash; Drag across the sculpted orb to move the 3D key light or inspect OpenGL Normal, Z-Depth, and AO passes."
      },
      normal: {
        badge: "OPENGL NORMAL (+Y UP)",
        foot: "<strong>OpenGL Normal (+Y up)</strong> &mdash; Per-pixel 3D surface orientation vectors powering HDRI reflections, rim highlights, and self-shadow relighting."
      },
      depth: {
        badge: "LINEAR Z-DEPTH (16-BIT)",
        foot: "<strong>Linear Z-Depth</strong> &mdash; Camera-space depth gradient driving 2.5D displacement, Depth-of-Field lens blur, and volumetric fog masks."
      },
      ao: {
        badge: "AMBIENT OCCLUSION",
        foot: "<strong>Ambient Occlusion</strong> &mdash; Soft cavity and contact shadows around sculpted seams and silhouettes ready for compositor multiply passes."
      }
    };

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

      // View vector is +Z (0, 0, 1); compute Blinn-Phong half vector
      var hx = lx;
      var hy = ly;
      var hz = lz + 1.0;
      var hLen = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
      hx /= hLen;
      hy /= hLen;
      hz /= hLen;

      // Soft cool back-rim vector for separation
      var rxL = 0.55;
      var ryL = 0.45;
      var rzL = -0.70;

      for (var i = 0; i < count; i++) {
        var p = i * 4;
        var a = bufAlpha[i];

        if (a <= 0.001) {
          // Dark slate studio backdrop + soft contact shadow
          var py = Math.floor(i / W);
          var px = i - py * W;
          var bgDist = Math.hypot(px - cx, py - cy) / (W * 0.55);
          var vig = Math.max(0.0, 1.0 - bgDist);
          var floorAO = bufAo[i];
          var bgR = (8 + vig * 12) * floorAO;
          var bgG = (13 + vig * 16) * floorAO;
          var bgB = (25 + vig * 28) * floorAO;
          if (state.mode === "depth" || state.mode === "ao") {
            bgR = bgG = bgB = (state.mode === "ao" ? 18 * floorAO : 8 + vig * 6);
          } else if (state.mode === "normal") {
            bgR = 11; bgG = 15; bgB = 28;
          }
          pixels[p] = bgR;
          pixels[p + 1] = bgG;
          pixels[p + 2] = bgB;
          pixels[p + 3] = 255;
          continue;
        }

        var nx = bufNx[i];
        var ny = bufNy[i];
        var nz = bufNz[i];
        var ao = bufAo[i];

        var outR, outG, outB;
        if (state.mode === "normal") {
          outR = (nx * 0.5 + 0.5) * 255;
          outG = (ny * 0.5 + 0.5) * 255;
          outB = (nz * 0.5 + 0.5) * 255;
        } else if (state.mode === "depth") {
          var dv = Math.pow(bufDepth[i], 0.92) * 245;
          outR = dv;
          outG = dv * 0.99;
          outB = dv * 1.02;
        } else if (state.mode === "ao") {
          var av = Math.pow(ao, 1.15) * 244;
          outR = av;
          outG = av;
          outB = av;
        } else {
          // Physically balanced PBR-style studio relighting shader
          var isCore = bufCore[i] === 1;
          var baseR = isCore ? 0.16 : 0.11;
          var baseG = isCore ? 0.19 : 0.15;
          var baseB = isCore ? 0.28 : 0.23;

          var nDotL = Math.max(0.0, nx * lx + ny * ly + nz * lz);
          var nDotH = Math.max(0.0, nx * hx + ny * hy + nz * hz);
          var specPow = isCore ? 56.0 : 28.0;
          var specGain = isCore ? 0.85 : 0.42;
          var spec = Math.pow(nDotH, specPow) * specGain;

          var fresnel = Math.pow(Math.max(0.0, 1.0 - nz), 3.0);
          var rimNdot = Math.max(0.0, 0.35 + 0.65 * (nx * rxL + ny * ryL + nz * rzL));
          var rim = fresnel * rimNdot * 0.65;

          // Cool top ambient + Midnight Rose bounce
          var amb = (0.18 + 0.10 * (ny * 0.5 + 0.5)) * ao;
          var diff = nDotL * (0.45 + 0.55 * ao) * 1.05;

          var cR = baseR * amb + baseR * diff * lRgb[0] * 1.8 + spec * lRgb[0] + rim * 0.38;
          var cG = baseG * amb + baseG * diff * lRgb[1] * 1.8 + spec * lRgb[1] + rim * 0.52;
          var cB = baseB * amb + baseB * diff * lRgb[2] * 1.8 + spec * lRgb[2] + rim * 0.82;

          // Soft filmic tone-curve & gamma
          cR = Math.pow(cR / (1.0 + cR * 0.45), 0.86);
          cG = Math.pow(cG / (1.0 + cG * 0.45), 0.86);
          cB = Math.pow(cB / (1.0 + cB * 0.45), 0.86);

          outR = cR * 255;
          outG = cG * 255;
          outB = cB * 255;
        }

        // Alpha-blend edge cleanly onto backdrop
        var bgR2 = state.mode === "normal" ? 11 : (state.mode === "ao" ? 18 : 14);
        var bgG2 = state.mode === "normal" ? 15 : (state.mode === "ao" ? 18 : 20);
        var bgB2 = state.mode === "normal" ? 28 : (state.mode === "ao" ? 18 : 34);

        pixels[p] = Math.min(255, Math.max(0, outR * a + bgR2 * (1 - a)));
        pixels[p + 1] = Math.min(255, Math.max(0, outG * a + bgG2 * (1 - a)));
        pixels[p + 2] = Math.min(255, Math.max(0, outB * a + bgB2 * (1 - a)));
        pixels[p + 3] = 255;
      }

      ctx.putImageData(imgData, 0, 0);

      // Draw crisp interactive 3D key light gizmo on top in 3D Relit mode
      if (state.mode === "relit") {
        var gx = cx + state.lx * R * 0.92;
        var gy = cy - state.ly * R * 0.92;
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
      var dx = (px - cx) / (R * 0.95);
      var dyUp = (cy - py) / (R * 0.95);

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
    if (!buttons.length || !items.length) return;

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-aov-cat") || "lighting";
        buttons.forEach(function (b) {
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        items.forEach(function (item) {
          var show = cat === "all" || item.getAttribute("data-cat") === cat;
          item.hidden = !show;
        });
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
    var workflowSection = byId("workflow");
    var nav = byId("siteNav");
    var toggle = byId("navMenuBtn");
    if (!tabs.length || !panels.plugins || !panels.guide || !panels.models) return;

    function activateWorkflowTab(key, shouldScroll) {
      if (!panels[key]) return;
      tabs.forEach(function (t) {
        t.setAttribute("aria-selected", t.getAttribute("data-wf-tab") === key ? "true" : "false");
      });
      Object.keys(panels).forEach(function (k) {
        panels[k].hidden = k !== key;
      });
      if (nav && nav.classList.contains("open")) {
        nav.classList.remove("open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }
      if (refreshScrollSpyFn) {
        refreshScrollSpyFn();
      }
      if (shouldScroll && workflowSection) {
        workflowSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activateWorkflowTab(tab.getAttribute("data-wf-tab"), false);
      });
    });

    document.querySelectorAll("[data-open-wf]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        var key = el.getAttribute("data-open-wf");
        if (!panels[key]) return;
        e.preventDefault();
        activateWorkflowTab(key, true);
        if (window.history && window.history.replaceState) {
          var h = key === "guide" ? "#setup-guide" : (key === "models" ? "#models" : "#plugins");
          window.history.replaceState(null, "", h);
        }
      });
    });

    function syncFromHash(shouldScroll) {
      var hash = (window.location.hash || "").toLowerCase();
      if (hash === "#plugins") activateWorkflowTab("plugins", shouldScroll);
      else if (hash === "#setup-guide") activateWorkflowTab("guide", shouldScroll);
      else if (hash === "#models") activateWorkflowTab("models", shouldScroll);
    }

    syncFromHash(true);
    window.addEventListener("hashchange", function () {
      syncFromHash(true);
    });
  }

  function initScrollSpy() {
    var navLinks = document.querySelectorAll(".site-nav a[href^='#']");
    var sectionIds = ["limitations", "passes", "workflow", "specs", "download", "faq"];
    var sections = sectionIds.map(byId).filter(Boolean);
    var guidePanel = byId("wfPanelGuide");
    if (!navLinks.length || !sections.length) return;

    var currentSecId = "";

    function setActiveSection(secId) {
      currentSecId = secId || "";
      var targetHref = "";
      if (currentSecId === "workflow") {
        targetHref = (guidePanel && !guidePanel.hidden) ? "#setup-guide" : "#plugins";
      } else if (currentSecId) {
        targetHref = "#" + currentSecId;
      }
      navLinks.forEach(function (a) {
        a.classList.toggle("is-active", targetHref !== "" && a.getAttribute("href") === targetHref);
      });
    }

    refreshScrollSpyFn = function () {
      if (currentSecId) setActiveSection(currentSecId);
    };

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        var visible = [];
        entries.forEach(function (entry) {
          if (entry.isIntersecting) visible.push(entry);
        });
        if (!visible.length) return;
        visible.sort(function (a, b) {
          return Math.abs(a.boundingClientRect.top - 96) - Math.abs(b.boundingClientRect.top - 96);
        });
        setActiveSection(visible[0].target.id);
      }, {
        rootMargin: "-22% 0px -60% 0px",
        threshold: [0, 0.2, 0.5]
      });

      sections.forEach(function (sec) {
        observer.observe(sec);
      });
    }

    window.addEventListener("scroll", function () {
      if (window.scrollY < 140) setActiveSection("");
    }, { passive: true });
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

  document.addEventListener("DOMContentLoaded", function () {
    hydrateConfig();
    trySyncManifest();
    initBillingSwitch();
    initPipelineShowcase();
    initModeSwitcher();
    initAovFilter();
    initWorkflowTabs();
    initCopyButtons();
    initModals();
    initMobileNav();
    initScrollSpy();
  });
})();
