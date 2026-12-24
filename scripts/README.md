# Generating recipe images

The generator uses Cloudflare Workers AI's hosted `@cf/black-forest-labs/flux-1-schnell` model. It saves JPEGs in `assets/images/meals/` and rebuilds `mealImages.generated.ts`, which Expo imports as a static asset registry.

Cloudflare currently documents 10,000 free Workers AI Neurons per day. FLUX image cost depends on output tiles and inference steps, so generating all missing images will take multiple daily quota windows. Quotas, prices, and model terms can change; check the provider before a large run. Generated food images are illustrative and may not exactly match the recipe.

## Setup

1. Create a Cloudflare account and an API token authorized to run Workers AI for the account.
2. Add the account ID and token to the root `.env.local` file. Keep any other existing entries in that file:

   ```dotenv
   CLOUDFLARE_ACCOUNT_ID=your-account-id
   CLOUDFLARE_API_TOKEN=your-api-token
   ```

   The generator loads `.env.local` automatically. This file is ignored by Git; never put the token in app code or commit it. Environment variables already set in the shell take precedence over values in `.env.local`.

3. Preview a prompt to confirm its preparation details are represented, then check how many images remain and test a small batch:

   ```powershell
   npm.cmd run generate:meal-images -- --preview-prompt PT_ABOBORA_ASSADA_QUINOA
   npm.cmd run generate:meal-images -- --dry-run
   npm.cmd run generate:meal-images -- --limit 3
   ```

   Prompts use the recipe title and ingredients as the primary visual reference. Preparation text is limited to 30% of the available prompt space (or omitted when there are no ingredients) and serves only as secondary context for visible cooking techniques. Prompts are capped at the 2,048-character model limit.

4. Continue with `npm.cmd run generate:meal-images`. By default, each run generates at most 100 images. Each image uses 172.8 Neurons (measured), so the free daily allocation nominally covers about 57; the run stops with an HTTP 429 error when Cloudflare reports that the allocation is used up. The generator skips image files already present and updates the app registry after each successful image. Run it again after the quota resets to continue. You can change the batch size with `--limit`, but a larger batch may exceed the free allocation.

The generator saves JPEG files. The repository stores recipe images as WebP and videos as H.264 CRF 30, so after each batch (and after downloading videos) run `.venv\Scripts\python.exe scripts/convert-new-media.py <backup-folder>`, then `npm.cmd run generate:meal-images -- --sync-only`. It converts only files git does not track yet and moves the originals to the backup folder, outside the repository.

The generator saves JPEG files. The repository stores recipe images as WebP and videos as H.264 CRF 30, so after each batch (and after downloading videos) run `.venv\Scripts\python.exe scripts/convert-new-media.py <backup-folder>`, then `npm.cmd run generate:meal-images -- --sync-only`. It converts only files git does not track yet and moves the originals to the backup folder, outside the repository.

To update the static registry from image files already present without calling the API, run:

```powershell
npm.cmd run generate:meal-images -- --sync-only
```

References: [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) and [FLUX.1 Schnell model details](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/).

## Generating recipe videos

### Recommended free option: Kaggle (2× T4 GPU, runs in the background)

Kaggle notebooks include a free GPU quota (currently about 30 GPU hours per
week) and a "Save & Run All" mode that keeps running for up to 12 hours with
the browser closed. The script uses the short English `video_prompt` from
`assets/data/image-prompts.json` (rebuild it with `npm.cmd run build:image-prompts`).

1. Create a Kaggle account and verify a phone number (required for GPU and
   internet access in notebooks).
2. Create a **Dataset** named `panorama-recipes` with three files:
   `assets/data/recipes.json`, `assets/data/image-prompts.json` and
   `scripts/generate-meal-videos-colab.py`.
3. Create a **Notebook**, add that dataset as input, and in the notebook
   settings choose **Accelerator: GPU T4 x2** and **Internet: on**.
4. Cell 1 – install dependencies and copy the files:

   ```python
   !pip install -q -U diffusers transformers accelerate ftfy "imageio[ffmpeg]"
   !mkdir -p /kaggle/working/data /kaggle/working/videos
   !cp /kaggle/input/panorama-recipes/* /kaggle/working/data/
   ```

5. Cell 2 – test with one video first and check the time it prints:

   ```python
   !python /kaggle/working/data/generate-meal-videos-colab.py --recipes /kaggle/working/data/recipes.json --output-dir /kaggle/working/videos --limit 1
   ```

6. Cell 3 – the full batch, one process per GPU (each handles half of the
   missing recipes). Adjust `--limit` so a run fits in 12 hours:

   ```bash
   %%bash
   cd /kaggle/working
   ARGS="--recipes data/recipes.json --output-dir videos --limit 100"
   CUDA_VISIBLE_DEVICES=0 python data/generate-meal-videos-colab.py $ARGS --shard 0/2 > gpu0.log 2>&1 &
   CUDA_VISIBLE_DEVICES=1 python data/generate-meal-videos-colab.py $ARGS --shard 1/2 > gpu1.log 2>&1 &
   wait
   tail -n 3 gpu0.log gpu1.log
   ```

7. Click **Save Version → Save & Run All (Commit)** and close the browser.
   When it finishes, download the MP4 files from the version's **Output** tab
   into `assets/videos/meals/`.
8. To continue next time, add the previous version's output as an input and
   copy its videos before generating, so they are skipped:

   ```python
   !cp /kaggle/input/<previous-output>/videos/*.mp4 /kaggle/working/videos/ 2>/dev/null || true
   ```

Quotas and limits are set by Kaggle and can change. Videos are 480p, about
3 seconds (49 frames at 15 fps), generated with Wan 2.1 T2V 1.3B.

### Alternative: Google Colab (no Hugging Face Space setup)

