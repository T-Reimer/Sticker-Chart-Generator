import {
  BACKGROUND_IMAGES,
  EXPORT_PIXEL_RATIO,
  clamp,
  createDefaultState,
} from "./config.js";
import { buildPaginatedLayout } from "./layout.js";
import { renderKonvaPage } from "./renderer.js";

// Track active Konva stages so we cleanly destroy them before re-rendering
let activeStages = [];

let state = createDefaultState();
const backgroundImages = new Map();

// DOM element cache
const dom = {
  appShell: document.getElementById("app-shell"),
  loadingScreen: document.getElementById("loading-screen"),
  konvaErrorBanner: document.getElementById("konva-error-banner"),
  btnToggleSidebar: document.getElementById("btn-toggle-sidebar"),
  controlsBody: document.getElementById("controls-body"),
  controlsFooter: document.getElementById("controls-footer"),
  btnReset: document.getElementById("btn-reset"),
  btnOrientLandscape: document.getElementById("btn-orient-landscape"),
  btnOrientPortrait: document.getElementById("btn-orient-portrait"),
  inputTitle: document.getElementById("input-title"),
  inputName: document.getElementById("input-name"),
  selectBackgroundImage: document.getElementById("select-background-image"),
  backgroundImageError: document.getElementById("background-image-error"),
  checkShowName: document.getElementById("check-show-name"),
  badgeGridFit: document.getElementById("badge-grid-fit"),
  rangeDiameter: document.getElementById("range-diameter"),
  numDiameter: document.getElementById("num-diameter"),
  checkAutoSpacing: document.getElementById("check-auto-spacing"),
  rangeSpacing: document.getElementById("range-spacing"),
  numSpacing: document.getElementById("num-spacing"),
  btnAddStage: document.getElementById("btn-add-stage"),
  btnCountRow: document.getElementById("btn-count-row"),
  btnCountContinuous: document.getElementById("btn-count-continuous"),
  inputRewardLabel: document.getElementById("input-reward-label"),
  checkStepNumbers: document.getElementById("check-step-numbers"),
  stagesList: document.getElementById("stages-list"),
  btnPrint: document.getElementById("btn-print"),
  btnDownload: document.getElementById("btn-download"),
  btnDownloadText: document.getElementById("btn-download-text"),
  statusPaper: document.getElementById("status-paper"),
  statusPages: document.getElementById("status-pages"),
  statusTotals: document.getElementById("status-totals"),
  previewViewport: document.getElementById("preview-viewport"),
  printContainer: document.getElementById("print-container"),
  dynamicPageRule: document.getElementById("dynamic-page-rule"),
};

function populateBackgroundOptions() {
  const noneOption = document.createElement("option");
  noneOption.value = "none";
  noneOption.textContent = "None";
  dom.selectBackgroundImage.replaceChildren(noneOption);

  BACKGROUND_IMAGES.forEach(({ id, label }) => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = label;
    dom.selectBackgroundImage.appendChild(option);
  });
}

async function preloadBackgroundImages() {
  const failedImages = [];

  await Promise.all(
    BACKGROUND_IMAGES.map(
      (background) =>
        new Promise((resolve) => {
          const image = new Image();
          image.onload = () => {
            backgroundImages.set(background.id, image);
            resolve();
          };
          image.onerror = () => {
            failedImages.push(background);
            resolve();
          };
          image.src = background.src;
        }),
    ),
  );

  failedImages.forEach(({ id }) => {
    const option = Array.from(dom.selectBackgroundImage.options).find(
      (candidate) => candidate.value === id,
    );
    if (option) option.disabled = true;
  });

  if (failedImages.length) {
    dom.backgroundImageError.textContent = `Unable to load ${failedImages
      .map(({ label }) => label)
      .join(", ")} background image${failedImages.length === 1 ? "" : "s"}.`;
    dom.backgroundImageError.classList.remove("hidden");
  }
}

