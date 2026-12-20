from pathlib import Path
from pypdf import PdfReader
from docx import Document


def extract_resume_text(file):
    extension = Path(file.name).suffix.lower()
    file.seek(0)

    try:
        if extension == ".pdf":
            reader = PdfReader(file)

            if len(reader.pages) > 30:
                raise ValueError("Resume cannot exceed 30 pages.")

            text = "\n".join(
                page.extract_text() or ""
                for page in reader.pages
            )

        elif extension == ".docx":
            document = Document(file)

            paragraphs = [
                paragraph.text
                for paragraph in document.paragraphs
            ]

            for table in document.tables:
                for row in table.rows:
                    for cell in row.cells:
                        paragraphs.append(cell.text)

            text = "\n".join(paragraphs)

        else:
            raise ValueError("Only PDF and DOCX files are supported.")

        text = text.strip()

        if not text:
            raise ValueError("No readable text found in resume.")

        return text[:50000]

    finally:
        file.seek(0)
        