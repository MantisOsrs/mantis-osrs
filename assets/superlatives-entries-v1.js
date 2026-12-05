(() => {
  const PROJECT_REF = "lpkieolbvwpdckazjrel";
  const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);
  const isLocal = window.location.protocol === "file:" || LOCAL_HOSTS.has(window.location.hostname);
  const endpoint = isLocal
    ? "http://127.0.0.1:54321/functions/v1/mantis-superlatives"
    : `https://${PROJECT_REF}.supabase.co/functions/v1/mantis-superlatives`;

  const categories = [
    { key: "best_overall", entryKey: "bestOverall", label: "Best Overall" },
    { key: "best_staff", entryKey: "bestStaff", label: "Best Staff Member" },
    { key: "best_newcomer", entryKey: "bestNewcomer", label: "Best Newcomer" },
    { key: "most_helpful", entryKey: "mostHelpful", label: "Most Helpful" },
    { key: "most_improved", entryKey: "mostImproved", label: "Most Improved" },
    { key: "best_pvmer", entryKey: "bestPvmer", label: "Best PvMer" },
    { key: "most_active", entryKey: "mostActive", label: "Most Active" },
    { key: "biggest_yapper", entryKey: "biggestYapper", label: "Biggest Yapper" },
    { key: "biggest_spoon", entryKey: "biggestSpoon", label: "Biggest Spoon" },
    { key: "update_of_the_year", entryKey: "updateOfTheYear", label: "Update of the Year" },
  ];

  const accessPanel = document.querySelector("#access-panel");
  const accessForm = document.querySelector("#entries-access-form");
  const pinInput = document.querySelector("#admin-pin");
  const accessStatus = document.querySelector("#access-status");
  const resultsPanel = document.querySelector("#entries-results");
  const submissionCount = document.querySelector("#submission-count");
  const loadedTime = document.querySelector("#loaded-time");
  const entriesBody = document.querySelector("#entries-table-body");
  const entryFilter = document.querySelector("#entry-filter");
  const refreshButton = document.querySelector("#refresh-entries");
  const exportButton = document.querySelector("#export-entries");
  let entries = [];
  let activePin = "";

  function textElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = String(text ?? "");
    return element;
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown";
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  function entryValues(entry) {
    return [
      formatDate(entry.createdAt),
      entry.voterName,
      ...categories.map((category) => entry[category.entryKey]),
    ];
  }

  function renderEntries(filter = "") {
    const normalizedFilter = filter.trim().toLowerCase();
    const visibleEntries = normalizedFilter
      ? entries.filter((entry) => entryValues(entry).some((value) => String(value ?? "").toLowerCase().includes(normalizedFilter)))
      : entries;
    entriesBody.replaceChildren();

    if (!visibleEntries.length) {
      const row = document.createElement("tr");
      const cell = textElement("td", "entries-empty", normalizedFilter ? "No matching entries." : "No ballots have been submitted.");
      cell.colSpan = 12;
      row.append(cell);
      entriesBody.append(row);
      return;
    }

    for (const entry of visibleEntries) {
      const row = document.createElement("tr");
      for (const value of entryValues(entry)) row.append(textElement("td", "", value));
      entriesBody.append(row);
    }
  }

  function showResults(data) {
    entries = Array.isArray(data.entries) ? data.entries : [];
    submissionCount.textContent = String(Number(data.submissionCount) || entries.length);
    loadedTime.textContent = `loaded ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date())}`;
    renderEntries();
    accessPanel.hidden = true;
    resultsPanel.hidden = false;
    document.querySelector("#results-title")?.focus?.();
  }

  async function requestEntries(pin) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "entries", pin }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true) throw new Error(result.message || "Entries could not be loaded.");
    return result;
  }

  accessForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!accessForm.reportValidity()) return;
    const button = accessForm.querySelector("button[type='submit']");
    const pin = pinInput.value;
    button.disabled = true;
    button.textContent = "Checking…";
    accessStatus.textContent = "";

    try {
      const result = await requestEntries(pin);
      activePin = pin;
      pinInput.value = "";
      showResults(result);
    } catch (error) {
      pinInput.value = "";
      accessStatus.textContent = error instanceof Error ? error.message : "Entries could not be loaded.";
      pinInput.focus();
    } finally {
      button.disabled = false;
      button.textContent = "View entries";
    }
  });

  entryFilter?.addEventListener("input", () => renderEntries(entryFilter.value));

  refreshButton?.addEventListener("click", async () => {
    if (!activePin) return;
    refreshButton.disabled = true;
    refreshButton.textContent = "Refreshingâ€¦";
    loadedTime.textContent = "refreshingâ€¦";
    try {
      const result = await requestEntries(activePin);
      showResults(result);
    } catch (error) {
      loadedTime.textContent = error instanceof Error ? error.message : "Refresh failed.";
    } finally {
      refreshButton.disabled = false;
      refreshButton.textContent = "Refresh";
    }
  });

  exportButton?.addEventListener("click", () => {
    if (!entries.length) return;
    const headings = ["Submitted", "Voter", ...categories.map((category) => category.label)];
    const escapeCsv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const lines = [headings, ...entries.map(entryValues)].map((row) => row.map(escapeCsv).join(","));
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mantis-superlatives-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  });
})();
