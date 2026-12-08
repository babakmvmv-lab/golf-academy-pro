#!/usr/bin/env python3
"""Regression checks for certificate artwork, signatures and background."""
import base64
import importlib.util
import io
import unittest
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
ASSET = ROOT / "source" / "assets" / "puttclub_certificate_logo.webp"
SIGNATURES = [ROOT / "source" / "assets" / name for name in ("puttclub_elham_signature.webp", "puttclub_babak_signature.webp")]
BACKGROUND = ROOT / "source" / "assets" / "puttclub_certificate_background.webp"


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


    def test_signatures_keep_transparent_background(self):
        for asset in SIGNATURES:
            with self.subTest(asset=asset.name):
                image = Image.open(asset).convert("RGBA")
                alpha = image.getchannel("A")
                self.assertEqual(alpha.getextrema(), (0, 255))
                self.assertEqual(alpha.getpixel((0, 0)), 0)
                self.assertIsNotNone(alpha.getbbox())
                self.assertGreater(image.width, 800)
                self.assertGreater(image.height, 250)

    def test_certificate_background_keeps_the_supplied_artwork(self):
        image = Image.open(BACKGROUND).convert("RGB")
        self.assertEqual(image.size, (1491, 1055))
        self.assertGreater(len(image.getcolors(maxcolors=2_000_000) or []), 1000)
        self.assertNotEqual(image.getpixel((0, 0)), image.getpixel((image.width // 2, image.height // 2)))

    def test_standalone_build_preserves_signature_alpha_and_background_pixels(self):
        spec = importlib.util.spec_from_file_location("build_standalone", ROOT / "source" / "build_standalone.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        for name in ("puttclub_elham_signature.webp", "puttclub_babak_signature.webp"):
            with self.subTest(name=name):
                uri = module.img_uri(name)
                self.assertTrue(uri.startswith("data:image/webp;base64,"))
                image = Image.open(io.BytesIO(base64.b64decode(uri.split(",", 1)[1]))).convert("RGBA")
                self.assertEqual(image.getchannel("A").getextrema()[0], 0)
        uri = module.img_uri("puttclub_certificate_background.webp")
        self.assertTrue(uri.startswith("data:image/webp;base64,"))
        built = Image.open(io.BytesIO(base64.b64decode(uri.split(",", 1)[1]))).convert("RGB")
        original = Image.open(BACKGROUND).convert("RGB")
        self.assertEqual(built.size, original.size)
        self.assertIsNone(ImageChops.difference(built, original).getbbox())


if __name__ == "__main__":
    unittest.main()
