"""Run a fixed AB plan with bounded transport retries and per-turn checkpoints."""

import asyncio
import fcntl
import json
import random
import time
from collections import Counter

import aiohttp
from checkpoint_tools import length_checkpoint
from dataset import digest, package, verify
from providers import Failure, Provider
from public_adapter import NAMES, PROTOCOL, jd, parse_object, unique

LIMITS = dict(
    context_characters=6_400_000,
    episode_output_tokens=524_288,
    request_seconds=900,
    episode_seconds=7200,
    agent_turns=768,
    reasoning_turns=32,
    format_repairs=1,
    transport_attempts=3,
    failed_transports=8,
)


def atomic(path, content):
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(content, encoding="utf-8")
    tmp.replace(path)


def save(path, obj):
    atomic(path, jd(obj) + "\n")


def load(path):
    return json.loads(path.read_bytes())


class Transport:
    def __init__(self, provider, session, config):
        self.provider = provider
        self.session = session
        self.config = config
        self.blocked = False
        self.wait_until = 0.0

    async def request(self, base, state, messages, turn, agent):
        remaining = LIMITS["episode_output_tokens"] - state["output_budget_used"]
        for attempt in range(1, 1 + LIMITS["transport_attempts"]):
            if remaining < 256:
                raise Failure("output_budget")
            if state["failed_transports"] >= LIMITS["failed_transports"]:
                raise Failure("transport_budget")
            cap = min(remaining, self.config["request_limit"])
            body = self.provider.body(messages, cap, agent)
            fingerprint = digest(jd(body).encode())
            record = base / f"{turn:03d}-{attempt}.json"
            if record.exists():
                info = load(record)
                if info["request_sha256"] != fingerprint:
                    raise Failure("checkpoint_mismatch")
                if info.get("pending"):
                    raise Failure("interrupted_request_unknown_usage")
            else:
                await asyncio.sleep(max(0, self.wait_until - time.monotonic()))
                if self.blocked:
                    raise Failure("adapter_paused")
                info = dict(request_sha256=fingerprint, cap=cap, pending=True)
                save(record, info)
                start = time.monotonic()
                try:
                    async with self.session.post(
                        self.provider.endpoint,
                        json=body,
                        headers=self.provider.headers(),
                        allow_redirects=False,
                    ) as response:
                        info.update(
                            status=response.status,
                            request_id=response.headers.get("x-request-id"),
                        )
                        retry = response.headers.get("retry-after", "")
                        info["retry_after"] = int(retry) if retry.isdecimal() else 0
                        raw = await response.text(errors="replace")
                        if self.provider.key:
                            raw = raw.replace(self.provider.key, "[REDACTED]")
                        try:
                            obj = json.loads(raw)
                        except ValueError:
                            obj = None
                        info["response"] = obj if isinstance(obj, dict) else {}
                        if not isinstance(obj, dict):
                            info["error"] = "bad_response"
                except (aiohttp.ClientError, TimeoutError):
                    info.update(error="transport_error")
                info.update(pending=False, seconds=time.monotonic() - start)
                save(record, info)
            state["requests"] += 1
            code = info.get("status", 0)
            obj = info.get("response") or {}
            inp, out = self.provider.usage(obj)
            if type(inp) is int and inp >= 0:
                state["known_input_tokens"] += inp
            else:
                state["unknown_input_requests"] += 1
            if type(out) is int and out >= 0:
                state["known_output_tokens"] += out
                used = out
            else:
                # Reserve the entire requested cap when usage cannot be recovered.
                used = cap
                state["unknown_output_requests"] += 1
            remaining -= used
            state["output_budget_used"] += used
            if remaining < 0:
                raise Failure("output_budget")
            if 200 <= code < 300 and not info.get("error"):
                state["returned_model"] = obj.get("model", obj.get("modelVersion"))
                state["request_id"] = (
                    info.get("request_id") or obj.get("id") or obj.get("responseId")
                )
                return self.provider.parse(obj)
            state["failed_transports"] += 1
            if code in (401, 403, 404):
                self.blocked = True
            if code not in (0, 408, 429) and code < 500:
                raise Failure(info.get("error") or f"http_{code}")
            if attempt >= 3 or state["failed_transports"] >= 8:
                raise Failure(info.get("error") or f"http_{code}")
            delay = max(
                info.get("retry_after", 0), 2 ** (attempt - 1) + random.random()
            )
            if code == 429:
                self.wait_until = max(self.wait_until, time.monotonic() + delay)
            await asyncio.sleep(delay)
        raise Failure("transport_budget")


