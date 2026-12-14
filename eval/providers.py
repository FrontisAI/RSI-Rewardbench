"""Non-streaming provider adapters. The transport never forwards auth across redirects."""

import os
import re
from urllib.parse import urlsplit

import native_adapters
import responses_adapter
from public_adapter import TOOLS, chat_messages

DEFAULTS = {
    "chat": ("OPENAI", "https://api.openai.com/v1"),
    "responses": ("OPENAI", "https://api.openai.com/v1"),
    "anthropic": ("ANTHROPIC", "https://api.anthropic.com/v1"),
    "gemini": ("GEMINI", "https://generativelanguage.googleapis.com/v1beta"),
}


class Failure(Exception):
    def __init__(self, kind, *unused):
        self.kind = kind
        super().__init__(kind)


class Provider:
    def __init__(self, args):
        self.api = args.api
        prefix, base = DEFAULTS[self.api]
        self.base = (args.base_url or os.getenv(prefix + "_BASE_URL") or base).rstrip(
            "/"
        )
        self.model = args.model
        parsed = urlsplit(self.base)
        local = parsed.hostname in {"localhost", "127.0.0.1", "::1"}
        if (
            not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
            or parsed.query
            or parsed.fragment
            or not (parsed.scheme == "https" or (parsed.scheme == "http" and local))
        ):
            raise ValueError(
                "Use an HTTPS API base URL or loopback HTTP, without credentials, query or fragment"
            )
        self.key = os.getenv(prefix + "_API_KEY", "")
        if not self.key and not local:
            raise ValueError("Set " + prefix + "_API_KEY")
        if self.key and (self.key in self.base or self.key in self.model):
            raise ValueError("Credential in model or URL")
        if self.api == "gemini" and not re.fullmatch(r"[A-Za-z0-9_.-]+", self.model):
            raise ValueError("Use a bare Gemini model ID")
        if args.effort and self.api not in ("chat", "responses"):
            raise ValueError(
                "This adapter does not implement effort for the selected API"
            )
        self.effort = args.effort
        self.token_field = args.token_field
        if self.api != "chat" and self.token_field != "max_tokens":
            raise ValueError("token-field only applies to chat")
        self.endpoint = (
            self.base
            + {
                "chat": "/chat/completions",
                "responses": "/responses",
                "anthropic": "/messages",
                "gemini": "/models/" + self.model + ":generateContent",
            }[self.api]
        )

    def headers(self):
        if self.api == "anthropic":
            return {"x-api-key": self.key, "anthropic-version": "2023-06-01"}
        if self.api == "gemini":
            return {"x-goog-api-key": self.key}
        return {"Authorization": "Bearer " + self.key} if self.key else {}

    def body(self, messages, cap, agent):
        if self.api in ("anthropic", "gemini"):
            return native_adapters.build(
                self.model, messages, cap, agent, self.api == "anthropic"
            )
        if self.api == "responses":
            b = responses_adapter.body_for(self.model, messages, cap)
            if not agent:
                b.pop("tools")
                b.pop("tool_choice")
            if self.effort:
                b["reasoning"] = {"effort": self.effort}
            return b
        body = {
            "model": self.model,
            "messages": chat_messages(messages),
            self.token_field: cap,
            "stream": False,
        }
        if agent:
            body.update(tools=TOOLS, tool_choice="auto")
        if self.effort:
            body["reasoning_effort"] = self.effort
        return body

    def usage(self, obj):
        raw = obj.get("usageMetadata") or obj.get("usage") or {}
        if self.api == "gemini":
            output = raw.get("candidatesTokenCount")
            if output is not None:
                output += raw.get("thoughtsTokenCount", 0)
            return raw.get("promptTokenCount"), output
        if self.api == "anthropic":
            inp = raw.get("input_tokens")
            if inp is not None:
                inp += raw.get("cache_read_input_tokens", 0) + raw.get(
                    "cache_creation_input_tokens", 0
                )
            return inp, raw.get("output_tokens")
        return raw.get("prompt_tokens", raw.get("input_tokens")), raw.get(
            "completion_tokens", raw.get("output_tokens")
        )

    def parse(self, obj):
        if obj.get("error"):
            raise Failure("remote_error")
        if self.api in ("anthropic", "gemini"):
            item = native_adapters.parse(self.api == "anthropic", obj, Failure)
        elif self.api == "responses":
            if (
                obj.get("status") == "incomplete"
                and (obj.get("incomplete_details") or {}).get("reason")
                != "max_output_tokens"
            ):
                raise Failure("incomplete_response")
            if obj.get("status") not in ("completed", "incomplete"):
                raise Failure("incomplete_response")
            item = responses_adapter.normalize(obj)
            if item.get("filtered"):
                raise Failure("refusal")
        else:
            c = obj["choices"][0]
            msg = c.get("message") or {}
            if msg.get("refusal"):
                raise Failure("refusal")
            item = {
                "message": {
                    k: v
                    for k, v in msg.items()
                    if k in ("role", "content", "tool_calls", "reasoning_content")
                },
                "finish_reason": c.get("finish_reason"),
            }
        end = item["finish_reason"]
        if end in ("content_filter", "safety", "refusal"):
            raise Failure("refusal")
        if end not in (
            "length",
            "stop",
            "end_turn",
            "tool_calls",
            "tool_use",
            "stop_sequence",
        ):
            raise Failure("incomplete_response")
        if end in ("tool_calls", "tool_use") and not item["message"].get("tool_calls"):
            raise Failure("incomplete_response")
        return item["message"], end
