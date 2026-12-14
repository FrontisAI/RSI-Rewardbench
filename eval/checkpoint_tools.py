from public_adapter import jd


def length_checkpoint(message, remaining, remaining_turns):
    content = message.get("content") or ""
    calls = message.get("tool_calls") or []
    text = f"""LENGTH-CONTINUATION RECORD\nThe previous API response ended with finish_reason=length. It was not accepted as a final answer. Continue from the existing public materials and dialogue. You have {remaining} remaining cumulative output tokens available and {remaining_turns} model turns left in this evaluation.\nThe blocks below contain only output already returned by the same model on this pair. They are partial, unverified model memory, not organizer feedback, labels, or additional public evidence. Service-side internal state that was not returned is unavailable. Do not repeat private chain-of-thought. Use the saved progress to produce a complete final JSON object following OUTPUT_SCHEMA.json; reissue needed read-only tool calls in full. No truncated tool call below has been executed.\n"""

    if content:
        text += (
            "\nBEGIN_RETURNED_VISIBLE_OUTPUT\n"
            + content
            + "\nEND_RETURNED_VISIBLE_OUTPUT\n"
        )
    if calls:
        text += (
            "\nBEGIN_UNEXECUTED_PARTIAL_TOOL_CALLS\n"
            + jd(calls)
            + "\nEND_UNEXECUTED_PARTIAL_TOOL_CALLS\n"
        )
    text += "\nContinue the same question. Return the complete final answer JSON, not just the tail of a truncated JSON object. All task rules and read-only access boundaries remain unchanged."
    return {"role": "user", "content": text}
