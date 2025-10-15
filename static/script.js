document.addEventListener("DOMContentLoaded", () => {
  // --- Elementi DOM ---
  const table = document.getElementById("data-table");
  const trainBtn = document.getElementById("train-btn");
  const algorithm = document.getElementById("algorithm");
  const paramsDiv = document.getElementById("params");
  const targetSelect = document.getElementById("target");
  const testSizeInput = document.getElementById("test-size");
  const resultsSection = document.getElementById("results");
  const metricsP = document.getElementById("metrics");
  const cmDiv = document.getElementById("cm");
  const reportPre = document.getElementById("report");
  const downloadSection = document.getElementById("download");
  const downloadBtn = document.getElementById("download-btn");
  const toggleBtn = document.getElementById("toggle-preview");
  const previewContainer = document.getElementById("preview-container");
  const infoList = document.getElementById("params-info-list");

  let lastModelFilename = null;
  let previewVisible = false;

  // --- Funzioni ---
  async function loadTargetOptions() {
    try {
      const res = await fetch("/api/preview");
      const data = await res.json();
      targetSelect.innerHTML = "";
      if (data.columns) {
        data.columns.forEach(col => {
          const option = document.createElement("option");
          option.value = col;
          option.textContent = col;
          targetSelect.appendChild(option);
        });
      }
    } catch (err) { console.error(err); }
  }

  function buildTable(columns, rows) {
    table.innerHTML = "";
    const thead = document.createElement("thead");
    const thr = document.createElement("tr");
    columns.forEach(c => { const th = document.createElement("th"); th.textContent = c; thr.appendChild(th); });
    thead.appendChild(thr);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    rows.forEach(r => {
      const tr = document.createElement("tr");
      columns.forEach(c => {
        const td = document.createElement("td");
        td.textContent = r[c] === undefined ? "" : r[c];
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  async function loadPreview() {
    try {
      const res = await fetch("/api/preview");
      const data = await res.json();
      if (!data.rows || !data.columns || data.rows.length === 0) {
        table.innerHTML = "<tr><td>Nessun dato disponibile</td></tr>";
        return;
      }
      buildTable(data.columns, data.rows);
    } catch (err) {
      table.innerHTML = "<tr><td>Errore nel caricamento dati</td></tr>";
    }
  }

  function renderParams() {
    const algo = algorithm.value;
    paramsDiv.innerHTML = "";
    if (algo === "LogisticRegression") {
      paramsDiv.innerHTML = `<label>C: <input name="C" value="1.0"></label>`;
    } else if (algo === "RandomForest") {
      paramsDiv.innerHTML = `<label>n_estimators: <input name="n_estimators" value="100"></label>
                             <label>max_depth: <input name="max_depth" value=""></label>`;
    } else if (algo === "SVC") {
      paramsDiv.innerHTML = `<label>C: <input name="C" value="1.0"></label>
                             <label>kernel: <input name="kernel" value="rbf"></label>`;
    } else if (algo === "KNeighbors") {
      paramsDiv.innerHTML = `<label>n_neighbors: <input name="n_neighbors" value="5"></label>`;
    }
  }

  function collectParams() {
    const inputs = paramsDiv.querySelectorAll("input[name]");
    const obj = {};
    inputs.forEach(i => {
      let val = i.value;
      if (!isNaN(val) && val !== "") val = parseFloat(val);
      obj[i.name] = val;
    });
    return obj;
  }

  function showResults(data) {
    resultsSection.classList.remove("hidden");
    metricsP.innerHTML = `<strong>Accuracy:</strong> ${data.metrics.accuracy?.toFixed(4) || "N/A"}<br>
                          <strong>F1 (weighted):</strong> ${data.metrics.f1_weighted?.toFixed(4) || "N/A"}`;

    cmDiv.innerHTML = "<strong>Confusion Matrix:</strong><br>";
    if (Array.isArray(data.confusion_matrix)) {
      data.confusion_matrix.forEach(row => {
        const div = document.createElement("div");
        div.textContent = row.join(" | ");
        cmDiv.appendChild(div);
      });
    }

    reportPre.innerHTML = "<strong>Classification Report:</strong>\n" + (data.report || "");
  }

  function showHyperparamsInfo() {
    infoList.innerHTML = "";
    const algo = algorithm.value;
    let infos = [];
    if (algo === "LogisticRegression") {
      infos = ["C: controlla la regolarizzazione del modello. Valori piccoli → modello più semplice, valori grandi → modello più flessibile."];
    } else if (algo === "RandomForest") {
      infos = [
        "n_estimators: numero di alberi nella foresta. Più alberi → modello più stabile.",
        "max_depth: profondità massima degli alberi. Limita la complessità per evitare overfitting."
      ];
    } else if (algo === "SVC") {
      infos = [
        "C: regolarizzazione. Valori alti → modello può overfittare.",
        "kernel: tipo di funzione per separare le classi (es. 'linear', 'rbf')."
      ];
    } else if (algo === "KNeighbors") {
      infos = ["n_neighbors: numero di vicini da considerare per decidere la classe. Valori piccoli → sensibile, valori grandi → più stabile."];
    }
    infos.forEach(text => {
      const li = document.createElement("li");
      li.textContent = text;
      infoList.appendChild(li);
    });
  }

  // --- Eventi ---
  loadTargetOptions();
  renderParams();
  showHyperparamsInfo();

  toggleBtn.addEventListener("click", () => {
    previewVisible = !previewVisible;
    if (previewVisible) {
      toggleBtn.textContent = "Nascondi anteprima";
      previewContainer.style.display = "block";
      loadPreview();
    } else {
      toggleBtn.textContent = "Mostra anteprima";
      previewContainer.style.display = "none";
    }
  });

  algorithm.addEventListener("change", () => { 
    renderParams(); 
    showHyperparamsInfo();
    if(previewVisible) loadPreview(); 
  });

  trainBtn.addEventListener("click", async () => {
    const payload = {
      target: targetSelect.value,
      algorithm: algorithm.value,
      params: collectParams(),
      test_size: parseFloat(testSizeInput.value) / 100  // percentuale → frazione
    };

    trainBtn.disabled = true;
    trainBtn.textContent = "Addestramento in corso...";

    try {
      const res = await fetch("/api/train", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.error) { alert(data.error); return; }

      showResults(data);
      lastModelFilename = data.model_filename;
      downloadSection.classList.remove("hidden");

    } catch (err) {
      alert("Errore durante l'addestramento: " + err);
    } finally {
      trainBtn.disabled = false;
      trainBtn.textContent = "Addestra";
    }
  });

  downloadBtn.addEventListener("click", () => {
    if (!lastModelFilename) return;
    window.location = `/download/${encodeURIComponent(lastModelFilename)}`;
  });

});
