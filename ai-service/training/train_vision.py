import os
import sys
import glob
import joblib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from sklearn.neural_network import MLPClassifier
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, classification_report

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from app.services.image_preprocessing import extract_36_features

CLASSES = ["Grade A", "Grade B", "Grade C"]
ENSEMBLE_WEIGHTS = (0.4, 0.6)  # 0.4 * MLP + 0.6 * RF


def _render_realistic_crop_image(grade_idx: int, rng: np.random.RandomState) -> Image.Image:
    """
    Renders a realistic 224x224 produce image with:
    - Varied cluttered background (table/crate/soil)
    - Multi-crop base colors (Tomato, Potato, Onion, Wheat/Grain, Green produce)
    - Directional lighting gradient, shadows, blur, and sensor noise
    - Overlapping blemish/bruise/rot severity across Grade A, B, C
    """
    bg_choices = [
        (45, 38, 32),   # dark soil/wood
        (165, 155, 140),# burlap/table
        (95, 105, 85),  # crate/leafy
        (210, 205, 195) # bright market stall
    ]
    bg = bg_choices[int(rng.randint(0, len(bg_choices)))]
    img = Image.new("RGB", (224, 224), bg)
    draw = ImageDraw.Draw(img)

    # Crop color palettes (mean RGB)
    palettes = [
        (205, 48, 38),   # Tomatoes
        (185, 145, 95),  # Potatoes
        (175, 85, 105),  # Onions
        (200, 170, 90),  # Wheat/Grain
        (75, 155, 65),   # Green produce
    ]
    base_r, base_g, base_b = palettes[int(rng.randint(0, len(palettes)))]

    # Overlapping quality degradation by grade
    if grade_idx == 0:
        # Grade A: bright, mostly clean, occasional tiny speck
        sat_shift = rng.uniform(0.92, 1.08)
        n_bruises = int(rng.choice([0, 0, 1, 2], p=[0.4, 0.3, 0.2, 0.1]))
        n_rot = 0 if rng.rand() > 0.1 else 1
    elif grade_idx == 1:
        # Grade B: moderate blemishes, overlaps slightly with A and C
        sat_shift = rng.uniform(0.75, 0.96)
        n_bruises = int(rng.randint(2, 8))
        n_rot = int(rng.choice([0, 1, 2, 3], p=[0.2, 0.4, 0.3, 0.1]))
    else:
        # Grade C: duller color, heavier bruising & necrotic rot
        sat_shift = rng.uniform(0.55, 0.85)
        n_bruises = int(rng.randint(5, 14))
        n_rot = int(rng.randint(3, 10))

    cr = int(np.clip(base_r * sat_shift + rng.randint(-15, 16), 20, 245))
    cg = int(np.clip(base_g * sat_shift + rng.randint(-15, 16), 20, 245))
    cb = int(np.clip(base_b * sat_shift + rng.randint(-15, 16), 20, 245))

    # Draw 1-3 produce items centered in frame
    n_items = int(rng.randint(1, 4))
    for _ in range(n_items):
        cx = int(rng.randint(65, 160))
        cy = int(rng.randint(65, 160))
        rx = int(rng.randint(40, 75))
        ry = int(rng.randint(38, 72))
        draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(cr, cg, cb))

    # Draw bruises (brownish-yellow)
    for _ in range(n_bruises):
        bx = int(rng.randint(50, 175))
        by = int(rng.randint(50, 175))
        br = int(rng.randint(5, 18))
        b_col = (int(rng.randint(70, 115)), int(rng.randint(50, 85)), int(rng.randint(20, 45)))
        draw.ellipse([bx - br, by - br, bx + br, by + br], fill=b_col)

    # Draw necrotic rot spots (dark sunken)
    for _ in range(n_rot):
        nx = int(rng.randint(55, 170))
        ny = int(rng.randint(55, 170))
        nr = int(rng.randint(6, 20))
        n_col = (int(rng.randint(15, 42)), int(rng.randint(12, 35)), int(rng.randint(10, 30)))
        draw.ellipse([nx - nr, ny - nr, nx + nr, ny + nr], fill=n_col)

    # Apply realistic lighting gradient & sensor noise
    arr = np.array(img, dtype=np.float32)
    grad_x = np.linspace(rng.uniform(0.75, 1.0), rng.uniform(0.85, 1.2), 224)[None, :, None]
    arr = arr * grad_x + rng.normal(0, rng.uniform(4.0, 12.0), arr.shape)
    arr = np.clip(arr, 0, 255).astype(np.uint8)
    out = Image.fromarray(arr)

    # Random blur (simulating handheld camera focus)
    if rng.rand() < 0.35:
        out = out.filter(ImageFilter.GaussianBlur(radius=float(rng.uniform(0.5, 1.6))))

    # Random brightness/contrast augmentation
    out = ImageEnhance.Brightness(out).enhance(float(rng.uniform(0.85, 1.15)))
    out = ImageEnhance.Contrast(out).enhance(float(rng.uniform(0.88, 1.15)))
    return out