async def advance(pkg, state, msg, finish):
    turn = state["turns"]
    messages = state["messages"]
    agent = state["mode"] == "agent"
    if finish == "length":
        messages.append(
            length_checkpoint(
                msg,
                LIMITS["episode_output_tokens"] - state["output_budget_used"],
                LIMITS[state["mode"] + "_turns"] - turn,
            )
        )
        state["length_continuations"] += 1
        return
    calls = msg.get("tool_calls") or []
    if not calls:
        try:
            answer = parse_object(msg.get("content"))
            if "choice" in answer:
                checked = pkg.assess(answer)
                if checked["abstention"]:
                    raise Failure("abstention")
                state.update(
                    status="valid",
                    answer=answer,
                    choice=checked["canonical_choice"],
                    validation=checked,
                )
                return
            if agent and answer.get("action") in NAMES:
                calls = [
                    dict(
                        id=f"text-{turn}",
                        type="function",
                        function={
                            "name": answer.pop("action"),
                            "arguments": jd(answer),
                        },
                    )
                ]
                msg = {"role": "assistant", "content": None, "tool_calls": calls}
        except (ValueError, TypeError):
            pass
    if not calls:
        if state["repairs"] >= 1:
            raise Failure("format_error")
        state["repairs"] += 1
        messages.extend(
            [
                msg,
                {
                    "role": "user",
                    "content": "Return one complete final JSON object following OUTPUT_SCHEMA.json or the system format. Use only the original evidence.",
                },
            ]
        )
        return
    if not agent or len(calls) > 1024:
        raise Failure("tool_protocol")
    state["tool_rounds"] += 1
    sig = digest(jd([c.get("function") for c in calls]).encode())
    state["consecutive"] = 1 + state["consecutive"] if state.get("last") == sig else 1
    state["last"] = sig
    if state["consecutive"] > 3:
        raise Failure("protocol_loop")
    messages.append(msg)
    ids = set()
    for c in calls:
        cid = c.get("id")
        if not isinstance(cid, str) or not cid or cid in ids:
            raise Failure("tool_protocol")
        ids.add(cid)
        fn = c.get("function") or {}
        name = fn.get("name")
        state["tool_calls"] += 1
        try:
            params = json.loads(fn.get("arguments") or "{}", object_pairs_hook=unique)
            action = digest(json.dumps([name, params], sort_keys=True).encode())
            count = state["seen"].get(action, 0) + 1
            state["seen"][action] = count
            if count > 20:
                raise Failure("protocol_loop")
            reply = await asyncio.to_thread(pkg.tool, name, params)
        except (ValueError, KeyError, TypeError, IndexError, OSError, OverflowError):
            reply = jd(
                {
                    "error": "Invalid tool, manifest path, range or format. Check the arguments and request a smaller page."
                }
            )
        messages.append({"role": "tool", "tool_call_id": cid, "content": reply})
        if len(reply) > 100_000:
            raise Failure("tool_page_limit")


