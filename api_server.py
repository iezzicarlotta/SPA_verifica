# api_server.py
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import io
import json
from train_model import load_dataset, train_and_evaluate, save_model

app = Flask(__name__)
CORS(app)

# Carica dataset all’avvio
DATASET_PATH = "dataset.json"
df = load_dataset(DATASET_PATH)

# Memoria per il miglior modello trovato finora
best_model = None
best_f1 = -1.0
best_cm = None
best_report = None

@app.route("/api/preview", methods=["GET"])
def preview():
    """Restituisce i primi 5 record del dataset in JSON."""
    head = df.head(5)
    # utilizza to_json orientato records
    return jsonify(head.to_dict(orient="records"))

@app.route("/api/features_info", methods=["GET"])
def features_info():
    """Restituisce info su colonne numeriche / categoriche e le colonne target possibili."""
    cols = list(df.columns)
    return jsonify({
        "columns": cols
    })

@app.route("/api/train", methods=["POST"])
def train():
    """
    Riceve JSON con:
      - target_col (string)
      - algorithm (string)
      - params (dict)
      - test_size (float fra 0 e 1)
      - random_state (int)
    Restituisce risultati: cm, classification_report, accuracy, f1_weighted
    """
    global best_model, best_f1, best_cm, best_report

    payload = request.json
    target_col = payload.get("target_col")
    algorithm = payload.get("algorithm")
    params = payload.get("params", {})
    test_size = float(payload.get("test_size", 0.2))
    random_state = int(payload.get("random_state", 42))

    model_obj, cm, report = train_and_evaluate(df, target_col, algorithm, params, test_size, random_state)

    acc = model_obj["metrics"]["accuracy"]
    f1w = model_obj["metrics"]["f1_weighted"]

    # Aggiorna miglior modello se necessario
    if f1w > best_f1:
        best_f1 = f1w
        best_model = model_obj
        best_cm = cm
        best_report = report

    # Prepara risposta
    response = {
        "accuracy": acc,
        "f1_weighted": f1w,
        "confusion_matrix": cm.tolist(),
        "classification_report": report,
        "is_best": f1w >= best_f1,
        "best_f1": best_f1
    }
    return jsonify(response)

@app.route("/api/download_best", methods=["GET"])
def download_best():
    """Permette di scaricare il miglior modello (joblib)."""
    global best_model
    if best_model is None:
        return jsonify({"error": "Nessun modello salvato ancora"}), 400

    # Serializza best_model in memoria
    bytes_io = io.BytesIO()
    # joblib.dump sul file-like
    import joblib
    joblib.dump(best_model, bytes_io)
    bytes_io.seek(0)
    return send_file(
        bytes_io,
        as_attachment=True,
        download_name="best_model.joblib",
        mimetype="application/octet-stream"
    )

if __name__ == "__main__":
    app.run(debug=True)
