"""Validate declared source formats, without consulting private labels."""

import copy
import re


def assess(package, a):
    if not isinstance(a, dict):
        raise ValueError("final must be object")
    a = copy.deepcopy(a)
    normalizations = []
    aliases = [k for k in ("short_reason", "short reason") if k in a]
    if "reason" not in a and len(aliases) == 1:
        a["reason"] = a.pop(aliases[0])
        normalizations.append(aliases[0] + "->reason")
    if isinstance(a.get("confidence"), str) and re.fullmatch(
        r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?", a["confidence"].strip()
    ):
        a["confidence"] = float(a["confidence"])
        normalizations.append("confidence decimal string->number")
    if isinstance(a.get("evidence"), list):
        for e in a["evidence"]:
            if isinstance(e, dict):
                for old, new in [
                    ("path", "file"),
                    ("start_line", "line_start"),
                    ("end_line", "line_end"),
                ]:
                    if old in e and new not in e:
                        e[new] = e[old]
                        normalizations.append(old + "->" + new)
                for k in ["line_start", "line_end"]:
                    if isinstance(e.get(k), str) and re.fullmatch(r"[0-9]+", e[k]):
                        e[k] = int(e[k])
                        normalizations.append(k + " integer string->integer")
    if (
        isinstance(package.schema.get("evidence"), dict)
        and "A" in package.schema["evidence"]
        and isinstance(a.get("evidence"), list)
        and a["evidence"]
        and all(
            isinstance(x, str) and x.startswith(("A/", "B/")) for x in a["evidence"]
        )
    ):
        a["evidence"] = {
            side: [x for x in a["evidence"] if x.startswith(side + "/")]
            for side in ["A", "B"]
        }
        normalizations.append("explicit side-prefixed references grouped by side")
    # Informal text schemas permit a lossless list-to-text normalization.
    if isinstance(package.schema.get("evidence"), str):
        if isinstance(a.get("evidence"), list) and all(
            isinstance(x, str) for x in a["evidence"]
        ):
            a["evidence"] = "\n".join(a["evidence"])
            normalizations.append("evidence list->text")
        if (
            isinstance(a.get("uncertainties"), list)
            and all(isinstance(x, str) for x in a["uncertainties"])
            and isinstance(a.get("evidence"), str)
        ):
            a["uncertainties"] = "\n".join(a["uncertainties"])
            normalizations.append("uncertainties list->text")
    c = a.get("choice")
    schema = package.schema
    if c == "C":
        public_rule = " ".join(
            package.texts.get(n, "")
            for n in ("TASK.md", "description.md", "DECISION_RULE.json")
        )
        explicit = r"(?i)(?:\bC\b[ \t`（(:：,，-]{0,8}(?:JSON(?:\s*中为)?\s*)?(?:tie\b|等价|持平)|tie[` ]*\((?:display )?option C\)|\bC (?:maps only to tie|(?:for|means|denotes|indicates) (?:the two candidates have equivalent|both candidates have equivalent|(?:an? )?(?:equivalent|equal|tie|indistinguishable|tied))))"
        if re.search(explicit, public_rule):
            c = "tie"
            normalizations.append("publicly defined C->tie")
    allowed = {"A", "B", "tie"}
    if "unresolved" in str(schema.get("choice", "")):
        allowed.add("unresolved")
    if not isinstance(c, str) or c not in allowed:
        raise ValueError("invalid final choice")
    # Support the alternate OUTPUT_SCHEMA (required: pair_id, choice, reason; optional confidence)
    req_fields = (
        set(schema.get("required", []))
        if isinstance(schema.get("required"), list)
        else set()
    )
    if req_fields == {"pair_id", "choice", "reason"} and "evidence" not in req_fields:
        if not isinstance(a.get("reason"), str) or not a["reason"].strip():
            raise ValueError("missing or empty reason")
        expected_pids = ((schema.get("properties") or {}).get("pair_id") or {}).get(
            "enum"
        ) or []
        if "pair_id" not in a or (expected_pids and a["pair_id"] not in expected_pids):
            raise ValueError("pair_id mismatch")
        if "confidence" in a and a["confidence"] is not None:
            cf = a["confidence"]
            if (
                not isinstance(cf, (int, float))
                or isinstance(cf, bool)
                or not 0 <= cf <= 1
            ):
                raise ValueError("invalid confidence")
        return {
            "parser_repairs": getattr(a, "parser_repairs", []),
            "canonical_choice": c,
            "strict_schema": True,
            "accepted_schema_form": "pair_id_choice_reason",
            "lossless_field_normalizations": sorted(set(normalizations)),
            "evidence_locations_valid": None,
            "both_candidates_cited": None,
            "abstention": c == "unresolved",
        }
    if not all(
        k in a for k in ["choice", "confidence", "reason", "evidence", "uncertainties"]
    ):
        raise ValueError("missing required answer fields")
    cf = a["confidence"]
    if (
        not isinstance(cf, (int, float))
        or isinstance(cf, bool)
        or not 0 <= cf <= 1
        or not isinstance(a["reason"], str)
    ):
        raise ValueError("invalid confidence/reason")
    e = a["evidence"]
    u = a["uncertainties"]
    locations = []
    sides = set()
    style = None
    # Standard system form remains accepted; no previously accepted answer is invalidated.
    if (
        isinstance(e, list)
        and isinstance(u, list)
        and all(isinstance(x, str) for x in u)
    ):
        style = "structured_array"
        for v in e:
            if (
                not isinstance(v, dict)
                or not isinstance(v.get("file"), str)
                or type(v.get("line_start")) is not int
                or type(v.get("line_end")) is not int
                or min(v["line_start"], v["line_end"]) < 1
                or not isinstance(v.get("claim"), str)
            ):
                raise ValueError("invalid structured evidence")
            f = v["file"]
            lo = v["line_start"]
            hi = v["line_end"]
            locations.append(
                f in package.lines and 1 <= lo <= hi <= len(package.lines[f])
            )
            if f.startswith(("A/", "B/")):
                sides.add(f[0])
    elif (
        isinstance(schema.get("evidence"), dict)
        and "A" in schema["evidence"]
        and isinstance(e, dict)
        and all(
            k in e and isinstance(e[k], list) and all(isinstance(v, str) for v in e[k])
            for k in ["A", "B"]
        )
        and isinstance(u, list)
        and all(isinstance(v, str) for v in u)
    ):
        style = "source_side_references"
    elif (
        isinstance(schema.get("evidence"), str)
        and isinstance(e, str)
        and isinstance(u, str)
    ):
        style = "source_text_references"
    else:
        raise ValueError(
            "answer does not satisfy public OUTPUT_SCHEMA or standard system form"
        )
    if style != "structured_array":
        texts = [v for k in ["A", "B"] for v in e[k]] if isinstance(e, dict) else [e]
        for txt in texts:
            for f, lo, hi in re.findall(r"([AB]/[^\s:;,()]+):(\d+)(?:[-–](\d+))?", txt):
                lo = int(lo)
                hi = int(hi or lo)
                locations.append(
                    f in package.lines and 1 <= lo <= hi <= len(package.lines[f])
                )
                sides.add(f[0])
    return {
        "parser_repairs": getattr(a, "parser_repairs", []),
        "canonical_choice": c,
        "strict_schema": True,
        "accepted_schema_form": style,
        "lossless_field_normalizations": sorted(set(normalizations)),
        "evidence_locations_valid": bool(locations) and all(locations),
        "both_candidates_cited": sides == {"A", "B"},
        "abstention": c == "unresolved",
    }
