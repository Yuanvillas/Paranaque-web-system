import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import { autoTable } from "jspdf-autotable";
import "./TransactionHistoryModal.css";

const isTransactionLog = (log) => {
  const action = (log.action || "").toLowerCase();
  const description = (log.description || "").toLowerCase();

  return [
    "borrow",
    "reserve",
    "return",
    "cancel_reservation",
    "cancel_transaction",
    "approve_transaction",
    "reject_transaction"
  ].includes(action) ||
    description.includes("borrow") ||
    description.includes("return") ||
    description.includes("reserv");
};

const formatTimestamp = (timestamp) => {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
};

const getActor = (log) =>
  log.performedBy ||
  log.details?.adminEmail ||
  log.details?.approvedBy ||
  "";

const getActionLabel = (action) =>
  (action || "transaction")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getTransactionCategory = (log) => {
  const action = (log.action || "").toLowerCase();
  const description = (log.description || "").toLowerCase();
  const text = `${action} ${description}`;

  if (action === "return" || text.includes("return")) return "return";
  if (action === "reserve" || action === "cancel_reservation" || text.includes("reserv")) return "reserve";
  if (action === "borrow" || text.includes("borrow")) return "borrow";
  return "";
};

const getExportRows = (logs) => logs.map((log) => ({
  Date: formatTimestamp(log.timestamp),
  Activity: log.description || getActionLabel(log.action),
  Book: log.bookTitle || "",
  "Performed By": getActor(log),
  Status: log.status || ""
}));

const getFilename = (email, extension) => {
  const safeEmail = (email || "account").replace(/[^a-z0-9._-]/gi, "_");
  const date = new Date().toISOString().slice(0, 10);
  return `Book_Transaction_History_${safeEmail}_${date}.${extension}`;
};

