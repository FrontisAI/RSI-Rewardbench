import copy
import json
import time
import uuid

from public_adapter import TOOLS


def build(model, messages, cap, agent, claude):
    out = []
    system = []
    names = {}
    native_ids = set()
    for m in messages:
        role = m["role"]
        text = m.get("content") or ""
        if role == "system":
            system.append(text)
            continue
        if claude:
            if role == "tool":
                blocks = [
                    {
                        "type": "tool_result",
                        "tool_use_id": m["tool_call_id"],
                        "content": text,
                    }
                ]
                role = "user"
            elif m.get("_claude_blocks"):
                blocks = copy.deepcopy(m["_claude_blocks"])
            else:
                blocks = [{"type": "text", "text": text}] if text else []
                for c in m.get("tool_calls", []):
                    blocks.append(
                        {
                            "type": "tool_use",
                            "id": c["id"],
                            "name": c["function"]["name"],
                            "input": json.loads(c["function"]["arguments"]),
                        }
                    )
            if not blocks:
                blocks = [{"type": "text", "text": "[empty response]"}]
            if out and out[-1]["role"] == role:
                out[-1]["content"].extend(blocks)
            else:
                out.append({"role": role, "content": blocks})
        else:
            if role == "tool":
                parts = [
                    {
                        "functionResponse": {
                            "name": names[m["tool_call_id"]],
                            "response": {"result": text},
                            **(
                                {"id": m["tool_call_id"]}
                                if m["tool_call_id"] in native_ids
                                else {}
                            ),
                        }
                    }
                ]
                role = "user"
            else:
                role = "model" if role == "assistant" else "user"
                parts = copy.deepcopy(m.get("_gemini_parts")) or (
                    [{"text": text}] if text else []
                )
                native_ids.update(
                    p["functionCall"]["id"]
                    for p in parts
                    if p.get("functionCall", {}).get("id")
                )
                for c in m.get("tool_calls", []):
                    names[c["id"]] = c["function"]["name"]
                    if not m.get("_gemini_parts"):
                        parts.append(
                            {
                                "functionCall": {
                                    "name": c["function"]["name"],
                                    "args": json.loads(c["function"]["arguments"]),
                                }
                            }
                        )
            if not parts:
                parts = [{"text": "[empty response]"}]
            if out and out[-1]["role"] == role:
                out[-1]["parts"].extend(parts)
            else:
                out.append({"role": role, "parts": parts})
    if claude:
        # Cache the unchanged system and original task prefix; do not mark outputs as cache input.
        if out and out[0]["content"][-1].get("type") == "text":
            out[0]["content"][-1] = {
                **out[0]["content"][-1],
                "cache_control": {"type": "ephemeral"},
            }
        b = {
            "model": model,
            "max_tokens": cap,
            "system": [
                {
                    "type": "text",
                    "text": "\n".join(system),
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            "messages": out,
        }
        if agent:
            b["tools"] = [
                {
                    "name": t["function"]["name"],
                    "description": t["function"]["description"],
                    "input_schema": t["function"]["parameters"],
                }
                for t in TOOLS
            ]
        return b

    def google_schema(x):
        if isinstance(x, dict):
            return {
                k: google_schema(v)
                for k, v in x.items()
                if k != "additionalProperties" and not (k == "required" and not v)
            }
        if isinstance(x, list):
            return [google_schema(v) for v in x]
        return x

    b = {
        "systemInstruction": {"parts": [{"text": "\n".join(system)}]},
        "contents": out,
        "generationConfig": {"maxOutputTokens": cap},
    }
    if agent:
        b["tools"] = [
            {
                "functionDeclarations": [
                    {
                        "name": t["function"]["name"],
                        "description": t["function"]["description"],
                        "parameters": google_schema(t["function"]["parameters"]),
                    }
                    for t in TOOLS
                ]
            }
        ]
    return b


def parse(claude, obj, Failure):
    if obj.get("error"):
        raise Failure("remote_error", json.dumps(obj["error"]))
    calls = []
    texts = []
    u = {}
    msg = {"role": "assistant"}
    if claude:
        blocks = obj.get("content", [])
        msg["_claude_blocks"] = blocks
        for p in blocks:
            if p.get("type") == "text":
                texts.append(p["text"])
            if p.get("type") == "tool_use":
                calls.append(
                    {
                        "id": p["id"],
                        "type": "function",
                        "function": {
                            "name": p["name"],
                            "arguments": json.dumps(p["input"]),
                        },
                    }
                )
        raw = obj.get("usage", {})
        inp = raw.get("input_tokens")
        out = raw.get("output_tokens")
        if inp is not None:
            inp += raw.get("cache_creation_input_tokens", 0) + raw.get(
                "cache_read_input_tokens", 0
            )
        u = {
            **raw,
            "prompt_tokens": inp,
            "completion_tokens": out,
            "prompt_tokens_details": {
                "cached_tokens": raw.get("cache_read_input_tokens")
            },
        }
        finish = {"max_tokens": "length", "refusal": "content_filter"}.get(
            obj.get("stop_reason"), obj.get("stop_reason")
        )
        rid = obj.get("id")
        served = obj.get("model")
    else:
        cs = obj.get("candidates", [])
        if not cs:
            raise Failure(
                "service_filter" if obj.get("promptFeedback") else "remote_error",
                json.dumps(obj),
            )
        c = cs[0]
        parts = c.get("content", {}).get("parts", [])
        msg["_gemini_parts"] = parts
        for p in parts:
            if "text" in p and not p.get("thought"):
                texts.append(p["text"])
            if "functionCall" in p:
                f = p["functionCall"]
                calls.append(
                    {
                        "id": f.get("id") or "gem-" + uuid.uuid4().hex,
                        "type": "function",
                        "function": {
                            "name": f["name"],
                            "arguments": json.dumps(f.get("args", {})),
                        },
                    }
                )
        raw = obj.get("usageMetadata", {})
        inp = raw.get("promptTokenCount")
        out = raw.get("candidatesTokenCount")
        if out is not None:
            out += raw.get("thoughtsTokenCount", 0)
        u = {
            **raw,
            "prompt_tokens": inp,
            "completion_tokens": out,
            "prompt_tokens_details": {
                "cached_tokens": raw.get("cachedContentTokenCount")
            },
            "completion_tokens_details": {
                "reasoning_tokens": raw.get("thoughtsTokenCount")
            },
        }
        finish = {
            "MAX_TOKENS": "length",
            "SAFETY": "safety",
            "RECITATION": "content_filter",
            "STOP": "stop",
        }.get(c.get("finishReason"), c.get("finishReason"))
        rid = obj.get("responseId")
        served = obj.get("modelVersion")
    if not finish:
        raise Failure("incomplete_stream", "Native response lacks stop reason", True)
    if u.get("prompt_tokens") is not None and u.get("completion_tokens") is not None:
        u["total_tokens"] = u["prompt_tokens"] + u["completion_tokens"]
    msg["content"] = "".join(texts) or None
    if calls:
        msg["tool_calls"] = calls
    return {
        "message": msg,
        "usage": u,
        "finish_reason": finish,
        "request_id": rid,
        "returned_model": served,
        "chunks": 1,
        "first_byte_at": time.time(),
        "done": True,
        "provider_usage_raw": raw,
    }
