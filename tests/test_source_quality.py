"""Failure cases for the offline scanner. Never mutate the real corpus."""
import unittest
from tools.check_source import ROOT, inspect_file


class SourceQuality(unittest.TestCase):
    def test_duplicate_keys_and_nonfinite_numbers(self):
        for source in ('{"a":{"en":"one","en":"two","tr":"bir"}}', '{"a":NaN}'):
            with self.subTest(source=source), self.assertRaises(ValueError):
                inspect_file(ROOT / "content/test.json", source)

    def test_require_complete_nested_translations(self):
        for source in ('[{"tr":"gök"}]', '{"a":{"tr":" ", "en":"sky"}}', '{"tr":1,"en":"sky"}'):
            with self.subTest(source=source), self.assertRaises(ValueError):
                inspect_file(ROOT / "content/test.json", source)
        self.assertEqual(inspect_file(ROOT / "content/test.json",
                                     '[{"id":"sky","tr":"gök","en":"sky"}]'), 1)

    def test_document_integrity(self):
        for source in ("[see](absent-file.md)", "[see](README.md#missing-heading)",
                       "`src/no-reader.ts`", "<<<<<<< HEAD\nUnmerged"):
            with self.subTest(source=source), self.assertRaises(ValueError):
                inspect_file(ROOT / "README.md", source)


if __name__ == "__main__":
    unittest.main()
