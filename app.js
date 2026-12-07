/**
 * Volmean Studio Website Logic (Pure Vanilla JS)
 */
(function () {
  "use strict";

  var cfg = window.VOLMEAN_SITE_CONFIG || {};
  var links = cfg.links || {};
  var pricing = cfg.pricing || {};
  var installer = cfg.installer || {};

  var PASS_DATA = {
    normal: {
      img: "./assets/pass-normal.jpg",
      alt: "Extracted OpenGL tangent-space 3D surface normal pass",
      label: "OpenGL Normal",
      readout: "<strong>OpenGL Normal (+Y up)</strong> &mdash; Grain-free MoGe-2 / Lotus-D surface normals with crease detail and zero patch-grid seams."
    },
    depth: {
      img: "./assets/pass-depth.jpg",
      alt: "Extracted linear Z-Depth grayscale AOV pass",
      label: "Linear Z-Depth",
      readout: "<strong>Linear Z-Depth (16-bit / EXR)</strong> &mdash; Clean foreground edge separation with zero halo bleeding and temporal affine depth lock."
    },
    lineart: {
      img: "./assets/pass-lineart.jpg",
      alt: "Extracted Anime2Sketch ink line art pass",
      label: "Anime2Sketch Line Art",
      readout: "<strong>Anime2Sketch Line Art (MIT)</strong> &mdash; Crisp anime hair, collar, and fold ink strokes isolated cleanly from cel shading."
    }
  };

  var MODE_DATA = {
    anime: {
      title: "Anime / 2D Profile \u2014 Built for Rotoscoped Characters",
      desc: "Extracts shadow-lifted shading from AI appearance estimation while keeping your character's original Lab chroma, dark paint, and ink strokes intact.",
      bullets: [
        "Anime2Sketch ink detection merged with classic edge pass",
        "2s & 3s held-frame motion stabilization + fast-pan cut protection",
        "MoGe-2 / Lotus-D normals without blocky lattice artifacts"
      ]
    },
    real: {
      title: "Real Footage Profile \u2014 Calibrated for Camera Plates",
      desc: "Uses 80% AI-guided delighting, true HDR lightmap Shading (photo / albedo), and camera-FOV metric World Position so walls and floors stay flat.",
      bullets: [
        "Real-highlight Specular without broad bounce contamination",
        "Silhouette-clean AO and Edge Matte locked to foreground objects",
        "High-refinement RAFT optical flow motion vectors"
      ]
    }
  };

  var INLINE_EULA_FALLBACK = [
    "VOLMEAN STUDIO (COMMERCIAL EDITION) - END-USER LICENSE AGREEMENT (EULA)",
    "Version 1.0 - Seller: Volmean Studio | Contact: volmean@gmail.com | Republic of Turkey",
    "",
    "1. GRANT OF LICENSE: Install and run on up to two (2) compatible Windows PCs owned or controlled by you (non-concurrent use).",
    "2. ACTIVATION & OFFLINE GRACE: Periodic online check every 7 days; up to 14 days offline grace.",
    "3. AI MODELS & OPENRAIL++-M: AI model weights are not sold and download from official public repositories under THIRD_PARTY_NOTICES.md. Marigold weights carry CreativeML OpenRAIL++-M use restrictions.",
    "4. FFMPEG NOTICE: FFmpeg runs as a separate GPLv3 executable (source available at https://ffmpeg.org or on request via volmean@gmail.com).",
    "5. OUTPUTS: Passes, 3D meshes, and relit renders you create belong to you.",
    "",
    "Open EULA.txt alongside this page on HTTP/HTTPS to view the complete verbatim agreement."
  ].join("\n");

  function byId(id) {
    return document.getElementById(id);
  }

  function formatVer(ver) {
    var s = String(ver || "3.10.24").trim();
    return s.charAt(0).toLowerCase() === "v" ? s : "v" + s;
  }

  function hydrateConfig() {
    var verTag = formatVer(cfg.version || "3.10.24");
    var supportEmail = links.supportEmail || "volmean@gmail.com";

    var verTargets = ["headerVerBadge", "heroVersionTag", "installerVersion", "footerVersion"];
    verTargets.forEach(function (id) {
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
    if (byId("installerSha") && installer.sha256) {
      byId("installerSha").textContent = installer.sha256;
    }

    var priceRow = byId("priceRow");
    var heroBuyBtn = byId("heroBuyBtn");
    if (pricing.showPrice === false) {
      if (priceRow) priceRow.style.display = "none";
      if (heroBuyBtn) heroBuyBtn.textContent = "Buy Commercial License";
    } else {
      if (byId("priceAmount") && pricing.amount) byId("priceAmount").textContent = pricing.amount;
      if (byId("heroPriceSpan") && pricing.amount) byId("heroPriceSpan").textContent = pricing.amount;
      if (byId("priceCurrency") && pricing.currency) byId("priceCurrency").textContent = pricing.currency;
    }

    if (byId("priceLabel") && pricing.label) {
      byId("priceLabel").textContent = pricing.label + " — no monthly subscription.";
    }
    if (byId("licenseSeats") && pricing.seats) byId("licenseSeats").textContent = pricing.seats;
    if (byId("licenseGrace") && pricing.offlineGrace) byId("licenseGrace").textContent = pricing.offlineGrace;
    if (byId("licenseUpdates") && pricing.updates) byId("licenseUpdates").textContent = pricing.updates;

    ["footerSupportLink", "noticeSupportLink"].forEach(function (id) {
      var el = byId(id);
      if (el) {
        el.textContent = supportEmail;
        el.href = "mailto:" + supportEmail;
      }
    });

    bindActionUrls();
  }

  function openLinkNotice(kind) {
    var modal = byId("linkNoticeModal");
    var title = byId("noticeTitle");
    var body = byId("noticeBody");
    if (!modal || !title || !body) return;

    if (kind === "buy") {
      title.textContent = "Checkout Link Pending";
      body.innerHTML = "The commercial purchase checkout URL is not configured yet in <code>site-config.js</code> (<code>links.buyUrl</code>). Once Gumroad or Polar checkout is linked, this button opens checkout directly.";
    } else {
      title.textContent = "Installer Link Pending";
      body.innerHTML = "The Windows <code>Setup.exe</code> download URL is not configured yet in <code>site-config.js</code> (<code>links.downloadInstallerUrl</code>). Add your release URL or enable <code>links.manifestUrl</code> to point directly to your latest build.";
    }
    modal.hidden = false;
    var closeBtn = byId("closeNoticeBtn");
    if (closeBtn) closeBtn.focus();
  }

  function bindActionUrls() {
    var buyUrl = (links.buyUrl || "").trim();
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

    var dlButtons = ["heroDownloadBtn", "downloadInstallerBtn"];
    dlButtons.forEach(function (id) {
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

  function initWipeInspector() {
    var range = byId("wipeRange");
    var passImg = byId("wipePassImg");
    var handle = byId("wipeHandle");
    var pct = byId("wipePercent");
    var rightLabel = byId("wipeRightLabel");
    var readout = byId("inspectorReadout");
    var tabs = document.querySelectorAll(".pass-tab");
    if (!range || !passImg || !handle) return;

    function setPosition(val) {
      var clamped = Math.max(5, Math.min(95, Number(val) || 54));
      passImg.style.clipPath = "inset(0 0 0 " + clamped + "%)";
      handle.style.left = clamped + "%";
      if (pct) pct.textContent = clamped + "% / " + (100 - clamped) + "%";
    }

    range.addEventListener("input", function () {
      setPosition(range.value);
    });

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var key = tab.getAttribute("data-pass");
        var spec = PASS_DATA[key];
        if (!spec) return;
        tabs.forEach(function (t) {
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
        });
        passImg.src = spec.img;
        passImg.alt = spec.alt;
        if (rightLabel) rightLabel.textContent = spec.label;
        if (readout) readout.innerHTML = spec.readout;
      });
    });

    setPosition(range.value);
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

  function initCopySha() {
    var btn = byId("copyShaBtn");
    var shaEl = byId("installerSha");
    if (!btn || !shaEl) return;
    function showCopied() {
      btn.textContent = "Copied";
      setTimeout(function () { btn.textContent = "Copy"; }, 1600);
    }
    btn.addEventListener("click", function () {
      var val = (shaEl.textContent || "").trim();
      if (!val) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(showCopied).catch(function () {
          fallbackCopy(val);
        });
      } else {
        fallbackCopy(val);
      }
    });
    function fallbackCopy(text) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showCopied();
      } catch (err) {
        btn.textContent = "Copy";
      }
    }
  }

  function initModals() {
    var eulaModal = byId("eulaModal");
    var eulaBody = byId("eulaBody");
    var noticeModal = byId("linkNoticeModal");
    var eulaLoaded = false;

    function openEula() {
      if (!eulaModal) return;
      eulaModal.hidden = false;
      var closeBtn = byId("closeEulaBtn");
      if (closeBtn) closeBtn.focus();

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

    function closeAllModals() {
      if (eulaModal) eulaModal.hidden = true;
      if (noticeModal) noticeModal.hidden = true;
    }

    ["openEulaBtn", "footerEulaBtn"].forEach(function (id) {
      var btn = byId(id);
      if (btn) btn.addEventListener("click", openEula);
    });
    ["closeEulaBtn", "closeNoticeBtn"].forEach(function (id) {
      var btn = byId(id);
      if (btn) btn.addEventListener("click", closeAllModals);
    });
    [eulaModal, noticeModal].forEach(function (backdrop) {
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
    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    hydrateConfig();
    trySyncManifest();
    initWipeInspector();
    initModeSwitcher();
    initCopySha();
    initModals();
    initMobileNav();
  });
})();
