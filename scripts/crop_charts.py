"""Crop all 9 original economic charts directly from scanned.pdf without redrawing."""

from pathlib import Path
import pymupdf
from PIL import Image, ImageOps


CHART_SPECS = [
    # (output_filename, zero_based_pdf_page_index, (x0, y0, x1, y1) normalized box)
    ("chart_162_163.png", 15, (0.524, 0.135, 0.905, 0.283)),
    ("chart_164.png", 15, (0.515, 0.504, 0.955, 0.778)),
    ("chart_165_167.png", 16, (0.044, 0.180, 0.445, 0.358)),
    ("chart_168_169.png", 16, (0.032, 0.650, 0.445, 0.836)),
    ("chart_170_171.png", 16, (0.515, 0.362, 0.945, 0.562)),
    ("chart_172.png", 17, (0.055, 0.102, 0.475, 0.308)),
    ("chart_187_192.png", 18, (0.514, 0.618, 0.992, 0.827)),
    ("chart_193_197.png", 19, (0.512, 0.108, 0.978, 0.307)),
    ("chart_198.png", 21, (0.030, 0.382, 0.490, 0.556)),
]


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    pdf_path = root / "scanned.pdf"
    out_dir = root / "public" / "charts"
    out_dir.mkdir(parents=True, exist_ok=True)

    doc = pymupdf.open(pdf_path)
    page_cache: dict[int, Image.Image] = {}

    for filename, pdf_idx, (x0, y0, x1, y1) in CHART_SPECS:
        if pdf_idx not in page_cache:
            page = doc[pdf_idx]
            # Render at 300 DPI so text and axis ticks stay crisp after cropping.
            pix = page.get_pixmap(dpi=300)
            img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            page_cache[pdf_idx] = img

        img = page_cache[pdf_idx]
        w, h = img.size
        crop_box = (int(w * x0), int(h * y0), int(w * x1), int(h * y1))
        cropped = img.crop(crop_box)
        # Subtle autocontrast trims off-white scanner paper gray cleanly while keeping pixels authentic.
        cropped = ImageOps.autocontrast(cropped, cutoff=0.5)
        out_path = out_dir / filename
        cropped.save(out_path, optimize=True)
        cw, ch = cropped.size
        print(f"{filename}: {cw}x{ch} -> {out_path}")


if __name__ == "__main__":
    main()
