"""Runs inside a free Kaggle GPU session (T4): storyboard shots through open video models.

scripts/storyboard-test.py writes the shots into CONFIG below and pushes the result as a notebook.
It can also be pasted by hand into a Kaggle notebook (accelerator: GPU T4, internet: on).
Output: /kaggle/working/storyboards/<recipe>/<model>/planoN.mp4 and <model>.json with the time per clip.
"""
import json
import subprocess
import sys
import time
import traceback
from pathlib import Path

CONFIG = json.loads(r"""__CONFIG__""")

WORKING = Path("/kaggle/working")
OUTPUT = WORKING / "storyboards"
CACHE = Path("/kaggle/temp/hf")  # outside the output, and emptied after each model
STYLE = " Realistic live-action cooking footage, smooth steady camera, no text."
NEGATIVE = ("subtitles, text, logos, watermarks, blurry, deformed hands, extra fingers, "
            "inconsistent ingredients, still image, cartoon, illustration")

# Settings follow each model's page in the diffusers documentation, sized for a 15 GB T4.
MODELS = {
    "wan21-rapido": dict(repo="Wan-AI/Wan2.1-T2V-1.3B-Diffusers", family="wan", width=832, height=480,
                         frames=65, fps=16, steps=6, guidance=1.0, lora=True),
    "wan21": dict(repo="Wan-AI/Wan2.1-T2V-1.3B-Diffusers", family="wan", width=832, height=480,
                  frames=65, fps=16, steps=30, guidance=5.0),
    "wan22-5b": dict(repo="Wan-AI/Wan2.2-TI2V-5B-Diffusers", family="wan", width=1280, height=704,
                     frames=49, fps=24, steps=30, guidance=5.0),
    # The largest open model that fits: 14B weights compressed to 4 bits, 4-step Lightning LoRAs.
    "wan22-14b": dict(repo="Wan-AI/Wan2.2-T2V-A14B-Diffusers", family="wan", width=832, height=480,
                      frames=65, fps=16, steps=4, guidance=1.0, gguf=True),
    "ltx095": dict(repo="Lightricks/LTX-Video-0.9.5", family="ltx", width=704, height=480,
                   frames=97, fps=24, steps=40, guidance=3.0),
    "cogvideox-2b": dict(repo="zai-org/CogVideoX-2b", family="cog", width=720, height=480,
                         frames=49, fps=8, steps=50, guidance=6.0),
}