const TransactionHistoryModal = ({ logs, userEmail, onClose }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState(null);

  const historyLogs = useMemo(() => {
    const search = searchQuery.trim().toLowerCase();

    return logs
      .filter((log) => {
        const description = log.description || "";
        const isLegacyReturnApproval =
          log.action === "return" && description.includes(`Approved by ${userEmail}`);

        return log.userEmail === userEmail ||
          log.performedBy === userEmail ||
          log.details?.adminEmail === userEmail ||
          log.details?.approvedBy === userEmail ||
          isLegacyReturnApproval;
      })
      .filter(isTransactionLog)
      .filter((log) => categoryFilter === "all" || getTransactionCategory(log) === categoryFilter)
      .filter((log) => {
        if (!search) return true;
        const searchableText = [
          log.action,
          log.description,
          log.bookTitle,
          log.userEmail,
          getActor(log),
          formatTimestamp(log.timestamp)
        ].join(" ").toLowerCase();
        return searchableText.includes(search);
      })
      .sort((left, right) => new Date(right.timestamp) - new Date(left.timestamp));
  }, [categoryFilter, logs, searchQuery, userEmail]);

  useEffect(() => {
    if (!selectedLog) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelectedLog(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedLog]);

  const exportExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(getExportRows(historyLogs));
    worksheet["!cols"] = [
      { wch: 24 },
      { wch: 58 },
      { wch: 32 },
      { wch: 32 },
      { wch: 14 }
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Transaction History");
    XLSX.writeFile(workbook, getFilename(userEmail, "xlsx"));
  };

  const exportPdf = () => {
    const pdf = new jsPDF("landscape", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();

    pdf.setFillColor(22, 101, 52);
    pdf.rect(0, 0, pageWidth, 27, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(16);
    pdf.text("Book Transaction History", 14, 12);
    pdf.setFontSize(9);
    pdf.text(`Account: ${userEmail}`, 14, 20);
    pdf.text(`Exported: ${new Date().toLocaleString()}`, pageWidth - 14, 20, { align: "right" });

    autoTable(pdf, {
      startY: 32,
      head: [["Date", "Activity", "Book", "Performed By", "Status"]],
      body: getExportRows(historyLogs).map((row) => [
        row.Date,
        row.Activity,
        row.Book,
        row["Performed By"],
        row.Status
      ]),
      theme: "striped",
      headStyles: { fillColor: [22, 101, 52] },
      styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak" },
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 82 },
        2: { cellWidth: 48 },
        3: { cellWidth: 48 },
        4: { cellWidth: 24 }
      },
      margin: { left: 14, right: 14 }
    });

    pdf.save(getFilename(userEmail, "pdf"));
  };

  return (
    <div className="transaction-history-overlay" onMouseDown={onClose}>
      <section
        className="transaction-history-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-history-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="transaction-history-header">
          <div>
            <p className="transaction-history-eyebrow">ACCOUNT ACTIVITY</p>
            <h2 id="transaction-history-title">Book transaction history</h2>
            <p className="transaction-history-email">{userEmail}</p>
          </div>
          <button type="button" className="transaction-history-close" onClick={onClose} aria-label="Close history">
            ×
          </button>
        </header>

        <div className="transaction-history-toolbar">
          <label className="transaction-history-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search book, activity, actor, or date..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </label>
          <label className="transaction-history-filter-label">
            <span>Type</span>
            <select
              className="transaction-history-filter"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by transaction type"
            >
              <option value="all">All activity</option>
              <option value="borrow">Borrow</option>
              <option value="reserve">Reserve</option>
              <option value="return">Return</option>
            </select>
          </label>
          <div className="transaction-history-export">
            <button type="button" onClick={exportPdf} disabled={historyLogs.length === 0}>
              <span className="export-file-badge pdf-badge">PDF</span>
              Export PDF
            </button>
            <button type="button" onClick={exportExcel} disabled={historyLogs.length === 0}>
              <span className="export-file-badge excel-badge">XLS</span>
              Export Excel
            </button>
          </div>
        </div>

        <div className="transaction-history-count" aria-live="polite">
          {historyLogs.length} {historyLogs.length === 1 ? "record" : "records"}
        </div>

        <div className="transaction-history-list">
          {historyLogs.length === 0 ? (
            <div className="transaction-history-empty">
              <span className="transaction-history-empty-icon" aria-hidden="true">—</span>
              <h3>No matching transactions</h3>
              <p>Try another search, or check back after a book activity is recorded.</p>
            </div>
          ) : (
            historyLogs.map((log, index) => (
              <article
                className="transaction-history-entry"
                key={log._id || `${log.timestamp}-${index}`}
                onClick={() => setSelectedLog(log)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedLog(log);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-haspopup="dialog"
                aria-label={`View transaction details: ${log.description || getActionLabel(log.action)}`}
                title="View full transaction details"
              >
                <div className="transaction-history-entry-marker" aria-hidden="true" />
                <div className="transaction-history-entry-content">
                  <div className="transaction-history-entry-top">
                    <span className="transaction-history-action">{getActionLabel(log.action)}</span>
                    <time dateTime={log.timestamp}>{formatTimestamp(log.timestamp)}</time>
                  </div>
                  <p className="transaction-history-description">
                    {log.description || getActionLabel(log.action)}
                  </p>
                  {(log.bookTitle || getActor(log)) && (
                    <div className="transaction-history-meta">
                      {log.bookTitle && <span>Book: {log.bookTitle}</span>}
                      {getActor(log) && <span>By: {getActor(log)}</span>}
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
      {selectedLog && (
        <div
          className="transaction-history-detail-overlay"
          onMouseDown={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) setSelectedLog(null);
          }}
        >
          <section
            className="transaction-history-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="transaction-detail-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="transaction-history-detail-header">
              <div>
                <p className="transaction-history-eyebrow">TRANSACTION DETAILS</p>
                <h2 id="transaction-detail-title">
                  {getActionLabel(selectedLog.action)}
                </h2>
              </div>
              <button
                type="button"
                className="transaction-history-close"
                onClick={() => setSelectedLog(null)}
                aria-label="Close transaction details"
              >
                ×
              </button>
            </header>
            <div className="transaction-history-detail-content">
              <div className="transaction-history-detail-description">
                {selectedLog.description || getActionLabel(selectedLog.action)}
              </div>
              <dl className="transaction-history-detail-grid">
                <div>
                  <dt>Date and time</dt>
                  <dd>{formatTimestamp(selectedLog.timestamp)}</dd>
                </div>
                <div>
                  <dt>Book</dt>
                  <dd>{selectedLog.bookTitle || "Not recorded"}</dd>
                </div>
                <div>
                  <dt>Book ID</dt>
                  <dd>{selectedLog.bookId || "Not recorded"}</dd>
                </div>
                <div>
                  <dt>Transaction ID</dt>
                  <dd>{selectedLog.transactionId || "Not recorded"}</dd>
                </div>
                <div>
                  <dt>Account</dt>
                  <dd>{selectedLog.userEmail || "Not recorded"}</dd>
                </div>
                <div>
                  <dt>Performed by</dt>
                  <dd>{getActor(selectedLog) || "Not recorded"}</dd>
                </div>
                <div>
                  <dt>Action type</dt>
                  <dd>{selectedLog.actionType || getActionLabel(selectedLog.action)}</dd>
                </div>
                <div>
                  <dt>Result</dt>
                  <dd>{selectedLog.status || "Not recorded"}</dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default TransactionHistoryModal;
