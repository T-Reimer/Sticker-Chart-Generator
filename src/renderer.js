import { MARGIN_PX } from "./config.js";

// Render a single page into a Konva.Stage at logical coordinates (pageW x pageH)
export function renderKonvaPage(
  containerEl,
  layout,
  pageData,
  totalPages,
  scale,
  state,
  backgroundImage,
) {
  const Konva = globalThis.Konva;
  const { pageW, pageH, diameterPx, radiusPx, startX } = layout;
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

  if (backgroundImage) {
    layer.add(
      new Konva.Image({
        image: backgroundImage,
        x: 0,
        y: 0,
        width: pageW,
        height: pageH,
      }),
    );
  } else {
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
  }

  const titleText = (state.title || "Sticker Reward Chart").trim();
  const rewardWord = (state.rewardLabel || "TREAT").trim().toUpperCase();

  {
    // Full header (y = 48 to y = 163)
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
      const lineWidth = layout.isLandscape ? 450 : 400;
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
        const textSize = layout.isLandscape ? 40 : 36;

        layer.add(
          new Konva.Text({
            x: blockX + labelWidth + 6,
            y: baselineY - textSize * 0.9,
            width: lineWidth - 10,
            text: nameVal,
            fontSize: textSize,
            fontFamily: "DynaPuff, Inter, sans-serif",
            fontStyle: "bold",
            fill: "#0f172a",
            ellipsis: true,
            wrap: "none",
          }),
        );
      }
    }

    // Legend aligned to the right of the name line
    const keyY = MARGIN_PX;
    const keyX = pageW - MARGIN_PX - 200;

    const legendGroup = new Konva.Group();
    layer.add(legendGroup);
    legendGroup.x(keyX);
    legendGroup.y(keyY);

    legendGroup.add(
      new Konva.Circle({
        x: 8,
        y: 10,
        radius: 8,
        fill: "#f8fafc",
        stroke: "#94a3b8",
        strokeWidth: 1.5,
        dash: [3, 2],
      }),
    );
    legendGroup.add(
      new Konva.Text({
        x: 22,
        y: 3,
        text: "= 1 Sticker",
        fontSize: 12.5,
        fontFamily: "Inter, sans-serif",
        fontStyle: "500",
        fill: "#475569",
      }),
    );

    legendGroup.add(
      new Konva.Circle({
        x: 110,
        y: 10,
        radius: 9,
        fill: "#fef3c7",
        stroke: "#f59e0b",
        strokeWidth: 2,
      }),
    );
    legendGroup.add(
      new Konva.Star({
        x: 110,
        y: 10,
        numPoints: 5,
        innerRadius: 2.8,
        outerRadius: 6,
        fill: "#f59e0b",
      }),
    );
    legendGroup.add(
      new Konva.Text({
        x: 125,
        y: 3,
        text: rewardWord ? `= ${rewardWord}` : "= Reward",
        fontSize: 12.5,
        fontFamily: "Inter, sans-serif",
        fontStyle: "700",
        fill: "#92400e",
      }),
    );

    // add the header bottom line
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
      const cx = rowStartX + spot.colIndex * (diameterPx + layout.spacingPx);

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
