#!/usr/bin/env python3
"""Recipe video from the dish photo: title, ingredients and steps on screen, optionally narrated.

Usage: render-recipe-video.py OUT_DIR RECIPE_ID... [--voice model.onnx]
Needs ffmpeg and Pillow; narration also needs piper-tts and a Piper voice.
"""
import argparse, json, subprocess, tempfile, wave
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "node_modules/@expo-google-fonts"
TITLE = FONTS / "caudex/700Bold/Caudex_700Bold.ttf"
BODY = FONTS / "nunito-sans/600SemiBold/NunitoSans_600SemiBold.ttf"
BOLD = FONTS / "nunito-sans/700Bold/NunitoSans_700Bold.ttf"
W, H, FPS, FADE = 1280, 720, 30, 0.5
PURPLE, INK = (156, 39, 176), (28, 27, 31)


def font(path, size):
    return ImageFont.truetype(str(path), size)


def wrap(draw, text, face, width):
    lines, line = [], ""
    for word in text.split():
        candidate = f"{line} {word}".strip()
        if draw.textlength(candidate, font=face) > width and line:
            lines.append(line)
            line = word
        else:
            line = candidate
    return lines + [line]


def card(label, text, face_path, size, box_width=1220):
    """Transparent layer with a white caption card at the bottom; the text shrinks to fit."""
    layer = Image.new("RGBA", (W, H))
    draw = ImageDraw.Draw(layer)
    while True:
        face = font(face_path, size)
        lines = [l for part in text.split("\n") for l in wrap(draw, part, face, box_width - 80)]
        line_height = int(size * 1.35)
        height = 112 + line_height * len(lines)
        if height <= H - 40 or size <= 36:
            break
        size -= 2
    left, top = (W - box_width) // 2, H - height - 20
    draw.rounded_rectangle((left, top, left + box_width, top + height), 32, fill=(255, 255, 255, 244))
    draw.text((left + 40, top + 26), label.upper(), font=font(BOLD, 36), fill=PURPLE)
    for i, line in enumerate(lines):
        draw.text((left + 40, top + 80 + i * line_height), line, font=face, fill=INK)
    return layer


def moving(photo, index, progress):
    """A slow zoom or pan over the photo; each scene frames a different part of the dish."""
    moves = [((.5, .5, 1.0), (.5, .5, 1.18)), ((.35, .55, 1.35), (.6, .5, 1.35)),
             ((.62, .4, 1.5), (.5, .55, 1.2)), ((.5, .65, 1.25), (.45, .4, 1.45))]
    (x0, y0, z0), (x1, y1, z1) = moves[index % len(moves)]
    t = progress * progress * (3 - 2 * progress)
    x, y, z = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t
    crop_w = photo.width / z
    crop_h = crop_w * H / W
    left = min(max(x * photo.width - crop_w / 2, 0), photo.width - crop_w)
    top = min(max(y * photo.height - crop_h / 2, 0), photo.height - crop_h)
    return photo.resize((W, H), Image.BICUBIC, box=(left, top, left + crop_w, top + crop_h))


def steps_of(recipe):
    for section in recipe["preparation"]:
        for block in section["blocks"]:
            yield from [block["text"]] if block["type"] == "paragraph" else block["steps"]


def speak(voice, text, path):
    with wave.open(str(path), "wb") as out:
        voice.synthesize_wav(text.replace("ºC", " graus"), out)
    with wave.open(str(path)) as spoken:
        return spoken.getnframes() / spoken.getframerate()


def render(recipe, photo_path, out_path, voice):
    photo = Image.open(photo_path).convert("RGB")
    dim = ImageEnhance.Brightness(photo.filter(ImageFilter.GaussianBlur(6))).enhance(.55)
    items = [item for section in recipe["ingredients"] for item in section["items"]]
    steps = list(steps_of(recipe))
    # Five to a screen, so that they can be read on a phone.
    pages = [items[i:i + 5] for i in range(0, len(items), 5)]
    # (background, caption layer, what the narrator says, minimum seconds)
    scenes = [(photo, card("Receita", recipe["title"], TITLE, 76), recipe["title"], 3.5)]
    scenes += [(dim, card("Ingredientes", "\n".join(f"•  {item}" for item in page), BODY, 54),
                ("Vai precisar de: " if n == 0 else "") + "; ".join(page) + ".", 5) for n, page in enumerate(pages)]
    scenes += [(photo, card(f"Passo {n} de {len(steps)}", step, BODY, 54), step, len(step.split()) / 2.6 + 1.5)
               for n, step in enumerate(steps, 1)]
    scenes += [(photo, card("Pronto a servir", "Bom apetite!", TITLE, 80), "Bom apetite!", 3)]

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        durations, sounds = [], []
        for i, (_, _, narration, minimum) in enumerate(scenes):
            if voice:
                sounds.append(tmp / f"{i}.wav")
                durations.append(max(speak(voice, narration, sounds[-1]) + 1.0, 3.0))
            else:
                durations.append(minimum)
        video = out_path if not voice else tmp / "silent.mp4"
        encoder = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
             "-i", "-", "-c:v", "libx264", "-crf", "23", "-preset", "medium", "-pix_fmt", "yuv420p",
             "-movflags", "+faststart", str(video)], stdin=subprocess.PIPE)
        previous = None
        for i, ((background, layer, _, _), seconds) in enumerate(zip(scenes, durations)):
            frames = round(seconds * FPS)
            for f in range(frames):
                frame = moving(background, i, f / frames)
                frame.paste(layer, (0, 0), layer)
                if previous and f < FADE * FPS:
                    frame = Image.blend(previous, frame, f / (FADE * FPS))
                encoder.stdin.write(frame.tobytes())
            previous = frame
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("ffmpeg failed")
        if voice:
            inputs, filters = [], []
            for i, (sound, seconds) in enumerate(zip(sounds, durations)):
                inputs += ["-i", str(sound)]
                filters.append(f"[{i + 1}:a]apad=whole_dur={round(seconds * FPS) / FPS}[a{i}]")
            graph = ";".join(filters) + ";" + "".join(f"[a{i}]" for i in range(len(sounds))) + f"concat=n={len(sounds)}:v=0:a=1[a]"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), *inputs, "-filter_complex", graph,
                            "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "96k",
                            "-movflags", "+faststart", str(out_path)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    parser.add_argument("ids", nargs="+")
    parser.add_argument("--voice", type=Path)
    args = parser.parse_args()
    data = json.loads((ROOT / "assets/data/recipes.json").read_text())
    recipes = {r["id"]: r for r in (data["recipes"] if isinstance(data, dict) else data)}
    voice = None
    if args.voice:
        from piper import PiperVoice  # installed by piper-tts
        voice = PiperVoice.load(str(args.voice))
    args.out.mkdir(parents=True, exist_ok=True)
    for recipe_id in args.ids:
        out = args.out / f"{recipe_id}.mp4"
        render(recipes[recipe_id], ROOT / f"assets/images/meals/{recipe_id}.webp", out, voice)
        print(out)


if __name__ == "__main__":
    main()
