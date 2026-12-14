#!/usr/bin/env python3
import secrets
import os
import argparse
import math
import sys
import unicodedata

# Instantiate Cryptographically Secure PRNG using SystemRandom
rng = secrets.SystemRandom()

DEBUG = False
VERBOSE = False
SHOW_STRENGTH = False
PASSPHRASE_ENTROPY_TARGET = 56

def set_template_vals(template):
  global num_words, word_len_min, word_len_max, case_trans
  global separators, pad_digits_pre, pad_digits_post
  global padding_type, pad_to_length, padding_chars
  global padding_chars_pre, padding_chars_post
  match template:
    case 'STD':
      num_words          = 3
      word_len_min       = 4
      word_len_max       = 6
      case_trans         = "capitalize"
      separators         = "@%^&*_+~?'/"
      pad_digits_pre     = 0
      pad_digits_post    = 3
      padding_type       = "fixed"
      pad_to_length      = 0
      padding_chars      = "!@$%^&=~?"
      padding_chars_pre  = 1
      padding_chars_post = 1
    case 'WSE':
      num_words          = 2
      word_len_min       = 5
      word_len_max       = 6
      case_trans         = "capitalize"
      separators         = "!#$^*-_=+"
      pad_digits_pre     = 0
      pad_digits_post    = 2
      padding_type       = "adapt"
      pad_to_length      = 16
      padding_chars      = "!#$^*=+"
      padding_chars_pre  = 0
      padding_chars_post = 0
    case 'ALT':
      num_words          = 3
      word_len_min       = 4
      word_len_max       = 6
      case_trans         = "capitalize"
      separators         = ""
      pad_digits_pre     = 2
      pad_digits_post    = 0
      padding_type       = "fixed"
      pad_to_length      = 0
      padding_chars      = "!@$%^&*+=~?"
      padding_chars_pre  = 0
      padding_chars_post = 2
    case 'STR':
      num_words          = 3
      word_len_min       = 5
      word_len_max       = 9
      case_trans         = "capitalize"
      separators         = "!@$%^&*-_+=|~?"
      pad_digits_pre     = 3
      pad_digits_post    = 3
      padding_type       = "fixed"
      pad_to_length      = 0
      padding_chars      = "!@$%^&*_+=~?"
      padding_chars_pre  = 2
      padding_chars_post = 2
    case _:
      print("The preset '" + template + "' is not valid. Proceeding with the 'STD' preset...")
      set_template_vals('STD')

def set_case_trans(case_trans, wordlist):
  new_wordlist = []
  match case_trans:
    case 'alternating':
      t = 0
      for word in wordlist:
        if t == 1:
          new_word = word.upper()
          t = 0
        else:
          new_word = word.lower()
          t = 1
        new_wordlist.append(new_word)
    case 'upper':
      for word in wordlist:
        new_word = word.upper()
        new_wordlist.append(new_word)
    case 'lower':
      for word in wordlist:
        new_word = word.lower()
        new_wordlist.append(new_word)
    case 'random':
      for word in wordlist:
        new_word = ""
        for letter in word:
          docap = rng.choice('01')
          if docap == '0':
            new_word = new_word + letter.lower()
          else:
            new_word = new_word + letter.upper()
        new_wordlist.append(new_word)
    case 'capitalize':
      for word in wordlist:
        new_word = word.capitalize()
        new_wordlist.append(new_word)
    case 'as-is':
      new_wordlist = wordlist
  return new_wordlist

def get_separator(separators):
  separator = rng.choice(separators)
  return separator

def get_pad_char(padding_chars):
  padding_char = rng.choice(padding_chars)
  return padding_char

def get_pad_digits(num):
  count = 1
  new_string = ""
  while count <= num:
    new_num = rng.choice('0123456789')
    new_string = new_string + new_num
    count += 1
  return new_string

def find_dict():
  common_word_files = [os.path.join(os.path.dirname(os.path.realpath(__file__)), "xkcdpass.txt"),
                       "/usr/share/dict/xkcdpass.txt",
                       "/usr/share/cracklib/cracklib-dict",
                       "/usr/share/dict/words"]
  for file in common_word_files:
    if os.path.isfile(file):
      return file

