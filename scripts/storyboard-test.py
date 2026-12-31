#!/usr/bin/env python3
"""Compare free video models on the storyboards of one recipe. Nothing here is paid.

  storyboard-test.py kaggle [--models a,b] [--shots 1,2] [--max-minutes 120]
      Build the Kaggle notebook and, if the Kaggle CLI has a token, push it.
      --name full runs in a second notebook, without replacing a session already running.
  storyboard-test.py download      Fetch the videos of the last Kaggle session.
  storyboard-test.py hf [...]      Free Hugging Face Spaces (small daily quota; rerun to continue).
  storyboard-test.py redo --recipe ID --shots 4,5   Set bad shots aside to be made again first.
  storyboard-test.py page          Rebuild video-tests/storyboards/index.html.

      --batch N makes whole videos for the next N recipes without one.

  storyboard-test.py auto          Collect the finished batch and send the next, until every recipe is done.

All take --recipe ID (default PT_ABOCATE_CENTEIO). Needs gradio_client and kaggle (in .venv).
"""
import argparse, datetime, html, json, os, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RUNNER = ROOT / "scripts/storyboard-tests/kaggle_run.py"
OUT = ROOT / "video-tests/storyboards"
KERNEL = "panorama-storyboard-tests"
KAGGLE_MODELS = ["wan21-rapido", "wan21", "wan22-5b", "wan22-14b", "ltx095", "cogvideox-2b"]
# name: (Space, endpoint, arguments besides the prompt)
HF_MODELS = {
    "hf-ltx23": ("Lightricks/LTX-2-3", "/generate_video",
                 dict(input_image=None, duration=4, enhance_prompt=False, seed=7, randomize_seed=False,
                      height=704, width=1280)),
    "hf-ltx-distilled": ("Lightricks/ltx-video-distilled", "/text_to_video",
                         dict(input_image_filepath=None, input_video_filepath=None, height_ui=512, width_ui=704,
                              mode="text-to-video", duration_ui=2, seed_ui=7, randomize_seed=False,
                              improve_texture_flag=True,
                              negative_prompt="worst quality, inconsistent motion, blurry, jittery, distorted")),
}


def storyboard(recipe):
    rows = json.loads((ROOT / "assets/data/video-storyboards.json").read_text(encoding="utf-8-sig"))
    for row in rows:
        if row["id"] == recipe:
            return row
    sys.exit(f"Não há storyboard para {recipe}.")


def secret(name):
    env = ROOT / ".env.local"
    for line in env.read_text().splitlines() if env.exists() else []:
        key, _, value = line.partition("=")
        if key.strip() == name:
            return value.strip().strip("\"'")
    return os.environ.get(name, "")


def kaggle(*args):
    local = ROOT / ".venv/bin/kaggle"
    command = str(local) if local.exists() else shutil.which("kaggle")
    if not command:
        return None
    env = {**os.environ}
    if secret("KAGGLE_API_TOKEN"):
        env["KAGGLE_API_TOKEN"] = secret("KAGGLE_API_TOKEN")
    return subprocess.run([command, *args], capture_output=True, text=True, env=env)


def kaggle_user():
    result = kaggle("config", "view")
    for line in (result.stdout if result else "").splitlines():
        name, _, value = line.partition(":")
        if name.strip().lstrip("- ") == "username" and value.strip() not in ("", "None"):
            return value.strip()
    return None


def missing_recipes(count):
    """Recipes still without a wan22-14b video: first those with no video at all, the meal plan's soonest ahead."""
    have = {p.stem for p in (ROOT / "assets/videos/meals").glob("*.mp4")}
    done = {p.parent.parent.name for p in OUT.glob("*/wan22-14b/completo.mp4")}
    plan = json.loads((ROOT / "assets/data/meal_plan.json").read_text(encoding="utf-8-sig"))
    rows = json.loads((ROOT / "assets/data/video-storyboards.json").read_text(encoding="utf-8-sig"))
    boards = {row["id"] for row in rows if row.get("shots")}
    upcoming = []
    for offset in range(366):
        date = datetime.date.today() + datetime.timedelta(offset)
        days = plan.get(str(date.month))
        if days:
            day = days[(date.day - 1) % len(days)]
            upcoming += [day[meal] for meal in ("breakfast", "lunch", "dinner") if day.get(meal)]
    ordered = dict.fromkeys(upcoming + [row["id"] for row in rows])
    todo = [r for r in ordered if r in boards and r not in done]
    again = [r for r in redo_list() if r not in done]  # rejected shots go before everything else
    return list(dict.fromkeys(again + sorted(todo, key=lambda r: r in have)))[:count]  # stable: keeps the plan order


