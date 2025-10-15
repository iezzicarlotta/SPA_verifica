import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix, classification_report
import joblib

def load_dataset(path):
    return pd.read_json(path)

def preprocess_features(df, target_col):
    X = df.drop(columns=[target_col])
    y = df[target_col]

    cat_cols = X.select_dtypes(include=['object']).columns.tolist()
    if cat_cols:
        encoder = OneHotEncoder(sparse_output=False)
        X_encoded = encoder.fit_transform(X[cat_cols])
        X = X.drop(columns=cat_cols).reset_index(drop=True)
        X = pd.concat([pd.DataFrame(X_encoded, columns=encoder.get_feature_names_out(cat_cols)), X], axis=1)
    return X, y

def train_and_evaluate(df, target_col, algorithm="RandomForest", params=None, test_size=0.2, random_state=42):
    params = params or {}
    X, y = preprocess_features(df, target_col)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size, random_state=random_state)

    if algorithm == "LogisticRegression":
        model = LogisticRegression(**params)
    elif algorithm == "RandomForest":
        model = RandomForestClassifier(**params)
    elif algorithm == "SVC":
        model = SVC(**params)
    elif algorithm == "KNeighbors":
        model = KNeighborsClassifier(**params)
    else:
        raise ValueError(f"Algoritmo non supportato: {algorithm}")

    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    metrics = {
        "accuracy": accuracy_score(y_test, y_pred),
        "f1_weighted": f1_score(y_test, y_pred, average="weighted")
    }
    cm = confusion_matrix(y_test, y_pred)
    report = classification_report(y_test, y_pred)

    model_obj = {"model": model, "metrics": metrics}
    return model_obj, cm, report

def save_model(model_obj, filename):
    joblib.dump(model_obj, filename)
