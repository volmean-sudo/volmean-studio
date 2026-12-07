/**
 * Volmean Studio Website Logic (Pure Vanilla JS)
 */
(function () {
  "use strict";

  var cfg = window.VOLMEAN_SITE_CONFIG || {};
  var links = cfg.links || {};
  var pricing = cfg.pricing || {};
  var installer = cfg.installer || {};
  var showcase = cfg.showcase || {};

  var DEFAULT_PASS_DATA = {
    normal: {
      img: "./assets/pass-normal.jpg",
      alt: "Illustrative OpenGL tangent-space surface normal pass preview",
      label: "OpenGL Normal",
      readout: "<strong>OpenGL Normal (+Y up)</strong> &mdash; AI-estimated surface normals for 3D relighting; fine folds and complex hair may still need comp cleanup."
    },
    depth: {
      img: "./assets/pass-depth.jpg",
      alt: "Illustrative linear Z-Depth pass preview",
      label: "Linear Z-Depth",
      readout: "<strong>Linear Z-Depth (16-bit / EXR)</strong> &mdash; Monocular AI depth map with edge refinement and temporal lock; thin overlapping strands can exhibit softness."
    },
    lineart: {
      img: "./assets/pass-lineart.jpg",
      alt: "Illustrative ink line art pass preview",
      label: "Ink Line Art",
      readout: "<strong>Ink Line Art</strong> &mdash; Hybrid AI and classic edge ink extraction; fine textures or screen tones may require sensitivity tuning."
    }
  };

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

  function byId(id) {
    return document.getElementById(id);
  }

  function formatVer(ver) {
    var s = String(ver || "3.10.26").trim();
    return s.charAt(0).toLowerCase() === "v" ? s : "v" + s;
  }

  function getPassSpecs() {
    var src = (showcase && showcase.passes) ? showcase.passes : {};
    return {
      normal: src.normal || DEFAULT_PASS_DATA.normal,
      depth: src.depth || DEFAULT_PASS_DATA.depth,
      lineart: src.lineart || DEFAULT_PASS_DATA.lineart
    };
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

    // Showcase capture status & paths
    var noticeBar = byId("previewNoticeBar");
    if (noticeBar) {
      if (showcase.isRealCapture === true) {
        noticeBar.hidden = true;
      } else {
        noticeBar.hidden = false;
        if (byId("previewBadgeTag") && showcase.badge) {
          byId("previewBadgeTag").textContent = showcase.badge;
        }
        if (byId("previewDisclaimerText") && showcase.disclaimer) {
          byId("previewDisclaimerText").textContent = showcase.disclaimer;
        }
      }
    }

    var baseImgEl = byId("wipeBaseImg");
    if (baseImgEl && showcase.baseImg) {
      baseImgEl.src = showcase.baseImg;
      if (showcase.baseAlt) baseImgEl.alt = showcase.baseAlt;
    }
    if (byId("wipeLeftLabel") && showcase.leftLabel) {
      byId("wipeLeftLabel").textContent = showcase.leftLabel;
    }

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

    applyBillingUI();
  }

  function openLinkNotice(kind) {
    var modal = byId("linkNoticeModal");
    var title = byId("noticeTitle");
    var body = byId("noticeBody");
    if (!modal || !title || !body) return;

    if (kind === "buy") {
      title.textContent = "Checkout Link Pending";
      body.innerHTML = "The subscription checkout URL for this plan is not configured yet in <code>site-config.js</code> (<code>pricing." + activeBilling + ".buyUrl</code>). Once Gumroad or Polar checkout is linked, this button opens checkout directly.";
    } else {
      title.textContent = "Installer Link Pending";
      body.innerHTML = "The Windows <code>Setup.exe</code> download URL is not configured yet in <code>site-config.js</code> (<code>links.downloadInstallerUrl</code>). Add your Cloudflare R2 release URL or enable <code>links.manifestUrl</code> to point directly to your latest build.";
    }
    modal.hidden = false;
    var closeBtn = byId("closeNoticeBtn");
    if (closeBtn) closeBtn.focus();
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

  function initWipeInspector() {
    var range = byId("wipeRange");
    var passImg = byId("wipePassImg");
    var handle = byId("wipeHandle");
    var pct = byId("wipePercent");
    var rightLabel = byId("wipeRightLabel");
    var readout = byId("inspectorReadout");
    var tabs = document.querySelectorAll(".pass-tab");
    if (!range || !passImg || !handle) return;

    function applyPass(key, activeTab) {
      var specs = getPassSpecs();
      var spec = specs[key] || DEFAULT_PASS_DATA[key];
      if (!spec) return;
      tabs.forEach(function (t) {
        t.setAttribute("aria-selected", t === activeTab ? "true" : "false");
      });
      passImg.src = spec.img;
      passImg.alt = spec.alt;
      if (rightLabel) rightLabel.textContent = spec.label;
      if (readout) readout.innerHTML = spec.readout;
    }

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
        applyPass(tab.getAttribute("data-pass"), tab);
      });
    });

    if (tabs.length) {
      applyPass(tabs[0].getAttribute("data-pass") || "normal", tabs[0]);
    }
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
    initWipeInspector();
    initModeSwitcher();
    initAovFilter();
    initWorkflowTabs();
    initCopySha();
    initModals();
    initMobileNav();
  });
})();