// Synchronize spacing when Auto (1/2 circle) is active
function syncSpacingWithDiameter() {
  if (state.autoSpacing) {
    state.spacingIn = Number((state.diameterIn * 0.5).toFixed(2));
  }
  dom.numSpacing.value = state.spacingIn.toFixed(2);
  dom.rangeSpacing.value = clamp(state.spacingIn, 0.05, 1.5, 0.63);
  dom.checkAutoSpacing.checked = state.autoSpacing;
}

function syncControlsFromState() {
  dom.inputTitle.value = state.title;
  dom.inputName.value = state.name;
  dom.selectBackgroundImage.value = state.backgroundImage;
  dom.checkShowName.checked = state.showName;
  dom.inputName.disabled = !state.showName;
  dom.inputName.classList.toggle("opacity-50", !state.showName);
  dom.rangeDiameter.value = clamp(state.diameterIn, 0.75, 2.5, 1.25);
  dom.numDiameter.value = state.diameterIn.toFixed(2);
  syncSpacingWithDiameter();
  dom.inputRewardLabel.value = state.rewardLabel;
  dom.checkStepNumbers.checked = state.showStepNumbers;
  syncToggleButtons();
}

// Compute responsive CSS pixel scale so the ENTIRE US Letter page fits inside the viewport
function computeViewportScale(pageW, pageH) {
  const rect = dom.previewViewport.getBoundingClientRect();
  const isMobile = window.innerWidth < 640;
  const padX = isMobile ? 32 : 48;
  const padY = isMobile ? 32 : 48;

  const availW = Math.max(240, rect.width - padX);
  // Ensure the entire page height fits cleanly inside the visible viewport height too
  const availH = Math.max(
    240,
    window.innerHeight - (isMobile ? 160 : 110) - padY,
  );

  return Math.min(availW / pageW, availH / pageH, 1);
}

// Destroy existing Konva stages and render all paginated pages
function renderAllPages() {
  if (!globalThis.Konva) {
    dom.konvaErrorBanner.classList.remove("hidden");
    return;
  }

  activeStages.forEach((s) => {
    try {
      s.destroy();
    } catch (e) {
      // Ignore cleanup errors
    }
  });
  activeStages = [];
  dom.previewViewport.innerHTML = "";

  const layout = buildPaginatedLayout(state);
  const totalPages = layout.pages.length;
  const scale = computeViewportScale(layout.pageW, layout.pageH);
  const backgroundImage =
    state.backgroundImage === "none"
      ? null
      : backgroundImages.get(state.backgroundImage);

  layout.pages.forEach((pageData) => {
    const wrapper = document.createElement("div");
    wrapper.className = "flex flex-col items-center gap-1.5 shrink-0";

    if (totalPages > 1) {
      const pageLabel = document.createElement("div");
      pageLabel.className =
        "text-[11px] font-semibold text-slate-500 uppercase tracking-wider";
      pageLabel.textContent = `Page ${pageData.pageNumber} of ${totalPages}`;
      wrapper.appendChild(pageLabel);
    }

    const card = document.createElement("div");
    card.className =
      "page-card bg-white shadow-xl ring-1 ring-slate-900/10 rounded-xs overflow-hidden";
    card.style.width = `${Math.round(layout.pageW * scale)}px`;
    card.style.height = `${Math.round(layout.pageH * scale)}px`;

    const stageHost = document.createElement("div");
    card.appendChild(stageHost);
    wrapper.appendChild(card);
    dom.previewViewport.appendChild(wrapper);

    const stage = renderKonvaPage(
      stageHost,
      layout,
      pageData,
      totalPages,
      scale,
      state,
      backgroundImage,
    );
    activeStages.push(stage);
  });

  // Update top status indicators
  dom.badgeGridFit.textContent = `${layout.cols} col${layout.cols === 1 ? "" : "s"} / row`;
  dom.statusPaper.textContent = layout.isLandscape
    ? 'US Letter Landscape (11" x 8.5")'
    : 'US Letter Portrait (8.5" x 11")';
  dom.statusPages.textContent = `${totalPages} Page${totalPages === 1 ? "" : "s"}`;
  dom.statusTotals.textContent = `${layout.totalRewards} reward${layout.totalRewards === 1 ? "" : "s"} total`;
  dom.btnDownloadText.textContent =
    totalPages > 1 ? `Download ${totalPages} PNGs` : "Download PNG";
}

