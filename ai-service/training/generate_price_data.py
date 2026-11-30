import os
import csv
import math
import random
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def generate_crop_price_dataset(output_path: str = None, num_rows: int = 5000):
    if output_path is None:
        output_path = os.path.join(BASE_DIR, "data", "crop_prices.csv")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    crops = ["Tomatoes", "Wheat", "Rice", "Potatoes", "Onions"]
    districts = ["Nashik", "Karnal", "Shimla", "Indore"]

    base_prices = {
        "Tomatoes": 30.0,
        "Wheat": 22.0,
        "Rice": 45.0,
        "Potatoes": 18.0,
        "Onions": 25.0,
    }

    # Harvest months (prices drop by 10-20%)
    harvest_months = {
        "Tomatoes": [1, 2, 11, 12],
        "Wheat": [3, 4, 5],
        "Rice": [10, 11, 12],
        "Potatoes": [1, 2, 3],
        "Onions": [11, 12, 1],
    }

    # Off-season peaks (prices surge by 20-40%)
    peak_months = {
        "Tomatoes": [6, 7, 8],
        "Wheat": [9, 10, 11],
        "Rice": [5, 6, 7],
        "Potatoes": [7, 8, 9],
        "Onions": [8, 9, 10],
    }

    district_coefficients = {
        "Nashik": 0.95,   # High supply hub
        "Karnal": 0.92,   # Major grain belt
        "Shimla": 1.15,   # High altitude, logistics surcharge
        "Indore": 0.98,   # Central trading hub
    }

    rng = random.Random(42)
    np_rng = np.random.RandomState(42)

    rows = []
    base_year = 2020

    for i in range(num_rows):
        crop = rng.choice(crops)
        district = rng.choice(districts)
        year = rng.randint(2020, 2026)
        month = rng.randint(1, 12)

        # Season classification
        # Kharif: Jun-Oct (6-10), Rabi: Nov-Mar (11,12,1,2,3), Zaid: Apr-May (4,5)
        if 6 <= month <= 10:
            season = "Kharif"
            rainfall_mm = round(rng.uniform(120.0, 380.0), 1)
            temperature_avg = round(rng.uniform(26.0, 34.0), 1)
        elif month in [11, 12, 1, 2, 3]:
            season = "Rabi"
            rainfall_mm = round(rng.uniform(5.0, 45.0), 1)
            temperature_avg = round(rng.uniform(14.0, 24.0), 1)
        else:
            season = "Zaid"
            rainfall_mm = round(rng.uniform(15.0, 70.0), 1)
            temperature_avg = round(rng.uniform(32.0, 42.0), 1)

        # Trigonometric cyclical month encoding
        month_sin = round(math.sin(2 * math.pi * month / 12.0), 4)
        month_cos = round(math.cos(2 * math.pi * month / 12.0), 4)

        # Price calculation modeling
        base = base_prices[crop] * district_coefficients[district]

        # 1. Annual inflation trend (2.5% per year from 2020)
        inflation_factor = 1.0 + 0.032 * (year - base_year)

        # 2. Seasonality factor
        if month in harvest_months[crop]:
            seasonal_factor = rng.uniform(0.82, 0.92) # 8% - 18% harvest drop
        elif month in peak_months[crop]:
            seasonal_factor = rng.uniform(1.20, 1.38) # 20% - 38% off-season surge
        else:
            seasonal_factor = rng.uniform(0.96, 1.05)

        # 3. Weather / Rain penalty
        is_perishable = crop in ["Tomatoes", "Onions", "Potatoes"]
        if is_perishable and rainfall_mm > 250.0:
            rain_factor = 1.0 + (rainfall_mm - 250.0) / 1000.0 * 0.45 # rain damage raises perishable price
        elif not is_perishable and rainfall_mm > 200.0:
            rain_factor = 0.96 # abundant rain slightly eases grain prices
        else:
            rain_factor = 1.0

        # Stochastic realistic variance
        noise = np_rng.normal(0, 0.035)

        price = round(base * inflation_factor * seasonal_factor * rain_factor * (1.0 + noise), 2)
        price = max(price, 6.0)

        rows.append({
            "crop": crop,
            "district": district,
            "month": month,
            "year": year,
            "season": season,
            "rainfall_mm": rainfall_mm,
            "temperature_avg": temperature_avg,
            "month_sin": month_sin,
            "month_cos": month_cos,
            "price_per_unit": price
        })

    with open(output_path, "w", newline="", encoding="utf-8") as f:
        fieldnames = [
            "crop", "district", "month", "year", "season",
            "rainfall_mm", "temperature_avg", "month_sin", "month_cos", "price_per_unit"
        ]
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"[Price Data] Generated {len(rows)} records in {output_path}")

if __name__ == "__main__":
    generate_crop_price_dataset()