def redo_list():
    path = OUT / "refazer.json"
    return json.loads(path.read_text()) if path.exists() else []


def redo(recipe, shots):
    """Reject bad shots: they are set aside and made again in the next batch. Change their prompts first."""
    folder = OUT / recipe / "wan22-14b"
    aside = ROOT / "video-tests/rejeitados" / recipe / time.strftime("%Y%m%d-%H%M%S")
    aside.mkdir(parents=True)
    for name in [f"plano{n}.mp4" for n in shots] + ["completo.mp4"]:
        if (folder / name).exists():
            shutil.move(folder / name, aside / name)
    (OUT / "refazer.json").write_text(json.dumps(list(dict.fromkeys(redo_list() + [recipe]))))
    print(f"{recipe}: planos {shots} para refazer.")


def build_kernel(recipes, models, shots, max_minutes):
    jobs = []
    for recipe in recipes:
        board = storyboard(recipe)
        # In a batch, the shots a previous session already made are not made again.
        numbers = shots or [n for n in range(1, len(board["shots"]) + 1)
                            if not (OUT / recipe / models[0] / f"plano{n}.mp4").exists()]
        jobs.append({"recipe": recipe, "shots": numbers,
                     "prompts": [board["shots"][n - 1]["prompt"] for n in numbers]})
    config = {"jobs": jobs, "models": models, "max_minutes": max_minutes}
    folder = ROOT / "node_modules/.cache/storyboard-tests/kernel"
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True)
    source = RUNNER.read_text(encoding="utf-8")
    (folder / "storyboard_tests.py").write_text(source.replace("__CONFIG__", json.dumps(config), 1), encoding="utf-8")
    return folder


def run_kaggle(args, shots):
    models = args.models.split(",") if args.models else KAGGLE_MODELS
    unknown = set(models) - set(KAGGLE_MODELS)
    if unknown:
        sys.exit(f"Modelos desconhecidos: {', '.join(unknown)}. Há: {', '.join(KAGGLE_MODELS)}")
    recipes = missing_recipes(args.batch) if args.batch else [args.recipe]
    folder = build_kernel(recipes, models, None if args.batch else shots, args.max_minutes)
    print(f"{len(recipes)} receitas, {len(models)} modelos, no máximo {args.max_minutes} minutos de GPU.")
    print(" ".join(recipes))
    user = kaggle_user()
    if not user:
        print(f"Sem Kaggle CLI ou sem token. Pode colar este ficheiro num notebook do Kaggle (GPU T4, internet ligada):\n"
              f"  {folder / 'storyboard_tests.py'}")
        return
    kernel = f"{KERNEL}-{args.name}" if args.name else KERNEL
    push(folder, user, kernel)
    print(f"Acompanhar em https://www.kaggle.com/code/{user}/{kernel}\n"
          "Quando terminar: scripts/storyboard-test.py download")


def download(name):
    user = kaggle_user()
    if not user:
        sys.exit("Sem token do Kaggle. Descarregue o zip no site e extraia a pasta 'storyboards' para video-tests/.")
    folder = ROOT / "node_modules/.cache/storyboard-tests/output"
    shutil.rmtree(folder, ignore_errors=True)
    result = kaggle("kernels", "output", f"{user}/{KERNEL}-{name}" if name else f"{user}/{KERNEL}", "-p", str(folder), "-o")
    print((result.stdout + result.stderr).strip()[-600:])
    if (folder / "storyboards").is_dir():
        shutil.copytree(folder / "storyboards", OUT, dirs_exist_ok=True)
    return result.returncode == 0


