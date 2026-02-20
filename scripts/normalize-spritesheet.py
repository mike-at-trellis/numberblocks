"""
Normalize a 3x3 sprite sheet so every frame's character is
bottom-center aligned within a uniform frame size.

Usage:
    python3 scripts/normalize-spritesheet.py <input.png> <output.png>
"""

import sys
from PIL import Image

COLS, ROWS = 3, 3


def get_bbox(img: Image.Image):
    """Return bounding box of non-transparent pixels, or None if empty."""
    # getbbox() on the alpha channel
    alpha = img.split()[3]
    return alpha.getbbox()


def main():
    if len(sys.argv) < 3:
        print(f"Usage: {sys.argv[0]} <input.png> <output.png>")
        sys.exit(1)

    src_path = sys.argv[1]
    dst_path = sys.argv[2]

    sheet = Image.open(src_path).convert("RGBA")
    sw, sh = sheet.size
    fw = sw // COLS
    fh = sh // ROWS

    print(f"Sheet: {sw}x{sh}, frame: {fw}x{fh}")

    # Extract frames and find bounding boxes
    frames = []
    bboxes = []
    for row in range(ROWS):
        for col in range(COLS):
            x0 = col * fw
            y0 = row * fh
            frame = sheet.crop((x0, y0, x0 + fw, y0 + fh))
            frames.append(frame)
            bbox = get_bbox(frame)
            bboxes.append(bbox)
            if bbox:
                bw = bbox[2] - bbox[0]
                bh = bbox[3] - bbox[1]
                print(f"  Frame {row*COLS+col}: bbox=({bbox[0]},{bbox[1]})-({bbox[2]},{bbox[3]}) size={bw}x{bh}")
            else:
                print(f"  Frame {row*COLS+col}: empty")

    # Find max content dimensions across all frames
    max_w = 0
    max_h = 0
    for bbox in bboxes:
        if bbox:
            max_w = max(max_w, bbox[2] - bbox[0])
            max_h = max(max_h, bbox[3] - bbox[1])

    # Output frame size: enough to hold any frame's content, with some padding
    # Use the original frame size but ensure content fits
    out_fw = max(fw, max_w)
    out_fh = max(fh, max_h)

    print(f"Max content: {max_w}x{max_h}, output frame: {out_fw}x{out_fh}")

    # Build new sheet with each frame's content bottom-center aligned
    new_sheet = Image.new("RGBA", (out_fw * COLS, out_fh * ROWS), (0, 0, 0, 0))

    for i, (frame, bbox) in enumerate(zip(frames, bboxes)):
        if not bbox:
            continue

        # Crop the content
        content = frame.crop(bbox)
        cw = bbox[2] - bbox[0]
        ch = bbox[3] - bbox[1]

        # Position: bottom-center within output frame
        paste_x = (out_fw - cw) // 2
        paste_y = out_fh - ch  # bottom aligned

        row = i // COLS
        col = i % COLS
        dest_x = col * out_fw + paste_x
        dest_y = row * out_fh + paste_y

        new_sheet.paste(content, (dest_x, dest_y), content)

    new_sheet.save(dst_path)
    print(f"Saved normalized sheet to {dst_path} ({new_sheet.size[0]}x{new_sheet.size[1]})")


if __name__ == "__main__":
    main()
