(() => {
  const PROJECT_REF = "lpkieolbvwpdckazjrel";
  const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);
  const isLocal = window.location.protocol === "file:" || LOCAL_HOSTS.has(window.location.hostname);
  const endpoint = isLocal
    ? "http://127.0.0.1:54321/functions/v1/mantis-superlatives"
    : `https://${PROJECT_REF}.supabase.co/functions/v1/mantis-superlatives`;

  const ballotForm = document.querySelector("#superlatives-form");
  const submitButton = ballotForm?.querySelector(".submit-button");
  const status = document.querySelector("#form-status");
  const toast = document.querySelector("#preview-toast");
  let pendingSubmissionKey = null;
  let toastTimer;

  const fieldMap = {
    voter_name: "voterName",
    best_overall: "bestOverall",
    best_staff: "bestStaff",
    best_newcomer: "bestNewcomer",
    most_helpful: "mostHelpful",
    most_improved: "mostImproved",
    best_pvmer: "bestPvmer",
    most_active: "mostActive",
    biggest_yapper: "biggestYapper",
    biggest_spoon: "biggestSpoon",
    update_of_the_year: "updateOfTheYear",
  };

  function showToast() {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3600);
  }

  function setStatus(message, state = "") {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
  }

  function ballotPayload() {
    const formData = new FormData(ballotForm);
    const payload = { action: "submit", submissionKey: pendingSubmissionKey };
    for (const [formName, apiName] of Object.entries(fieldMap)) {
      payload[apiName] = String(formData.get(formName) ?? "").trim().replace(/\s+/g, " ");
    }
    return payload;
  }

  ballotForm?.addEventListener("input", () => {
    if (status?.dataset.state === "error") setStatus("Your ballot will be recorded when you submit.");
  });

  ballotForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!ballotForm.reportValidity() || submitButton?.disabled) return;

    pendingSubmissionKey ||= crypto.randomUUID();
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Submitting…";
    }
    setStatus("Submitting your ballot…", "busy");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ballotPayload()),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok !== true) throw new Error(result.message || "The ballot could not be submitted. Try again.");

      ballotForm.reset();
      pendingSubmissionKey = null;
      setStatus("Ballot submitted. Thank you for voting.", "success");
      showToast();
      document.querySelector("#voter-name")?.focus();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The ballot could not be submitted. Try again.", "error");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Submit ballot";
      }
    }
  });
})();
