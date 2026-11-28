// =============================================================================
// Stage 14: PDF Report Generator Utility — 2026-11-19
// Generates professional, publication-quality A4 PDF reports with executive KPI
// summaries, structured analytics tables, visual distribution bars, IST timestamps,
// and automatic page number footers.
// =============================================================================

import PDFDocument from "pdfkit";

// Theme Palette (Brand Brown & Warm Cream)
const COLORS = {
  primary: "#7c4a2b",      // Brand Brown
  primaryLight: "#965d38", // Warm Amber-Brown Accent
  secondary: "#0284c7",    // Accent Blue
  textDark: "#2d241e",     // Deep Warm Charcoal
  textMuted: "#7a6e65",    // Warm Slate Muted
  border: "#e2d7c9",       // Warm Border
  bgCard: "#faf7f2",       // Warm Cream Panel
  bgAltRow: "#fbf9f5",     // Very Light Warm Cream Row
  white: "#ffffff",
  success: "#059669",      // Emerald
  warning: "#d97706",      // Amber
  danger: "#dc2626",       // Rose / Red
};

const PAGE_CONTENT_TOP = 65;
const PAGE_BOTTOM_LIMIT = 760;

/**
 * Truncates text cleanly with an ellipsis to fit a maximum character limit.
 */
function truncate(text, max = 40) {
  if (!text) return "";
  const s = String(text);
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

/**
 * Checks remaining page height and triggers a page break if needed.
 * If broken, automatically returns the new Y position.
 */
function ensurePageSpace(doc, neededHeight = 60) {
  if (doc.y + neededHeight > PAGE_BOTTOM_LIMIT) {
    doc.addPage();
    doc.y = PAGE_CONTENT_TOP;
    return PAGE_CONTENT_TOP;
  }
  return doc.y;
}

/**
 * Draws the document header banner.
 */
function drawHeader(doc, reportTitle, rangeLabel, generatedAtIST, dateRangeLabel) {
  const startX = 40;
  const contentWidth = 515;

  // Top accent bar (matches running header height and position)
  doc.rect(startX, 32, contentWidth, 4).fill(COLORS.primary);

  // Platform Title
  doc
    .font("Helvetica-Bold")
    .fontSize(16)
    .fillColor(COLORS.primary)
    .text("SMART LINK MANAGEMENT PLATFORM", startX, 46, { width: contentWidth });

  // Report Category Subtitle
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor(COLORS.textDark)
    .text(reportTitle.toUpperCase(), startX, 68, { width: contentWidth });

  // Metadata Line (IST Timestamp, Range & Date Range)
  const periodText = dateRangeLabel
    ? `Evaluation Period: ${rangeLabel} (${dateRangeLabel})`
    : `Evaluation Period: ${rangeLabel}`;

  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor(COLORS.textMuted)
    .text(
      `Generated: ${generatedAtIST}   |   ${periodText}   |   Classification: Confidential`,
      startX,
      86,
      { width: contentWidth }
    );

  // Separator rule
  doc.rect(startX, 102, contentWidth, 1).fill(COLORS.border);
  doc.y = 112;
}

/**
 * Draws executive KPI metric cards. Supports single row or 2-row layout.
 *
 * @param {PDFDocument} doc
 * @param {Array<{label: string, value: string|number, highlight?: boolean}>} kpis
 */
function drawKpiCards(doc, kpis) {
  if (!kpis || kpis.length === 0) return;
  const startX = 40;
  const totalWidth = 515;
  const cardGap = 8;
  const cardHeight = 44;

  if (kpis.length <= 5) {
    ensurePageSpace(doc, cardHeight + 20);
    const numCards = kpis.length;
    const cardWidth = (totalWidth - (numCards - 1) * cardGap) / numCards;
    const currentY = doc.y;

    kpis.forEach((kpi, index) => {
      const x = startX + index * (cardWidth + cardGap);
      doc.roundedRect(x, currentY, cardWidth, cardHeight, 4).fillAndStroke(COLORS.bgCard, COLORS.border);
      doc.font("Helvetica-Bold").fontSize(7.5).fillColor(COLORS.textMuted).text(kpi.label.toUpperCase(), x + 6, currentY + 6, {
        width: cardWidth - 12,
        align: "left",
      });
      doc.font("Helvetica-Bold").fontSize(12).fillColor(kpi.highlight ? COLORS.primary : COLORS.textDark).text(String(kpi.value), x + 6, currentY + 22, {
        width: cardWidth - 12,
        align: "left",
      });
    });

    doc.y = currentY + cardHeight + 14;
  } else {
    // 2-row layout for 7 cards (4 cards in Row 1, 3 cards in Row 2)
    const neededHeight = cardHeight * 2 + cardGap + 20;
    ensurePageSpace(doc, neededHeight);
    const row1 = kpis.slice(0, 4);
    const row2 = kpis.slice(4);

    let currentY = doc.y;

    // Render Row 1 (4 cards)
    const cardWidth1 = (totalWidth - (row1.length - 1) * cardGap) / row1.length;
    row1.forEach((kpi, index) => {
      const x = startX + index * (cardWidth1 + cardGap);
      doc.roundedRect(x, currentY, cardWidth1, cardHeight, 4).fillAndStroke(COLORS.bgCard, COLORS.border);
      doc.font("Helvetica-Bold").fontSize(7).fillColor(COLORS.textMuted).text(kpi.label.toUpperCase(), x + 6, currentY + 6, {
        width: cardWidth1 - 12,
        align: "left",
      });
      doc.font("Helvetica-Bold").fontSize(12).fillColor(kpi.highlight ? COLORS.primary : COLORS.textDark).text(String(kpi.value), x + 6, currentY + 22, {
        width: cardWidth1 - 12,
        align: "left",
      });
    });

    currentY += cardHeight + cardGap;

    // Render Row 2 (3 cards)
    const cardWidth2 = (totalWidth - (row2.length - 1) * cardGap) / row2.length;
    row2.forEach((kpi, index) => {
      const x = startX + index * (cardWidth2 + cardGap);
      doc.roundedRect(x, currentY, cardWidth2, cardHeight, 4).fillAndStroke(COLORS.bgCard, COLORS.border);
      doc.font("Helvetica-Bold").fontSize(7).fillColor(COLORS.textMuted).text(kpi.label.toUpperCase(), x + 6, currentY + 6, {
        width: cardWidth2 - 12,
        align: "left",
      });
      doc.font("Helvetica-Bold").fontSize(12).fillColor(kpi.highlight ? COLORS.primary : COLORS.textDark).text(String(kpi.value), x + 6, currentY + 22, {
        width: cardWidth2 - 12,
        align: "left",
      });
    });

    doc.y = currentY + cardHeight + 14;
  }
}

/**
 * Draws a section heading. Prevents orphan headings by ensuring enough space
 * for heading, underline, and at least table headers and first rows.
 */
function drawSectionHeading(doc, title) {
  ensurePageSpace(doc, 110);
  const startX = 40;
  const contentWidth = 515;

  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(COLORS.primary)
    .text(title, startX, doc.y, { width: contentWidth });

  doc.rect(startX, doc.y + 2, 60, 2).fill(COLORS.primary);
  doc.y = doc.y + 8;
}

/**
 * Draws a table with formatted headers and alternating row backgrounds.
 *
 * @param {PDFDocument} doc
 * @param {Array<{header: string, width: number, align?: string}>} columns
 * @param {Array<Array<any>>} rows
 */
function drawTable(doc, columns, rows) {
  const startX = 40;
  const contentWidth = 515;
  const headerHeight = 20;
  const rowHeight = 18;

  function renderTableHeader(y) {
    doc.rect(startX, y, contentWidth, headerHeight).fill(COLORS.primary);
    let xOffset = startX;
    columns.forEach((col) => {
      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor(COLORS.white)
        .text(col.header, xOffset + 4, y + 5, {
          width: col.width - 8,
          align: col.align || "left",
        });
      xOffset += col.width;
    });
    return y + headerHeight;
  }

  ensurePageSpace(doc, headerHeight + rowHeight * 2);
  let currentY = renderTableHeader(doc.y);

  if (!rows || rows.length === 0) {
    doc
      .font("Helvetica-Oblique")
      .fontSize(9)
      .fillColor(COLORS.textMuted)
      .text("No clicks recorded in this period", startX + 10, currentY + 8);
    doc.y = currentY + 30;
    return;
  }

  rows.forEach((row, rowIndex) => {
    // Check if new page is needed
    if (currentY + rowHeight > PAGE_BOTTOM_LIMIT) {
      doc.addPage();
      currentY = renderTableHeader(PAGE_CONTENT_TOP);
    }

    // Alternating row background
    if (rowIndex % 2 === 1) {
      doc.rect(startX, currentY, contentWidth, rowHeight).fill(COLORS.bgAltRow);
    }

    // Bottom row border line
    doc.rect(startX, currentY + rowHeight - 0.5, contentWidth, 0.5).fill(COLORS.border);

    // Cells
    let xOffset = startX;
    columns.forEach((col, colIndex) => {
      const cellVal = row[colIndex] !== undefined && row[colIndex] !== null ? String(row[colIndex]) : "";
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.textDark)
        .text(cellVal, xOffset + 4, currentY + 4, {
          width: col.width - 8,
          align: col.align || "left",
        });
      xOffset += col.width;
    });

    currentY += rowHeight;
  });

  doc.y = currentY + 12;
}

