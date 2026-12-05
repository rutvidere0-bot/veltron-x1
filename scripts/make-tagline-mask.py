"""Derives public/assets/brand/tagline-glyphs.png from the *native* pixels of Starting frame 1.
The tagline "BEYOND THE LIMITS" is baked into that frame. For the Gooey reveal the same glyph pixels are lifted into an RGBA
layer (alpha = glyph coverage, colour = the frame's own colour), so the revealed text is identical in typeface, colour, spacing
and position to what the frame shows afterwards. The source frame is never modified.
Usage: python3 scripts/make-tagline-mask.py
"""
import numpy as np
from PIL import Image
X0, Y0, X1, Y1 = 300, 416, 976, 456   # crop in 1280x720 frame pixels (tagline spans x313-957, y426-446)
src = np.asarray(Image.open('public/assets/starting/frame_0001.png').convert('RGB')).astype(np.float32)
crop = src[Y0:Y1, X0:X1]
lum = crop.mean(axis=2)
alpha = np.clip((lum - 12.0) / (60.0 - 12.0), 0, 1)
alpha = alpha * alpha * (3 - 2 * alpha)
safe = np.maximum(alpha, 1e-3)[..., None]
colour = np.clip(crop / safe, 0, 255)
# glyph body is fully opaque; only the antialiased rim keeps partial alpha
out = np.dstack([colour, (alpha * 255)]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save('public/assets/brand/tagline-glyphs.png', optimize=True)
print('crop', X0, Y0, X1 - X0, Y1 - Y0, 'as % of frame:', X0 / 12.8, Y0 / 7.2, (X1 - X0) / 12.8, (Y1 - Y0) / 7.2)
