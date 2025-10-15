from flask import Flask, jsonify, request, send_file, abort, send_from_directory
import os, uuid
import train_model

app = Flask(__name__, static_folder="static", template_folder="templates")
MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

@app.route("/")
def index():
    return send_from_directory(app.template_folder, "index.html")

@app.route("/api/preview", methods=["GET"])
def preview():
    try:
        df = train_model.load_dataset("dataset.json")
        records = df.head(5).to_dict(orient="records")
        cols = list(df.columns)
        return jsonify({"columns": cols, "rows": records})
    except Exception as e:
        return jsonify({"columns": [], "rows": [], "error": str(e)}), 500

@app.route("/api/train", methods=["POST"])
def train():
    try:
        payload = request.get_json() or {}
        target = payload.get("target", "NObeyesdad")
        algorithm = payload.get("algorithm", "RandomForest")
        params = payload.get("params", {})
        test_size = float(payload.get("test_size", 0.2))

        df = train_model.load_dataset("dataset.json")
        model_obj, cm, report = train_model.train_and_evaluate(
            df, target_col=target, algorithm=algorithm, params=params, test_size=test_size
        )

        filename = f"model_{uuid.uuid4().hex}.joblib"
        filepath = os.path.join(MODELS_DIR, filename)
        train_model.save_model(model_obj, filename=filepath)

        return jsonify({
            "metrics": model_obj.get("metrics", {}),
            "confusion_matrix": cm.tolist(),
            "report": report,
            "model_filename": filename
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/download/<path:filename>", methods=["GET"])
def download(filename):
    filepath = os.path.join(MODELS_DIR, filename)
    if not os.path.isfile(filepath):
        return abort(404)
    return send_file(filepath, as_attachment=True, download_name=filename)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