def get_wordlist(dictionary, word_len_min, word_len_max):
  if word_len_min < 1:
    sys.stderr.write("ERROR:The minimum length cannot be 0\n")
    sys.exit(1)
  words = []
  seen = set()
  try:
    with open(dictionary, encoding="utf-8-sig") as wordlist:
      for line in wordlist:
        word = line.strip()
        if word.isascii() and word.isalpha() and word_len_min <= len(word) <= word_len_max:
          key = word.casefold()
          if key not in seen:
            seen.add(key)
            words.append(word)
  except (OSError, UnicodeError) as error:
    sys.exit(f"ERROR: Could not read dictionary as UTF-8: {dictionary} ({error})")
  if not words:
    sys.exit('ERROR: No eligible dictionary words')
  return words


def symbol_entropy(symbols):
  return math.log2(len(symbols) / max(symbols.count(char) for char in set(symbols)))


def password_alphabet(value):
  if any(unicodedata.category(char) in {"Cc", "Zl", "Zp"} for char in value):
    raise argparse.ArgumentTypeError("control characters and line breaks are not allowed")
  return value


def get_crypto_value(words):
  # Bound the probability of the most likely output under the selected scheme.
  lengths = {len(word) for word in words}
  longest_body = num_words * (max(lengths) + bool(separators))
  longest_body += pad_digits_pre + pad_digits_post + bool(pad_digits_pre and separators)
  adaptive_padding = padding_type == 'adapt' and bool(padding_chars)
  always_padded = (longest_body < pad_to_length if adaptive_padding
                   else padding_type == 'fixed' and bool(padding_chars_pre or padding_chars_post))
  strength = num_words * math.log2(len(words))
  strength += (pad_digits_pre + pad_digits_post) * math.log2(10)

  letter_separator = any(char.isascii() and char.isalpha() for char in separators)
  letter_padding = adaptive_padding and any(char.isascii() and char.isalpha() for char in padding_chars)
  if letter_separator or letter_padding:
    # Condition on the separator and padding draws when they can look like words.
    # Adaptive padding can hide the total word length, leaving all lengths unknown.
    unknown_lengths = num_words if adaptive_padding else num_words - 1
  else:
    if separators:
      strength += symbol_entropy(separators)
    if always_padded and padding_chars:
      strength += symbol_entropy(padding_chars)
    unknown_lengths = (num_words - 1 if not separators and case_trans != 'capitalize' else 0)
  return max(0, strength - unknown_lengths * math.log2(len(lengths)))


parser = argparse.ArgumentParser( prog = 'xkcdpass.py',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        description = '''xkcdpass.py uses a dictionary to generate stong but memorable passwords.''',
        epilog = '''Examples:
          xkcdpass.py --passcount 3 --numwords 3  \\
                      --minlength 4 --maxlength 6 \\
                      --casetransform capitalize  \\
                      --separators "@%^&*_+~?'/"    \\
                      --paddigitspre 0            \\
                      --paddigitspost 3           \\
                      --paddingtype fixed         \\
                      --paddingchars '!@$%^&=~?'  \\
                      --padtolength 0             \\
                      --padcharspre 1             \\
                      --padcharspost 1

          xkcdpass.py -t STD

          xkcdpass.py

These commands use the default STD format. Command-line options override
template settings. The first example explicitly generates three passwords.''')
parser.add_argument("-d", "--dictionary",
                    type=str,
                    help="optional wordlist (one word per line)",
                    metavar="PATH")
parser.add_argument("--wordlist", choices=["original", "expanded"], default=None,
                    help="Select bundled dictionary (default: original)")
parser.add_argument("-t", "--template",
                    type=str,
                    choices=['STD', 'WSE', 'ALT', 'STR'],
                    help="Use a predefined template [STD|WSE|ALT|STR]",
                    metavar="VAL")
parser.add_argument("-N", "--passcount",
                    default = 3,
                    type=int,
                    help="Number of password options to return",
                    metavar="NUM")
parser.add_argument("-n", "--numwords",
                    type=int,
                    help="Number of words in password",
                    metavar="NUM")