def run_hf(args, shots):
    from gradio_client import Client

    board = storyboard(args.recipe)
    token = secret("HF_TOKEN")
    for name in args.models.split(",") if args.models else HF_MODELS:
        space, endpoint, options = HF_MODELS[name]
        out = OUT / args.recipe / name
        out.mkdir(parents=True, exist_ok=True)
        record_path = OUT / args.recipe / f"{name}.json"
        record = json.loads(record_path.read_text()) if record_path.exists() else {
            "model": name, "repo": space, "width": options.get("width", options.get("width_ui")),
            "height": options.get("height", options.get("height_ui")), "clips": {}}
        client = None
        for number in shots:
            target = out / f"plano{number}.mp4"
            if target.exists():
                continue
            clock = time.time()
            try:
                client = client or Client(space, token=token or None, verbose=False)
                video = client.predict(prompt=board["shots"][number - 1]["prompt"], api_name=endpoint, **options)[0]
            except Exception as error:
                print(f"{name}: plano {number} falhou: {str(error)[:300]}")
                break  # out of quota or Space down: the other shots would fail too
            shutil.copy(video["video"] if isinstance(video, dict) else video, target)
            record["clips"][str(number)] = round(time.time() - clock)
            record_path.write_text(json.dumps(record))
            print(f"{name}: plano {number} OK", flush=True)


def gpu_hours_left():
    result = kaggle("quota")
    for line in result.stdout.splitlines():
        columns = line.split()
        if columns[:1] == ["GPU"]:
            return float(columns[2].rstrip("h"))
    return None