def run_model(name, deadline):
    """All the shots with one model, in its own process so that its memory is freed afterwards."""
    import gc

    import numpy as np
    import torch
    from diffusers import AutoencoderKLWan, CogVideoXPipeline, LTXPipeline, WanPipeline
    from diffusers.utils import export_to_video

    spec = MODELS[name]
    cls = {"wan": WanPipeline, "ltx": LTXPipeline, "cog": CogVideoXPipeline}[spec["family"]]
    started = time.time()

    # 1. Text encoder alone: it does not fit on the card together with the video model.
    skip = {"transformer_2": None} if spec.get("gguf") else {}
    encoder = cls.from_pretrained(spec["repo"], transformer=None, vae=None, torch_dtype=torch.float16,
                                  **skip).to("cuda")
    cfg = spec["guidance"] > 1.0
    embeddings = []
    for prompt in (p for job in CONFIG["jobs"] for p in job["prompts"]):
        with torch.no_grad():
            result = encoder.encode_prompt(prompt=prompt + STYLE, negative_prompt=NEGATIVE,
                                           do_classifier_free_guidance=cfg, device="cuda")
        keys = ["prompt_embeds", "negative_prompt_embeds"]
        if spec["family"] == "ltx":
            keys = ["prompt_embeds", "prompt_attention_mask", "negative_prompt_embeds",
                    "negative_prompt_attention_mask"]
        embeddings.append({k: v.cpu() for k, v in zip(keys, result) if v is not None})
    del encoder
    gc.collect()
    torch.cuda.empty_cache()

    # 2. The video model. float16: the T4 only emulates bfloat16.
    extra = {"text_encoder": None, "tokenizer": None, "torch_dtype": torch.float16}
    if spec["family"] == "wan":
        extra["vae"] = AutoencoderKLWan.from_pretrained(spec["repo"], subfolder="vae", torch_dtype=torch.float32)
    if spec.get("gguf"):
        from diffusers import GGUFQuantizationConfig, WanTransformer3DModel

        for noise, key in (("High", "transformer"), ("Low", "transformer_2")):
            extra[key] = WanTransformer3DModel.from_single_file(
                "https://huggingface.co/QuantStack/Wan2.2-T2V-A14B-GGUF/blob/main/"
                f"{noise}Noise/Wan2.2-T2V-A14B-{noise}Noise-Q4_K_M.gguf",
                quantization_config=GGUFQuantizationConfig(compute_dtype=torch.float16),
                config=spec["repo"], subfolder=key, torch_dtype=torch.float16)
    pipe = cls.from_pretrained(spec["repo"], **extra)
    if spec.get("gguf"):
        from diffusers import FlowMatchEulerDiscreteScheduler

        folder = "LoRAs/Wan22-Lightning/Wan22_A14B_T2V_"
        for file, second in (("HIGH_Lightning_4steps_lora_250928_rank128_fp16", False),
                             ("LOW_Lightning_4steps_lora_250928_rank64_fp16", True)):
            pipe.load_lora_weights("Kijai/WanVideo_comfy", weight_name=f"{folder}{file}.safetensors",
                                   adapter_name="low" if second else "high", load_into_transformer_2=second)
        pipe.scheduler = FlowMatchEulerDiscreteScheduler(shift=5.0)
    if spec.get("lora"):
        from diffusers import FlowMatchEulerDiscreteScheduler
        from huggingface_hub import hf_hub_download

        pipe.load_lora_weights(hf_hub_download(
            "Kijai/WanVideo_comfy",
            "LoRAs/Wan2_1_self_forcing_1_3B/Wan2_1_self_forcing_dmd_1_3B_lora_rank_32_fp16.safetensors"))
        pipe.fuse_lora()
        pipe.unload_lora_weights()
        pipe.scheduler = FlowMatchEulerDiscreteScheduler(shift=8.0, stochastic_sampling=True)
    pipe.enable_model_cpu_offload()
    if hasattr(pipe.vae, "enable_tiling"):
        pipe.vae.enable_tiling()
    if hasattr(pipe.vae, "enable_slicing"):
        pipe.vae.enable_slicing()

    loaded = round(time.time() - started)
    embedded_shots = iter(embeddings)
    longest = 0
    # One recipe after the other, so that a session that runs out of time leaves whole videos.
    for job in CONFIG["jobs"]:
        mine = [(number, next(embedded_shots)) for number in job["shots"]]
        folder = OUTPUT / job["recipe"]
        out = folder / name
        missing = sum(not (out / f"plano{number}.mp4").exists() for number, _ in mine)
        if not missing:
            continue
        if time.time() + longest * missing > deadline:
            print(f"{name}: sem tempo para {job['recipe']}.", flush=True)
            break
        out.mkdir(parents=True, exist_ok=True)
        previous = folder / f"{name}.json"  # left by a process that died half way
        record = {"model": name, "repo": spec["repo"], "load_seconds": loaded,
                  "width": spec["width"], "height": spec["height"], "steps": spec["steps"],
                  "clips": json.loads(previous.read_text())["clips"] if previous.exists() else {}}
        for number, embedded in mine:
            if (out / f"plano{number}.mp4").exists():
                continue
            if time.time() + longest * 1.1 > deadline:
                print(f"{name}: sem tempo para {job['recipe']} plano {number}.", flush=True)
                break
            clock = time.time()
            options = dict(width=spec["width"], height=spec["height"], num_frames=spec["frames"],
                           num_inference_steps=spec["steps"], guidance_scale=spec["guidance"],
                           generator=torch.Generator("cpu").manual_seed(7), output_type="np",
                           **({"guidance_scale_2": spec["guidance"]} if spec.get("gguf") else {}),
                           **{k: v.to("cuda") for k, v in embedded.items()})
            if spec["family"] == "ltx":
                options.update(decode_timestep=0.05, decode_noise_scale=0.025, frame_rate=spec["fps"])
            frames = pipe(**options).frames[0]
            if not np.isfinite(frames).all() or frames.mean() < 0.02:
                raise RuntimeError("o modelo devolveu imagem inválida (preta ou NaN)")
            # Written under another name first: a killed process must not leave a broken clip behind.
            export_to_video(frames, str(out / "parcial.tmp.mp4"), fps=spec["fps"])
            (out / "parcial.tmp.mp4").rename(out / f"plano{number}.mp4")
            del frames
            gc.collect()
            torch.cuda.empty_cache()
            seconds = round(time.time() - clock)
            longest = max(longest, seconds)
            record["clips"][str(number)] = seconds
            previous.write_text(json.dumps(record))
            print(f"{name}: {job['recipe']} plano {number} em {seconds}s", flush=True)


def main():
    import multiprocessing
    import os
    import shutil

    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "-U", "diffusers", "transformers",
                    "accelerate", "peft", "gguf", "ftfy", "sentencepiece", "imageio[ffmpeg]"], check=True)
    os.environ.update(HF_HOME=str(CACHE), CUDA_VISIBLE_DEVICES="0",
                      PYTORCH_CUDA_ALLOC_CONF="expandable_segments:True")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    # "fork" works in scripts and notebooks. This process never imports torch, so each child starts clean.
    context = multiprocessing.get_context("fork")

    end = time.time() + CONFIG["max_minutes"] * 60
    for position, name in enumerate(CONFIG["models"]):
        # Time left is shared between the models still to run, so a slow one cannot take it all.
        deadline = time.time() + (end - time.time()) / (len(CONFIG["models"]) - position)
        # A process killed for lack of memory is started again, as long as each one adds a clip.
        while True:
            done = len(list(OUTPUT.glob(f"*/{name}/plano*.mp4")))
            worker = context.Process(target=run_model, args=(name, deadline))
            worker.start()
            worker.join(max(deadline - time.time(), 0) + 1200)
            if worker.is_alive():
                worker.kill()
                worker.join()
            if worker.exitcode == 0:
                break
            print(f"{name}: processo terminou com o código {worker.exitcode}.", flush=True)
            if len(list(OUTPUT.glob(f"*/{name}/plano*.mp4"))) == done or time.time() > deadline:
                (OUTPUT / f"{name}.erro.txt").write_text(f"Falhou (código {worker.exitcode}): ver o registo no Kaggle.\n")
                break
        shutil.rmtree(CACHE, ignore_errors=True)


if __name__ == "__main__":
    main()