/**
 * Draws visual progress/distribution bars for comparative breakdowns.
 *
 * @param {PDFDocument} doc
 * @param {Array<{label: string, count: number, percentage: number, color?: string}>} items
 */
function drawDistributionBars(doc, items, maxItems = 6) {
  if (!items || items.length === 0) {
    ensurePageSpace(doc, 30);
    doc
      .font("Helvetica-Oblique")
      .fontSize(9)
      .fillColor(COLORS.textMuted)
      .text("No clicks recorded in this period", 40 + 10, doc.y + 4);
    doc.y += 24;
    return;
  }

  ensurePageSpace(doc, Math.min(items.length, maxItems) * 22 + 20);
  const startX = 40;
  const barStartX = 180;
  const barMaxWidth = 260;
  const barHeight = 10;
  let currentY = doc.y;

  items.slice(0, maxItems).forEach((item) => {
    if (currentY + 22 > PAGE_BOTTOM_LIMIT) {
      doc.addPage();
      currentY = PAGE_CONTENT_TOP;
    }

    // Label
    doc
      .font("Helvetica-Bold")
      .fontSize(8)
      .fillColor(COLORS.textDark)
      .text(truncate(item.label, 24), startX, currentY + 2, { width: 135, align: "left" });

    // Bar background
    doc.roundedRect(barStartX, currentY + 1, barMaxWidth, barHeight, 3).fill(COLORS.border);

    // Bar fill
    const fillWidth = Math.max(2, (barMaxWidth * Math.min(100, item.percentage)) / 100);
    doc.roundedRect(barStartX, currentY + 1, fillWidth, barHeight, 3).fill(item.color || COLORS.primary);

    // Value text
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.textMuted)
      .text(`${item.count} (${item.percentage}%)`, barStartX + barMaxWidth + 8, currentY + 2, {
        width: 65,
        align: "right",
      });

    currentY += 18;
  });

  doc.y = currentY + 10;
}

