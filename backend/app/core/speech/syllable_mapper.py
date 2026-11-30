"""Align Azure Speech syllable & phoneme scores with display words for UI rendering."""

from __future__ import annotations

import re
from dataclasses import dataclass
from difflib import SequenceMatcher

from app.core.providers.speech_assessment_provider import (
    AssessedWord,
    SpeechAssessmentResult,
)
from app.core.speech.ipa import word_to_ipa


@dataclass(slots=True)
class SyllableDetail:
    text: str
    accuracy_score: float
    status: str  # good | fair | poor


@dataclass(slots=True)
class PhonemeDetail:
    ipa: str
    accuracy_score: float
    heard_as: str | None = None


@dataclass(slots=True)
class WordDetail:
    word: str
    accuracy_score: float | None
    error_type: str
    ipa: str
    status: str  # good | fair | poor | unassessed
    syllables: list[SyllableDetail]
    phonemes: list[PhonemeDetail]


def score_to_status(score: float | None, error_type: str = "None") -> str:
    if error_type == "Omission":
        return "poor"
    if score is None:
        return "unassessed"
    if score < 50.0:
        return "poor"
    if score < 80.0:
        return "fair"
    return "good"


def _normalize_token(word: str) -> str:
    return re.sub(r"[^a-z0-9]", "", word.lower())


def _reconcile_syllables(display_word: str, assessed: AssessedWord | None) -> list[SyllableDetail]:
    if not assessed or not assessed.syllables or assessed.error_type == "Omission":
        return []

    word = re.search(r"[\w].*[\w]|[\w]", display_word)
    joined = "".join(s.text for s in assessed.syllables)
    if word is None or joined.casefold() != word.group().casefold():
        return []

    out: list[SyllableDetail] = []
    cursor = word.start()
    for index, syl in enumerate(assessed.syllables):
        end = cursor + len(syl.text)
        start = cursor if index else 0
        text = display_word[start : end if end < word.end() else len(display_word)]
        out.append(SyllableDetail(text, syl.accuracy_score, score_to_status(syl.accuracy_score)))
        cursor = end
    return out


def _generate_coaching_tip(words: list[WordDetail]) -> str:
    omitted = next((w.word for w in words if w.error_type == "Omission"), None)
    if omitted:
        return f"Azure ghi nhận từ '{omitted}' bị bỏ sót. Hãy đọc lại đủ cả câu."

    lowest_ph: tuple[float, str, str] | None = None
    for w in words:
        for ph in w.phonemes:
            if lowest_ph is None or ph.accuracy_score < lowest_ph[0]:
                lowest_ph = (ph.accuracy_score, ph.ipa, w.word)

    if lowest_ph is None or lowest_ph[0] >= 80.0:
        measured = [(w.accuracy_score, w.word) for w in words if w.accuracy_score is not None]
        if measured and min(measured)[0] < 80.0:
            return f"Nghe lại từ '{min(measured)[1]}' rồi đọc lại từ đó trong cả câu."
        if any(w.status == "unassessed" for w in words):
            return "Một số từ chưa có đủ dữ liệu. Hãy đọc lại trọn câu để kiểm tra."
        if measured or lowest_ph is not None:
            return "Các âm đã đo có độ chính xác tốt. Hãy duy trì nhịp nói ổn định."
        return "Chưa đủ dữ liệu để đánh giá. Hãy thử ghi âm lại."

    _, ipa, word = lowest_ph
    if any(sym in ipa for sym in ("θ", "ð")):
        return f"Lưu ý từ '{word}': đặt nhẹ đầu lưỡi giữa hai răng cho âm /{ipa}/."
    if any(sym in ipa for sym in ("ɜ", "r", "ɹ")):
        return f"Lưu ý từ '{word}': cuộn nhẹ đầu lưỡi vào trong khi phát âm /{ipa}/."
    if any(sym in ipa for sym in ("ʃ", "ʒ", "tʃ", "dʒ")):
        return f"Lưu ý từ '{word}': tròn môi nhẹ khi phát âm /{ipa}/ để âm rõ nét hơn."
    if any(sym in ipa for sym in ("t", "d", "k", "p", "s", "z")):
        return f"Lưu ý từ '{word}': bật rõ phụ âm /{ipa}/ (đặc biệt ở cuối từ)."
    return f"Hãy nghe chậm lại từ '{word}' và nhấn rõ âm /{ipa}/ rồi thử lại nhé."


def build_pronunciation_breakdown(
    reference_text: str,
    result: SpeechAssessmentResult,
) -> tuple[list[WordDetail], float | None, str]:
    """Map Azure assessment result onto display words, returning (words, display_score, tip_vi)."""
    assessed_words = list(result.words)
    display_tokens = (
        [t for t in reference_text.strip().split() if t]
        if reference_text.strip()
        else [w.word for w in assessed_words]
    )

    matcher = SequenceMatcher(
        a=[_normalize_token(token) for token in display_tokens],
        b=[_normalize_token(word.word) for word in assessed_words],
        autojunk=False,
    )
    matches = {
        block.a + i: assessed_words[block.b + i]
        for block in matcher.get_matching_blocks()
        for i in range(block.size)
    }
    aligned: list[WordDetail] = []

    for index, tok in enumerate(display_tokens):
        matched = matches.get(index)
        w_acc = matched.accuracy_score if matched else None
        err_type = matched.error_type if matched else "NotAssessed"
        phonemes: list[PhonemeDetail] = []
        if matched:
            for ph in matched.phonemes:
                heard = (
                    ph.nbest_phonemes[0][0]
                    if ph.nbest_phonemes and ph.nbest_phonemes[0][0] != ph.ipa
                    else None
                )
                phonemes.append(
                    PhonemeDetail(ipa=ph.ipa, accuracy_score=ph.accuracy_score, heard_as=heard)
                )

        aligned.append(
            WordDetail(
                word=tok,
                accuracy_score=round(w_acc, 1) if w_acc is not None else None,
                error_type=err_type,
                ipa=word_to_ipa(tok) or tok.lower(),
                status=score_to_status(w_acc, err_type),
                syllables=_reconcile_syllables(tok, matched),
                phonemes=phonemes,
            )
        )

    # Display score for scripted pronunciation: Accuracy (0.70) + Prosody (0.30), never PronScore
    if result.accuracy_score is not None and result.prosody_score is not None:
        display_score: float | None = round(
            0.70 * result.accuracy_score + 0.30 * result.prosody_score, 1
        )
    elif result.accuracy_score is not None:
        display_score = round(result.accuracy_score, 1)
    else:
        display_score = None

    return aligned, display_score, _generate_coaching_tip(aligned)
