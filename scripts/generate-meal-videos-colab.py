import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

MODEL_ID = "Wan-AI/Wan2.1-T2V-1.3B-Diffusers"
MAX_PROMPT_LENGTH = 2500
DEFAULT_BATCH_SIZE = 1
NEGATIVE_PROMPT = (
    "subtitles, text, logos, watermarks, blurry food, deformed hands, "
    "inconsistent ingredients, still image, cartoon, illustration"
)
SAFE_RECIPE_ID = re.compile(r"^[\w-]+$", re.UNICODE)


def parse_arguments():
    parser = argparse.ArgumentParser(
        description="Generate resumable recipe videos with Wan 2.1 in Google Colab."
    )
    parser.add_argument(
        "--recipes",
        type=Path,
        default=Path("assets/data/recipes.json"),
        help="Path to the app's recipes.json file.",
    )
    parser.add_argument(
        "--prompts",
        type=Path,
        default=None,
        help=(
            "Path to image-prompts.json with English video prompts "
            "(default: image-prompts.json next to the recipes file, if present)."
        ),
    )
    parser.add_argument(
        "--shard",
        default="0/1",
        help=(
            "Process only part of the missing videos, as INDEX/COUNT (e.g. 0/2 and 1/2 "
            "to split the work between two GPUs). Default: 0/1."
        ),
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("assets/videos"),
        help="Directory where generated MP4 files are saved.",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=DEFAULT_BATCH_SIZE,
        help=f"Maximum number of videos to generate (default: {DEFAULT_BATCH_SIZE}).",
    )
    parser.add_argument(
        "--preview-prompt",
        metavar="RECIPE_ID",
        help="Print one recipe's prompt without loading the model or using the GPU.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Count existing and missing videos without loading the model.",
    )
    parser.add_argument(
        "--storyboards",
        type=Path,
        default=None,
        help=(
            "Path to video-storyboards.json (English shots per recipe; default: next to "
            "the recipes file). Each shot becomes one clip; clips are joined into one video."
        ),
    )
    parser.add_argument(
        "--frames",
        type=int,
        default=None,
        help=(
            "Frames per clip; must be 4n+1. Default: 81 (5 s) for up to 5 shots, "
            "otherwise 65 (4 s), so a recipe video lasts about 20-30 s."
        ),
    )
    parser.add_argument(
        "--fps",
        type=int,
        default=16,
        help="Frames per second of the output (Wan 2.1 is trained at 16).",
    )
    parser.add_argument(
        "--steps",
        type=int,
        default=None,
        help="Diffusion inference steps (default: 20, or 6 with --fast).",
    )
    parser.add_argument(
        "--guidance",
        type=float,
        default=None,
        help="Classifier-free guidance scale (default: 5.0, or 1.0 with --fast).",
    )
    parser.add_argument(
        "--fast",
        action="store_true",
        help=(
            "Use the Self-Forcing DMD distillation LoRA for Wan 2.1 1.3B: few steps "
            "and no classifier-free guidance, several times faster."
        ),
    )
    parser.add_argument(
        "--max-minutes",
        type=float,
        default=None,
        help="Stop starting new videos after this many minutes (for time-limited sessions).",
    )
    parser.add_argument(
        "--no-cpu-offload",
        action="store_true",
        help="Keep the full pipeline on GPU; may use more VRAM.",
    )
    parser.add_argument(
        "--embeddings-dir",
        type=Path,
        default=None,
        help=(
            "Directory of precomputed prompt embeddings (from --encode-only). The "
            "pipeline then loads without its text encoder and runs fully on GPU."
        ),
    )
    parser.add_argument(
        "--encode-only",
        action="store_true",
        help="Only encode the prompts of the missing videos into --embeddings-dir.",
    )
    args = parser.parse_args()
    if args.encode_only and args.embeddings_dir is None:
        parser.error("--encode-only requires --embeddings-dir.")

    if args.limit < 1:
        parser.error("--limit must be a positive integer.")
    if args.frames is not None and (args.frames < 5 or (args.frames - 1) % 4 != 0):
        parser.error("--frames must be at least 5 and follow the model's 4n+1 frame rule.")
    if args.steps is None:
        args.steps = 6 if args.fast else 20
    if args.guidance is None:
        args.guidance = 1.0 if args.fast else 5.0
    if args.steps < 1:
        parser.error("--steps must be a positive integer.")
    if args.storyboards is None:
        args.storyboards = args.recipes.parent / "video-storyboards.json"
    if args.dry_run and args.preview_prompt:
        parser.error("--dry-run and --preview-prompt cannot be used together.")
    match = re.fullmatch(r"(\d+)/(\d+)", args.shard)
    if not match or int(match[2]) < 1 or int(match[1]) >= int(match[2]):
        parser.error("--shard must be INDEX/COUNT with 0 <= INDEX < COUNT, e.g. 0/2.")
    args.shard_index, args.shard_count = int(match[1]), int(match[2])
    if args.prompts is None:
        args.prompts = args.recipes.parent / "image-prompts.json"
    return args


