import os
from PIL import Image, ImageOps

INPUT_DIR = "1"   # Folder where you extracted the .rar
OUTPUT_DIR = "2"  # Output folder for shrunk cards
TARGET_SIZE = (450, 600)   # Matches your CSS 3:4 aspect ratio
JPEG_QUALITY = 75          # Lower = smaller file size (65-80 is a good range)

os.makedirs(OUTPUT_DIR, exist_ok=True)

for filename in sorted(os.listdir(INPUT_DIR)):
    if not filename.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        continue

    in_path = os.path.join(INPUT_DIR, filename)
    stem = os.path.splitext(filename)[0]
    out_path = os.path.join(OUTPUT_DIR, f"{stem}.jpeg")

    with Image.open(in_path) as img:
        img = ImageOps.exif_transpose(img).convert("RGB")
        # Center-crop to 3:4 (removes hidden edges) and resize
        cropped = ImageOps.fit(img, TARGET_SIZE, method=Image.Resampling.LANCZOS)
        cropped.save(out_path, "JPEG", quality=JPEG_QUALITY, optimize=True)

print("Done! Shrunk images saved to", OUTPUT_DIR)