/**
 * Draws a compact vertical column chart for daily clicks trend (~180px high).
 * Includes X-axis date labels every 5 days and a peak day note underneath.
 */
function drawDailyTrendColumnChart(doc, dailyTrends) {
  const hasClicks = dailyTrends && dailyTrends.some((d) => (d.clicks || 0) > 0);
  if (!dailyTrends || dailyTrends.length === 0 || !hasClicks) {
    ensurePageSpace(doc, 45);
    doc
      .font("Helvetica-Oblique")
      .fontSize(9)
      .fillColor(COLORS.textMuted)
      .text("No clicks recorded in this period", 50, doc.y + 4);
    doc.y += 24;
    return;
  }

  ensurePageSpace(doc, 195);
  const startX = 40;
  const contentWidth = 515;
  const chartTop = doc.y + 8;
  const chartHeight = 115;
  const yAxisLabelWidth = 28;
  const plotLeft = startX + yAxisLabelWidth;
  const plotWidth = contentWidth - yAxisLabelWidth;
  const plotBottom = chartTop + chartHeight;

  // Calculate Y-axis scaling
  const maxClicks = Math.max(...dailyTrends.map((d) => d.clicks || 0), 1);
  let yMax = 4;
  if (maxClicks <= 4) yMax = 4;
  else if (maxClicks <= 10) yMax = 10;
  else if (maxClicks <= 20) yMax = 20;
  else if (maxClicks <= 50) yMax = 50;
  else if (maxClicks <= 100) yMax = 100;
  else yMax = Math.ceil(maxClicks / 50) * 50;

  // Gridlines and Y-axis labels
  const steps = 4;
  for (let s = 0; s <= steps; s++) {
    const val = Math.round((yMax / steps) * s);
    const lineY = plotBottom - (s / steps) * chartHeight;

    // Light horizontal gridline
    doc
      .rect(plotLeft, lineY, plotWidth, 0.5)
      .fill(s === 0 ? COLORS.border : "#eae2d7");

    // Y-axis label
    doc
      .font("Helvetica")
      .fontSize(7)
      .fillColor(COLORS.textMuted)
      .text(String(val), startX, lineY - 3.5, { width: yAxisLabelWidth - 5, align: "right" });
  }

  // Draw vertical columns
  const N = dailyTrends.length;
  const slotWidth = plotWidth / N;
  const barWidth = Math.max(3, Math.min(slotWidth * 0.65, 14));

  let peakDay = dailyTrends[0];
  dailyTrends.forEach((d) => {
    if (!peakDay || (d.clicks || 0) > (peakDay.clicks || 0)) {
      peakDay = d;
    }
  });

  dailyTrends.forEach((d, i) => {
    const barX = plotLeft + i * slotWidth + (slotWidth - barWidth) / 2;
    const clicks = d.clicks || 0;
    const barHeight = clicks > 0 ? Math.max(2, Math.round((clicks / yMax) * chartHeight)) : 0;
    const barY = plotBottom - barHeight;

    if (barHeight > 0) {
      doc
        .roundedRect(barX, barY, barWidth, barHeight, 1.5)
        .fill(COLORS.primary);
    }

    // Date labels every 5 days (e.g. index 0, 5, 10, 15, 20...)
    const isEvery5 = i % 5 === 0;
    const isLast = i === N - 1 && (N - 1) % 5 >= 3;
    if (isEvery5 || isLast) {
      const dateText = d.label || d.date;
      doc
        .font("Helvetica")
        .fontSize(6.5)
        .fillColor(COLORS.textMuted)
        .text(dateText, barX + barWidth / 2 - 18, plotBottom + 5, {
          width: 36,
          align: "center",
        });
    }
  });

  // Peak day note under chart
  const noteY = plotBottom + 22;
  if (peakDay && (peakDay.clicks || 0) > 0) {
    doc
      .font("Helvetica-Oblique")
      .fontSize(8)
      .fillColor(COLORS.textMuted)
      .text(
        `* Peak traffic occurred on ${peakDay.label || peakDay.date} with ${peakDay.clicks} click${peakDay.clicks === 1 ? "" : "s"}.`,
        startX,
        noteY,
        { width: contentWidth, align: "left" }
      );
  } else {
    doc
      .font("Helvetica-Oblique")
      .fontSize(8)
      .fillColor(COLORS.textMuted)
      .text("* No peak traffic recorded during this period.", startX, noteY, {
        width: contentWidth,
        align: "left",
      });
  }

  doc.y = noteY + 16;
}