# English video prompts keyed by recipe id (filled from image-prompts.json).
VIDEO_PROMPTS = {}
# English shot prompts keyed by recipe id (filled from video-storyboards.json).
STORYBOARDS = {}
SHOT_STYLE = " Realistic live-action cooking footage, smooth steady camera, no text."


def load_storyboards(path):
    if not path.is_file():
        print(f"No storyboards at {path}; one clip per recipe.", flush=True)
        return {}
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    boards = {
        row["id"]: [shot["prompt"][:MAX_PROMPT_LENGTH] for shot in row["shots"] if shot.get("prompt")]
        for row in rows
        if isinstance(row, dict) and isinstance(row.get("shots"), list)
    }
    print(f"Loaded storyboards for {len(boards)} recipes from {path}.", flush=True)
    return boards


def shot_prompts(recipe):
    """The prompts of a recipe's clips, in order."""
    shots = STORYBOARDS.get(recipe["id"])
    if shots:
        return [shot + SHOT_STYLE for shot in shots]
    return [create_prompt(recipe)]


def frames_per_clip(args, shot_count):
    if args.frames is not None:
        return args.frames
    return 81 if shot_count <= 5 else 65


def load_video_prompts(path):
    if not path.is_file():
        print(f"No English prompts at {path}; using recipe text instead.", flush=True)
        return {}
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    prompts = {
        row["id"]: row["video_prompt"][:MAX_PROMPT_LENGTH]
        for row in rows
        if isinstance(row, dict)
        and isinstance(row.get("id"), str)
        and isinstance(row.get("video_prompt"), str)
    }
    print(f"Loaded {len(prompts)} English video prompts from {path}.", flush=True)
    return prompts


def read_recipes(path):
    try:
        recipes = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as error:
        raise ValueError(f"Recipe file not found: {path}") from error
    except json.JSONDecodeError as error:
        raise ValueError(f"Recipe file is not valid JSON: {error}") from error

    if not isinstance(recipes, list):
        raise ValueError("Recipe data must be a JSON array.")

    seen_ids = set()
    for index, recipe in enumerate(recipes):
        if (
            not isinstance(recipe, dict)
            or not isinstance(recipe.get("id"), str)
            or not SAFE_RECIPE_ID.fullmatch(recipe["id"])
            or not isinstance(recipe.get("title"), str)
        ):
            raise ValueError(f"Recipe at index {index} must have a safe id and a title.")
        if recipe["id"] in seen_ids:
            raise ValueError(f"Duplicate recipe id: {recipe['id']}")
        seen_ids.add(recipe["id"])
    return recipes


def collect_recipe_text(recipe):
    ingredients = []
    for section in recipe.get("ingredients", []):
        if isinstance(section, dict) and isinstance(section.get("items"), list):
            ingredients.extend(item for item in section["items"] if isinstance(item, str))

    preparation = []
    for section in recipe.get("preparation", []):
        if not isinstance(section, dict):
            continue
        if isinstance(section.get("title"), str):
            preparation.append(section["title"])
        for block in section.get("blocks", []):
            if not isinstance(block, dict):
                continue
            if block.get("type") == "paragraph" and isinstance(block.get("text"), str):
                preparation.append(block["text"])
            elif block.get("type") == "orderedList" and isinstance(block.get("steps"), list):
                preparation.extend(step for step in block["steps"] if isinstance(step, str))

    def normalize(items, separator=" "):
        return re.sub(r"\s+", " ", separator.join(items)).strip()

    return normalize(ingredients, ", "), normalize(preparation)


