#!/usr/bin/env python3
"""有料API（Gemini など）の呼び出しを、音声生成（TTS）以外では止めるフック。

Bash で実行するコマンドと、そのコマンドが実行するスクリプトファイルの中身を調べ、
有料APIのホストが含まれていて、音声生成（tts / speech / audio）の指定がなければブロックする。
"""
import json, os, re, shlex, sys

PAID_HOSTS = re.compile(r"https?://(generativelanguage\.googleapis\.com|api\.openai\.com)|google\.genai|google\.generativeai|@google/genai|from openai|require\(['\"]openai", re.I)
# 画像を作る呼び出しは、音声の言葉が同じファイルにあっても止める（genimage.py が通ってしまったため。2026-12-20）
IMAGE = re.compile(r"genimage\.py|image_models|imagen|gpt-image|images\.generate|generate_images|IMAGE", re.S)
AUDIO_OK = re.compile(r"tts|text-to-speech|speech|audio|voice|SpeechConfig|speechConfig", re.I)

data = json.loads(sys.stdin.buffer.read().decode("utf-8"))  # Windows でも日本語のフォルダ名を正しく読む
if data.get("tool_name") != "Bash":
    sys.exit(0)
cmd = data.get("tool_input", {}).get("command", "")
cwd = data.get("cwd") or os.getcwd()

texts = [cmd]
try:
    tokens = shlex.split(cmd, posix=True)
except ValueError:
    tokens = cmd.split()
for t in tokens:
    if re.search(r"\.(py|js|mjs|cjs|ts|sh)$", t):
        p = t if os.path.isabs(t) else os.path.join(cwd, t)
        try:
            with open(p, encoding="utf-8", errors="ignore") as f:
                texts.append(f.read())
        except OSError:
            pass

body = "\n".join(texts)
if PAID_HOSTS.search(body) and (IMAGE.search(body) or not AUDIO_OK.search(body)):
    print(
        "このプロジェクトでは、APIクレジット（Gemini / OpenAI API）は音声生成のときだけ使えます。"
        "画像は Codex 自身の画像生成機能で作ってください。音声生成なら TTS モデルを指定してください。"
        "どうしても必要なら、先にユーザーに確認してください。",
        file=sys.stderr,
    )
    sys.exit(2)
sys.exit(0)