// Rescale existing stages smoothly on window resize without rebuilding DOM
function rescaleActiveStages() {
  if (!activeStages.length) return;
  const isLandscape = state.orientation === "landscape";
  const pageW = isLandscape ? 1056 : 816;
  const pageH = isLandscape ? 816 : 1056;
  const scale = computeViewportScale(pageW, pageH);

  const cards = dom.previewViewport.querySelectorAll(".page-card");
  activeStages.forEach((stage, idx) => {
    stage.width(Math.round(pageW * scale));
    stage.height(Math.round(pageH * scale));
    stage.scale({ x: scale, y: scale });
    stage.batchDraw();

    if (cards[idx]) {
      cards[idx].style.width = `${Math.round(pageW * scale)}px`;
      cards[idx].style.height = `${Math.round(pageH * scale)}px`;
    }
  });
}

// Render dynamic stage controls in the sidebar
function renderStagesList() {
  dom.stagesList.innerHTML = "";

  state.stages.forEach((st, idx) => {
    const card = document.createElement("div");
    card.className =
      "p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2";
    card.innerHTML = `
    <div class="flex items-center justify-between">
      <span class="text-xs font-bold text-slate-700 flex items-center gap-1.5">
        <span class="w-5 h-5 rounded-full bg-amber-100 text-amber-900 inline-flex items-center justify-center text-[11px] font-extrabold">${idx + 1}</span>
        Stage ${idx + 1}
      </span>
      <div class="flex items-center gap-1">
        <button type="button" data-action="up" data-idx="${idx}" ${idx === 0 ? "disabled" : ""} title="Move up" class="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 disabled:pointer-events-none">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"/></svg>
        </button>
        <button type="button" data-action="down" data-idx="${idx}" ${idx === state.stages.length - 1 ? "disabled" : ""} title="Move down" class="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 disabled:pointer-events-none">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
        </button>
        <button type="button" data-action="delete" data-idx="${idx}" ${state.stages.length <= 1 ? "disabled" : ""} title="Remove stage" class="p-1 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 disabled:opacity-30 disabled:pointer-events-none ml-0.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="block text-[11px] font-medium text-slate-500 mb-1">Stickers per Reward</label>
        <input type="number" data-field="count" data-idx="${idx}" min="1" max="25" value="${st.count}" class="stage-num-input w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400" />
      </div>
      <div>
        <label class="block text-[11px] font-medium text-slate-500 mb-1">Rewards in Section</label>
        <input type="number" data-field="rewards" data-idx="${idx}" min="1" max="30" value="${st.rewards}" class="stage-num-input w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400" />
      </div>
    </div>
  `;
    dom.stagesList.appendChild(card);
  });
}

// Sync toggle button visual states
function syncToggleButtons() {
  const isLandscape = state.orientation === "landscape";
  dom.btnOrientLandscape.className = isLandscape
    ? "py-2 px-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 bg-white text-slate-900 shadow-xs"
    : "py-2 px-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900";
  dom.btnOrientPortrait.className = !isLandscape
    ? "py-2 px-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 bg-white text-slate-900 shadow-xs"
    : "py-2 px-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900";

  dom.dynamicPageRule.textContent = `@page { size: letter ${state.orientation}; margin: 0; }`;

  const isRowMode = state.countingMode === "row";
  dom.btnCountRow.className = isRowMode
    ? "py-1.5 px-2 rounded-lg text-xs font-semibold transition bg-white text-slate-900 shadow-xs"
    : "py-1.5 px-2 rounded-lg text-xs font-semibold transition text-slate-600 hover:text-slate-900";
  dom.btnCountContinuous.className = !isRowMode
    ? "py-1.5 px-2 rounded-lg text-xs font-semibold transition bg-white text-slate-900 shadow-xs"
    : "py-1.5 px-2 rounded-lg text-xs font-semibold transition text-slate-600 hover:text-slate-900";
}

