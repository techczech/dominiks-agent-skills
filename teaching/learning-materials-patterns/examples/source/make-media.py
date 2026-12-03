
"""Regenerate the original CC0 demo recordings, timings and artwork."""
import json
from pathlib import Path
import subprocess
import tempfile
import wave

from PIL import Image, ImageDraw, ImageFont

SOURCE = Path(__file__).resolve().parent
MEDIA = SOURCE.parent / "media"
MATERIAL = json.loads((SOURCE / "material.md").read_text().split("---", 2)[1])


def run(*arguments):
    subprocess.run(arguments, check=True, stdout=subprocess.DEVNULL)


def combine(paths, target):
    with wave.open(str(target), "wb") as out:
        out.setparams((1, 2, 22050, 0, "NONE", "not compressed"))
        for path in paths:
            with wave.open(str(path), "rb") as part:
                out.writeframes(part.readframes(part.getnframes()))


def speech(scratch, stem, units, voice, rate, melodic=False):
    paths = []
    cues = []
    offset = 0.0
    for index, unit in enumerate(units):
        raw = scratch / f"{stem}-{index}-raw.wav"
        line = scratch / f"{stem}-{index}.wav"
        text = unit["text"].replace("v 8 ", "v osm ")
        pitch = str([45, 61, 53, 39][index % 4]) if melodic else "49"
        run("espeak-ng", "-v", unit.get("voice", voice), "-s", str(rate),
            "-p", pitch, "-w", str(raw), text)
        voice_audio = ["-i", str(raw)]
        filters = ["-af", "apad=pad_dur=0.35"]
        if melodic:
            frequency = [261, 330, 392, 261][index % 4]
            voice_audio += ["-f", "lavfi", "-i", f"sine=frequency={frequency}:sample_rate=22050"]
            filters = ["-filter_complex", "[1:a]volume=0.16[t];[0:a][t]amix=duration=first:normalize=0,apad=pad_dur=0.5"]
        run("ffmpeg", "-loglevel", "error", "-y", *voice_audio, *filters, "-ac", "1", "-ar", "22050", str(line))
        with wave.open(str(line), "rb") as audio:
            duration = audio.getnframes() / audio.getframerate()
        cues.append(dict(**unit, start=round(offset, 3), end=round(offset + duration, 3)))
        offset += duration
        paths.append(line)
    wav = scratch / f"{stem}.wav"
    combine(paths, wav)
    run("ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-b:a", "48k", str(MEDIA / f"{stem}.mp3"))
    return cues, paths


def timestamp(seconds):
    millis = round(seconds * 1000)
    return f"00:{millis // 60000:02}:{millis // 1000 % 60:02}.{millis % 1000:03}"


def video(scratch, units):
    cues, audio = speech(scratch, "compass-narration", units, "en-gb", 146)
    font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 42)
    small = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 23)
    frames = []
    vtt = ["WEBVTT", ""]
    for index, (unit, voice) in enumerate(zip(cues, audio)):
        image = Image.new("RGB", (720, 406), ("#193a34", "#293b4d", "#4b3129")[index])
        draw = ImageDraw.Draw(image)
        draw.ellipse((95, 76, 290, 271), outline="#b8cfa7", width=4)
        draw.line((192, 86, 192, 261), fill="#b8cfa7", width=2)
        points = [(192, 105), (215, 180), (192, 168), (169, 180)]
        if index == 2:
            points = [(251, 115), (213, 189), (192, 171), (184, 149)]
        draw.polygon(points, fill="#ffc281")
        draw.text((182, 42), "N", font=small, fill="#fff7da")
        first, *rest = unit["title"].split(" ")
        title = first + " " + rest[0] + "\n" + " ".join(rest[1:]) if len(rest) > 2 else unit["title"]
        draw.multiline_text((332, 106), title, font=font, fill="#fff7da", spacing=9)
        draw.text((92, 309), ("A free needle", "Align the north arrows", "Check for nearby steel")[index],
                  font=small, fill="#fff7da")
        still = scratch / f"frame-{index}.png"
        image.save(still)
        if index == 0:
            image.save(MEDIA / "compass.png")
        frames.append(still)
        vtt.extend([f"{timestamp(unit['start'])} --> {timestamp(unit['end'])}", unit["text"], ""])
    concat = scratch / "concat.txt"
    concat.write_text("".join(
        f"file '{path.name}'\nduration {unit['end'] - unit['start']:.3f}\n"
        for path, unit in zip(frames, cues)) + f"file '{frames[-1].name}'\n")
    run("ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(concat),
        "-i", str(scratch / "compass-narration.wav"), "-r", "25", "-pix_fmt", "yuv420p",
        "-c:v", "libx264", "-crf", "24", "-c:a", "aac", "-b:a", "48k",
        "-shortest", "-movflags", "+faststart", str(MEDIA / "compass.mp4"))
    (MEDIA / "compass.vtt").write_text("\n".join(vtt))
    (MEDIA / "compass-narration.mp3").unlink()
    return cues


def thumbnails():
    bus = Image.new("RGB",(480,240),"#293b4d")
    drawing = ImageDraw.Draw(bus)
    drawing.rounded_rectangle((94,55,389,172), 23, fill="#f4d9a9")
    for x in (116,187,258,329):
        drawing.rounded_rectangle((x,69,x+47,119), 6, fill="#54747a")
    for x in (148,321):
        drawing.ellipse((x-18,150,x+18,186), fill="#121f23")
    bus.save(MEDIA / "bus.png")
    morning = Image.new("RGB",(480,240),"#38594b")
    drawing = ImageDraw.Draw(morning)
    drawing.ellipse((305,28,403,126),fill="#ffcb75")
    drawing.polygon([(0,194),(140,95),(310,210),(480,127),(480,240),(0,240)],fill="#88a07e")
    drawing.polygon([(0,230),(185,153),(400,231),(480,193),(480,240),(0,240)],fill="#b9cda1")
    morning.save(MEDIA / "morning.png")


def main():
    with tempfile.TemporaryDirectory(dir=SOURCE) as directory:
        scratch = Path(directory)
        all_cues = {}
        song = [dict(id=line["id"], text=" ".join(word[0] for word in line["words"]))
                for line in MATERIAL["song"]]
        all_cues["cz"], _ = speech(scratch, "cz", song, "cs", 127)
        all_cues["rhythm"], _ = speech(scratch, "rhythm", song, "cs", 104, melodic=True)
        for language in ("cs", "en"):
            units = [dict(id=pair["id"], index=index, text=sentence)
                     for pair in MATERIAL["pairs"] for index, sentence in enumerate(pair[language])]
            name = f"bilingual-{language}"
            all_cues[name], _ = speech(scratch, name, units, "cs" if language == "cs" else "en-gb", 142)
        units = [dict(id=line["id"], text=line["text"], voice=line["voice"])
                 for line in MATERIAL["dialogue"]]
        all_cues["dialogue"], _ = speech(scratch, "dialogue", units, "en", 145)
        sample = [{"id": "audition", "text": MATERIAL["dialogue"][0]["text"]}]
        all_cues["audition-a"], _ = speech(scratch, "audition-a", sample, "en-us+f3", 145)
        all_cues["audition-b"], _ = speech(scratch, "audition-b", sample, "en-gb+m3", 125)
        # One take, with deliberately no segment timings: cue-free fallback in the reader.
        speech(scratch, "continuous", [{"id":"whole","text":" ".join(item["text"] for item in song)}], "cs", 139)
        all_cues["video"] = video(scratch, MATERIAL["video"])
        thumbnails()
        (SOURCE / "timings.json").write_text(json.dumps(all_cues, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
