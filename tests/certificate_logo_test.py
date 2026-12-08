#!/usr/bin/env python3
"""Regression checks for the transparent certificate emblem."""
import base64
import importlib.util
import io
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSET = ROOT / "source" / "assets" / "puttclub_certificate_logo.webp"


class CertificateLogoTest(unittest.TestCase):
    def test_asset_keeps_transparent_background(self):
        image = Image.open(ASSET).convert("RGBA")
        alpha = image.getchannel("A")
        self.assertEqual(alpha.getextrema(), (0, 255))
        for point in [(0, 0), (image.width - 1, 0), (0, image.height - 1), (image.width - 1, image.height - 1)]:
            self.assertEqual(alpha.getpixel(point), 0, point)
        self.assertGreater(image.width, 300)
        self.assertGreater(image.height, 300)
        self.assertLess(image.width, 600)
        self.assertLess(image.height, 600)

    def test_standalone_build_preserves_alpha(self):
        spec = importlib.util.spec_from_file_location("build_standalone", ROOT / "source" / "build_standalone.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        uri = module.img_uri("puttclub_certificate_logo.webp")
        self.assertTrue(uri.startswith("data:image/webp;base64,"))
        image = Image.open(io.BytesIO(base64.b64decode(uri.split(",", 1)[1]))).convert("RGBA")
        self.assertEqual(image.getchannel("A").getpixel((0, 0)), 0)
        self.assertEqual(image.getchannel("A").getextrema(), (0, 255))


if __name__ == "__main__":
    unittest.main()
