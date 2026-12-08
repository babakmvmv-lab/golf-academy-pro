#!/usr/bin/env python3
"""Regression checks for certificate artwork, signatures and paper texture."""
import base64
import importlib.util
import io
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSET = ROOT / "source" / "assets" / "puttclub_certificate_logo.webp"
SIGNATURES = [ROOT / "source" / "assets" / name for name in ("puttclub_elham_signature.webp", "puttclub_babak_signature.webp")]
TEXTURE = ROOT / "source" / "assets" / "puttclub_paper_texture.webp"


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

    def test_paper_texture_is_a_transparent_overlay(self):
        image = Image.open(TEXTURE).convert("RGBA")
        self.assertEqual(image.size, (512, 512))
        alpha = image.getchannel("A")
        self.assertGreater(alpha.getextrema()[1], 0)
        self.assertLess(alpha.getextrema()[1], 40)

    def test_standalone_build_preserves_signature_alpha_and_texture(self):
        spec = importlib.util.spec_from_file_location("build_standalone", ROOT / "source" / "build_standalone.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        for name in ("puttclub_elham_signature.webp", "puttclub_babak_signature.webp", "puttclub_paper_texture.webp"):
            with self.subTest(name=name):
                uri = module.img_uri(name)
                self.assertTrue(uri.startswith("data:image/webp;base64,"))
                image = Image.open(io.BytesIO(base64.b64decode(uri.split(",", 1)[1]))).convert("RGBA")
                self.assertEqual(image.getchannel("A").getextrema()[0], 0)


if __name__ == "__main__":
    unittest.main()