/**
 * Draws a highlighted Key Insights summary box.
 */
function drawInsightsBox(doc, insightsText) {
  ensurePageSpace(doc, 80);
  const startX = 40;
  const contentWidth = 515;
  const boxY = doc.y;

  const text = insightsText || "No clicks recorded in this period";

  doc.font("Helvetica").fontSize(8.5);
  const textHeight = doc.heightOfString(text, { width: contentWidth - 28, lineGap: 3 });
  const boxHeight = Math.max(textHeight + 36, 60);

  // Background card
  doc
    .roundedRect(startX, boxY, contentWidth, boxHeight, 4)
    .fillAndStroke(COLORS.bgCard, COLORS.border);

  // Left vertical accent bar
  doc
    .roundedRect(startX, boxY, 4, boxHeight, 2)
    .fill(COLORS.primary);

  // Box title
  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor(COLORS.primary)
    .text("SYNTHESIZED PERFORMANCE SUMMARY", startX + 14, boxY + 10, { width: contentWidth - 28 });

  // Box content text
  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor(COLORS.textDark)
    .text(text, startX + 14, boxY + 26, {
      width: contentWidth - 28,
      lineGap: 3,
    });

  doc.y = boxY + boxHeight + 16;
}

/**
 * Adds running page headers and footers to all pages.
 * - On pages 2+, repeats the top accent line bar and small running header
 * - On all pages, renders the confidentiality footer with "Page X of N"
 */
function addRunningHeadersFooters(doc, meta, type) {
  const range = doc.bufferedPageRange();
  const totalPages = range.count;
  const contentWidth = 515;
  const startX = 40;

  for (let i = 0; i < totalPages; i++) {
    doc.switchToPage(i);

    // On pages 2+, repeat the top accent line bar with small running header under it
    if (i > 0) {
      // Top accent line bar
      doc.rect(startX, 32, contentWidth, 4).fill(COLORS.primary);

      // Running header under it:
      // Left: "SmartLink | Overall Dashboard Performance Report"
      // Right: Evaluation period
      const headerTitle =
        type === "overall" || !type
          ? "SmartLink | Overall Dashboard Performance Report"
          : `SmartLink | ${type.charAt(0).toUpperCase() + type.slice(1)} Performance Report`;

      const periodText = meta?.dateRangeLabel
        ? `${meta.rangeLabel || "All Time"} (${meta.dateRangeLabel})`
        : meta?.rangeLabel || "All Time";

      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor(COLORS.textDark)
        .text(headerTitle, startX, 42, { width: 310, align: "left" });

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.textMuted)
        .text(periodText, 350, 42, { width: 205, align: "right" });

      // Separator rule under running header
      doc.rect(startX, 54, contentWidth, 0.5).fill(COLORS.border);
    }

    // Footers on all pages
    const footerY = 785;

    // Footer divider line
    doc.rect(startX, footerY - 5, contentWidth, 0.5).fill(COLORS.border);

    // Left: Generated by SmartLink
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor(COLORS.textMuted)
      .text(
        `Generated by SmartLink  |  Confidential Analytics Report  |  ${meta?.generatedAtIST || ""}`,
        startX,
        footerY,
        { width: 380, align: "left" }
      );

    // Right: Page number
    doc
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .fillColor(COLORS.textMuted)
      .text(`Page ${i + 1} of ${totalPages}`, 420, footerY, {
        width: 135,
        align: "right",
      });
  }
}

/**
 * Generates a complete PDF document buffer for the given report type and data.
 *
 * @param {string} type - Report category
 * @param {Object} reportData - Result of aggregateReportData
 * @returns {Promise<Buffer>} - Resolves with PDF byte buffer
 */
