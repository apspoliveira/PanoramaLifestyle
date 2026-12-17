---
title: Panorama Meal Video Generator
emoji: 🍲
colorFrom: green
colorTo: yellow
sdk: gradio
python_version: "3.12"
app_file: app.py
models:
  - Wan-AI/Wan2.1-T2V-1.3B-Diffusers
---

# Panorama Meal Video Generator

Generates short, realistic cooking videos from recipe prompts with Wan 2.1 T2V 1.3B.
The app is designed for Hugging Face Spaces ZeroGPU. Select ZeroGPU in the Space
hardware settings; a standard CPU Space cannot run video generation.

Keep this Space private so other users cannot consume your account's shared GPU
quota. The local batch script authenticates with a Hugging Face read token.

The free ZeroGPU quota is limited and shared per Hugging Face account. Expect the
queue to vary and generation to stop when the daily GPU allowance is exhausted.
This is intended for testing small batches, not bulk video production.
