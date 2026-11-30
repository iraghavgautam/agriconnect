import io
import numpy as np
from PIL import Image
from scipy.ndimage import laplace, sobel


def validate_and_load_image(image_bytes: bytes, max_size_mb: float = 15.0) -> Image.Image:
    """Validates image size, format, and converts to 224x224 RGB."""
    if len(image_bytes) > max_size_mb * 1024 * 1024:
        raise ValueError(f"Image exceeds maximum allowable size of {max_size_mb}MB")

    img = Image.open(io.BytesIO(image_bytes))
    img = img.convert("RGB").resize((224, 224), Image.Resampling.LANCZOS)
    return img


def rgb_to_hsv_numpy(rgb: np.ndarray) -> np.ndarray:
    """Vectorized RGB [0..1] to HSV [0..360, 0..1, 0..1] conversion."""
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin

    h = np.zeros_like(cmax)
    mask = delta > 1e-4

    r_mask = mask & (cmax == r)
    h[r_mask] = (60 * ((g[r_mask] - b[r_mask]) / delta[r_mask]) + 360) % 360

    g_mask = mask & (cmax == g)
    h[g_mask] = (60 * ((b[g_mask] - r[g_mask]) / delta[g_mask]) + 120) % 360

    b_mask = mask & (cmax == b)
    h[b_mask] = (60 * ((r[b_mask] - g[b_mask]) / delta[b_mask]) + 240) % 360

    s = np.zeros_like(cmax)
    s[cmax > 0] = delta[cmax > 0] / cmax[cmax > 0]
    v = cmax

    return np.stack([h, s, v], axis=-1)


def extract_36_features(img: Image.Image) -> tuple[np.ndarray, dict]:
    """
    Extracts 36 numerical computer vision features with adaptive produce segmentation:
    1. Color Channel Moments on produce (12 features)
    2. Hue Distribution on produce (16 features)
    3. Texture & Roughness Gradients (4 features)
    4. Necrotic Blemish & Decay Segmentation (3 features)
    5. Spatial Uniformity Variance (1 feature)
    """
    rgb = np.array(img, dtype=np.float32) / 255.0
    hsv = rgb_to_hsv_numpy(rgb)

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    h, s, v = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    lum = 0.2989 * r + 0.5870 * g + 0.1140 * b

    height, width = lum.shape
    y_idx, x_idx = np.ogrid[:height, :width]
    cy, cx = height / 2.0, width / 2.0
    norm_dist = np.sqrt((x_idx - cx) ** 2 + (y_idx - cy) ** 2) / np.sqrt(cx ** 2 + cy ** 2)

    produce_mask = (lum > 0.08) & (lum < 0.96) & ((s > 0.08) | (norm_dist < 0.65))
    produce_pixel_count = int(np.sum(produce_mask))

    if produce_pixel_count < 1000:
        produce_mask = norm_dist < 0.70
        produce_pixel_count = int(np.sum(produce_mask))

    r_prod = r[produce_mask]
    g_prod = g[produce_mask]
    b_prod = b[produce_mask]
    h_prod = h[produce_mask]
    s_prod = s[produce_mask]
    v_prod = v[produce_mask]

    color_moments = [
        float(np.mean(r_prod)), float(np.std(r_prod)),
        float(np.mean(g_prod)), float(np.std(g_prod)),
        float(np.mean(b_prod)), float(np.std(b_prod)),
        float(np.mean(h_prod) / 360.0), float(np.std(h_prod) / 360.0),
        float(np.mean(s_prod)), float(np.std(s_prod)),
        float(np.mean(v_prod)), float(np.std(v_prod)),
    ]

    hue_hist, _ = np.histogram(h_prod, bins=16, range=(0, 360), density=True)
    hue_features = (hue_hist * (360.0 / 16.0)).tolist()

    lap_kernel = laplace(lum)
    lap_on_prod = lap_kernel[produce_mask]
    lap_var = float(np.var(lap_on_prod))

    sobel_h = sobel(lum, axis=0)
    sobel_v = sobel(lum, axis=1)
    sobel_mag = np.sqrt(sobel_h ** 2 + sobel_v ** 2)[produce_mask]
    sobel_mean = float(np.mean(sobel_mag))
    sobel_std = float(np.std(sobel_mag))
    sobel_max = float(np.max(sobel_mag))

    texture_features = [lap_var, sobel_mean, sobel_std, sobel_max]

    necrotic_mask = produce_mask & (lum < 0.22) & (s < 0.45)
    bruise_mask = produce_mask & (h >= 15) & (h <= 45) & (lum < 0.35) & (s > 0.20)

    necrotic_ratio = float(np.sum(necrotic_mask) / max(produce_pixel_count, 1))
    bruise_ratio = float(np.sum(bruise_mask) / max(produce_pixel_count, 1))
    total_blemish_ratio = float(np.sum(necrotic_mask | bruise_mask) / max(produce_pixel_count, 1))

    blemish_features = [necrotic_ratio, bruise_ratio, total_blemish_ratio]

    blocks = []
    block_h, block_w = 224 // 4, 224 // 4
    for bi in range(4):
        for bj in range(4):
            block = lum[bi * block_h:(bi + 1) * block_h, bj * block_w:(bj + 1) * block_w]
            blocks.append(np.mean(block))
    grid_uniformity_var = float(np.var(blocks))
    grid_features = [grid_uniformity_var]

    features = np.array(
        color_moments + hue_features + texture_features + blemish_features + grid_features,
        dtype=np.float32,
    )

    # Agricultural color & texture checks for non-crop rejection
    # Natural produce has either warm/red/orange/yellow hues (h <= 75 or h >= 325),
    # green hues (75 < h <= 165), or earthy/tan hues with non-flat texture.
    colorful_mask = produce_mask & (s > 0.14)
    colorful_ratio = float(np.sum(colorful_mask) / max(produce_pixel_count, 1))
    blue_heavy_ratio = float(np.sum(produce_mask & (h >= 175) & (h <= 275) & (s > 0.20)) / max(produce_pixel_count, 1))

    metrics_dict = {
        "necroticRatio": necrotic_ratio,
        "bruiseRatio": bruise_ratio,
        "totalBlemishRatio": total_blemish_ratio,
        "textureLaplacianVar": lap_var,
        "gridUniformityVar": grid_uniformity_var,
        "meanHue": float(np.mean(h_prod)),
        "meanSaturation": float(np.mean(s_prod)),
        "colorStd": float(np.mean([np.std(r_prod), np.std(g_prod), np.std(b_prod)])),
        "colorfulRatio": colorful_ratio,
        "blueHeavyRatio": blue_heavy_ratio,
    }

    return features, metrics_dict