export function generatePdfReport(type, reportData) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 40,
        bufferPages: true,
      });

      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });
      doc.on("error", (err) => reject(err));

      const { meta, summary } = reportData;

      // CHANGE: Stage 14 PDF & Reports Fix: Defensive summary access and safe property calls — 2026-11-19
      // -----------------------------------------------------------------------
      // 1. Overall Dashboard Report
      // -----------------------------------------------------------------------
      if (type === "overall") {
        drawHeader(
          doc,
          "Overall Dashboard Performance Report",
          meta.rangeLabel,
          meta.generatedAtIST,
          meta.dateRangeLabel
        );

        drawKpiCards(doc, [
          { label: "Total Links", value: summary?.totalLinks ?? 0 },
          { label: "Total Clicks", value: summary?.totalClicks ?? 0, highlight: true },
          { label: "Active Links", value: summary?.activeLinks ?? 0 },
          { label: "Avg clicks / link", value: summary?.avgClicksPerLink ?? "0.0" },
          { label: "Direct Clicks", value: summary?.directClicks ?? 0 },
          { label: "QR Scans", value: summary?.qrClicks ?? 0 },
          { label: "QR Adoption", value: `${summary?.qrPercent ?? 0}%` },
        ]);

        drawSectionHeading(doc, "1. Top Performing Short Links");
        drawTable(
          doc,
          [
            { header: "Short Code", width: 80 },
            { header: "Original URL", width: 195 },
            { header: "Total Clicks", width: 75, align: "right" },
            { header: "QR Scans", width: 65, align: "right" },
            { header: "Created Date (IST)", width: 100, align: "right" },
          ],
          (reportData.links || []).slice(0, 15).map((l) => [
            `/${l.shortCode}`,
            truncate(l.originalUrl, 38),
            l.totalClicks ?? 0,
            l.qrClicks ?? 0,
            l.createdAtIST || "N/A",
          ])
        );

        drawSectionHeading(doc, "2. Geographic Distribution (Top Countries)");
        drawTable(
          doc,
          [
            { header: "Country", width: 220 },
            { header: "Clicks", width: 145, align: "right" },
            { header: "Share %", width: 150, align: "right" },
          ],
          (reportData.topCountries || []).map((c) => {
            const rawCountry = c.country || "Unresolved location";
            const countryName = rawCountry.toLowerCase() === "unknown" ? "Unresolved location" : rawCountry;
            return [countryName, c.clicks ?? 0, `${c.percentage ?? 0}%`];
          })
        );
        doc
          .font("Helvetica-Oblique")
          .fontSize(8)
          .fillColor(COLORS.textMuted)
          .text("Clicks from local or proxy networks cannot be geolocated.", 40, doc.y - 4);
        doc.y += 10;

        drawSectionHeading(doc, "3. Device Category Breakdown");
        drawDistributionBars(
          doc,
          (reportData.deviceBreakdown || []).map((d) => ({
            label: String(d.deviceType || "unknown").toUpperCase(),
            count: d.clicks ?? 0,
            percentage: d.percentage ?? 0,
            color: COLORS.primary,
          }))
        );

        drawSectionHeading(doc, "4. Daily Clicks Trend");
        drawDailyTrendColumnChart(doc, reportData.dailyTrends || []);

        drawSectionHeading(doc, "5. Traffic Sources & UTM Campaigns");
        ensurePageSpace(doc, 75);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.textDark).text("Traffic Acquisition Sources:", 40, doc.y);
        doc.y += 3;
        drawTable(
          doc,
          [
            { header: "Source / Referrer", width: 255 },
            { header: "Recorded Visits", width: 130, align: "right" },
            { header: "Traffic Share %", width: 130, align: "right" },
          ],
          (reportData.trafficSources || []).map((s) => [s.source || "Direct", s.clicks ?? 0, `${s.percentage ?? 0}%`])
        );

        ensurePageSpace(doc, 75);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.textDark).text("UTM Marketing Campaigns:", 40, doc.y);
        doc.y += 3;
        drawTable(
          doc,
          [
            { header: "Campaign", width: 175 },
            { header: "Source", width: 110 },
            { header: "Medium", width: 95 },
            { header: "Clicks", width: 65, align: "right" },
            { header: "Share %", width: 70, align: "right" },
          ],
          (reportData.campaigns || []).map((c) => [
            truncate(c.campaign || "None", 28),
            truncate(c.source || "None", 18),
            truncate(c.medium || "None", 15),
            c.clicks ?? 0,
            `${c.percentage ?? 0}%`,
          ])
        );

        drawSectionHeading(doc, "6. Browsers & Operating Systems");
        ensurePageSpace(doc, 75);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.textDark).text("Web Browsers:", 40, doc.y);
        doc.y += 3;
        drawTable(
          doc,
          [
            { header: "Browser", width: 255 },
            { header: "Recorded Visits", width: 130, align: "right" },
            { header: "Traffic Share %", width: 130, align: "right" },
          ],
          (reportData.browsers || []).map((b) => [b.browser || "Unknown", b.clicks ?? 0, `${b.percentage ?? 0}%`])
        );

        ensurePageSpace(doc, 75);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.textDark).text("Operating Systems:", 40, doc.y);
        doc.y += 3;
        drawTable(
          doc,
          [
            { header: "Operating System", width: 255 },
            { header: "Recorded Visits", width: 130, align: "right" },
            { header: "Traffic Share %", width: 130, align: "right" },
          ],
          (reportData.operatingSystems || []).map((o) => [o.os || "Unknown", o.clicks ?? 0, `${o.percentage ?? 0}%`])
        );

        drawSectionHeading(doc, "7. Top Metropolitan Cities");
        drawTable(
          doc,
          [
            { header: "City", width: 180 },
            { header: "Country", width: 140 },
            { header: "Recorded Visits", width: 95, align: "right" },
            { header: "Share %", width: 100, align: "right" },
          ],
          (reportData.cities || []).map((c) => [
            !c.city || c.city.toLowerCase() === "unknown" ? "Unresolved location" : c.city,
            !c.country || c.country.toLowerCase() === "unknown" ? "Unresolved location" : c.country,
            c.clicks ?? 0,
            `${c.percentage ?? 0}%`,
          ])
        );

        drawSectionHeading(doc, "8. Active vs Paused Link Fleet");
        drawTable(
          doc,
          [
            { header: "Short Code", width: 85 },
            { header: "Status", width: 65 },
            { header: "Destination URL", width: 215 },
            { header: "Total Clicks", width: 70, align: "right" },
            { header: "Created (IST)", width: 80, align: "right" },
          ],
          (reportData.activeVsPaused || []).slice(0, 20).map((l) => [
            `/${l.shortCode}`,
            l.status,
            truncate(l.originalUrl, 36),
            l.clicks ?? 0,
            l.createdAtIST || "N/A",
          ])
        );

        drawSectionHeading(doc, "9. Key Executive Insights");
        drawInsightsBox(doc, reportData.keyInsights);
      }

      // -----------------------------------------------------------------------
      // 2. Individual Link Performance Report
      // -----------------------------------------------------------------------
      else if (type === "links") {
        const title = meta?.isSingleLink
          ? `Link Performance: /${meta?.targetShortCode}`
          : "Individual Link Performance Report";
        drawHeader(doc, title, meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Links Evaluated", value: summary?.totalLinksEvaluated ?? 0 },
          { label: "Total Clicks", value: summary?.totalClicks ?? 0, highlight: true },
          { label: "Recent Logs", value: summary?.totalLogsIncluded ?? 0 },
          { label: "Filter Mode", value: meta?.isSingleLink ? "Single Link" : "All Links" },
        ]);

        drawSectionHeading(doc, "1. Link Performance & Security Policies");
        drawTable(
          doc,
          [
            { header: "Short Code", width: 70 },
            { header: "Destination URL", width: 165 },
            { header: "Clicks", width: 50, align: "right" },
            { header: "QR %", width: 45, align: "right" },
            { header: "Status", width: 50 },
            { header: "Password", width: 55 },
            { header: "Expires (IST)", width: 80, align: "right" },
          ],
          (reportData.links || []).map((l) => [
            `/${l.shortCode}`,
            truncate(l.originalUrl, 32),
            l.totalClicks ?? 0,
            `${l.qrPercentage ?? 0}%`,
            l.status || "Active",
            l.hasPassword ? "Yes" : "No",
            l.expiresAtIST === "Never" ? "Never" : truncate(l.expiresAtIST, 16),
          ])
        );

        drawSectionHeading(doc, "2. Recent Visitor Logs (Audit Trail)");
        drawTable(
          doc,
          [
            { header: "Timestamp (IST)", width: 110 },
            { header: "Link", width: 55 },
            { header: "Channel", width: 60 },
            { header: "Device", width: 55 },
            { header: "OS", width: 65 },
            { header: "Browser", width: 70 },
            { header: "Location", width: 100 },
          ],
          (reportData.recentLogs || []).slice(0, 30).map((log) => [
            truncate(log.timestampIST, 20),
            `/${log.shortCode}`,
            log.channel || "Direct Link",
            log.deviceType || "unknown",
            truncate(log.os || "Unknown", 12),
            truncate(log.browser || "Unknown", 12),
            `${log.country || "Unknown"}, ${log.city || "Unknown"}`,
          ])
        );
      }

      // -----------------------------------------------------------------------
      // 3. QR Analytics Report
      // -----------------------------------------------------------------------
      else if (type === "qr") {
        drawHeader(doc, "QR Code Analytics & Adoption Report", meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Total Clicks", value: summary?.totalClicks ?? 0 },
          { label: "QR Scans", value: summary?.qrClicks ?? 0, highlight: true },
          { label: "Direct Clicks", value: summary?.directClicks ?? 0 },
          { label: "QR Adoption", value: `${summary?.qrPercentage ?? 0}%`, highlight: true },
          { label: "Active QR Links", value: summary?.activeQRLinksCount ?? 0 },
        ]);

        drawSectionHeading(doc, "1. QR Performance by Short Link");
        drawTable(
          doc,
          [
            { header: "Short Code", width: 80 },
            { header: "Destination URL", width: 195 },
            { header: "Total Clicks", width: 75, align: "right" },
            { header: "QR Scans", width: 75, align: "right" },
            { header: "QR Share %", width: 90, align: "right" },
          ],
          (reportData.qrLinks || []).slice(0, 15).map((l) => [
            `/${l.shortCode}`,
            truncate(l.originalUrl, 42),
            l.totalClicks ?? 0,
            l.qrClicks ?? 0,
            `${l.qrPercentage ?? 0}%`,
          ])
        );

        drawSectionHeading(doc, "2. Daily QR Scan Trend");
        drawTable(
          doc,
          [
            { header: "Date (IST)", width: 250 },
            { header: "QR Scans Recorded", width: 265, align: "right" },
          ],
          (reportData.dailyTrend || []).map((d) => [d.dateIST || "N/A", d.qrScans ?? 0])
        );
      }

      // -----------------------------------------------------------------------
      // 4. Geo-Location Analytics Report
      // -----------------------------------------------------------------------
      else if (type === "geo") {
        drawHeader(doc, "Geographic Audience & Location Report", meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Total Visits", value: summary?.totalClicks ?? 0, highlight: true },
          { label: "Unique Countries", value: summary?.totalCountries ?? 0 },
          { label: "Unique Cities", value: summary?.totalCities ?? 0 },
          { label: "Top Country", value: truncate(summary?.topCountry || "N/A", 14) },
          { label: "Top City", value: truncate(summary?.topCity || "N/A", 14) },
        ]);

        drawSectionHeading(doc, "1. Country Audience Distribution");
        drawTable(
          doc,
          [
            { header: "Country Name", width: 160 },
            { header: "ISO Code", width: 65 },
            { header: "Total Clicks", width: 90, align: "right" },
            { header: "QR Scans", width: 80, align: "right" },
            { header: "Global Share %", width: 120, align: "right" },
          ],
          (reportData.countries || []).map((c) => [
            c.country || "Unknown",
            c.countryCode || "NA",
            c.clicks ?? 0,
            c.qrClicks ?? 0,
            `${c.percentage ?? 0}%`,
          ])
        );

        drawSectionHeading(doc, "2. Top Metropolitan Cities");
        drawTable(
          doc,
          [
            { header: "City", width: 180 },
            { header: "Country", width: 155 },
            { header: "Clicks", width: 90, align: "right" },
            { header: "Share %", width: 90, align: "right" },
          ],
          (reportData.cities || []).slice(0, 15).map((city) => [
            city.city || "Unknown",
            city.country || "Unknown",
            city.clicks ?? 0,
            `${city.percentage ?? 0}%`,
          ])
        );
      }

      // -----------------------------------------------------------------------
      // 5. Device & Browser Analytics Report
      // -----------------------------------------------------------------------
      else if (type === "devices") {
        drawHeader(doc, "Device, OS & Browser Intelligence Report", meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Total Visits", value: summary?.totalClicks ?? 0, highlight: true },
          { label: "Top Device", value: String(summary?.topDeviceType || "N/A").toUpperCase() },
          { label: "Top Operating System", value: truncate(summary?.topOS || "N/A", 15) },
          { label: "Top Browser", value: truncate(summary?.topBrowser || "N/A", 15) },
        ]);

        drawSectionHeading(doc, "1. Device Category Distribution");
        drawDistributionBars(
          doc,
          (reportData.devices || []).map((d) => ({
            label: String(d.name || "unknown").toUpperCase(),
            count: d.clicks ?? 0,
            percentage: d.percentage ?? 0,
            color: COLORS.primaryLight,
          }))
        );

        drawSectionHeading(doc, "2. Operating Systems");
        drawTable(
          doc,
          [
            { header: "Operating System", width: 250 },
            { header: "Visits", width: 130, align: "right" },
            { header: "Share %", width: 135, align: "right" },
          ],
          (reportData.operatingSystems || []).map((os) => [os.name || "Unknown", os.clicks ?? 0, `${os.percentage ?? 0}%`])
        );

        drawSectionHeading(doc, "3. Web Browsers");
        drawTable(
          doc,
          [
            { header: "Browser", width: 250 },
            { header: "Visits", width: 130, align: "right" },
            { header: "Share %", width: 135, align: "right" },
          ],
          (reportData.browsers || []).map((b) => [b.name || "Unknown", b.clicks ?? 0, `${b.percentage ?? 0}%`])
        );
      }

      // -----------------------------------------------------------------------
      // 6. Campaign Analytics Report
      // -----------------------------------------------------------------------
      else if (type === "campaigns") {
        drawHeader(doc, "Marketing Campaign & UTM Attribution Report", meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Total Visits", value: summary?.totalClicks ?? 0, highlight: true },
          { label: "Active Campaigns", value: summary?.activeCampaignsCount ?? 0 },
          { label: "Top Campaign", value: truncate(summary?.topCampaign || "N/A", 15) },
          { label: "Top UTM Source", value: truncate(summary?.topSource || "N/A", 15) },
        ]);

        drawSectionHeading(doc, "1. Campaign Performance (UTM Campaigns)");
        drawTable(
          doc,
          [
            { header: "Campaign Name", width: 175 },
            { header: "UTM Source", width: 90 },
            { header: "UTM Medium", width: 90 },
            { header: "Total Clicks", width: 75, align: "right" },
            { header: "Share %", width: 85, align: "right" },
          ],
          (reportData.campaigns || []).map((c) => [
            truncate(c.campaign || "Untracked", 30),
            truncate(c.source || "None", 16),
            truncate(c.medium || "None", 16),
            c.clicks ?? 0,
            `${c.percentage ?? 0}%`,
          ])
        );

        drawSectionHeading(doc, "2. Referral Sources (UTM Sources)");
        drawTable(
          doc,
          [
            { header: "Traffic Source", width: 250 },
            { header: "Visits", width: 130, align: "right" },
            { header: "Share %", width: 135, align: "right" },
          ],
          (reportData.sources || []).map((s) => [s.name || "None", s.clicks ?? 0, `${s.percentage ?? 0}%`])
        );
      }

      // -----------------------------------------------------------------------
      // 7. Traffic Analytics Report
      // -----------------------------------------------------------------------
      else if (type === "traffic") {
        drawHeader(doc, "Hourly & Daily Traffic Analytics Report", meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Total Period Clicks", value: summary?.totalClicks ?? 0, highlight: true },
          { label: "Peak Traffic Hour", value: truncate(summary?.peakHour || "N/A", 16) },
          { label: "Peak Traffic Day", value: truncate(summary?.peakDay || "N/A", 16) },
        ]);

        drawSectionHeading(doc, "1. 24-Hour Hourly Traffic Distribution (IST)");
        drawTable(
          doc,
          [
            { header: "Hour of Day (IST)", width: 175 },
            { header: "Total Clicks", width: 110, align: "right" },
            { header: "QR Scans", width: 110, align: "right" },
            { header: "Direct Clicks", width: 120, align: "right" },
          ],
          (reportData.hourlyDistribution || []).map((h) => [
            h.hourLabel || "N/A",
            h.clicks ?? 0,
            h.qrClicks ?? 0,
            h.directClicks ?? 0,
          ])
        );

        drawSectionHeading(doc, "2. Daily Traffic Volume");
        drawTable(
          doc,
          [
            { header: "Date (IST)", width: 175 },
            { header: "Total Clicks", width: 110, align: "right" },
            { header: "QR Scans", width: 110, align: "right" },
            { header: "Direct Clicks", width: 120, align: "right" },
          ],
          (reportData.dailyTrends || []).map((d) => [
            d.dateIST || "N/A",
            d.clicks ?? 0,
            d.qrClicks ?? 0,
            d.directClicks ?? 0,
          ])
        );
      }

      // -----------------------------------------------------------------------
      // 8. Anomaly Detection Report
      // -----------------------------------------------------------------------
      else if (type === "anomalies") {
        drawHeader(doc, "Smart Traffic Anomaly & Health Report", meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Fleet Health Score", value: summary?.fleetHealthScore || "100%", highlight: true },
          { label: "Health Rating", value: summary?.healthRating || "EXCELLENT" },
          { label: "Total Anomalies", value: summary?.totalAnomalies ?? 0 },
          { label: "Traffic Spikes", value: summary?.spikeCount ?? 0 },
          { label: "Traffic Drops", value: summary?.dropCount ?? 0 },
        ]);

        drawSectionHeading(doc, "1. Detected Traffic Anomaly Incidents");
        drawTable(
          doc,
          [
            { header: "Detected At (IST)", width: 105 },
            { header: "Short Code", width: 70 },
            { header: "Type", width: 75 },
            { header: "Severity", width: 65 },
            { header: "Actual", width: 50, align: "right" },
            { header: "Baseline", width: 50, align: "right" },
            { header: "Deviation", width: 50, align: "right" },
            { header: "Status", width: 50 },
          ],
          (reportData.anomalies || []).map((a) => [
            truncate(a.detectedAtIST || "N/A", 18),
            `/${a.shortCode || "N/A"}`,
            a.type || "N/A",
            a.severity || "N/A",
            a.currentClicks ?? 0,
            a.baselineAverage || "0",
            a.percentageDeviation || "N/A",
            a.status || "N/A",
          ])
        );
      }

      // -----------------------------------------------------------------------
      // 9. A/B Experiment Performance Report
      // -----------------------------------------------------------------------
      else if (type === "experiments") {
        drawHeader(doc, "A/B Link Testing Experiment Report", meta.rangeLabel, meta.generatedAtIST);

        drawKpiCards(doc, [
          { label: "Experiments Total", value: summary?.totalExperiments ?? 0 },
          { label: "Active Tests", value: summary?.activeExperiments ?? 0 },
          { label: "Recorded Clicks", value: summary?.totalClicksRecorded ?? summary?.totalClicks ?? 0, highlight: true },
        ]);

        drawSectionHeading(doc, "1. A/B Experiment Traffic Split & Winners");
        drawTable(
          doc,
          [
            { header: "Experiment Name", width: 120 },
            { header: "Short Code", width: 65 },
            { header: "Variant A (Clicks / %)", width: 95, align: "right" },
            { header: "Variant B (Clicks / %)", width: 95, align: "right" },
            { header: "Total", width: 45, align: "right" },
            { header: "Leading Variant", width: 95 },
          ],
          (reportData.experiments || []).map((e) => [
            truncate(e.name || "Untitled", 22),
            `/${e.shortCode || "N/A"}`,
            `${e.variantAClicks ?? 0} (${e.variantAPercent || "50%"})`,
            `${e.variantBClicks ?? 0} (${e.variantBPercent || "50%"})`,
            e.totalClicks ?? 0,
            e.winner || "Tie",
          ])
        );

        drawSectionHeading(doc, "2. Destination Routing Details");
        drawTable(
          doc,
          [
            { header: "Experiment", width: 105 },
            { header: "Status", width: 55 },
            { header: "Variant A Destination", width: 135 },
            { header: "Variant B Destination", width: 135 },
            { header: "Fallback", width: 85 },
          ],
          (reportData.experiments || []).map((e) => [
            truncate(e.name || "Untitled", 18),
            String(e.status || "active").toUpperCase(),
            truncate(e.variantAUrl || "", 26),
            truncate(e.variantBUrl || "", 26),
            e.fallbackVariant || "Variant A",
          ])
        );
      }

      // Running page headers and footers on all pages
      addRunningHeadersFooters(doc, meta, type);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
