# /// script
# requires-python = ">=3.10"
# dependencies = ["transformers>=4.40", "torch", "librosa", "numpy"]
# ///
"""Phoneme transcription (IPA, espeak set) of audio files, so a spoken initialism can be checked by its sounds, not by a recogniser's spelling.
usage: uv run scripts/phonemes.py <audio>...  [--json out.json]   -> one line per file: name, IPA string (word boundaries not marked)
Model: facebook/wav2vec2-lv-60-espeak-cv-ft (decoded from its vocab directly; no phonemizer needed)."""
import sys, json, numpy as np, torch, librosa
from transformers import Wav2Vec2ForCTC, Wav2Vec2FeatureExtractor
from huggingface_hub import hf_hub_download
M = 'facebook/wav2vec2-lv-60-espeak-cv-ft'
args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
if out in args: args.remove(out)
fe = Wav2Vec2FeatureExtractor.from_pretrained(M); model = Wav2Vec2ForCTC.from_pretrained(M).eval()
vocab = {v: k for k, v in json.load(open(hf_hub_download(M, 'vocab.json'))).items()}
res = {}
for f in args:
    y, _ = librosa.load(f, sr=16000)
    with torch.no_grad(): ids = model(fe(y, sampling_rate=16000, return_tensors='pt').input_values).logits.argmax(-1)[0].tolist()
    ph, prev, frames = [], None, []
    for t, i in enumerate(ids):
        if i != prev and vocab[i] not in ('<pad>', '<s>', '</s>', '<unk>'): ph.append(vocab[i]); frames.append(round(t * 0.02, 2))
        prev = i
    res[f] = {'ipa': ' '.join(ph), 't': frames}
    print(f.split('/')[-1][:-4].ljust(22), ' '.join(ph), flush=True)
if out: json.dump(res, open(out, 'w'), ensure_ascii=False)
