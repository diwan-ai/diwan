#!/usr/bin/env python3
"""Keep the Hugging Face collection of Diwan in step with the directory.

It reads index.json, finds every entry whose url is a Hugging Face model, dataset
or space, and adds it to the public collection of the diwan-ai org, with a short
note (Arabic first, then English). It also adds Diwan's own datasets.
Safe to run again: items that are already there only get their note updated.

  HF_TOKEN=... python3 scripts/hf-collection.py [--dry-run]

The token needs write access to the diwan-ai org (collections).
"""
import json, re, sys
from huggingface_hub import HfApi

TITLE = "ديوان · Diwan: Arabic models & datasets for agentic AI"  # max 60 characters
DESCRIPTION = ("نماذج ومجموعات بيانات عربية للذكاء الاصطناعي الوكيل يُدرجها ديوان · "
               "Arabic models, datasets and leaderboards listed on Diwan · diwan-ai.github.io")  # max 150
OWN = [
    ("diwan-ai/diwan", "dataset", "ديوان: السجلّ المفتوح للذكاء الاصطناعي العربي (CC0) · Diwan: the open record of Arabic and MENA AI (CC0)"),
    ("diwan-ai/agent-ready-index", "dataset", "مؤشر الجاهزية للوكلاء: درجات شهرية مع الأدلة · Agent-Ready Index: monthly scores with evidence"),
]
HF = re.compile(r"^https://huggingface\.co/(?:(datasets|spaces)/)?([\w.-]+/[\w.-]+)/?$")
KIND = {None: "model", "datasets": "dataset", "spaces": "space"}

def items():
    out = []
    for e in json.load(open("index.json", encoding="utf8"))["entries"]:
        m = HF.match(e.get("url") or "")
        if not m or m.group(2).split("/")[0] in ("blog", "papers"):
            continue
        note = f'{e["summary"]["ar"]} · {e["summary"]["en"]}'
        out.append((m.group(2), KIND[m.group(1)], note[:500]))
    return out

def main():
    dry = "--dry-run" in sys.argv
    api = HfApi()
    want = items()
    for repo, kind, note in OWN:
        if api.repo_exists(repo, repo_type=kind):
            want.append((repo, kind, note))
    for repo, kind, _ in want:
        print(kind, repo)
    if dry:
        return
    col = api.create_collection(TITLE, namespace="diwan-ai", description=DESCRIPTION, private=False, exists_ok=True)
    have = {(i.item_id, i.item_type): i for i in col.items}
    for repo, kind, note in want:
        old = have.get((repo, kind))
        if old is None:
            api.add_collection_item(col.slug, repo, kind, note=note, exists_ok=True)
        elif (old.note or "") != note:
            api.update_collection_item(col.slug, old.item_object_id, note=note)
    print(f"https://huggingface.co/collections/{col.slug} ({len(want)} items)")

main()