parser.add_argument("-m", "--minlength",
                    type=int,
                    help="Minumum length of words",
                    metavar="NUM")
parser.add_argument("-M", "--maxlength",
                    type=int,
                    help="Maximum length of words",
                    metavar="NUM")
parser.add_argument("-c", "--casetransform",
                    type=str,
                    choices=['alternating', 'upper', 'lower', 'random', 'capitalize', 'as-is'],
                    help="Method: [alternating|upper|lower|random|capitalize|as-is]",
                    metavar="VAL")
parser.add_argument("-s", "--separators",
                    type=password_alphabet,
                    help="One or more characters used as a separator",
                    metavar="STRING")
parser.add_argument("-p", "--paddigitspre",
                    type=int,
                    help="Number of padding digits at the start of the password",
                    metavar="NUM")
parser.add_argument("-P", "--paddigitspost", 
                    type=int,
                    help="Number of padding digits at the end of the password",
                    metavar="NUM")
parser.add_argument("-T", "--paddingtype",
                    type=str,
                    choices=['adapt', 'fixed'],
                    help="Select the padding characters type: [adapt|fixed]",
                    metavar="VAL")
parser.add_argument("-C", "--paddingchars", 
                    type=password_alphabet,
                    help="One or more characters used for pre or post padding",
                    metavar="STRING")
parser.add_argument("-l", "--padtolength",
                    type=int,
                    help="Length of final password if using adapt pad type",
                    metavar="NUM")
parser.add_argument("-x", "--padcharspre",
                    type=int,
                    help="Number of padding chars at the start of the password",
                    metavar="NUM")
parser.add_argument("-X", "--padcharspost",
                    type=int,
                    help="Number of padding chars at the end of the password",
                    metavar="NUM")
parser.add_argument("-v", "--verbose",
                    help="Print the minimum entropy estimate for the selected scheme",
                    action="store_true")
parser.add_argument("-D", "--debug",
                    help="Print debug messages to stderr.",
                    action="store_true")
parser.add_argument("-S", "--strength",
                    help="Show random-choice entropy estimate for a known scheme.",
                    action="store_true")
args = parser.parse_args()

if args.dictionary is not None and args.wordlist is not None:
  parser.error("--dictionary and --wordlist cannot be combined")
if args.dictionary is not None:
  dictionary = args.dictionary
elif args.wordlist == "expanded":
  dictionary = os.path.join(os.path.dirname(os.path.realpath(__file__)), "xkcdpass-expanded.txt")
else:
  dictionary = find_dict()
if not dictionary or not os.path.isfile(dictionary):
  parser.error("dictionary file not found; specify a valid path with --dictionary")

# Arguments should override templates, so just
# get set the template values right off the bat
if args.template:
  template = args.template
else:
  template = 'STD'
set_template_vals(template)

if args.passcount is not None:
  passcount = args.passcount

if args.numwords is not None:
  num_words = args.numwords

if args.minlength is not None:
  word_len_min = args.minlength

if args.maxlength is not None:
  word_len_max = args.maxlength

if args.casetransform is not None:
  case_trans = args.casetransform

if args.separators is not None:
  separators = args.separators

if args.paddigitspre is not None:
  pad_digits_pre = args.paddigitspre

if args.paddigitspost is not None:
  pad_digits_post = args.paddigitspost

if args.paddingtype is not None:
  padding_type = args.paddingtype

if args.padtolength is not None:
  pad_to_length = args.padtolength

if args.paddingchars is not None:
  padding_chars = args.paddingchars

if args.padcharspre is not None:
  padding_chars_pre = args.padcharspre

if args.padcharspost is not None:
  padding_chars_post = args.padcharspost

if args.verbose:
  VERBOSE = True

if args.debug:
  DEBUG = True

if args.strength:
  SHOW_STRENGTH = True

if passcount < 1 or num_words < 1:
  parser.error("passcount and numwords must be positive")
if word_len_min < 1 or word_len_max < word_len_min:
  parser.error("invalid word length range")
if min(pad_digits_pre, pad_digits_post, pad_to_length,
       padding_chars_pre, padding_chars_post) < 0:
  parser.error("padding values cannot be negative")