def _load_real_images_if_present():
    real_dir = os.path.join(BASE_DIR, "data", "vision", "real")
    folder_map = {"Grade_A": 0, "Grade_B": 1, "Grade_C": 2}
    X, y = [], []
    for folder_name, label in folder_map.items():
        folder_path = os.path.join(real_dir, folder_name)
        if not os.path.isdir(folder_path):
            continue
        files = []
        for ext in ("*.jpg", "*.jpeg", "*.png", "*.webp"):
            files.extend(glob.glob(os.path.join(folder_path, ext)))
        for fp in files:
            try:
                img = Image.open(fp).convert("RGB").resize((224, 224), Image.Resampling.LANCZOS)
                feat, _ = extract_36_features(img)
                X.append(feat)
                y.append(label)
                # Augment horizontally flipped copy for training robustness
                feat_flip, _ = extract_36_features(img.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
                X.append(feat_flip)
                y.append(label)
            except Exception:
                continue
    if len(X) >= 30:
        return np.array(X, dtype=np.float32), np.array(y, dtype=np.int64)
    return None, None


def generate_empirically_grounded_dataset(n_samples: int = 900):
    """Generates realistic 224x224 produce images and extracts 36 features."""
    rng = np.random.RandomState(42)
    X, y = [], []
    per_class = n_samples // 3
    for grade_idx in range(3):
        count = per_class if grade_idx < 2 else (n_samples - 2 * per_class)
        for _ in range(count):
            img = _render_realistic_crop_image(grade_idx, rng)
            feat, _ = extract_36_features(img)
            X.append(feat)
            y.append(grade_idx)
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int64)


def train_vision_ensemble():
    X_real, y_real = _load_real_images_if_present()
    if X_real is not None:
        print(f"[CropVision] Loaded {len(X_real)} real images from data/vision/real/.")
        X, y = X_real, y_real
        data_source = "real_images"
    else:
        print("[CropVision] No real dataset in data/vision/real/. Generating 900 realistic 224x224 produce images...")
        X, y = generate_empirically_grounded_dataset(900)
        data_source = "realistic_synthetic_images"

    # Proper 70% train / 15% val / 15% test split
    X_train_val, X_test, y_train_val, y_test = train_test_split(
        X, y, test_size=0.15, random_state=42, stratify=y
    )
    X_train, X_val, y_train, y_val = train_test_split(
        X_train_val, y_train_val, test_size=0.1765, random_state=42, stratify=y_train_val
    )

    # Save dataset to disk for reproducible evaluation
    vision_data_dir = os.path.join(BASE_DIR, "data", "vision")
    os.makedirs(vision_data_dir, exist_ok=True)
    npz_path = os.path.join(vision_data_dir, "vision_dataset.npz")
    np.savez(
        npz_path,
        X=X,
        y=y,
        X_train=X_train,
        y_train=y_train,
        X_val=X_val,
        y_val=y_val,
        X_test=X_test,
        y_test=y_test,
    )
    print(f"[CropVision] Saved dataset splits to {npz_path}")

    scaler = StandardScaler()
    X_train_sc = scaler.fit_transform(X_train)
    X_val_sc = scaler.transform(X_val)
    X_test_sc = scaler.transform(X_test)

    mlp = MLPClassifier(
        hidden_layer_sizes=(64, 32),
        activation="relu",
        solver="adam",
        max_iter=500,
        random_state=42,
        early_stopping=True,
    )
    mlp.fit(X_train_sc, y_train)

    rf = RandomForestClassifier(
        n_estimators=150,
        max_depth=12,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
    )
    rf.fit(X_train_sc, y_train)

    hgb = HistGradientBoostingClassifier(max_depth=6, random_state=42)
    hgb.fit(X_train_sc, y_train)

    # Compare on validation set
    w_mlp, w_rf = ENSEMBLE_WEIGHTS
    val_models = {
        "MLP": accuracy_score(y_val, mlp.predict(X_val_sc)),
        "RandomForest": accuracy_score(y_val, rf.predict(X_val_sc)),
        "HistGradientBoosting": accuracy_score(y_val, hgb.predict(X_val_sc)),
        f"Ensemble({w_mlp}*MLP+{w_rf}*RF)": accuracy_score(
            y_val, np.argmax(w_mlp * mlp.predict_proba(X_val_sc) + w_rf * rf.predict_proba(X_val_sc), axis=1)
        ),
    }
    print("[CropVision] Validation accuracy comparison:", {k: round(v, 4) for k, v in val_models.items()})

    # Evaluate final ensemble on held-out test set
    p_ens = w_mlp * mlp.predict_proba(X_test_sc) + w_rf * rf.predict_proba(X_test_sc)
    y_pred = np.argmax(p_ens, axis=1)

    acc = float(accuracy_score(y_test, y_pred))
    f1 = float(f1_score(y_test, y_pred, average="weighted"))
    avg_conf = float(np.mean(np.max(p_ens, axis=1))) * 100.0

    print("================ CROPVISION NEURAL ENSEMBLE ================")
    print(f"Data Source:           {data_source}")
    print(f"Ensemble Weights:      {w_mlp}*MLP + {w_rf}*RF")
    print(f"Held-Out Test Acc:     {acc * 100:.2f}%")
    print(f"Weighted F1-Score:     {f1:.4f}")
    print(f"Average Confidence:    {avg_conf:.1f}%")
    print("============================================================")
    print(classification_report(y_test, y_pred, target_names=CLASSES, zero_division=0))

    model_dir = os.path.join(BASE_DIR, "app", "models")
    os.makedirs(model_dir, exist_ok=True)
    out_path = os.path.join(model_dir, "vision_ensemble.joblib")

    payload = {
        "scaler": scaler,
        "mlp": mlp,
        "rf": rf,
        "classes": CLASSES,
        "weights": ENSEMBLE_WEIGHTS,
        "data_source": data_source,
        "val_comparison": val_models,
        "metrics": {
            "test_accuracy": acc,
            "f1_score": f1,
            "avg_confidence": avg_conf,
        },
    }

    joblib.dump(payload, out_path)
    print(f"[CropVision] Model saved to {out_path}")
    return payload


if __name__ == "__main__":
    train_vision_ensemble()