// Export all pages as 300 DPI PNG files
function exportPNGs() {
  if (!activeStages.length) return;
  const baseName =
    (state.title || "sticker-chart")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "sticker-chart";

  activeStages.forEach((stage, idx) => {
    const currentScale = stage.scaleX() || 1;
    const dataUrl = stage.toDataURL({
      pixelRatio: EXPORT_PIXEL_RATIO / currentScale,
      mimeType: "image/png",
    });

    const suffix = activeStages.length > 1 ? `-page-${idx + 1}` : "";
    const link = document.createElement("a");
    link.download = `${baseName}-${state.orientation}${suffix}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
}

// Render 300 DPI images for all pages into #print-container and launch print dialog
function printAllPages() {
  if (!activeStages.length) return;
  dom.printContainer.innerHTML = "";

  const imagePromises = activeStages.map((stage) => {
    const currentScale = stage.scaleX() || 1;
    const dataUrl = stage.toDataURL({
      pixelRatio: EXPORT_PIXEL_RATIO / currentScale,
      mimeType: "image/png",
    });

    return new Promise((resolve) => {
      const pageDiv = document.createElement("div");
      pageDiv.className = "print-page";
      const img = document.createElement("img");
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = dataUrl;
      pageDiv.appendChild(img);
      dom.printContainer.appendChild(pageDiv);
    });
  });

  Promise.all(imagePromises).then(() => {
    window.print();
  });
}

// Attach UI event listeners
function bindEvents() {
  // Mobile sidebar collapse toggle
  let sidebarCollapsed = false;
  dom.btnToggleSidebar.addEventListener("click", () => {
    sidebarCollapsed = !sidebarCollapsed;
    dom.controlsBody.classList.toggle("hidden", sidebarCollapsed);
    dom.controlsFooter.classList.toggle("hidden", sidebarCollapsed);
    dom.btnToggleSidebar.textContent = sidebarCollapsed
      ? "Show Controls"
      : "Hide Controls";
    rescaleActiveStages();
  });

  dom.btnOrientLandscape.addEventListener("click", () => {
    state.orientation = "landscape";
    syncToggleButtons();
    renderAllPages();
  });

  dom.btnOrientPortrait.addEventListener("click", () => {
    state.orientation = "portrait";
    syncToggleButtons();
    renderAllPages();
  });

  dom.inputTitle.addEventListener("input", (e) => {
    state.title = e.target.value;
    renderAllPages();
  });

  dom.inputName.addEventListener("input", (e) => {
    state.name = e.target.value;
    renderAllPages();
  });

  dom.selectBackgroundImage.addEventListener("change", (e) => {
    state.backgroundImage = e.target.value;
    renderAllPages();
  });

  dom.checkShowName.addEventListener("change", (e) => {
    state.showName = e.target.checked;
    dom.inputName.disabled = !state.showName;
    dom.inputName.classList.toggle("opacity-50", !state.showName);
    renderAllPages();
  });

  // Circle diameter slider and numeric input
  dom.rangeDiameter.addEventListener("input", (e) => {
    state.diameterIn = clamp(e.target.value, 0.75, 2.5, 1.25);
    dom.numDiameter.value = state.diameterIn.toFixed(2);
    syncSpacingWithDiameter();
    renderAllPages();
  });

  dom.numDiameter.addEventListener("input", (e) => {
    const parsed = parseFloat(e.target.value);
    if (!Number.isFinite(parsed) || parsed < 0.5 || parsed > 3.0)
      return;
    state.diameterIn = parsed;
    dom.rangeDiameter.value = clamp(parsed, 0.75, 2.5, 1.25);
    syncSpacingWithDiameter();
    renderAllPages();
  });

  // Auto spacing toggle
  dom.checkAutoSpacing.addEventListener("change", (e) => {
    state.autoSpacing = e.target.checked;
    if (state.autoSpacing) {
      syncSpacingWithDiameter();
    }
    renderAllPages();
  });

  // Manual spacing slider and numeric input (automatically disables Auto toggle)
  dom.rangeSpacing.addEventListener("input", (e) => {
    state.autoSpacing = false;
    dom.checkAutoSpacing.checked = false;
    state.spacingIn = clamp(e.target.value, 0.05, 1.5, 0.63);
    dom.numSpacing.value = state.spacingIn.toFixed(2);
    renderAllPages();
  });

  dom.numSpacing.addEventListener("input", (e) => {
    const parsed = parseFloat(e.target.value);
    if (!Number.isFinite(parsed) || parsed < 0.05 || parsed > 2.0)
      return;
    state.autoSpacing = false;
    dom.checkAutoSpacing.checked = false;
    state.spacingIn = parsed;
    dom.rangeSpacing.value = clamp(parsed, 0.05, 1.5, 0.63);
    renderAllPages();
  });

  // Counting mode toggles
  dom.btnCountRow.addEventListener("click", () => {
    state.countingMode = "row";
    syncToggleButtons();
    renderAllPages();
  });

  dom.btnCountContinuous.addEventListener("click", () => {
    state.countingMode = "continuous";
    syncToggleButtons();
    renderAllPages();
  });

  dom.inputRewardLabel.addEventListener("input", (e) => {
    state.rewardLabel = e.target.value;
    renderAllPages();
  });

  dom.checkStepNumbers.addEventListener("change", (e) => {
    state.showStepNumbers = e.target.checked;
    renderAllPages();
  });

  // Add Stage
  dom.btnAddStage.addEventListener("click", () => {
    const last = state.stages[state.stages.length - 1];
    const nextCount = last ? Math.min(25, last.count + 2) : 2;
    state.stages.push({
      id: "st-" + Date.now(),
      count: nextCount,
      rewards: 3,
    });
    renderStagesList();
    renderAllPages();
  });

  // Stage numeric inputs
  dom.stagesList.addEventListener("input", (e) => {
    const input = e.target;
    if (!input.classList.contains("stage-num-input")) return;
    const idx = parseInt(input.dataset.idx, 10);
    const field = input.dataset.field;
    const val = parseInt(input.value, 10);
    if (!Number.isFinite(val) || val < 1 || !state.stages[idx]) return;
    state.stages[idx][field] = Math.min(
      field === "count" ? 25 : 30,
      val,
    );
    renderAllPages();
  });

  // Stage reorder and delete buttons
  dom.stagesList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const idx = parseInt(btn.dataset.idx, 10);

    if (action === "delete" && state.stages.length > 1) {
      state.stages.splice(idx, 1);
    } else if (action === "up" && idx > 0) {
      const tmp = state.stages[idx - 1];
      state.stages[idx - 1] = state.stages[idx];
      state.stages[idx] = tmp;
    } else if (action === "down" && idx < state.stages.length - 1) {
      const tmp = state.stages[idx + 1];
      state.stages[idx + 1] = state.stages[idx];
      state.stages[idx] = tmp;
    }
    renderStagesList();
    renderAllPages();
  });

  // Reset button
  dom.btnReset.addEventListener("click", () => {
    state = createDefaultState();
    syncControlsFromState();
    renderStagesList();
    renderAllPages();
  });

  dom.btnDownload.addEventListener("click", exportPNGs);
  dom.btnPrint.addEventListener("click", printAllPages);

  // Resize observer & window resize listener for smooth scaling
  window.addEventListener("resize", rescaleActiveStages);
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => {
      rescaleActiveStages();
    });
    ro.observe(dom.previewViewport);
  }
}

function waitForPageResources() {
  const pageLoad =
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((resolve) => {
          window.addEventListener("load", resolve, { once: true });
        });

  return Promise.all([pageLoad, document.fonts?.ready ?? Promise.resolve()]);
}

// Initialize app
async function init() {
  populateBackgroundOptions();
  await preloadBackgroundImages();
  syncControlsFromState();
  renderStagesList();
  bindEvents();
  renderAllPages();

  await waitForPageResources();
  requestAnimationFrame(() => {
    dom.appShell.classList.add("is-ready");
    dom.appShell.removeAttribute("aria-busy");
    dom.appShell.removeAttribute("aria-hidden");
    dom.loadingScreen.classList.add("is-hidden");
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
