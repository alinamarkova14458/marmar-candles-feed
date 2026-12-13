#!/usr/bin/env python3
"""Free Instagram scheduler for MarMar: publishes due posts via Instagram API (unified login).

Queue: social/instagram/queue/*.json, each file is a JSON list of posts:
  {"date": "2026-11-20T18:00:00",          # Riga time if no offset given
   "type": "image" | "carousel" | "reel" | "story",   # default "image"
   "media": ["https://.../1.jpg", ...],     # public URLs: JPEG for images, MP4/MOV for a reel;
                                            # a story is 1 JPEG or MP4/MOV, ideally 1080x1920, no caption
   "caption": "...",
   "trial": "SS_PERFORMANCE" | "MANUAL",   # reel only, optional: trial reel shown to non-followers
                                            # first; SS_PERFORMANCE = Instagram shares it with
                                            # followers if it performs, MANUAL = Alina decides in the app
   "id": "..."}                             # optional; default = hash of date+media
A queue file reaches master only by Alina merging a pull request: the merge is her approval.

State: social/instagram/published.json  {id: {"media_id"|"error"|"skipped": ..., "at": ...}}
Env: IG_ACCESS_TOKEN (secret: never-expiring system user token, saved by instagram-connect.yml)
     DRY_RUN=1 -> print what would be published and check the token, change no state
Never prints tokens.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone

import requests

from pinterest_scheduler import RIGA, load_queue, load_state, mask, parse_date, save_state  # noqa: F401

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUEUE_GLOB = os.path.join(ROOT, "social", "instagram", "queue", "*.json")
STATE_PATH = os.path.join(ROOT, "social", "instagram", "published.json")
API = "https://graph.facebook.com/v27.0"  # new apps get unified login, not graph.instagram.com

# GitHub starts the cron only every ~4-5 h; a run waits for a post due before the next run.
WAIT_AHEAD = timedelta(hours=5, minutes=20)   # how long one run stays on duty
HOLD_HORIZON = timedelta(hours=48)            # stay on duty only if a post is this close
CHECK_EVERY = timedelta(minutes=15)
MAX_LATE = timedelta(hours=24)   # GitHub cron runs hours late; later than this -> skipped
MAX_HASHTAGS = 5                 # Alina's brand rule
MAX_CAPTION = 2200               # Instagram limit
TRIAL_STRATEGIES = ("SS_PERFORMANCE", "MANUAL")  # Instagram trial reels (graduation strategy)


def post_id(it: dict) -> str:
    if it.get("id"):
        return str(it["id"])
    raw = it["date"] + "|" + "|".join(media(it))
    return hashlib.sha1(raw.encode()).hexdigest()[:16]


def media(it: dict) -> list[str]:
    m = it.get("media", [])
    return [m] if isinstance(m, str) else list(m)


def is_video(url: str) -> bool:
    return url.split("?")[0].lower().endswith((".mp4", ".mov"))


def problem(it: dict) -> str | None:
    """Reasons a post must not go out as is (checked before any API call)."""
    kind, urls, cap = it.get("type", "image"), media(it), it.get("caption", "")
    if kind not in ("image", "carousel", "reel", "story"):
        return f"unknown type {kind}"
    if not urls or not all(u.startswith("https://") for u in urls):
        return "media must be public https URLs"
    if kind == "carousel" and not 2 <= len(urls) <= 20:
        return "carousel needs 2-20 media"
    if kind != "carousel" and len(urls) != 1:
        return f"{kind} needs exactly 1 media"
    if "trial" in it and (kind != "reel" or it["trial"] not in TRIAL_STRATEGIES):
        return f"trial must be one of {TRIAL_STRATEGIES} on a reel"
    if len(re.findall(r"#\w", cap)) > MAX_HASHTAGS:
        return f"more than {MAX_HASHTAGS} hashtags"
    if len(cap) > MAX_CAPTION:
        return f"caption longer than {MAX_CAPTION}"
    return None


def plan(items: list[dict], state: dict, now: datetime):
    """Return (to_publish, to_skip) for this run."""
    to_publish, to_skip = [], []
    for it in items:
        it["_id"] = post_id(it)
        if it["_id"] in state or it["_when"] > now:
            continue
        why = "too late" if now - it["_when"] > MAX_LATE else problem(it)
        (to_skip.append((it, why)) if why else to_publish.append(it))
    return to_publish, to_skip


class Api:
    def __init__(self, token: str):
        self.h = {"Authorization": f"Bearer {token}"}

    def call(self, method: str, path: str, **params) -> dict:
        r = requests.request(method, f"{API}/{path}", headers=self.h, params=params, timeout=60)
        if r.status_code != 200:
            raise RuntimeError(f"{path}: HTTP {r.status_code} {r.text[:300]}")
        return r.json()

    def account(self) -> dict:
        accs = self.call("GET", "me/assigned_instagram_accounts", fields="id,username")["data"]
        if not accs:  # Business Settings system user token: Instagram is reached via the FB Page
            pages = self.call("GET", "me/accounts",
                              fields="instagram_business_account{id,username}")["data"]
            accs = [p["instagram_business_account"] for p in pages if p.get("instagram_business_account")]
        if not accs:
            raise RuntimeError("token has no Instagram account assigned")
        return accs[0]  # only @marmar.candles is connected

    def wait(self, container: str) -> None:
        for _ in range(10):  # reels need processing time; docs: poll ~1/min, max 5 min
            status = self.call("GET", container, fields="status_code")["status_code"]
            if status == "FINISHED":
                return
            if status in ("ERROR", "EXPIRED"):
                raise RuntimeError(f"container {status}")
            time.sleep(30)
        raise RuntimeError("container still processing after 5 min")

    def publish(self, uid: str, it: dict) -> str:
        kind, urls, cap = it.get("type", "image"), media(it), it.get("caption", "")
        if kind == "image":
            c = self.call("POST", f"{uid}/media", image_url=urls[0], caption=cap)["id"]
        elif kind == "story":  # Instagram shows no caption on stories
            src = {"video_url": urls[0]} if is_video(urls[0]) else {"image_url": urls[0]}
            c = self.call("POST", f"{uid}/media", media_type="STORIES", **src)["id"]
        elif kind == "reel":
            extra = ({"trial_params": json.dumps({"graduation_strategy": it["trial"]})}
                     if it.get("trial") else {"share_to_feed": "true"})
            c = self.call("POST", f"{uid}/media", media_type="REELS", video_url=urls[0],
                          caption=cap, **extra)["id"]
        else:
            kids = [self.call("POST", f"{uid}/media", image_url=u, is_carousel_item="true")["id"]
                    for u in urls]
            for k in kids:
                self.wait(k)
            c = self.call("POST", f"{uid}/media", media_type="CAROUSEL",
                          children=",".join(kids), caption=cap)["id"]
        self.wait(c)
        return self.call("POST", f"{uid}/media_publish", creation_id=c)["id"]


def next_ahead(items: list[dict], state: dict, now: datetime) -> timedelta | None:
    """Time until the next unpublished post that is still in the future."""
    return min((it["_when"] - now for it in items if post_id(it) not in state and it["_when"] > now), default=None)


def refresh_queue() -> None:
    """Pick up posts merged to master while this run is on duty (Actions only)."""
    if os.environ.get("GITHUB_ACTIONS"):
        subprocess.run(["git", "pull", "-q", "--ff-only"], cwd=ROOT, check=False)


def main() -> int:
    """Publish due posts, then stay on duty while posts are coming (GitHub starts the cron
    hours late, sometimes 8 h+). A run checks every CHECK_EVERY, publishes on time, and after
    WAIT_AHEAD starts its successor (CHAIN_FILE for the workflow) so someone is always awake."""
    dry = os.environ.get("DRY_RUN") == "1"
    failed, start = False, datetime.now(timezone.utc)
    while True:
        failed |= run_once(dry)
        if dry:
            return 0
        refresh_queue()
        now = datetime.now(timezone.utc)
        ahead = next_ahead(load_queue(QUEUE_GLOB), load_state(STATE_PATH), now)
        if ahead is None or ahead > HOLD_HORIZON:
            return 1 if failed else 0
        if now - start >= WAIT_AHEAD:
            print(f"  next post in {ahead}: handing over to a new run")
            if os.environ.get("CHAIN_FILE"):
                open(os.environ["CHAIN_FILE"], "w").close()
            return 1 if failed else 0
        nap = min(ahead + timedelta(seconds=5), CHECK_EVERY, start + WAIT_AHEAD - now)
        print(f"  on duty: next post in {ahead}, checking again in {nap}")
        time.sleep(max(nap.total_seconds(), 1))


def run_once(dry: bool) -> bool:
    """Publish everything due now. Returns True if a post failed."""
    now = datetime.now(timezone.utc)
    state = load_state(STATE_PATH)
    to_publish, to_skip = plan(load_queue(QUEUE_GLOB), state, now)
    print(f"{now.astimezone(RIGA):%Y-%m-%d %H:%M} Riga | dry={dry} | "
          f"due={len(to_publish)} skip={len(to_skip)}")

    for it, why in to_skip:
        print(f"  SKIP {it['_id']} {it['date']} ({why})")
        if not dry:
            state[it["_id"]] = {"skipped": why, "at": now.isoformat(), "file": it["_file"]}
    if dry:
        if os.environ.get("IG_ACCESS_TOKEN"):  # read-only check that the token works
            mask(os.environ["IG_ACCESS_TOKEN"])
            api = Api(os.environ["IG_ACCESS_TOKEN"])
            perms = api.call("GET", "me/permissions")["data"]  # names only, no secrets
            print("  permissions:", sorted(p["permission"] for p in perms if p.get("status") == "granted"))
            acc = api.account()
            print(f"  token OK: @{acc.get('username')} (id {acc['id']})")
        for it in to_publish:
            print(f"  WOULD {it['_id']} {it['date']} {it.get('type', 'image')} {it.get('caption', '')[:60]!r}")
        return False

    token = os.environ["IG_ACCESS_TOKEN"]
    mask(token)
    api = Api(token)
    uid = api.account()["id"] if to_publish else None
    for it in to_publish:
        rec = {"at": now.isoformat(), "file": it["_file"]}
        try:
            rec["media_id"] = api.publish(uid, it)
            try:  # for the PLAN.md link; a missing link must not mark the post as failed
                rec["permalink"] = api.call("GET", rec["media_id"], fields="permalink")["permalink"]
            except Exception as e:
                print(f"::warning::permalink: {e}")
            print(f"  OK   {it['_id']} -> {rec['media_id']}")
        except Exception as e:
            rec["error"] = str(e)
            print(f"  FAIL {it['_id']} {e}")
        state[it["_id"]] = rec  # failures are recorded, never retried blindly (no double posts)
    save_state(state, STATE_PATH)
    return any("error" in state[it["_id"]] for it in to_publish)


if __name__ == "__main__":
    sys.exit(main())
