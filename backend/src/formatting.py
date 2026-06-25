import re


_CLOSING_LABELS = (
    "Sincerely,",
    "Best regards,",
    "Regards,",
    "Kind regards,",
    "Yours sincerely,",
    "Yours truly,",
)


def _clean_text(text: str) -> str:
    return re.sub(r"\r\n?", "\n", (text or "")).strip()


def _split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [part.strip() for part in parts if part.strip()]


def format_email_body(text: str) -> str:
    """
    Format draft and reply bodies into readable paragraphs while preserving the email flow.
    """
    text = _clean_text(text)
    if not text:
        return text

    text = re.sub(r"(?i)^(Dear [^\n,]+,?)\s*", r"\1\n\n", text, count=1)

    closing_pattern = (
        r"(?i)\s*"
        r"(Sincerely,|Best regards,|Regards,|Kind regards,|Yours sincerely,|Yours truly,)"
        r"\s*([^\n]+)?\s*$"
    )

    def _closing_repl(match: re.Match) -> str:
        label = match.group(1).strip()
        name = (match.group(2) or "").strip()
        if name:
            return f"\n\n{label}\n{name}"
        return f"\n\n{label}"

    text = re.sub(closing_pattern, _closing_repl, text)

    blocks = [block.strip() for block in re.split(r"\n\s*\n", text) if block.strip()]
    formatted_blocks: list[str] = []

    for block in blocks:
        if block.startswith("Dear ") or any(block.startswith(label) for label in _CLOSING_LABELS):
            formatted_blocks.append(block)
            continue

        sentences = _split_sentences(block)
        if len(sentences) <= 1:
            formatted_blocks.append(block)
            continue

        # Group sentences into short paragraphs for easier reading.
        for index in range(0, len(sentences), 2):
            formatted_blocks.append(" ".join(sentences[index:index + 2]))

    return "\n\n".join(formatted_blocks)


def format_bullets(text: str) -> str:
    """
    Format summarize output so each bullet appears on its own line.
    """
    text = _clean_text(text)
    if not text:
        return text

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    bullets: list[str] = []

    for line in lines:
        if line.startswith("-"):
            bullets.append(line[1:].strip())
            continue
        if line.startswith("*"):
            bullets.append(line[1:].strip())
            continue
        bullets.extend(_split_sentences(line))

    if not bullets:
        bullets = _split_sentences(text)

    return "\n".join(f"- {bullet.lstrip('-* ').strip()}" for bullet in bullets if bullet.strip())
