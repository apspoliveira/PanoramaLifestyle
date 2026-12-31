#!/usr/bin/env python3
"""Recipe video from the dish photo with Veo 3.1 Fast on fal.ai (paid per second of video).

Usage: generate-meal-videos-fal.py OUT_DIR [--dry-run]
Reads FAL_KEY from the environment or from .env.local. Needs Pillow.
Videos that already exist are skipped; a request already paid for is resumed, not sent again.
"""
import argparse, base64, io, json, os, time, urllib.error, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SUBMIT = "https://queue.fal.run/fal-ai/veo3.1/fast/image-to-video"
SECONDS, RESOLUTION, PRICE = 6, "1080p", 0.10  # price per second without audio

STYLE = (" Slow cinematic camera push-in, shallow depth of field, soft natural light, photorealistic food "
         "videography. Every ingredient stays exactly as in the photo: nothing is added, removed or changes shape.")
NEGATIVE = "text, watermark, cartoon, morphing food, new ingredients, meat, fish, extra cutlery, distorted hands"

# One prompt per dish: a prompt written for another dish makes the model draw that dish.
PROMPTS = {
    "PT_DEZ_ALM_QUICHE_SEM_MASSA_PENCA":
        "A fork gently lifts the cut slice of vegetable quiche a little from the plate, faint steam rises.",
    "PT_DEZ_PEQ_PUDIM_LINHACA_KAKI":
        "A golden spoon dips into the glass of pudding and lifts one creamy spoonful with persimmon.",
    "PT_DEZ_JAN_ESPETADAS_TOFU_FUMADO_NABO":
        "A hand lifts one grilled tofu skewer from the plate, light steam rises, the herb sauce glistens.",
}


def api_key():
    key = os.environ.get("FAL_KEY", "")
    env = ROOT / ".env.local"
    if not key and env.exists():
        for line in env.read_text().splitlines():
            name, _, value = line.partition("=")
            if name.strip() == "FAL_KEY":
                key = value.strip().strip("\"'")
    return key


def call(url, key, body=None):
    if not url.startswith("https://queue.fal.run/"):
        raise RuntimeError(f"endereço inesperado: {url}")  # never send the key anywhere else
    request = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                     headers={"Authorization": f"Key {key}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"HTTP {error.code}: {error.read().decode(errors='replace')[:500]}") from None


def photo_uri(recipe_id):
    """The square photo cropped to 16:9 about its centre, as a data URI."""
    photo = Image.open(ROOT / f"assets/images/meals/{recipe_id}.webp").convert("RGB")
    height = round(photo.width * 9 / 16)
    top = (photo.height - height) // 2
    photo = photo.crop((0, top, photo.width, top + height)).resize((1280, 720), Image.LANCZOS)
    buffer = io.BytesIO()
    photo.save(buffer, "JPEG", quality=92)
    return "data:image/jpeg;base64," + base64.b64encode(buffer.getvalue()).decode()


def generate(recipe_id, prompt, out, key):
    pending = out.with_suffix(".request.json")
    if pending.exists():
        request = json.loads(pending.read_text())
    else:
        request = call(SUBMIT, key, {
            "prompt": prompt + STYLE, "negative_prompt": NEGATIVE, "image_url": photo_uri(recipe_id),
            "aspect_ratio": "16:9", "duration": f"{SECONDS}s", "resolution": RESOLUTION, "generate_audio": False,
        })
        pending.write_text(json.dumps(request))
    for _ in range(180):
        if call(request["status_url"], key)["status"] == "COMPLETED":
            break
        time.sleep(5)
    else:
        raise RuntimeError("ainda não terminou; volte a correr para continuar")
    url = call(request["response_url"], key)["video"]["url"]
    if not url.startswith("https://"):
        raise RuntimeError(f"endereço inesperado: {url}")
    partial = out.with_suffix(".part")
    urllib.request.urlretrieve(url, partial)
    partial.rename(out)
    pending.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    parser.add_argument("--dry-run", action="store_true", help="show cost and prompts, send nothing")
    args = parser.parse_args()
    todo = {i: p for i, p in PROMPTS.items() if not (args.out / f"{i}.mp4").exists()}
    print(f"{len(todo)} vídeos de {SECONDS}s em {RESOLUTION}: cerca de ${len(todo) * SECONDS * PRICE:.2f}")
    if args.dry_run:
        for recipe_id, prompt in todo.items():
            print(recipe_id, len(photo_uri(recipe_id)) // 1024, "KB", prompt)
        return
    key = api_key()
    if not key:
        raise SystemExit("Falta FAL_KEY em .env.local")
    args.out.mkdir(parents=True, exist_ok=True)
    for recipe_id, prompt in todo.items():
        out = args.out / f"{recipe_id}.mp4"
        try:
            generate(recipe_id, prompt, out, key)
            print("OK", out, flush=True)
        except Exception as error:
            print("FALHOU", recipe_id, error, flush=True)


if __name__ == "__main__":
    main()
