import { LOGICAL_DPI, MARGIN_PX, clamp } from "./config.js";

// Compute page dimensions and pagination layout
export function buildPaginatedLayout(state) {
  const isLandscape = state.orientation === "landscape";
  const pageW = isLandscape ? 1056 : 816; // 11" or 8.5" at 96 DPI
  const pageH = isLandscape ? 816 : 1056; // 8.5" or 11" at 96 DPI

  const printableWidth = pageW - MARGIN_PX * 2;
  const diameterIn = clamp(state.diameterIn, 0.5, 3.0, 1.25);
  const spacingIn = clamp(state.spacingIn, 0.05, 2.0, diameterIn * 0.5);

  const diameterPx = diameterIn * LOGICAL_DPI;
  const radiusPx = diameterPx / 2;
  const spacingPx = spacingIn * LOGICAL_DPI;

  // Number of sticker spots that fit horizontally in each row
  const cols = Math.max(
    1,
    Math.floor((printableWidth + spacingPx) / (diameterPx + spacingPx)),
  );
  const totalGridW = cols * diameterPx + (cols - 1) * spacingPx;
  const startX =
    MARGIN_PX + (printableWidth - totalGridW) / 2 + radiusPx;

  // Extra vertical gap and divider line between consecutive stages
  const sepGap = Math.max(18, spacingPx * 0.6);

  // Build flat list of row descriptors across all stages
  const allRows = [];
  let totalRewards = 0;
  state.stages.forEach((stageObj, stageIdx) => {
    const count = Math.max(
      1,
      Math.min(25, Math.floor(Number(stageObj.count) || 2)),
    );
    const rewardCount = Math.max(
      1,
      Math.min(30, Math.floor(Number(stageObj.rewards) || 1)),
    );
    totalRewards += rewardCount;
    const isLastStage = stageIdx === state.stages.length - 1;
    const totalSpots = count * rewardCount;
    let placedSpots = 0;
    let rowInStage = 0;
    let runningCounter = 0;

    while (placedSpots < totalSpots) {
      if (state.countingMode === "row" && runningCounter % count === 0) {
        runningCounter = 0;
      }

      const rowCapacity =
        state.countingMode === "row" && count <= cols
          ? Math.floor(cols / count) * count
          : cols;
      const spotsInRow = Math.min(totalSpots - placedSpots, rowCapacity);
      const spots = [];

      for (let c = 0; c < spotsInRow; c++) {
        runningCounter += 1;
        const stepNum = ((runningCounter - 1) % count) + 1;
        const isReward = stepNum === count;
        spots.push({
          colIndex: c,
          stepNum,
          isReward,
        });
      }

      placedSpots += spotsInRow;
      const isLastRowOfStage = placedSpots === totalSpots;
      allRows.push({
        stageIndex: stageIdx,
        rowInStage,
        spots,
        separatorAfter: isLastRowOfStage && !isLastStage,
      });
      rowInStage += 1;
    }
  });

  // Paginate rows across US Letter pages
  const pages = [];
  const maxY = pageH - MARGIN_PX;

  let currentPageRows = [];
  let pageIndex = 0;
  let curY = state.showName ? 175 : 131;

  allRows.forEach((rowDesc) => {
    // Check if current row fits on this page
    if (curY + diameterPx > maxY && currentPageRows.length > 0) {
      // Do not draw an orphan separator below the final row on a page
      const lastPlaced = currentPageRows[currentPageRows.length - 1];
      const startsNewStageOnNextPage = lastPlaced.separatorAfter;
      lastPlaced.drawSeparatorBelow = false;

      pages.push({
        pageNumber: pageIndex + 1,
        rows: currentPageRows,
        topStageDivider: false,
      });

      pageIndex += 1;
      currentPageRows = [];
      // Every page uses the full header, so keep the grid aligned across pages.
      curY = state.showName ? 175 : 131;

      if (startsNewStageOnNextPage) {
        rowDesc.topStageDivider = true;
      }
    }

    const placedRow = {
      ...rowDesc,
      centerY: curY + radiusPx,
      drawSeparatorBelow: false,
      separatorLineY: 0,
    };

    curY += diameterPx;

    if (rowDesc.separatorAfter) {
      // Tentatively mark separator; will be cleared if this turns out to be the last row on the page
      placedRow.drawSeparatorBelow = true;
      placedRow.separatorLineY = curY + (spacingPx + sepGap) / 2;
      curY += spacingPx + sepGap;
    } else {
      curY += spacingPx;
    }

    currentPageRows.push(placedRow);
  });

  // Finalize last page
  if (currentPageRows.length > 0) {
    const lastPlaced = currentPageRows[currentPageRows.length - 1];
    lastPlaced.drawSeparatorBelow = false;
    pages.push({
      pageNumber: pageIndex + 1,
      rows: currentPageRows,
    });
  }

  // Ensure at least 1 empty page if no rows exist
  if (pages.length === 0) {
    pages.push({ pageNumber: 1, rows: [] });
  }

  return {
    isLandscape,
    pageW,
    pageH,
    printableWidth,
    diameterPx,
    radiusPx,
    spacingPx,
    cols,
    startX,
    totalRows: allRows.length,
    totalRewards,
    pages,
  };
}
