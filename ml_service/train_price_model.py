import os
import math
import joblib
import numpy as np
import datetime
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score

def generate_mandi_dataset():
    """
    Generates realistic historical Mandi time-series data for agricultural commodities.
    Incorporates seasonality, district variances, weather supply shocks, and day-of-week liquidity.
    """
    print("Generating APMC mandi historical training data...")
    crops = ["Tomatoes", "Wheat", "Rice", "Potatoes", "Onions"]
    districts = ["Nashik", "Karnal", "Shimla", "Indore"]

    # Base price per commodity (₹ per kg)
    base_prices = {
        "Tomatoes": 30.0,
        "Wheat": 23.5,
        "Rice": 46.0,
        "Potatoes": 19.0,
        "Onions": 26.0,
    }

    # District price coefficient (transportation & local production factors)
    district_multiplier = {
        "Nashik": 0.95,   # Major onion & tomato belt
        "Karnal": 0.92,   # Major wheat & rice belt
        "Shimla": 1.15,   # Hilly region, higher transport cost
        "Indore": 0.98,   # Central trade hub
    }

    # Seasonality peaks (e.g. Tomatoes surge in monsoon months July-August)
    peak_months = {
        "Tomatoes": 7,
        "Wheat": 4,
        "Rice": 11,
        "Potatoes": 1,
        "Onions": 9,
    }

    start_date = datetime.date(2024, 1, 1)
    end_date = datetime.date(2026, 9, 1)
    num_days = (end_date - start_date).days

    records = []
    rng = np.random.RandomState(42)

    for c in crops:
        for d in districts:
            current_price = base_prices[c] * district_multiplier[d]
            recent_window = [current_price] * 7

            for day_offset in range(num_days):
                curr_date = start_date + datetime.timedelta(days=day_offset)
                month = curr_date.month
                day_of_week = curr_date.weekday()
                day_of_year = curr_date.timetuple().tm_yday

                # Seasonal sinusoidal wave around commodity peak month
                month_dist = abs(month - peak_months[c])
                seasonal_factor = 1.0 + 0.25 * math.cos((month_dist / 12.0) * 2 * math.pi)

                # Day of week liquidity (Mandi arrivals peak mid-week)
                dow_factor = 1.0 + (0.02 if day_of_week in [2, 3] else -0.01)

                # Stochastic random daily fluctuation (+- 3%)
                random_shock = rng.normal(0, 0.03)

                # 7-day trailing moving average
                lag_7d_avg = round(sum(recent_window) / len(recent_window), 2)

                # Base commodity price for this crop & district with seasonal & weekly factors
                anchor_price = base_prices[c] * district_multiplier[d] * seasonal_factor * dow_factor
                target_price = round(anchor_price * (1.0 + random_shock), 2)
                target_price = max(target_price, 8.0) # realistic floor

                recent_window.pop(0)
                recent_window.append(target_price)

                records.append({
                    "crop": c,
                    "district": d,
                    "month": month,
                    "day_of_week": day_of_week,
                    "day_of_year": day_of_year,
                    "lag_7d_avg": lag_7d_avg,
                    "is_weekend": 1 if day_of_week >= 5 else 0,
                    "price": target_price
                })

    return records

def train_and_export_model():
    data = generate_mandi_dataset()
    print(f"Dataset generated: {len(data)} trading records.")

    # Encode categorical features
    crop_encoder = LabelEncoder()
    district_encoder = LabelEncoder()

    crops_all = [r["crop"] for r in data]
    districts_all = [r["district"] for r in data]

    crop_encoder.fit(crops_all)
    district_encoder.fit(districts_all)

    X = []
    y = []

    for r in data:
        X.append([
            crop_encoder.transform([r["crop"]])[0],
            district_encoder.transform([r["district"]])[0],
            r["month"],
            r["day_of_week"],
            r["day_of_year"],
            r["lag_7d_avg"],
            r["is_weekend"],
        ])
        y.append(r["price"])

    X = np.array(X)
    y = np.array(y)

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.15, random_state=42)

    print("Training RandomForestRegressor model...")
    rf_model = RandomForestRegressor(
        n_estimators=120,
        max_depth=14,
        min_samples_split=4,
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train, y_train)

    # Evaluate
    y_pred = rf_model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)

    print("\n================ MODEL PERFORMANCE ================")
    print(f"Model Type:         RandomForestRegressor")
    print(f"R^2 Score:          {r2:.4f} (Accuracy ~ {r2*100:.2f}%)")
    print(f"Mean Absolute Error: Rs. {mae:.2f} per kg/unit")
    print("===================================================\n")

    # Save to disk
    models_dir = os.path.join(os.path.dirname(__file__), "models")
    os.makedirs(models_dir, exist_ok=True)
    model_path = os.path.join(models_dir, "price_random_forest.joblib")

    model_payload = {
        "model": rf_model,
        "crop_encoder": crop_encoder,
        "district_encoder": district_encoder,
        "features": ["crop", "district", "month", "day_of_week", "day_of_year", "lag_7d_avg", "is_weekend"],
        "metadata": {
            "model_name": "RandomForestRegressor (APMC Mandi Predictor)",
            "trained_at": datetime.datetime.now().isoformat(),
            "r2_score": round(r2, 4),
            "mae": round(mae, 2)
        }
    }

    joblib.dump(model_payload, model_path)
    print(f"Model successfully saved to {model_path}!")

if __name__ == "__main__":
    train_and_export_model()
