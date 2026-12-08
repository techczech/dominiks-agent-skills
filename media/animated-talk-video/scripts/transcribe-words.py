# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "transformers[torch,audio] @ git+https://github.com/huggingface/transformers",
#   "accelerate",
#   "parakeet-mlx; sys_platform == 'darwin' and platform_machine == 'arm64'",
# ]
# ///
"""Word-level timings for a narration file, local. Writes the format plan-from-timings.mjs reads.
usage: uv run scripts/transcribe-words.py audio/voice.m4a words.json [--lang en]

--lang  en (default) and ar de el es fr it ja ko nl pl pt vi zh use Cohere Transcribe 2 (most accurate open
        model, by far the best on noisy rooms; whole words). Any other language, e.g. cs, uses Parakeet v3
        via MLX (Apple Silicon), which covers Czech. Pass the language: Cohere turns Czech into Polish-like text.

Synthetic narration whose script you already have: use align-script.py instead (times the script itself).
Other engines: plan-from-timings.mjs also reads Whisper-style JSON ({segments:[{words:[{word,start,end}]}]}) and
flat [{w,s,e}] lists (seconds on the audio file's clock). See ../references/inputs.md; the speech-to-text skill
compares engines.
"""
import json, re, sys

COHERE = {"ar", "de", "el", "en", "es", "fr", "it", "ja", "ko", "nl", "pl", "pt", "vi", "zh"}


def cohere_words(audio, lang):
    import torch
    from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor
    mid = "CohereLabs/cohere-transcribe-2.0"
    dev = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")
    dtype = torch.float32 if dev == "cpu" else torch.float16
    proc = AutoProcessor.from_pretrained(mid)
    model = AutoModelForSpeechSeq2Seq.from_pretrained(mid, dtype=dtype).to(dev)
    inp = proc.apply_transcription_request(audio, language=lang).to(dev, dtype=model.dtype)
    out = model.generate(**inp, return_alignment_logits=True)
    texts = proc.decode(out.sequences, skip_special_tokens=True)
    ts = proc.align_word_timestamps(texts, out.alignment_logits, inp["attention_mask"], language=lang,
                                    audio_chunk_index=inp["audio_chunk_index"])
    words = [{"w": c["text"], "s": round(c["timestamp"][0], 2), "e": round(c["timestamp"][1], 2)} for c in ts[0]["chunks"]]
    sentences, cur = [], []  # grouped into sentences, as the Parakeet route does
    for w in words:
        cur.append(w)
        if re.search(r"[.!?…]['\"”’)]*$", w["w"]):
            sentences.append(cur); cur = []
    if cur:
        sentences.append(cur)
    return [{"start": s[0]["s"], "end": s[-1]["e"], "text": " ".join(w["w"] for w in s), "words": s} for s in sentences]


def parakeet_words(audio):
    from parakeet_mlx import from_pretrained
    r = from_pretrained("mlx-community/parakeet-tdt-0.6b-v3").transcribe(audio)
    out = []
    for s in r.sentences:
        words, cur = [], None
        for t in s.tokens:
            txt = t.text
            if cur is None or txt.startswith(" "):
                if cur:
                    words.append(cur)
                cur = {"w": txt.strip(), "s": round(t.start, 2), "e": round(t.end, 2)}
            else:
                cur["w"] += txt
                cur["e"] = round(t.end, 2)
        if cur:
            words.append(cur)
        out.append({"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip(), "words": words})
    return out


args = sys.argv[1:]
lang = "en"
if "--lang" in args:
    i = args.index("--lang"); lang = args[i + 1]; del args[i:i + 2]
if len(args) != 2:
    sys.exit(__doc__)
out = cohere_words(args[0], lang) if lang in COHERE else parakeet_words(args[0])
json.dump(out, open(args[1], "w"), indent=1, ensure_ascii=False)
print(len(out), "sentences", sum(len(x["words"]) for x in out), "words",
      "(Cohere Transcribe 2)" if lang in COHERE else "(Parakeet v3)")
