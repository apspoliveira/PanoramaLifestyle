#!/usr/bin/env python3
"""One video per recipe: a Veo 3.1 Fast clip (fal.ai, paid) for each preparation step, with the step written below.

Usage: generate-recipe-steps-fal.py OUT_DIR [--dry-run]
Reads FAL_KEY from the environment or from .env.local. Needs ffmpeg and Pillow.
Clips that already exist are skipped (so clips made by hand elsewhere can be put there); a request already paid for is resumed, not sent again.
"""
import argparse, importlib.util, json, subprocess, tempfile, time, urllib.request
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), SCRIPTS / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


fal = load("generate-meal-videos-fal")
render = load("render-recipe-video")

SUBMIT = "https://queue.fal.run/fal-ai/veo3.1/fast"
RECIPE = "PT_DEZ_JAN_ESPETADAS_TOFU_FUMADO_NABO"

# The same setting in every prompt, so that the clips look like one kitchen.
SETTING = (" Close-up of a home cook's two hands only, no face. Light oak kitchen counter, white tiles, soft daylight "
           "from the left, camera at 45 degrees, photorealistic cooking video, shallow depth of field.")
NEGATIVE = "text, watermark, cartoon, face, meat, fish, extra fingers, distorted hands, morphing food"
# One action per preparation step, in the recipe's order.
PROMPTS = [
    "The hands finely grate the zest of a lemon, then squeeze the halved lemon into a small glass bowl.",
    "The hands pour olive oil and white wine vinegar into the glass bowl with lemon zest and juice, add crushed "
    "garlic and chopped herbs, and whisk.",
    "The hands cut smoked tofu into large cubes with a sharp knife and thread them onto wooden skewers, "
    "alternating with whole mushrooms.",
    "The hands lay the tofu and mushroom skewers in a shallow ceramic dish and spoon the herb marinade over them.",
    "Tofu and mushroom skewers sizzle on a ridged grill pan while a hand brushes them with marinade and turns them.",
    "The hands arrange the golden skewers on a warm plate with green salad, cherry tomatoes and fresh herbs.",
]


def clip(prompt, out, key):
    pending = out.with_suffix(".request.json")
    if pending.exists():
        request = json.loads(pending.read_text())
    else:
        request = fal.call(SUBMIT, key, {
            "prompt": prompt + SETTING, "negative_prompt": NEGATIVE, "aspect_ratio": "16:9",
            "duration": f"{fal.SECONDS}s", "resolution": fal.RESOLUTION, "generate_audio": False, "seed": 7,
        })
        pending.write_text(json.dumps(request))
    for _ in range(180):
        if fal.call(request["status_url"], key)["status"] == "COMPLETED":
            break
        time.sleep(5)
    else:
        raise RuntimeError("ainda não terminou; volte a correr para continuar")
    url = fal.call(request["response_url"], key)["video"]["url"]
    if not url.startswith("https://"):
        raise RuntimeError(f"endereço inesperado: {url}")
    partial = out.with_suffix(".part")
    urllib.request.urlretrieve(url, partial)
    partial.rename(out)
    pending.unlink()


def assemble(clips, steps, out):
    """Write each step under its clip and join them into one 1080p video."""
    with tempfile.TemporaryDirectory() as tmp:
        parts = []
        for n, (source, step) in enumerate(zip(clips, steps), 1):
            caption, part = Path(tmp) / f"{n}.png", Path(tmp) / f"{n}.mp4"
            render.card(f"Passo {n} de {len(steps)}", step, render.BODY, 36).save(caption)
            # Long steps need longer than the clip to be read: hold the last frame.
            length = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                                    "-of", "csv=p=0", str(source)]))
            seconds = max(length, len(step.split()) / 2.6 + 1)
            graph = (f"[0:v]scale=1920:1080,fps=30,tpad=stop_mode=clone:stop_duration={seconds - length}[v];"
                     "[1:v]scale=1920:1080[c];[v][c]overlay")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(source), "-i", str(caption),
                            "-filter_complex", graph, "-an", "-c:v", "libx264", "-crf", "18",
                            "-pix_fmt", "yuv420p", str(part)], check=True)
            parts.append(part)
        listing = Path(tmp) / "list.txt"
        listing.write_text("".join(f"file '{p}'\n" for p in parts))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing),
                        "-c", "copy", "-movflags", "+faststart", str(out)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    parser.add_argument("--dry-run", action="store_true", help="show cost, steps and prompts, send nothing")
    args = parser.parse_args()
    data = json.loads((ROOT / "assets/data/recipes.json").read_text())
    recipe = next(r for r in (data["recipes"] if isinstance(data, dict) else data) if r["id"] == RECIPE)
    steps = list(render.steps_of(recipe))
    if len(steps) != len(PROMPTS):
        raise SystemExit("a receita mudou: há um número diferente de passos e de descrições")
    clips = [args.out / f"{RECIPE}_passo{n}.mp4" for n in range(1, len(steps) + 1)]
    missing = sum(not c.exists() for c in clips)
    print(f"{missing} clips de {fal.SECONDS}s em {fal.RESOLUTION}: cerca de ${missing * fal.SECONDS * fal.PRICE:.2f}")
    if args.dry_run:
        for step, prompt in zip(steps, PROMPTS):
            print(f"- {step}\n  {prompt}")
        return
    key = fal.api_key()
    if missing and not key:
        raise SystemExit("Falta FAL_KEY em .env.local")
    args.out.mkdir(parents=True, exist_ok=True)
    for prompt, out in zip(PROMPTS, clips):
        if not out.exists():
            clip(prompt, out, key)
            print("OK", out, flush=True)
    final = args.out / f"{RECIPE}_completo.mp4"
    assemble(clips, steps, final)
    print(final)


if __name__ == "__main__":
    main()
