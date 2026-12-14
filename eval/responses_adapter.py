"""GPT Responses native tools, retaining stateless reasoning output items."""

from public_adapter import TOOLS


def body_for(model, messages, remaining):
    instructions = []
    items = []
    for m in messages:
        role = m["role"]
        if role == "system":
            instructions.append(m["content"])
            continue
        if role == "tool":
            items.append(
                {
                    "type": "function_call_output",
                    "call_id": m["tool_call_id"],
                    "output": m["content"],
                }
            )
            continue
        if m.get("_response_items"):
            items.extend(m["_response_items"])
            continue
        if m.get("tool_calls"):
            for c in m["tool_calls"]:
                items.append(
                    {
                        "type": "function_call",
                        "call_id": c["id"],
                        "name": c["function"]["name"],
                        "arguments": c["function"]["arguments"],
                    }
                )
        elif m.get("content"):
            items.append({"role": role, "content": m["content"]})
    tools = [{"type": "function", **x["function"], "strict": False} for x in TOOLS]
    return {
        "model": model,
        "instructions": "\n".join(instructions),
        "input": items,
        "tools": tools,
        "tool_choice": "auto",
        "stream": False,
        "max_output_tokens": remaining,
        "store": False,
        "include": ["reasoning.encrypted_content"],
    }


def normalize(response, request_id=None):
    output = response.get("output", [])
    texts = []
    calls = []
    for item in output:
        if item.get("type") == "message":
            for c in item.get("content", []):
                if c.get("type") in ["output_text", "text"]:
                    texts.append(c.get("text", ""))
                elif c.get("type") == "refusal":
                    return {
                        "filtered": True,
                        "detail": c.get("refusal", "provider refusal"),
                    }
        elif item.get("type") == "function_call":
            calls.append(
                {
                    "id": item.get("call_id"),
                    "type": "function",
                    "function": {
                        "name": item.get("name"),
                        "arguments": item.get("arguments", ""),
                    },
                }
            )
    usage = dict(response.get("usage") or {})
    if "input_tokens" in usage:
        usage["prompt_tokens"] = usage["input_tokens"]
    if "output_tokens" in usage:
        usage["completion_tokens"] = usage["output_tokens"]
    if (
        "total_tokens" not in usage
        and "input_tokens" in usage
        and "output_tokens" in usage
    ):
        usage["total_tokens"] = usage["input_tokens"] + usage["output_tokens"]
    msg = {
        "role": "assistant",
        "content": "".join(texts) or None,
        "_response_items": output,
    }
    if calls:
        msg["tool_calls"] = calls
    length = (
        response.get("status") == "incomplete"
        and response.get("incomplete_details", {}).get("reason") == "max_output_tokens"
    )
    return {
        "message": msg,
        "usage": usage,
        "finish_reason": "length" if length else ("tool_calls" if calls else "stop"),
        "returned_model": response.get("model"),
        "request_id": response.get("id") or request_id,
        "done": True,
    }
