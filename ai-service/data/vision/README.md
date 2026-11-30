# CropVision Real Dataset Instructions

By default, `train_vision.py` trains on a realistic, augmented synthetic produce image dataset saved to `vision_dataset.npz` (with lighting variation, blur, noise, background clutter, and overlapping grade distributions).

To train on **real agricultural images** (e.g., Kaggle *Fruits Fresh and Rotten for Classification* or *Vegetable Image Dataset*):

1. Download the dataset from Kaggle (`sriramr/fruits-fresh-and-rotten-for-classification`).
2. Organize images into these three folders inside `ai-service/data/vision/real/`:
   - `ai-service/data/vision/real/Grade_A/` (fresh, unblemished produce)
   - `ai-service/data/vision/real/Grade_B/` (slightly aged or minor surface blemishes)
   - `ai-service/data/vision/real/Grade_C/` (rotten, bruised, or heavily decayed produce)
3. Run `python training/train_vision.py`. It will automatically detect `real/` and train/evaluate on the real images!