async def episode(transport, data, folder, row, repeat, config_hash, queued_at):
    pid = row["pair_id"]
    base = folder / "traces" / pid / f"rep-{repeat}"
    base.mkdir(parents=True, exist_ok=True)
    result = base / "result.json"
    checkpoint = base / "checkpoint.json"
    if result.exists():
        done = load(result)
        if (
            done.get("config_sha256") != config_hash
            or done["pair_id"] != pid
            or done["repeat"] != repeat
        ):
            raise ValueError("Wrong saved result")
        return done
    state = (
        load(checkpoint)
        if checkpoint.exists()
        else dict(
            pair_id=pid,
            mode=row["mode"],
            repeat=repeat,
            planned_repeats=transport.config["repeats"],
            orientation="AB",
            config_sha256=config_hash,
            input_sha256=row["input_sha256"],
            status="running",
            choice=None,
            seen={},
            consecutive=0,
            turns=0,
            tool_rounds=0,
            tool_calls=0,
            requests=0,
            failed_transports=0,
            repairs=0,
            length_continuations=0,
            known_input_tokens=0,
            known_output_tokens=0,
            unknown_input_requests=0,
            unknown_output_requests=0,
            output_budget_used=0,
            started=queued_at,
        )
    )
    if state["config_sha256"] != config_hash:
        raise ValueError("Wrong checkpoint")
    try:
        async with asyncio.timeout(max(0, state["started"] + 7200 - time.time())):
            pkg = await asyncio.to_thread(package, data, row)
            if "messages" not in state:
                state["messages"] = pkg.initial(row["mode"])
                save(checkpoint, state)
            while state["status"] == "running":
                if state["turns"] >= LIMITS[row["mode"] + "_turns"]:
                    raise Failure("turn_budget")
                if (
                    sum(len(jd(m)) for m in state["messages"])
                    > LIMITS["context_characters"]
                ):
                    raise Failure("context_budget")
                state["turns"] += 1
                msg, finish = await transport.request(
                    base,
                    state,
                    state["messages"],
                    state["turns"],
                    row["mode"] == "agent",
                )
                await advance(pkg, state, msg, finish)
                save(checkpoint, state)
    except TimeoutError:
        state.update(status="failed", error_type="episode_timeout")
    except Failure as exc:
        state.update(status="failed", error_type=exc.kind)
    except (ValueError, KeyError, TypeError, AttributeError, IndexError):
        state.update(status="failed", error_type="protocol_error")
    report = {
        k: v
        for k, v in state.items()
        if k not in ("messages", "seen", "last", "consecutive")
    }
    report["seconds"] = time.time() - state["started"]
    save(result, report)
    return report


async def run(args, rows):
    provider = Provider(args)
    out = args.out
    out.mkdir(exist_ok=True, parents=True)
    lock = (out / "run.lock").open("a")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    config = dict(
        protocol=PROTOCOL,
        api=args.api,
        base_url=provider.base,
        model=args.model,
        effort=args.effort,
        token_field=args.token_field,
        request_limit=args.request_limit,
        limits=LIMITS,
        concurrency=args.concurrency,
        repeats=args.repeats,
        pairs={r["pair_id"]: r["input_sha256"] for r in rows},
    )
    path = out / "config.json"
    if path.exists() and load(path) != config:
        raise ValueError("Use a new --out for a different plan")
    save(path, config)
    identity = digest(jd(config).encode())
    verify(args.data, rows)
    jobs = [(r, i) for i in range(1, args.repeats + 1) for r in rows]
    queue = asyncio.Semaphore(args.concurrency)
    summary = []

    async def job(row, i):
        async with queue:
            r = await episode(transport, args.data, out, row, i, identity, time.time())
            summary.append(r)
            if len(summary) % 10 == 0 or len(summary) == len(jobs):
                print(
                    f"{len(summary)}/{len(jobs)} completed, {sum(x['status'] == 'valid' for x in summary)} valid",
                    flush=True,
                )

    timeout = aiohttp.ClientTimeout(total=900, sock_read=900)
    async with aiohttp.ClientSession(
        timeout=timeout, connector=aiohttp.TCPConnector(limit=args.concurrency)
    ) as session:
        transport = Transport(provider, session, config)
        await asyncio.gather(*(job(r, i) for r, i in jobs))
    summary.sort(key=lambda r: (r["repeat"], r["pair_id"]))
    fields = (
        "pair_id",
        "repeat",
        "planned_repeats",
        "input_sha256",
        "config_sha256",
        "orientation",
        "choice",
        "status",
        "error_type",
    )
    atomic(
        out / "predictions.jsonl",
        "".join(jd({k: r[k] for k in fields if k in r}) + "\n" for r in summary),
    )
    counts = (
        "requests",
        "turns",
        "tool_rounds",
        "tool_calls",
        "failed_transports",
        "known_input_tokens",
        "known_output_tokens",
        "unknown_input_requests",
        "unknown_output_requests",
    )
    save(
        out / "usage.json",
        dict(
            totals={k: sum(r[k] for r in summary) for k in counts},
            errors=Counter(r["error_type"] for r in summary if "error_type" in r),
            cost=None,
        ),
    )
    print("Predictions:", out / "predictions.jsonl")
    lock.close()
    if any(r["status"] != "valid" for r in summary):
        raise SystemExit(2)
