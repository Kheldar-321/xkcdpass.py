import math
import pathlib
import re
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]

class PasswordTests(unittest.TestCase):
    def run_cli(self, *args, words=None):
        with tempfile.TemporaryDirectory() as tmp:
            dictionary = ROOT / "xkcdpass.txt"
            if words is not None:
                dictionary = pathlib.Path(tmp) / "words.txt"
                if isinstance(words, bytes):
                    dictionary.write_bytes(words)
                else:
                    dictionary.write_text(words, encoding="utf-8")
            return subprocess.run(
                [sys.executable, str(ROOT / "xkcdpass.py"), "-d",
                 str(dictionary), *args], capture_output=True, text=True)

    def entropy(self, result):
        self.assertEqual(result.returncode, 0, result.stderr)
        return float(re.search(r"min ([0-9.]+) bits", result.stdout).group(1))

    def test_duplicates_filtering_and_empty_overrides(self):
        result = self.run_cli("-N", "20", "-n", "3", "-s", "",
                              "-P", "0", "-p", "0", "-x", "0", "-X", "0",
                              "-C", "", "-S",
                              words="apple\nAPPLE\napple\nberry\ncat\nlongword\ncan't\n")
        self.assertEqual(self.entropy(result), 3.0)
        passwords = result.stdout.splitlines()[:20]
        self.assertEqual(len(passwords), 20)
        for password in passwords:
            self.assertRegex(password, r"^(Apple|Berry){3}$")

    def test_ascii_dictionary_validation(self):
        result = self.run_cli("-N", "20", "-n", "1", "-s", "",
                              "-P", "0", "-x", "0", "-X", "0", "-S",
                              words="apple\nBerry\nabc12\nfoo bar\nfoo-bar\ncafé\ncan't\n")
        self.assertEqual(self.entropy(result), 1.0)
        for password in result.stdout.splitlines()[:20]:
            self.assertIn(password, ("Apple", "Berry"))

    def test_bundled_dictionary_from_other_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = subprocess.run(
                [sys.executable, str(ROOT / "xkcdpass.py"), "-N", "1", "-D"],
                cwd=tmp, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn(str(ROOT / "xkcdpass.txt"), result.stderr)

    def test_missing_explicit_dictionary(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = self.run_cli("-d", str(pathlib.Path(tmp) / "missing.txt"))
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("dictionary file not found", result.stderr)

    def test_templates(self):
        for template in ("STD", "WSE", "ALT", "STR"):
            with self.subTest(template=template):
                result = self.run_cli("-t", template, "-N", "5", "-S")
                self.assertGreater(self.entropy(result), 0)
                passwords = result.stdout.splitlines()[:5]
                self.assertEqual(len(passwords), 5)
                if template == "WSE":
                    self.assertTrue(all(len(p) >= 16 for p in passwords))

    def test_std_entropy(self):
        result = self.run_cli("-t", "STD", "-N", "1", "-S")
        words = (ROOT / "xkcdpass.txt").read_text().splitlines()
        eligible = {w.strip().casefold() for w in words
                    if 4 <= len(w.strip()) <= 6 and w.strip().isascii() and w.strip().isalpha()}
        self.assertRegex(result.stdout.splitlines()[0], r"[^A-Za-z0-9]\d{3}[^A-Za-z0-9]$")
        expected = 3 * math.log2(len(eligible)) + math.log2(1000 * 11 * 9)
        self.assertAlmostEqual(self.entropy(result), expected, delta=0.051)

    def test_biased_symbol_alphabet(self):
        result = self.run_cli("-N", "1", "-n", "1", "-s", "!!?",
                              "-P", "0", "-x", "0", "-X", "0", "-S",
                              words="apple\nberry\n")
        self.assertAlmostEqual(self.entropy(result), 1 + math.log2(1.5), delta=0.051)

    def test_adaptive_padding(self):
        args = ("-N", "1", "-n", "1", "-s", "", "-P", "0",
                "-T", "adapt", "-C", "!?", "-S")
        self.assertEqual(self.entropy(self.run_cli(*args, "-l", "5", words="apple\n")), 0)
        self.assertEqual(self.entropy(self.run_cli(*args, "-l", "8", words="apple\n")), 1)

    def test_adaptive_padding_minimum_uses_longest_eligible_words(self):
        result = self.run_cli("-t", "WSE", "-N", "1", "-v",
                              words="apple\napples\n")
        self.assertAlmostEqual(self.entropy(result), 2 + math.log2(100 * 9), delta=0.051)

    def test_empty_adaptive_alphabet_requires_all_words_to_meet_target(self):
        too_short = self.run_cli("-t", "WSE", "-C", "", words="apple\napples\n")
        self.assertEqual(too_short.returncode, 2)
        self.assertIn("--paddingchars", too_short.stderr)
        self.assertEqual(too_short.stdout, "")
        long_enough = self.run_cli("-t", "WSE", "-C", "", words="apples\n")
        self.assertEqual(long_enough.returncode, 0, long_enough.stderr)
        self.assertTrue(all(len(word) == 16 for word in long_enough.stdout.splitlines()))

    def test_weak_dictionary_warning_keeps_passwords_on_stdout(self):
        result = self.run_cli("-N", "1", words="apple\n")
        self.assertEqual(result.returncode, 0)
        self.assertIn("Minimum entropy is 16.6 bits", result.stderr)
        self.assertEqual(len(result.stdout.splitlines()), 1)
        strong = self.run_cli("-N", "1", "-t", "STR")
        self.assertEqual(strong.returncode, 0)
        self.assertEqual(strong.stderr, "")

    def test_cli_alphabets_reject_controls_and_line_breaks(self):
        for option in ("--separators", "--paddingchars"):
            for character in ("\n", "\r", "\t", "\x1b", "\x85", "\u2028", "\u2029"):
                with self.subTest(option=option, character=character):
                    result = self.run_cli("-N", "1", option, "!" + character)
                    self.assertEqual(result.returncode, 2)
                    self.assertEqual(result.stdout, "")
                    self.assertIn(option, result.stderr)
                    self.assertIn("control characters and line breaks", result.stderr)

        result = self.run_cli("-N", "3", "-s", " ", "-C", "é", words="apple\n")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len(result.stdout.splitlines()), 3)
        self.assertTrue(all(" " in word and "é" in word for word in result.stdout.splitlines()))

    def test_no_separator_corrects_ambiguous_word_boundaries(self):
        result = self.run_cli("-n", "2", "-s", "", "-c", "lower", "-P", "0",
                              "-C", "", "-v", words="aaaa\naaaaa\n")
        self.assertEqual(self.entropy(result), 1.0)

    def test_invalid_dictionary_encoding(self):
        result = self.run_cli(words=b"\xff\n")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Could not read dictionary as UTF-8", result.stderr)
        self.assertNotIn("Traceback", result.stderr)

    def test_invalid_arguments(self):
        for args in (("-N", "0"), ("-n", "-1"), ("-m", "0"),
                     ("-m", "8", "-M", "4"), ("-P", "-1")):
            with self.subTest(args=args):
                result = self.run_cli(*args)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("error:", result.stderr.lower())

    def test_empty_dictionary(self):
        result = self.run_cli(words="cat\n")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("No eligible dictionary words", result.stderr)

if __name__ == "__main__":
    unittest.main()
