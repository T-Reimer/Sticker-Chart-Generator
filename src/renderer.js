import { MARGIN_PX } from "./config.js";

// Render a single page into a Konva.Stage at logical coordinates (pageW x pageH)
export function renderKonvaPage(
  containerEl,
  layout,
  pageData,
  totalPages,
  scale,
  state,
) {
  const Konva = globalThis.Konva;
  const { pageW, pageH, diameterPx, radiusPx, startX } = layout;
  const isFirstPage = pageData.pageNumber === 1;

  const stage = new Konva.Stage({
    container: containerEl,
    width: Math.round(pageW * scale),
    height: Math.round(pageH * scale),
  });
  stage.scale({ x: scale, y: scale });

  const layer = new Konva.Layer();
  stage.add(layer);

  // Crisp white paper background
  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: pageW,
      height: pageH,
      fill: "#ffffff",
    }),
  );

  // Subtle outer border frame inside margins
  layer.add(
    new Konva.Rect({
      x: MARGIN_PX - 12,
      y: MARGIN_PX - 12,
      width: pageW - (MARGIN_PX - 12) * 2,
      height: pageH - (MARGIN_PX - 12) * 2,
      stroke: "#e2e8f0",
      strokeWidth: 1.5,
      cornerRadius: 12,
    }),
  );

  const titleText = (state.title || "Sticker Reward Chart").trim();
  const rewardWord = (state.rewardLabel || "TREAT").trim().toUpperCase();

  if (isFirstPage) {
    // Page 1 Full Header (y = 48 to y = 163)
    const compactHeader = !state.showName;
    const titleNode = new Konva.Text({
      x: MARGIN_PX,
      y: MARGIN_PX + 4,
      ...(compactHeader
        ? { width: pageW - MARGIN_PX * 2 - 236, ellipsis: true, wrap: "none" }
        : {}),
      text: titleText,
      fontSize: layout.isLandscape ? 30 : 26,
      fontFamily: "Inter, sans-serif",
      fontStyle: "bold",
      fill: "#0f172a",
    });
    layer.add(titleNode);

    // Optional Child Name Line under the title on the left
    if (state.showName) {
      const nameVal = (state.name || "").trim();
      const lineWidth = layout.isLandscape ? 190 : 150;
      const labelWidth = 52;
      const blockX = MARGIN_PX;
      const baselineY = MARGIN_PX + 80;

      layer.add(
        new Konva.Text({
          x: blockX,
          y: baselineY - 15,
          text: "Name:",
          fontSize: 15,
          fontFamily: "Inter, sans-serif",
          fontStyle: "600",
          fill: "#475569",
        }),
      );

      layer.add(
        new Konva.Line({
          points: [
            blockX + labelWidth,
            baselineY + 2,
            blockX + labelWidth + lineWidth,
            baselineY + 2,
          ],
          stroke: "#64748b",
          strokeWidth: 2,
        }),
      );

      if (nameVal) {
        layer.add(
          new Konva.Text({
            x: blockX + labelWidth + 6,
            y: baselineY - 18,
            width: lineWidth - 10,
            text: nameVal,
            fontSize: 17,
            fontFamily: "Inter, sans-serif",
            fontStyle: "bold",
            fill: "#0f172a",
            ellipsis: true,
            wrap: "none",
          }),
        );
      }
    }

    // Legend aligned to the right of the name line
    const keyY = compactHeader ? MARGIN_PX + 4 : MARGIN_PX + 42;
    const keyX = pageW - MARGIN_PX - 220;
    layer.add(
      new Konva.Circle({
        x: keyX + 8,
        y: keyY + 10,
        radius: 8,
        fill: "#f8fafc",
        stroke: "#94a3b8",
        strokeWidth: 1.5,
        dash: [3, 2],
      }),
    );
    layer.add(
      new Konva.Text({
        x: keyX + 22,
        y: keyY + 3,
        text: "= 1 Sticker",
        fontSize: 12.5,
        fontFamily: "Inter, sans-serif",
        fontStyle: "500",
        fill: "#475569",
      }),
    );

    layer.add(
      new Konva.Circle({
        x: keyX + 110,
        y: keyY + 10,
        radius: 9,
        fill: "#fef3c7",
        stroke: "#f59e0b",
        strokeWidth: 2,
      }),
    );
    layer.add(
      new Konva.Star({
        x: keyX + 110,
        y: keyY + 10,
        numPoints: 5,
        innerRadius: 2.8,
        outerRadius: 6,
        fill: "#f59e0b",
      }),
    );
    layer.add(
      new Konva.Text({
        x: keyX + 125,
        y: keyY + 3,
        text: rewardWord ? `= ${rewardWord}` : "= Reward",
        fontSize: 12.5,
        fontFamily: "Inter, sans-serif",
        fontStyle: "700",
        fill: "#92400e",
      }),
    );

    if (totalPages > 1) {
      layer.add(
        new Konva.Text({
          x: pageW - MARGIN_PX - 110,
          y: compactHeader ? MARGIN_PX + 30 : MARGIN_PX + 81,
          width: 110,
          align: "right",
          text: `Page 1 of ${totalPages}`,
          fontSize: 12,
          fontFamily: "Inter, sans-serif",
          fontStyle: "600",
          fill: "#64748b",
        }),
      );
    }

    // Keep the first page compact when the name line is hidden.
    layer.add(
      new Konva.Line({
        points: [
          MARGIN_PX,
          compactHeader ? 108 : 152,
          pageW - MARGIN_PX,
          compactHeader ? 108 : 152,
        ],
        stroke: "#e2e8f0",
        strokeWidth: 2,
      }),
    );
  } else {
    // Continuation Page Compact Header (y = 48 to y = 92)
    layer.add(
      new Konva.Text({
        x: MARGIN_PX,
        y: MARGIN_PX + 4,
        width: pageW - MARGIN_PX * 2 - 120,
        text:
          state.name && state.showName
            ? `${titleText} (${state.name.trim()})`
            : titleText,
        fontSize: 16,
        fontFamily: "Inter, sans-serif",
        fontStyle: "bold",
        fill: "#334155",
        ellipsis: true,
        wrap: "none",
      }),
    );

    layer.add(
      new Konva.Text({
        x: pageW - MARGIN_PX - 115,
        y: MARGIN_PX + 6,
        width: 115,
        align: "right",
        text: `Page ${pageData.pageNumber} of ${totalPages}`,
        fontSize: 13,
        fontFamily: "Inter, sans-serif",
        fontStyle: "600",
        fill: "#64748b",
      }),
    );

    layer.add(
      new Konva.Line({
        points: [MARGIN_PX, 84, pageW - MARGIN_PX, 84],
        stroke: "#e2e8f0",
        strokeWidth: 1.5,
      }),
    );
  }

  // Render Sticker Rows & Stage Separators
  pageData.rows.forEach((row) => {
    const cy = row.centerY;

    // Optional top divider when a new stage begins right at the top of a continuation page
    if (row.topStageDivider) {
      layer.add(
        new Konva.Line({
          points: [
            MARGIN_PX,
            cy - radiusPx - 8,
            pageW - MARGIN_PX,
            cy - radiusPx - 8,
          ],
          stroke: "#cbd5e1",
          strokeWidth: 1.5,
          dash: [6, 6],
        }),
      );
    }

    const rowStartX =
      startX +
      ((layout.cols - row.spots.length) * (diameterPx + layout.spacingPx)) / 2;
    row.spots.forEach((spot) => {
      const cx =
        rowStartX + spot.colIndex * (diameterPx + layout.spacingPx);

      if (spot.isReward) {
        // Gold Reward Milestone Circle
        layer.add(
          new Konva.Circle({
            x: cx,
            y: cy,
            radius: radiusPx,
            fill: "#fef3c7",
            stroke: "#f59e0b",
            strokeWidth: 3,
          }),
        );

        const hasRewardText = rewardWord.length > 0;
        const starY = hasRewardText ? cy - radiusPx * 0.2 : cy;
        const starOuter = Math.max(
          10,
          radiusPx * (hasRewardText ? 0.34 : 0.45),
        );

        layer.add(
          new Konva.Star({
            x: cx,
            y: starY,
            numPoints: 5,
            innerRadius: starOuter * 0.45,
            outerRadius: starOuter,
            fill: "#f59e0b",
            stroke: "#b45309",
            strokeWidth: 0.75,
            lineJoin: "round",
          }),
        );

        if (hasRewardText) {
          const labelSize = Math.max(8, Math.min(18, diameterPx * 0.14));
          layer.add(
            new Konva.Text({
              x: cx - radiusPx * 0.85,
              y: cy + radiusPx * 0.24,
              width: radiusPx * 1.7,
              align: "center",
              text: rewardWord,
              fontSize: labelSize,
              fontFamily: "Inter, sans-serif",
              fontStyle: "800",
              fill: "#92400e",
              ellipsis: true,
              wrap: "none",
            }),
          );
        }
      } else {
        // Standard Sticker Circle
        layer.add(
          new Konva.Circle({
            x: cx,
            y: cy,
            radius: radiusPx,
            fill: "#f8fafc",
            stroke: "#94a3b8",
            strokeWidth: 2,
            dash: [6, 5],
          }),
        );

        if (state.showStepNumbers) {
          const numFontSize = Math.max(11, Math.min(26, diameterPx * 0.24));
          layer.add(
            new Konva.Text({
              x: cx - radiusPx,
              y: cy - numFontSize * 0.52,
              width: diameterPx,
              align: "center",
              text: String(spot.stepNum),
              fontSize: numFontSize,
              fontFamily: "Inter, sans-serif",
              fontStyle: "700",
              fill: "#94a3b8",
            }),
          );
        }
      }
    });

    // Clean dashed horizontal separator between consecutive stages
    if (row.drawSeparatorBelow) {
      layer.add(
        new Konva.Line({
          points: [
            MARGIN_PX,
            row.separatorLineY,
            pageW - MARGIN_PX,
            row.separatorLineY,
          ],
          stroke: "#cbd5e1",
          strokeWidth: 1.5,
          dash: [6, 6],
        }),
      );
    }
  });

  layer.draw();
  return stage;
}