If you do not want to create and deploy a Hugging Face Space, the Colab script
can run Wan 2.1 directly in an interactive Google Colab notebook. It needs no
Hugging Face token or hosted inference API. Colab may offer a free GPU, but GPU
availability and usage limits fluctuate; a runtime can be refused or stopped.
Generating ten clips may take multiple sessions. This is a testing path, not a
guaranteed free production service.

1. Open [Google Colab](https://colab.research.google.com/) and create a notebook.
2. In the notebook, select **Runtime > Change runtime type > T4 GPU** (if that
   GPU is currently available to your account).
3. Upload `scripts/generate-meal-videos-colab.py` and
   `assets/data/recipes.json` using the notebook's Files panel.
4. Run a cell to install the video dependencies:

   ```python
   %pip install -U diffusers transformers accelerate ftfy "imageio[ffmpeg]"
   ```

5. Mount Google Drive, then preview a prompt and check the inventory. These
   checks do not load the model or use GPU time:

   ```python
   from google.colab import drive
   drive.mount("/content/drive")
   ```

   ```python
   !python /content/generate-meal-videos-colab.py --recipes /content/recipes.json --preview-prompt PT_ABOBORA_ASSADA_QUINOA
   !python /content/generate-meal-videos-colab.py --recipes /content/recipes.json --output-dir "/content/drive/MyDrive/PanoramaLifestyle/assets/videos" --dry-run
   ```

6. Start with one video to check quality and whether the free GPU runtime can
   handle the model:

   ```python
   !python /content/generate-meal-videos-colab.py --recipes /content/recipes.json --output-dir "/content/drive/MyDrive/PanoramaLifestyle/assets/videos" --limit 1
   ```

   If that succeeds, change `--limit 1` to `--limit 10`. Completed MP4s are
   saved to Drive immediately and are skipped on the next run, so a disconnected
   runtime can be resumed by running the same command again. The model itself
   must be downloaded again when Colab starts a fresh runtime.

7. Copy the completed MP4 files from the Drive folder into the project's
   `assets/videos/` folder. This generator does not automatically bundle
   them into the Expo app.

The script uses Wan 2.1 T2V 1.3B, 480p output, and defaults to 49 frames with
20 inference steps. It derives prompts from recipe ingredients and preparation
steps and does not use still images as input.

### Alternative: Hugging Face ZeroGPU Space

The video generator uses a Hugging Face ZeroGPU Space running the open Wan 2.1
T2V 1.3B model. Unlike the meal-image generator, this produces a short video of
visible cooking actions from the recipe ingredients and preparation steps. It
does not use the recipe image as the video source.

ZeroGPU is a shared, queued GPU service with a small daily free quota. A free
Hugging Face account currently receives 5 minutes of GPU time per day; queue
times and the number of videos that fit in the quota vary. A run may stop after
one clip or fail when the quota is exhausted. It is suitable for testing, not
for generating the full recipe catalogue.

### Create the Hugging Face Space

1. Create a Gradio Space in your Hugging Face account and choose **ZeroGPU**
   hardware. The account must meet Hugging Face's eligibility requirements for
   hosting a free ZeroGPU Space.
2. Set the Space visibility to **Private** so other users cannot consume your
   account's GPU quota.
3. Upload the files from `spaces/meal-video-zerogpu/` to the root of the Space.
   Hugging Face will install `requirements.txt`, download the Wan model, and
   start the app. The first build/start can take a while because the model is
   large.
4. Create a Hugging Face **read** token that can access this private Space.
   Do not put the token in app code or commit it.
5. Append the Space URL and token to the root `.env.local`, keeping any existing
   entries in that file:

   ```dotenv
   HF_SPACE_URL=https://your-account-meal-video-generator.hf.space
   HF_TOKEN=hf_your_read_token
   ```

   Use the Space's `*.hf.space` app URL, not its `huggingface.co/spaces/...`
   page URL.

### Generate videos

First inspect a prompt and check the current inventory. These commands do not
consume GPU quota:

```powershell
npm.cmd run generate:meal-videos -- --preview-prompt PT_ABOBORA_ASSADA_QUINOA
npm.cmd run generate:meal-videos -- --dry-run
```

Generate one video at a time by default:

```powershell
npm.cmd run generate:meal-videos
```

The script saves MP4 files to `assets/videos/meals/`, skips existing videos,
and resumes from the next missing recipe when run again. `--limit 1` is the
recommended setting for free ZeroGPU. A larger limit only controls how many
requests this script will submit; it does not increase the daily quota. The
output is a short 480p clip (about 3 seconds) because this model and duration
are intentionally kept modest for the free shared GPU.

The generation client is `scripts/generate-meal-videos.mjs`; the Space app is
in `spaces/meal-video-zerogpu/`. Generated videos are not automatically bundled
into the Expo app.

### Automatic daily generation on Windows

The Windows scheduler can submit one video-generation request each day and
resume from the next missing recipe. Free ZeroGPU quota is limited, so this is
intended to make gradual progress rather than generate the full catalogue
quickly. The Windows account must be signed in at run time, and the computer
must be on or able to wake for the task.

First deploy `spaces/meal-video-zerogpu/` as a dedicated ZeroGPU Space, then set
its app URL and a read token with access to that Space in `.env.local`. Do not
reuse the Bible Space URL. Install the task only after the Space is running:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\schedule-meal-videos.ps1 -Mode Install
```

Installation verifies that the Space is responding and exposes the
`generate_video` endpoint. The task runs daily at 03:00 local time, starts when
the computer next becomes available if that time was missed, and logs output to
`%LOCALAPPDATA%\PanoramaLifestyle\meal-video-generation.log`. It does not log
the Hugging Face token. To remove the task:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\schedule-meal-videos.ps1 -Mode Remove
```
