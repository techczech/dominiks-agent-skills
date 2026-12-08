# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "transformers[torch,audio] @ git+https://github.com/huggingface/transformers",
#   "accelerate",
# ]
# ///
"""Word times for narration whose script you already know (TTS), by forced alignment with Cohere Transcribe 2:
the model times the script's own words against the audio, with no transcription step to disagree with it.
usage: uv run scripts/align-script.py audio/voice.wav script.json words.json [--lang en] [--offset 0]

  script.json  [ "paragraph for scene 1", ... ]  or  [ { "cap": "..." }, ... ]  (also "text"); one entry per scene,
               in the order spoken. Write numbers as the voice says them if the TTS expands them ("twenty").
  words.json   { scenes: [[{w,s,e}, ...], ...], words: [flat list] }, the same as align-words.mjs writes:
               feed `words` to plan-from-timings.mjs / cleanCaptions, `scenes` to your per-scene cues.
  --lang       en (default), ar de el es fr it ja ko nl pl pt vi zh. Czech and other languages: transcribe with
               `transcribe-words.py --lang cs` and align with `node tools/align-words.mjs` instead.

Stops if any script word cannot be placed in the audio (extra or missing speech): retake or fix the script.
"""
import json, sys

COHERE = {"ar", "de", "el", "en", "es", "fr", "it", "ja", "ko", "nl", "pl", "pt", "vi", "zh"}

args = sys.argv[1:]
opts = {"--lang": "en", "--offset": "0"}
for k in list(opts):
    if k in args:
        i = args.index(k); opts[k] = args[i + 1]; del args[i:i + 2]
if len(args) != 3:
    sys.exit(__doc__)
audio, script_path, out_path = args
lang, offset = opts["--lang"], float(opts["--offset"])
if lang not in COHERE:
    sys.exit(f"Cohere Transcribe 2 doesn't cover '{lang}': use transcribe-words.py --lang {lang} + align-words.mjs")

raw = json.load(open(script_path, encoding="utf-8"))
texts = [x if isinstance(x, str) else (x.get("cap") or x.get("text") or "") for x in raw]
scene_words = [t.split() for t in texts]

import torch
from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor

mid = "CohereLabs/cohere-transcribe-2.0"
dev = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")
dtype = torch.float32 if dev == "cpu" else torch.float16
proc = AutoProcessor.from_pretrained(mid)
model = AutoModelForSpeechSeq2Seq.from_pretrained(mid, dtype=dtype).to(dev)
inp = proc.apply_transcription_request(audio, language=lang).to(dev, dtype=model.dtype)
with torch.inference_mode():
    enc = model.model.encoder(inp["input_features"], attention_mask=inp["attention_mask"], output_hidden_states=True)
    logits = model.get_alignment_logits(enc, inp["input_features"], inp["attention_mask"])
ts = proc.align_word_timestamps(" ".join(w for s in scene_words for w in s), logits, inp["attention_mask"],
                                language=lang, audio_chunk_index=inp["audio_chunk_index"])
if ts.get("unaligned_words"):
    sys.exit(f"could not place in the audio: {ts['unaligned_words']} ({ts.get('alignment_error', '')}). "
             "The audio has extra or missing speech: retake or fix the script.")
timed = ts["chunks"]
flat_script = [w for s in scene_words for w in s]
if len(timed) != len(flat_script):
    sys.exit(f"the script has {len(flat_script)} words, the alignment {len(timed)}: check the script text")

scenes, k = [], 0
for words in scene_words:
    scene = []
    for w in words:  # display words keep the script's spelling; times come from the audio
        s, e = timed[k]["timestamp"]; k += 1
        scene.append({"w": w, "s": round(s + offset, 2), "e": round(e + offset, 2)})
    scenes.append(scene)
json.dump({"scenes": scenes, "words": [w for s in scenes for w in s]}, open(out_path, "w"), indent=1, ensure_ascii=False)
print(len(scenes), "scenes", k, "words aligned (Cohere Transcribe 2)")