def truncate(text, length):
    if length <= 0:
        return ""
    if len(text) <= length:
        return text
    return f"{text[: length - 1].rstrip()}…"


def create_prompt(recipe):
    if recipe["id"] in VIDEO_PROMPTS:
        return VIDEO_PROMPTS[recipe["id"]]
    ingredients, preparation = collect_recipe_text(recipe)
    opening = (
        f'Create a realistic live-action cooking video showing how to make '
        f'"{recipe["title"]}", a vegetarian recipe.'
    )
    ingredients_label = " Recipe ingredients: " if ingredients else ""
    preparation_label = " Cooking steps: " if preparation else ""
    closing = (
        " Show real hands preparing the food in chronological order, with clear "
        "visible cooking actions and the same ingredients throughout. End on the "
        "finished dish. Natural kitchen lighting, realistic food textures, one "
        "consistent kitchen setting. No captions, text, logos, or watermarks."
    )
    content_budget = max(
        0,
        MAX_PROMPT_LENGTH
        - len(opening)
        - len(ingredients_label)
        - len(preparation_label)
        - len(closing)
        - int(bool(ingredients))
        - int(bool(preparation)),
    )
    ingredient_budget = min(
        len(ingredients),
        int(content_budget * (0.3 if preparation else 1)),
    )
    preparation_budget = min(
        len(preparation),
        int(content_budget * (0.7 if ingredients else 1)),
    )
    prompt = (
        opening
        + (f"{ingredients_label}{truncate(ingredients, ingredient_budget)}." if ingredients else "")
        + (
            f"{preparation_label}{truncate(preparation, preparation_budget)}."
            if preparation
            else ""
        )
        + closing
    )
    if len(prompt) > MAX_PROMPT_LENGTH:
        raise ValueError(
            f"Prompt for {recipe['id']} exceeds {MAX_PROMPT_LENGTH} characters."
        )
    return prompt


def find_existing_videos(recipes, output_dir):
    by_id = {}
    if output_dir.exists():
        for file_path in output_dir.iterdir():
            if not file_path.is_file() or file_path.suffix.lower() != ".mp4":
                continue
            recipe_id = file_path.stem.upper()
            if recipe_id in by_id:
                raise ValueError(f"Multiple video files match recipe id {recipe_id}.")
            by_id[recipe_id] = file_path.name
    return {
        recipe["id"]: by_id[recipe["id"].upper()]
        for recipe in recipes
        if recipe["id"].upper() in by_id
    }


def seed_for_recipe(recipe_id):
    seed = 0
    for character in recipe_id:
        seed = (seed * 31 + ord(character)) & 0xFFFFFFFF
    return seed & 0x7FFFFFFF


MAX_SEQUENCE_LENGTH = 512
NEGATIVE_EMBEDDING = "_negative"


def clean_prompt(text):
    # Same cleaning as diffusers' WanPipeline before tokenizing.
    import html

    import ftfy

    text = html.unescape(html.unescape(ftfy.fix_text(text))).strip()
    return re.sub(r"\s+", " ", text).strip()


def encode_prompts(batch, args):
    """Encode every prompt once with umT5 and save the embeddings to disk.

    Loading the 5.7B-parameter text encoder in each GPU process (with CPU offload)
    needs ~11 GiB of RAM per process and exhausts a Kaggle session's RAM.
    """
    import torch
    from transformers import AutoTokenizer, UMT5EncoderModel

    args.embeddings_dir.mkdir(parents=True, exist_ok=True)
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, subfolder="tokenizer")
    text_encoder = UMT5EncoderModel.from_pretrained(
        MODEL_ID, subfolder="text_encoder", torch_dtype=torch.float16
    ).to("cuda")
    items = [(NEGATIVE_EMBEDDING, NEGATIVE_PROMPT)] + [
        (shot_key(recipe["id"], index), prompt)
        for recipe in batch
        for index, prompt in enumerate(shot_prompts(recipe))
    ]
    started = time.monotonic()
    for index in range(0, len(items), 8):
        chunk = [item for item in items[index : index + 8]
                 if not (args.embeddings_dir / f"{item[0]}.pt").is_file()]
        if not chunk:
            continue
        inputs = tokenizer(
            [clean_prompt(text) for _, text in chunk],
            padding="max_length",
            max_length=MAX_SEQUENCE_LENGTH,
            truncation=True,
            add_special_tokens=True,
            return_attention_mask=True,
            return_tensors="pt",
        )
        lengths = inputs.attention_mask.gt(0).sum(dim=1)
        with torch.no_grad():
            hidden = text_encoder(
                inputs.input_ids.to("cuda"), inputs.attention_mask.to("cuda")
            ).last_hidden_state
        for (key, _), embedding, length in zip(chunk, hidden, lengths):
            # Store only the real tokens; padding is restored with zeros at load time.
            torch.save(
                embedding[: int(length)].to(torch.float16).cpu().clone(),
                args.embeddings_dir / f"{key}.pt",
            )
    print(
        f"Encoded {len(items)} prompts into {args.embeddings_dir} "
        f"in {time.monotonic() - started:.0f}s.",
        flush=True,
    )


