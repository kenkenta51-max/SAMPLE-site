#!/usr/bin/env python3
"""有料API（Gemini など）の呼び出しを、音声生成（TTS）以外では止めるフック。

Bash で実行するコマンドと、そのコマンドが実行するスクリプトファイルの中身を調べ、
有料APIのホストが含まれていて、音声生成（tts / speech / audio）の指定がなければブロックする。
"""
import json, os, re, shlex, sys

PAID_HOSTS = re.compile(r"https?://(generativelanguage\.googleapis\.com|api\.openai\.com)|google\.genai|google\.generativeai|@google/genai|from openai|require\(['\"]openai", re.I)
AUDIO_OK = re.compile(r"tts|text-to-speech|speech|audio|voice|SpeechConfig|speechConfig", re.I)

data = json.load(sys.stdin)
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
if PAID_HOSTS.search(body) and not AUDIO_OK.search(body):
    print(
        "このプロジェクトでは、APIクレジット（Gemini / OpenAI API）は音声生成のときだけ使えます。"
        "画像生成は Codex（codex exec）で行ってください。音声生成なら TTS モデルを指定してください。"
        "どうしても必要なら、先にユーザーに確認してください。",
        file=sys.stderr,
    )
    sys.exit(2)
sys.exit(0)
