#!/usr/bin/env python3
"""Check that every initialism in a take was spoken as its letters, by sound.
A speech recogniser writes "A I", "ay-why" and "eye-eye" all as "AI", so its transcript cannot show this. This reads the IPA from
voice-src/phonemes.py and counts, per take, the letter sequences its spoken text asks for.
usage: python3 voice-src/check-initialisms.py <phonemes.json> <jobs.json>      (phonemes.json from: uv run voice-src/phonemes.py <wavs> --json out.json)
Prints one line per take that has an initialism: expected and heard counts, and FAIL when any is short."""
import sys, json, os, re

# spoken spelling in jobs.json -> IPA the letters should produce (espeak set, as the wav2vec2 model writes it)
LETTERS = {
    'A-I': r'eɪ aɪ',
    'G P T': r'dʒ iː p iː t iː',
    'G-P-T': r'dʒ iː p iː t iː',
    'A G I': r'eɪ dʒ iː aɪ',
    'A-G-I': r'eɪ dʒ iː aɪ',
    'U S': r'j uː ɛ s',
    'I P O': r'aɪ p iː oʊ',
    'A P I': r'eɪ p iː aɪ',
    'M I T': r'ɛ m aɪ t iː',
}
ph = json.load(open(sys.argv[1])); jobs = {j['name']: j['text'] for j in json.load(open(sys.argv[2]))}
bad = 0
for path, v in sorted(ph.items()):
    name = re.sub(r'-(try|r|t)\d+$', '', os.path.splitext(os.path.basename(path))[0])
    text = jobs.get(name)
    if text is None: continue
    rows = []
    for spelt, ipa in LETTERS.items():
        want = len(re.findall(r'(?<![\w-])' + re.escape(spelt) + r'(?![\w-])', text))
        if not want: continue
        got = len(re.findall(ipa, v['ipa']))
        rows.append(f'{spelt} {got}/{want}')
        if got < want: bad += 1; rows[-1] += ' SHORT'
    if rows: print(f"{os.path.basename(path)[:-4]:26} {'  '.join(rows)}{'  FAIL' if 'SHORT' in ' '.join(rows) else ''}")
print(f'{bad} short count(s)')
sys.exit(1 if bad else 0)
