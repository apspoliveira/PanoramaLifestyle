# Continuar o Panorama Lifestyle noutra máquina

Estado a 31 de dezembro de 2026. Instruções para Linux com systemd.

## 1. Antes de sair da máquina antiga

**Parar o temporizador.** Só uma máquina pode enviar lotes; com duas, os estados divergem e gasta-se quota em duplicado.

```bash
systemctl --user disable --now panorama-recipe-videos.timer
```

Se `video-tests/storyboards/lote.json` existir, há um lote enviado e por recolher. O ficheiro tem de ir na cópia (os comandos abaixo levam-no).

## 2. Copiar o projeto

**Não basta clonar do GitHub.** Há muito trabalho sem commit (app, vídeos novos, scripts de geração), e `video-tests/` e `.env.local` nunca vão para o git. Copiar a pasta inteira, sem o que se reinstala:

```bash
rsync -a --exclude node_modules --exclude .venv --exclude .expo \
  ~/Transferências/PanoramaLifestyle/ UTILIZADOR@MAQUINA-NOVA:~/PanoramaLifestyle/
```

Tamanho: cerca de 2,6 GB (1,8 GB são o `.git`). Por disco USB também serve.

Para levar a memória do Claude Code (preferências e histórico de decisões):

```text
Origem:  ~/.claude-home/projects/-home-antonio-Transfer-ncias-PanoramaLifestyle/memory/
Destino: <pasta de configuração do Claude>/projects/<nome derivado do caminho do projeto>/memory/
```

A pasta de configuração é `~/.claude` por omissão (nesta máquina é `~/.claude-home`). Para saber o nome de destino, abrir o Claude Code uma vez na pasta nova.

**Segredos.** `.env.local` tem `KAGGLE_API_TOKEN` e `HF_TOKEN`. Vai na cópia; não o enviar por email nem fazer commit. Se se perder, criar tokens novos no Kaggle (Settings > API) e no Hugging Face.

## 3. Instalar

Versões em uso: Node 22.22, Python 3.14.4, ffmpeg 8.0.

```bash
sudo apt install ffmpeg python3-venv curl
cd ~/PanoramaLifestyle
npm ci
python3 -m venv .venv
.venv/bin/pip install kaggle==2.2.6 gradio_client==2.7.2 huggingface_hub==2.8.0
```

O Node 22 instala-se à parte (nvm ou NodeSource).

## 4. Confirmar o Kaggle

```bash
set -a; . ./.env.local; set +a
.venv/bin/kaggle quota
.venv/bin/kaggle kernels status apspoliveira/panorama-storyboard-tests-lote
.venv/bin/python scripts/storyboard-test.py auto
```

O último comando recolhe o lote terminado, instala os vídeos e envia o seguinte. Se não houver quota, diz e não faz nada.

## 5. Temporizador automático

Criar `~/.config/systemd/user/panorama-recipe-videos.service` (`%h` é a pasta pessoal; ajustar se o projeto ficar noutro sítio):

```ini
[Unit]
Description=Panorama Lifestyle: recolher e enviar lotes de vídeos de receitas (Kaggle)

[Service]
Type=oneshot
WorkingDirectory=%h/PanoramaLifestyle
ExecStart=%h/PanoramaLifestyle/.venv/bin/python %h/PanoramaLifestyle/scripts/storyboard-test.py auto
TimeoutStartSec=2h
```

E `~/.config/systemd/user/panorama-recipe-videos.timer`:

```ini
[Unit]
Description=Panorama Lifestyle: vídeos de receitas, de hora a hora

[Timer]
OnCalendar=hourly
Persistent=true

[Install]
WantedBy=timers.target
```

Ativar:

```bash
systemctl --user daemon-reload
systemctl --user enable --now panorama-recipe-videos.timer
loginctl enable-linger "$USER"
journalctl --user -u panorama-recipe-videos -f
```

## 6. Arrancar a app com o computador (opcional)

`~/.config/systemd/user/panorama-lifestyle.service`:

```ini
[Unit]
Description=Panorama Lifestyle (Expo web, porta 8081)
After=network.target

[Service]
Type=simple
WorkingDirectory=%h/PanoramaLifestyle
Environment=BROWSER=none
ExecStart=/usr/bin/env node node_modules/.bin/expo start --web --port 8081
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
```