def shot_key(recipe_id, index):
    return f"{recipe_id}__{index}"


def load_embedding(directory, key, torch, dtype):
    embedding = torch.load(directory / f"{key}.pt")
    padding = embedding.new_zeros(MAX_SEQUENCE_LENGTH - embedding.shape[0], embedding.shape[1])
    return torch.cat([embedding, padding]).unsqueeze(0).to("cuda", dtype)


FAST_LORA_REPO = "Kijai/WanVideo_comfy"
FAST_LORA_FILE = "LoRAs/Wan2_1_self_forcing_1_3B/Wan2_1_self_forcing_dmd_1_3B_lora_rank_32_fp16.safetensors"


def enable_fast_sampling(pipeline):
    """Few-step sampling with the Self-Forcing DMD distillation LoRA (no CFG)."""
    from diffusers import FlowMatchEulerDiscreteScheduler
    from huggingface_hub import hf_hub_download

    pipeline.load_lora_weights(hf_hub_download(FAST_LORA_REPO, FAST_LORA_FILE), adapter_name="fast")
    pipeline.fuse_lora(lora_scale=1.0)
    pipeline.unload_lora_weights()
    # Distilled models predict the clean video at each step; stochastic flow-matching
    # Euler (LCM-like: predict, then re-noise) with a high shift suits them.
    try:
        pipeline.scheduler = FlowMatchEulerDiscreteScheduler(shift=8.0, stochastic_sampling=True)
    except TypeError:
        pipeline.scheduler = FlowMatchEulerDiscreteScheduler(shift=8.0)


def load_pipeline(no_cpu_offload, without_text_encoder=False, fast=False):
    try:
        import torch
        from diffusers import AutoencoderKLWan, WanPipeline
    except ImportError as error:
        raise RuntimeError(
            "Install the video dependencies first: "
            "pip install -U diffusers transformers accelerate ftfy imageio[ffmpeg]"
        ) from error

    if not torch.cuda.is_available():
        raise RuntimeError(
            "No GPU is available. In Colab, select Runtime > Change runtime type > T4 GPU."
        )

    # Turing GPUs (T4, compute capability 7.5) only emulate bfloat16. PyTorch then
    # has no memory-efficient attention kernel and builds the full attention
    # matrix (~18 GiB), which overflows the T4's 15 GiB. float16 has one.
    major, _ = torch.cuda.get_device_capability(0)
    dtype = torch.bfloat16 if major >= 8 else torch.float16
    vae = AutoencoderKLWan.from_pretrained(
        MODEL_ID,
        subfolder="vae",
        torch_dtype=torch.float32,
    )
    extra = {"text_encoder": None, "tokenizer": None} if without_text_encoder else {}
    pipeline = WanPipeline.from_pretrained(
        MODEL_ID,
        vae=vae,
        torch_dtype=dtype,
        **extra,
    )
    if fast:
        enable_fast_sampling(pipeline)
    if no_cpu_offload or without_text_encoder:
        pipeline.to("cuda")
    else:
        pipeline.enable_model_cpu_offload()
    if hasattr(pipeline.vae, "enable_tiling"):
        pipeline.vae.enable_tiling()
    print(
        f"Loaded {MODEL_ID} on {torch.cuda.get_device_name(0)} "
        f"with {dtype} precision and "
        f"{'no' if no_cpu_offload or without_text_encoder else 'enabled'} CPU offload"
        f"{' (precomputed prompt embeddings)' if without_text_encoder else ''}"
        f"{', fast distilled sampling' if fast else ''}.",
        flush=True,
    )
    return pipeline, torch, dtype