def auto():
    """Collect the finished batch and send the next one. Meant to be run again and again (timer or by hand)."""
    state, stop = OUT / "lote.json", OUT / "lote-parado.txt"
    if stop.exists():
        sys.exit(f"Parado: {stop.read_text()} (apague {stop} para retomar)")
    user = kaggle_user()
    if not user:
        sys.exit("Sem token do Kaggle.")
    status = kaggle("kernels", "status", f"{user}/{KERNEL}-lote").stdout
    if not any(word in status for word in ("COMPLETE", "ERROR", "CANCEL")):
        print(status.strip() or "Não foi possível ler o estado; fica para a próxima.")
        return
    if state.exists():
        sent = json.loads(state.read_text())
        count = lambda: sum(len(list(OUT.glob(f"{r}/wan22-14b/plano*.mp4"))) for r in sent)
        before = count()
        if not download("lote"):
            print("O descarregamento falhou; fica para a próxima.")
            return
        page()
        install()
        if count() == before:
            stop.write_text("o último lote não trouxe nenhum clip novo; ver o registo no Kaggle")
            return
        state.unlink()
    hours = gpu_hours_left()
    minutes = min(600, int((hours or 0) * 60) - 30)
    if minutes < 90:
        print(f"Quota de GPU insuficiente ({hours} h); volta a tentar depois da renovação.")
        return
    recipes = missing_recipes(minutes // 55 + 2)
    if not recipes:
        print("Todas as receitas têm vídeo.")
        return
    folder = build_kernel(recipes, ["wan22-14b"], None, minutes)
    if push(folder, user, f"{KERNEL}-lote"):
        state.write_text(json.dumps(recipes))


def push(folder, user, kernel):
    (folder / "kernel-metadata.json").write_text(json.dumps({
        "id": f"{user}/{kernel}", "title": kernel, "code_file": "storyboard_tests.py", "language": "python",
        "kernel_type": "script", "is_private": True, "enable_gpu": True, "enable_internet": True,
        "dataset_sources": [], "competition_sources": [], "kernel_sources": []}))
    result = kaggle("kernels", "push", "-p", str(folder), "--accelerator", "NvidiaTeslaT4")
    print((result.stdout + result.stderr).strip())
    return "successfully pushed" in result.stdout


def join(model, total):
    """Once every shot exists, one video with the whole storyboard."""
    clips = [model / f"plano{n}.mp4" for n in range(1, total + 1)]
    full = model / "completo.mp4"
    if not all(c.exists() for c in clips) or not shutil.which("ffmpeg"):
        return
    if full.exists() and full.stat().st_mtime >= max(c.stat().st_mtime for c in clips):
        return
    listing = model / "lista.txt"
    listing.write_text("".join(f"file '{c.name}'\n" for c in clips))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", str(listing), "-an", "-c:v", "libx264",
                    "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(full)], check=True)
    listing.unlink()


def install():
    """Put each finished wan22-14b video in the app, over the older one (which stays in git)."""
    target_folder = ROOT / "assets/videos/meals"
    new = 0
    for full in OUT.glob("*/wan22-14b/completo.mp4"):
        target = target_folder / f"{full.parent.parent.name}.mp4"
        if target.exists() and target.stat().st_mtime >= full.stat().st_mtime:
            continue
        partial = full.with_name("app.tmp.mp4")  # never leave a half written video in the app
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(full), "-an", "-c:v", "libx264", "-crf", "30",
                        "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(partial)], check=True)
        shutil.move(partial, target)
        new += 1
        print(f"Instalado: {target.name} ({target.stat().st_size // 1024} KB)")
    if new:
        subprocess.run(["node", "scripts/build-video-registry.mjs"], cwd=ROOT, check=True)


def page():
    """One row per shot, one column per model."""
    esc = html.escape
    body = []
    for folder in sorted(p for p in OUT.glob("*") if p.is_dir()):
        board = storyboard(folder.name)
        models = sorted(p for p in folder.glob("*") if p.is_dir() and any(p.glob("*.mp4")))
        body.append(f"<h2>{esc(board['title_en'])}</h2>")
        whole = []
        for model in models:
            join(model, len(board["shots"]))
            if (model / "completo.mp4").exists():
                whole.append(f"<figure><video controls preload='metadata' src='{folder.name}/{model.name}/completo.mp4'>"
                             f"</video><figcaption><b>{esc(model.name)}</b></figcaption></figure>")
        if whole:
            body.append(f"<h3>Vídeo completo</h3><div class='g'>{''.join(whole)}</div>")
        for number, shot in enumerate(board["shots"], 1):
            cells = []
            for model in models:
                clip = model / f"plano{number}.mp4"
                if not clip.exists():
                    continue
                record = folder / f"{model.name}.json"
                info = json.loads(record.read_text()) if record.exists() else {}
                seconds = info.get("clips", {}).get(str(number))
                detail = f"{info.get('width', '?')}×{info.get('height', '?')}" + (f", gerado em {seconds} s" if seconds else "")
                cells.append(f"<figure><video controls loop muted preload='metadata' src='{folder.name}/{model.name}/{clip.name}'>"
                             f"</video><figcaption><b>{esc(model.name)}</b> {detail}</figcaption></figure>")
            if cells:
                body.append(f"<h3>Plano {number}</h3><p>{esc(shot['prompt'])}</p><div class='g'>{''.join(cells)}</div>")
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "index.html").write_text(
        "<!doctype html><html lang='pt-PT'><meta charset='utf-8'><title>Storyboards por modelo</title>"
        "<style>body{font:15px system-ui;margin:24px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));"
        "gap:16px}video{width:100%;background:#000}figure{margin:0}p{max-width:900px;color:#555}</style>"
        "<h1>Storyboards por modelo</h1>" + "".join(body), encoding="utf-8")
    print(OUT / "index.html")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["kaggle", "download", "hf", "page", "auto", "redo"])
    parser.add_argument("--recipe", default="PT_ABOCATE_CENTEIO")
    parser.add_argument("--name", help="notebook à parte, ex.: completo")
    parser.add_argument("--batch", type=int, help="as N receitas sem vídeo que o plano de refeições mostra primeiro")
    parser.add_argument("--models")
    parser.add_argument("--shots", help="ex.: 1,3 (por omissão, todos)")
    parser.add_argument("--max-minutes", type=int, default=120)
    args = parser.parse_args()
    total = len(storyboard(args.recipe)["shots"])
    shots = [int(n) for n in args.shots.split(",")] if args.shots else list(range(1, total + 1))
    if not all(1 <= n <= total for n in shots) or not 1 <= args.max_minutes <= 660:
        sys.exit(f"Planos entre 1 e {total}; minutos entre 1 e 660.")
    if args.command == "kaggle":
        run_kaggle(args, shots)
        return
    if args.command == "redo":
        if not args.shots:
            sys.exit("Indique os planos: --shots 1,3")
        redo(args.recipe, shots)
        page()
        return
    if args.command == "auto":
        auto()
        return
    if args.command == "download":
        download(args.name)
    elif args.command == "hf":
        run_hf(args, shots)
    page()
    if args.command in ("download", "page"):
        install()


if __name__ == "__main__":
    main()