if DEBUG == 1:
  sys.stderr.write("Selected dictionary is: " + dictionary + ".\n")
  sys.stderr.write("Selected template is: " + template + ".\n")
  sys.stderr.write("passcount is: " + str(passcount) + "\n")
  sys.stderr.write("num_words is: " + str(num_words) + ".\n")
  sys.stderr.write("word_len_min is: " + str(word_len_min) + ".\n")
  sys.stderr.write("word_len_max is: " + str(word_len_max) + ".\n")
  sys.stderr.write("case_trans is: " + case_trans  + ".\n")
  sys.stderr.write("separators is: " + separators + ".\n")
  sys.stderr.write("pad_digits_pre is: " + str(pad_digits_pre) + ".\n")
  sys.stderr.write("pad_digits_post is: " + str(pad_digits_post) + ".\n")
  sys.stderr.write("padding_type is: " + padding_type + ".\n")
  sys.stderr.write("pad_to_length is: " + str(pad_to_length) + ".\n")
  sys.stderr.write("padding_chars is: " + padding_chars + ".\n")
  sys.stderr.write("padding_chars_pre is: " + str(padding_chars_pre) + ".\n")
  sys.stderr.write("padding_chars_post is: " + str(padding_chars_post) + ".\n\n")

words = get_wordlist(dictionary, word_len_min, word_len_max)
if padding_type == 'adapt' and not padding_chars:
  shortest_body = num_words * (min(map(len, words)) + bool(separators))
  shortest_body += pad_digits_pre + pad_digits_post + bool(pad_digits_pre and separators)
  if shortest_body < pad_to_length:
    parser.error("--paddingchars must contain a character to reach --padtolength")

entropy = get_crypto_value(words)
if entropy < PASSPHRASE_ENTROPY_TARGET:
  print(f"WARNING: Minimum entropy is {entropy:.1f} bits, below the "
        f"{PASSPHRASE_ENTROPY_TARGET}-bit target. Consider more words or a larger dictionary.",
        file=sys.stderr)

pcount = 1
while pcount <= passcount:

  # Wordlist
  wordlist = [rng.choice(words) for _ in range(num_words)]
  pcount += 1
  transwordlist = set_case_trans(case_trans, wordlist)

  # Separators
  if len(separators) > 1:
    separator = get_separator(separators)
  elif len(separators) == 1:
    separator = separators
  else:
    separator = ""

  # Padding Digits
  padnumpre = ""
  padnumpost = ""
  if pad_digits_pre > 0:
    padnumpre = get_pad_digits(pad_digits_pre) + separator
  if pad_digits_post > 0:
    padnumpost = get_pad_digits(pad_digits_post)

  # Padding Characters
  if len(padding_chars) > 1:
    padchar = get_pad_char(padding_chars)
  elif len(padding_chars) == 1:
    padchar = padding_chars
  else:
    padchar = ""

  # Padding Type
  padpre = ""
  padpost = ""
  if padding_type == 'fixed':
    if padding_chars_pre != 0:
      count = 0
      while count < padding_chars_pre:
        padpre = padpre + padchar
        count += 1
    if padding_chars_post != 0:
      count = 0
      while count < padding_chars_post:
        padpost = padpost + padchar
        count += 1

  # Genrate the outword now before adapt padding
  tempout = ""
  rounds = len(transwordlist)
  count = 0
  while count < rounds:
    tempout = tempout + transwordlist[count] + separator
    count += 1
  tempout = padpre + padnumpre + tempout + padnumpost + padpost

  # padding_type == 'adapt'
  if padding_type == 'adapt':
    padpost=""
    curlength = len(tempout)
    if curlength < pad_to_length:
      rounds = (pad_to_length - curlength)
      count = 0
      while count < rounds:
        padpost = padpost + padchar
        count += 1
    tempout = tempout + padpost
  print(tempout)
if VERBOSE or SHOW_STRENGTH:
  print(f"\nRandom-choice entropy estimate: min {entropy:.1f} bits for the selected scheme.")

if SHOW_STRENGTH:
  print("Estimate assumes the attacker knows the dictionary and scheme.")