Se o Node vier do nvm, o systemd não o encontra: trocar `/usr/bin/env node` pelo caminho dado por `which node`.

```bash
systemctl --user daemon-reload
systemctl --user enable --now panorama-lifestyle
```

Para abrir o navegador no início de sessão, `~/.config/autostart/panorama-lifestyle.desktop`:

```ini
[Desktop Entry]
Type=Application
Name=Panorama Lifestyle
Exec=sh -c "curl -sf -o /dev/null --retry 120 --retry-delay 2 --retry-connrefused http://localhost:8081 && xdg-open http://localhost:8081"
Terminal=false
```

## 7. Geração de vídeos: como funciona

| O quê | Onde |
|---|---|
| Comandos (`auto`, `redo`, `download`, `page`) | `scripts/storyboard-test.py` |
| Código que corre no Kaggle (Wan 2.2 14B, T4) | `scripts/storyboard-tests/kaggle_run.py` |
| Prompts de cada plano | `assets/data/video-storyboards.json` |
| Lote enviado | `video-tests/storyboards/lote.json` |
| Receitas com planos a refazer | `video-tests/storyboards/refazer.json` |
| Clips gerados | `video-tests/storyboards/<RECEITA>/wan22-14b/` |
| Planos rejeitados | `video-tests/rejeitados/` |
| Vídeos instalados na app | `assets/videos/meals/` |
| Página para os ver | `video-tests/storyboards/index.html` |

Se um lote não trouxer nenhum clip, o script cria `video-tests/storyboards/lote-parado.txt` e para. Ver o registo no Kaggle, corrigir e apagar o ficheiro.

### Estado

- 9 receitas com vídeo novo, de 1102.
- Na fila para refazer (7 planos): quinoa (2, 6), papa de sarraceno (1), sopa de lentilha (4, 5), tacos de feijão (5), salada verde (4). Os prompts já foram corrigidos.
- A seguir: salteado de tempeh, pudim de chia, torrada de abacate (`PT_TORRADA_ABACATE`) e as restantes.
- Quota: 30 h por semana, renova sábado às 00:00 UTC. Restavam 1,21 h; renova a 2 de janeiro.
- Ritmo: 11 a 13 min por plano; faltam cerca de 39 a 46 semanas.
- Para acelerar: Colab Pro ligado ao Kaggle (+15 h por semana, promoção que pode acabar).

### Regras combinadas

- Fazer vídeo para todas as receitas, **substituindo** os antigos (os antigos estão no git).
- Só soluções gratuitas, salvo nova decisão.
- Ver fotogramas de cada vídeo novo e refazer, sem perguntar, os planos maus: corrigir o prompt e depois

  ```bash
  .venv/bin/python scripts/storyboard-test.py redo --recipe ID --shots 4,5
  ```

- `PT_ABOCATE_CENTEIO` está aprovado: não refazer.

Erros frequentes nos prompts: ingredientes que a receita não leva, lentilhas desenhadas como grão-de-bico, couve como feijão-verde, ecrã dividido, recipientes já cheios antes de o serem. Descrever forma, cor e tamanho do ingrediente resolve parte.

Ver fotogramas de um vídeo:

```bash
f=assets/videos/meals/ID.mp4
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $f)
ffmpeg -y -i $f -vf "fps=18/$d,scale=320:-2,tile=6x3" -frames:v 1 folha.jpg
```

## 8. A app

Expo SDK 57, React Native, expo-router. Ler a documentação da versão 57 antes de mexer no código (`AGENTS.md`).

```bash
npx expo start --web --port 8081   # não arrancar se o serviço já estiver ativo
npx tsc --noEmit
npm test
npx expo lint src
```

Repositório: `github.com/apspoliveira/PanoramaLifestyle`, ramo `main`. Há alterações por fazer commit: confirmar com `git status`.

Por testar: Android e iOS num telefone real (incluindo o modo de treino e o modo cozinhar).

## 9. Primeira mensagem para o Claude Code na máquina nova

> Lê PASSAR-PARA-OUTRA-MAQUINA.md e a memória do projeto, confirma que o Kaggle e o temporizador funcionam e diz-me como está a geração dos vídeos.
