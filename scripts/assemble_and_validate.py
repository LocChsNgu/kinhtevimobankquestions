"""Assemble public/data/questions.json and extracted_questions.md, then validate integrity."""

import json
from pathlib import Path
from PIL import Image


SCRATCH_DIR = Path(
    r"C:\Users\tsubomiii\.gemini\antigravity\brain\f9f8ddfc-0a12-4bf5-bee5-49460c590043\scratch"
)
ROOT = Path(__file__).resolve().parent.parent


def load_chunks() -> list[dict]:
    items: list[dict] = []
    for idx in range(1, 5):
        chunk_path = SCRATCH_DIR / f"chunk{idx}.json"
        with chunk_path.open("r", encoding="utf-8") as f:
            items.extend(json.load(f))
    return items


def validate_questions(questions: list[dict]) -> None:
    expected_numbers = list(range(1, 203)) + list(range(222, 272))
    actual_numbers = [q["number"] for q in questions]
    assert actual_numbers == expected_numbers, (
        f"Number mismatch: len={len(actual_numbers)} vs {len(expected_numbers)}"
    )
    assert len({q["id"] for q in questions}) == len(questions), "Duplicate IDs found"

    for q in questions:
        assert q["answerStatus"] in {"marked", "unmarked", "incomplete"}, q["id"]
        if q["complete"]:
            assert q["stem"].strip(), f"Empty stem on complete Q{q['id']}"
            assert list(q["options"].keys()) == ["A", "B", "C", "D"], (
                f"Options mismatch on Q{q['id']}"
            )
            for k, v in q["options"].items():
                assert isinstance(v, str) and v.strip(), f"Empty option {k} on Q{q['id']}"
        if q["answerStatus"] == "marked":
            assert q["answer"] in {"A", "B", "C", "D"}, f"Bad marked answer on Q{q['id']}"
        else:
            assert q["answer"] is None, f"Unexpected answer on {q['answerStatus']} Q{q['id']}"

        if q["chart"] is not None:
            rel = q["chart"]["src"].lstrip("/")
            chart_file = ROOT / "public" / rel
            assert chart_file.exists(), f"Missing chart file: {chart_file}"
            with Image.open(chart_file) as im:
                w, h = im.size
            assert (w, h) == (q["chart"]["width"], q["chart"]["height"]), (
                f"Dimension mismatch on Q{q['id']}: {w}x{h} != "
                f"{q['chart']['width']}x{q['chart']['height']}"
            )

        if q["table"] is not None:
            assert len(q["table"]["headers"]) == 3
            assert len(q["table"]["rows"]) == 7


def write_markdown(dataset: dict, out_path: Path) -> None:
    meta = dataset["metadata"]
    lines = [
        f"# {meta['title']} - Ngân hàng Câu hỏi Trích xuất Nguyên bản",
        "",
        f"- Nguồn: `{meta['sourceFile']}` ({meta['totalPdfPages']} trang PDF, {meta['printedPageRange']})",
        f"- Tổng số mục trích xuất: **{meta['totalExtractedEntries']}** (hoàn chỉnh: **{meta['completeCount']}**, có đáp án khoanh trong scan: **{meta['markedCount']}**, chưa có đáp án trong scan: **{meta['unmarkedCount']}**, bị cắt do thiếu trang: **{meta['incompleteCount']}**)",
        f"- Khoảng câu thiếu do thiếu trang gốc 22-24: **Câu {meta['missingQuestionNumbers']}**",
        "",
        "> Ghi chú: Toàn bộ nội dung câu hỏi, phương án và bảng biểu được trích xuất nguyên bản từ tài liệu gốc, giữ nguyên lỗi đánh máy hoặc ký tự gốc nếu có.",
        "",
        "---",
        "",
    ]

    for q in dataset["questions"]:
        page_info = f"Trang gốc {q['printedPage']}"
        if not q["complete"]:
            lines.append(f"### Câu {q['number']} ({page_info} - Thiếu trang)")
        else:
            lines.append(f"### Câu {q['number']} ({page_info})")

        if q.get("sharedContext"):
            lines.append(f"*{q['sharedContext']}*")
            lines.append("")

        if q.get("table"):
            headers = q["table"]["headers"]
            lines.append("| " + " | ".join(headers) + " |")
            lines.append("| " + " | ".join(["---"] * len(headers)) + " |")
            for row in q["table"]["rows"]:
                lines.append("| " + " | ".join(row) + " |")
            lines.append("")

        if q.get("chart"):
            lines.append(f"![{q['chart']['caption']}](public{q['chart']['src']})")
            lines.append("")

        if q.get("incompleteReason"):
            lines.append(f"> Ghi chú tài liệu gốc: {q['incompleteReason']}")
            lines.append("")

        if q["stem"]:
            lines.append(q["stem"])
            lines.append("")

        for opt_key, opt_val in q["options"].items():
            lines.append(f"- {opt_key}) {opt_val}")

        lines.append("")
        if q["answerStatus"] == "marked":
            crossed = (
                f" (gạch bỏ phương án chọn trước: {', '.join(q['crossedOut'])})"
                if q["crossedOut"]
                else ""
            )
            lines.append(f"**Đáp án khoanh trong bản scan:** {q['answer']}{crossed}")
        elif q["answerStatus"] == "unmarked":
            lines.append("**Đáp án khoanh trong bản scan:** Chưa có đáp án được khoanh trong bản scan")
        else:
            lines.append("**Đáp án khoanh trong bản scan:** Không hoàn chỉnh do thiếu trang 22-24")
        lines.append("")

    out_path.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    questions = load_chunks()
    validate_questions(questions)

    complete_count = sum(1 for q in questions if q["complete"])
    marked_count = sum(1 for q in questions if q["answerStatus"] == "marked")
    unmarked_count = sum(1 for q in questions if q["answerStatus"] == "unmarked")
    incomplete_count = sum(1 for q in questions if q["answerStatus"] == "incomplete")

    dataset = {
        "metadata": {
            "title": "Kinh tế Vi mô",
            "sourceFile": "scanned.pdf",
            "totalPdfPages": 27,
            "printedPageRange": "1-30 (thiếu trang 22-24)",
            "missingPages": [22, 23, 24],
            "missingQuestionNumbers": "203-221 (cùng phần cuối Câu 202 và phần đầu Câu 222)",
            "totalExtractedEntries": len(questions),
            "completeCount": complete_count,
            "markedCount": marked_count,
            "unmarkedCount": unmarked_count,
            "incompleteCount": incomplete_count,
        },
        "questions": questions,
    }

    json_out = ROOT / "public" / "data" / "questions.json"
    json_out.parent.mkdir(parents=True, exist_ok=True)
    json_out.write_text(json.dumps(dataset, ensure_ascii=False, indent=2), encoding="utf-8")

    md_out = ROOT / "extracted_questions.md"
    write_markdown(dataset, md_out)

    print("Validation PASSED:")
    print(json.dumps(dataset["metadata"], ensure_ascii=False, indent=2))
    unmarked_nums = [q["number"] for q in questions if q["answerStatus"] == "unmarked"]
    print("Unmarked question numbers:", unmarked_nums)


if __name__ == "__main__":
    main()