class LatentDecoder:
    """Decodes Wan latents in float16 (several times faster on a T4 than the
    float32 tiled decode), falling back to the pipeline's float32 VAE if the
    float16 result has non-finite values or runs out of memory."""

    def __init__(self, pipeline, torch):
        import copy

        self.pipeline = pipeline
        self.torch = torch
        self.vae16 = copy.deepcopy(pipeline.vae).to("cuda", torch.float16)
        if hasattr(self.vae16, "disable_tiling"):
            self.vae16.disable_tiling()

    def _decode(self, vae, latents):
        torch = self.torch
        config = vae.config
        shape = (1, config.z_dim, 1, 1, 1)
        mean = torch.tensor(config.latents_mean).view(shape).to(latents.device, vae.dtype)
        inverse_std = 1.0 / torch.tensor(config.latents_std).view(shape).to(latents.device, vae.dtype)
        with torch.no_grad():
            return vae.decode(latents.to(vae.dtype) / inverse_std + mean, return_dict=False)[0]

    def __call__(self, latents):
        torch = self.torch
        try:
            video = self._decode(self.vae16, latents)
            if not torch.isfinite(video).all():
                raise FloatingPointError("non-finite values")
        except (torch.cuda.OutOfMemoryError, FloatingPointError) as error:
            print(f"    float16 decode failed ({error}); using float32.", flush=True)
            torch.cuda.empty_cache()
            video = self._decode(self.pipeline.vae, latents)
        return self.pipeline.video_processor.postprocess_video(video.float(), output_type="np")[0]


def check_mp4(path, recipe_id):
    if not path.is_file() or path.stat().st_size < 12:
        path.unlink(missing_ok=True)
        raise RuntimeError(f"Model did not produce a valid video for {recipe_id}.")
    with path.open("rb") as video_file:
        if video_file.read(8)[4:8] != b"ftyp":
            path.unlink(missing_ok=True)
            raise RuntimeError(f"Generated file for {recipe_id} is not a valid MP4.")


def join_clips(clips, destination):
    """Concatenate same-format clips without re-encoding."""
    import subprocess

    import imageio_ffmpeg

    if len(clips) == 1:
        destination.write_bytes(clips[0].read_bytes())
        return
    listing = destination.with_suffix(".txt")
    listing.write_text("".join(f"file '{clip.resolve().as_posix()}'\n" for clip in clips), encoding="utf-8")
    try:
        subprocess.run(
            [imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", "-f", "concat", "-safe", "0",
             "-i", str(listing), "-c", "copy", "-movflags", "+faststart", str(destination)],
            check=True,
        )
    finally:
        listing.unlink(missing_ok=True)


