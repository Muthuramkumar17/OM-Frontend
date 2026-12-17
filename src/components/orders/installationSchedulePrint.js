import jollyLogo from "../../assets/logo/Jollylight.png";
import { printHtml } from "../../utils/printDocument.js";

const escapeHtml = (value) =>
  String(value ?? "—").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

export const buildInstallationTaskListHtml = ({ rows }) => {
  const tableRows = rows
    .map(
      (row) => `
        <tr>
          <td class="time">${escapeHtml(row.time)}</td>
          <td class="address">${escapeHtml(row.address)}</td>
          <td class="phone">${escapeHtml(row.phone)}</td>
          <td class="product">${escapeHtml(row.product)}</td>
          <td class="technician">${escapeHtml(row.technicianName)}</td>
          <td class="status">${row.cancelled ? '<span class="cancelled" aria-label="Cancelled">×</span>' : row.done ? '<span aria-label="Completed">✓</span>' : ""}</td>
        </tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Installation Task List</title>
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; width: 100%; color: #000; background: #fff; }
      body {
        position: relative;
        isolation: isolate;
        padding: 10mm 12mm;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 12px;
      }
      .watermark {
        position: fixed;
        inset: 0;
        z-index: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }
      .watermark img {
        display: block;
        width: 130mm;
        max-width: 80%;
        height: auto;
        opacity: 0.07;
      }
      body > h1, body > table { position: relative; z-index: 1; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; page-break-inside: avoid; }
      tbody tr { height: 38px; }
      h1 {
        margin: 0 0 8mm;
        padding-top: 2mm;
        color: #000;
        font-size: 18px;
        font-weight: 700;
        text-align: center;
      }
      th, td {
        border: 1px solid #000;
        padding: 6px;
        color: #000;
        background: transparent;
        font-size: 11px;
        line-height: 1.25;
        text-align: left;
        vertical-align: middle;
        overflow-wrap: anywhere;
      }
      th { font-weight: 700; }
      td.time, td.phone, td.technician { white-space: nowrap; }
      .status { text-align: center; }
      .status span { color: #15803d; font-size: 15px; font-weight: 700; }
      .status span.cancelled { color: #dc2626; font-size: 18px; }
      @media print {
        html, body { width: 100%; }
        table { width: 100%; }
      }
    </style>
  </head>
  <body>
    <div class="watermark" aria-hidden="true">
      <img src="${escapeHtml(jollyLogo)}" alt="">
    </div>
    <h1>Installation Task List</h1>
    <table>
      <colgroup>
        <col style="width: 21%">
        <col style="width: 24%">
        <col style="width: 15%">
        <col style="width: 14%">
        <col style="width: 18%">
        <col style="width: 8%">
      </colgroup>
      <thead>
        <tr>
          <th>Order Timing</th>
          <th>Address</th>
          <th>Customer Phone Number</th>
          <th>Product</th>
          <th>Technician</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  </body>
</html>`;
};

export const printInstallationTaskList = ({ rows, printWindow }) =>
  printHtml(buildInstallationTaskListHtml({ rows }), {
    orientation: "portrait",
    pageMargin: "0",
    printWindow,
  });
