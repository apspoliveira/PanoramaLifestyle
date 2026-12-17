# Entry point executed inside a Kaggle GPU session by
# scripts/generate-meal-videos-kaggle.mjs. It installs the video dependencies,
# skips recipes that already have a video (done-ids.txt), runs one generator
# process per GPU and leaves the MP4 files in /kaggle/working/videos.
import json
import subprocess
import sys
from pathlib import Path

WORKING = Path("/kaggle/working")
OUTPUT_DIR = WORKING / "videos"
TODO_DIR = WORKING / "todo"
# Outside /kaggle/working so the embeddings are not saved as session output.
EMBEDDINGS_DIR = Path("/kaggle/temp/embeddings")


def find_input(name):
    matches = sorted(Path("/kaggle/input").rglob(name))
    if not matches:
        raise FileNotFoundError(f"{name} not found under /kaggle/input")
    return matches[0]


def main():
    subprocess.run(
        [sys.executable, "-m", "pip", "install", "-q", "-U",
         "diffusers", "transformers", "accelerate", "peft", "ftfy", "imageio[ffmpeg]"],
        check=True,
    )
    import torch

    config = json.loads(find_input("run-config.json").read_text(encoding="utf-8"))
    generator = find_input("generate-meal-videos-colab.py")
    done = set(find_input("done-ids.txt").read_text(encoding="utf-8").split())
    recipes = json.loads(find_input("recipes.json").read_text(encoding="utf-8-sig"))
    todo = [recipe for recipe in recipes if recipe["id"] not in done]
    if config.get("ids"):
        todo = [recipe for recipe in todo if recipe["id"] in set(config["ids"])]

    TODO_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    (TODO_DIR / "recipes.json").write_text(json.dumps(todo, ensure_ascii=False), encoding="utf-8")
    (TODO_DIR / "image-prompts.json").write_bytes(find_input("image-prompts.json").read_bytes())
    try:
        # The generator reads the storyboards next to recipes.json.
        storyboards = find_input("video-storyboards.json").read_bytes()
        (TODO_DIR / "video-storyboards.json").write_bytes(storyboards)
        # Recipes whose storyboard is not built yet (or is an old one without a
        # "model" field, from a lite model) wait for a later session.
        with_storyboard = {
            row["id"] for row in json.loads(storyboards.decode("utf-8-sig")) if row.get("model")
        }
        todo = [recipe for recipe in todo if recipe["id"] in with_storyboard]
        (TODO_DIR / "recipes.json").write_text(json.dumps(todo, ensure_ascii=False), encoding="utf-8")
    except FileNotFoundError:
        print("No video-storyboards.json; one short clip per recipe.", flush=True)

    gpus = torch.cuda.device_count()
    if gpus < 1:
        raise RuntimeError("No GPU in this Kaggle session. Check that the accelerator is enabled.")
    if not todo:
        print("No recipes to generate.", flush=True)
        return
    gpus = min(gpus, len(todo))
    print(f"{len(todo)} recipes without video; using {gpus} GPU(s).", flush=True)

    # Download the model once before starting parallel processes.
    from huggingface_hub import snapshot_download
    snapshot_download("Wan-AI/Wan2.1-T2V-1.3B-Diffusers")

    # Encode all prompts once on one GPU, so the generator processes can run
    # without the 11 GiB text encoder (two copies exhaust the session's RAM).
    subprocess.run(
        [
            sys.executable, str(generator),
            "--recipes", str(TODO_DIR / "recipes.json"),
            "--output-dir", str(OUTPUT_DIR),
            "--embeddings-dir", str(EMBEDDINGS_DIR),
            "--encode-only",
            # Only what this session can generate (a recipe takes over 5 minutes per GPU).
            "--limit", str(min(config.get("limit", 10000) * gpus,
                               gpus * (int(config.get("max_minutes", 600)) // 5 + 1))),
        ],
        check=True,
        env={**__import__("os").environ, "CUDA_VISIBLE_DEVICES": "0"},
    )

    processes = []
    for gpu in range(gpus):
        log = open(WORKING / f"gpu{gpu}.log", "w", encoding="utf-8")
        command = [
            sys.executable, str(generator),
            "--recipes", str(TODO_DIR / "recipes.json"),
            "--output-dir", str(OUTPUT_DIR),
            "--embeddings-dir", str(EMBEDDINGS_DIR),
            "--shard", f"{gpu}/{gpus}",
            "--limit", str(config.get("limit", 10000)),
            "--max-minutes", str(config.get("max_minutes", 600)),
        ]
        if config.get("fast", True):
            command.append("--fast")
        for option in ("frames", "steps", "guidance"):
            if config.get(option) is not None:
                command += [f"--{option}", str(config[option])]
        env = {
            **__import__("os").environ,
            "CUDA_VISIBLE_DEVICES": str(gpu),
            "PYTORCH_CUDA_ALLOC_CONF": "expandable_segments:True",
        }
        processes.append((gpu, subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT, env=env), log))

    failed = False
    for gpu, process, log in processes:
        code = process.wait()
        log.close()
        tail = (WORKING / f"gpu{gpu}.log").read_text(encoding="utf-8").splitlines()[-5:]
        print(f"--- GPU {gpu} exited with {code}\n" + "\n".join(tail), flush=True)
        failed = failed or code != 0

    for partial in OUTPUT_DIR.glob("*.partial.mp4"):
        partial.unlink()
    videos = sorted(OUTPUT_DIR.glob("*.mp4"))
    print(f"{len(videos)} videos in {OUTPUT_DIR}.", flush=True)
    # Keep the session's output: exit 0 even if one GPU failed after producing videos.
    if failed and not videos:
        sys.exit(1)


if __name__ == "__main__":
    main()