def generate_batch(batch, args):
    session_start = time.monotonic()
    embeddings = args.embeddings_dir
    pipeline, torch, dtype = load_pipeline(
        args.no_cpu_offload, without_text_encoder=embeddings is not None, fast=args.fast
    )
    use_cfg = args.guidance > 1.0
    negative = (
        load_embedding(embeddings, NEGATIVE_EMBEDDING, torch, dtype) if embeddings and use_cfg else None
    )
    args.output_dir.mkdir(parents=True, exist_ok=True)
    longest = 0.0
    decode = LatentDecoder(pipeline, torch)

    from diffusers.utils import export_to_video

    for index, recipe in enumerate(batch, start=1):
        if args.max_minutes is not None:
            remaining = args.max_minutes * 60 - (time.monotonic() - session_start)
            if remaining < longest * 1.2:
                print(f"Time budget reached after {index - 1} videos; stopping.", flush=True)
                return
        prompts = shot_prompts(recipe)
        if embeddings and not all(
            (embeddings / f"{shot_key(recipe['id'], shot)}.pt").is_file() for shot in range(len(prompts))
        ):
            print(f"No precomputed embeddings for {recipe['id']}; stopping.", flush=True)
            return
        destination = args.output_dir / f"{recipe['id']}.mp4"
        # Finished clips are kept here, so an interrupted recipe resumes at its next shot.
        parts = args.output_dir / "parts" / recipe["id"]
        parts.mkdir(parents=True, exist_ok=True)
        frames_count = frames_per_clip(args, len(prompts))
        print(
            f"[{index}/{len(batch)}] Generating {recipe['title']} ({recipe['id']}): "
            f"{len(prompts)} shots x {frames_count / args.fps:.1f}s",
            flush=True,
        )
        started = time.monotonic()
        clips = []
        for shot, prompt in enumerate(prompts):
            clip = parts / f"{shot:02d}.mp4"
            clips.append(clip)
            if clip.is_file():
                continue
            generator = torch.Generator(device="cuda").manual_seed(
                (seed_for_recipe(recipe["id"]) + shot) & 0x7FFFFFFF
            )
            if embeddings:
                prompt_inputs = {
                    "prompt_embeds": load_embedding(embeddings, shot_key(recipe["id"], shot), torch, dtype)
                }
                if use_cfg:
                    prompt_inputs["negative_prompt_embeds"] = negative
            else:
                prompt_inputs = {"prompt": prompt, "negative_prompt": NEGATIVE_PROMPT}
            shot_started = time.monotonic()
            latents = pipeline(
                **prompt_inputs,
                height=480,
                width=832,
                num_frames=frames_count,
                num_inference_steps=args.steps,
                guidance_scale=args.guidance,
                generator=generator,
                output_type="latent",
            ).frames
            sampled = time.monotonic() - shot_started
            frames = decode(latents)
            temporary = parts / f"{shot:02d}.{os.getpid()}.partial.mp4"
            export_to_video(frames, str(temporary), fps=args.fps)
            check_mp4(temporary, recipe["id"])
            temporary.replace(clip)
            print(
                f"    shot {shot + 1}/{len(prompts)} in {time.monotonic() - shot_started:.0f}s "
                f"(sampling {sampled:.0f}s)",
                flush=True,
            )

        temporary = args.output_dir / f"{recipe['id']}.{os.getpid()}.partial.mp4"
        join_clips(clips, temporary)
        check_mp4(temporary, recipe["id"])
        temporary.replace(destination)
        for clip in clips:
            clip.unlink(missing_ok=True)
        parts.rmdir()
        longest = max(longest, time.monotonic() - started)
        print(
            f"[{index}/{len(batch)}] Saved {destination} "
            f"in {time.monotonic() - started:.0f}s",
            flush=True,
        )


def main():
    args = parse_arguments()
    recipes = read_recipes(args.recipes)
    VIDEO_PROMPTS.update(load_video_prompts(args.prompts))
    STORYBOARDS.update(load_storyboards(args.storyboards))

    if args.preview_prompt:
        recipe = next((item for item in recipes if item["id"] == args.preview_prompt), None)
        if recipe is None:
            raise ValueError(f"Recipe not found: {args.preview_prompt}")
        prompts = shot_prompts(recipe)
        seconds = len(prompts) * frames_per_clip(args, len(prompts)) / args.fps
        print(f"{len(prompts)} shots, about {seconds:.0f}s:")
        print("\n".join(f"{i + 1}. {prompt}" for i, prompt in enumerate(prompts)))
        return

    existing = find_existing_videos(recipes, args.output_dir)
    missing = [recipe for recipe in recipes if recipe["id"] not in existing]
    if args.dry_run:
        print(
            f"{len(recipes)} recipes; {len(existing)} videos found; "
            f"{len(missing)} videos missing."
        )
        return
    if not missing:
        print("All recipes already have videos.")
        return

    batch = missing[args.shard_index :: args.shard_count][: args.limit]
    if args.encode_only:
        encode_prompts(batch, args)
        return
    print(
        f"Generating {len(batch)} of {len(missing)} missing videos "
        "with Wan 2.1 T2V 1.3B at 480p.",
        flush=True,
    )
    generate_batch(batch, args)
    print(
        f"Done. {len(find_existing_videos(recipes, args.output_dir))} of {len(recipes)} "
        "recipe videos are available.",
        flush=True,
    )


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr, flush=True)
        sys.exit(1)
