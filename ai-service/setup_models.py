import sys
import os

# Add parent directory to path so imports work smoothly
sys.path.insert(0, os.path.dirname(__file__))

from training.generate_price_data import generate_crop_price_dataset
from training.generate_nlp_data import generate_nlp_datasets
from training.train_vision import train_vision_ensemble
from training.train_nlp_model import train_nlp_model
from training.train_price_model import train_price_model
from training.evaluate_models import evaluate_all

def main():
    print("=================================================================")
    print("      AgriConnect AI Service: Full Pipeline Setup & Training     ")
    print("=================================================================")

    # Step 1: Generate Datasets
    print("\n[Step 1/6] Generating Agricultural Commodity Price Dataset...")
    generate_crop_price_dataset(num_rows=5000)

    print("\n[Step 2/6] Generating AgriNLP BIO NER Token Datasets...")
    generate_nlp_datasets()

    # Step 2: Train Models
    print("\n[Step 3/6] Training CropVision Neural Ensemble (MLP + Random Forest)...")
    train_vision_ensemble()

    print("\n[Step 4/6] Training AgriNLP Sequence Token Classifier...")
    train_nlp_model()

    print("\n[Step 5/6] Training Fair-Price RandomForestRegressor...")
    train_price_model()

    # Step 3: Evaluate
    print("\n[Step 6/6] Evaluating All Models and Generating Report...")
    evaluate_all()

    print("\n[SUCCESS] Full setup complete! All models trained and serialized.")
    print("Run: python -m app.main to launch the FastAPI server.")

if __name__ == "__main__":
    main()
