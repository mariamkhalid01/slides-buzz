export type VirtualSlide =
  | { type: "pdf"; pdfPage: number }
  | { type: "question"; pdfPage: number; questionId: string };

export function buildVirtualSlides(
  pdfPageCount: number,
  questions: { id: string; slide_number: number }[]
): VirtualSlide[] {
  const slides: VirtualSlide[] = [];
  const qBySlide = new Map<number, typeof questions>();

  for (const q of questions) {
    const arr = qBySlide.get(q.slide_number) || [];
    arr.push(q);
    qBySlide.set(q.slide_number, arr);
  }

  for (let i = 1; i <= pdfPageCount; i++) {
    slides.push({ type: "pdf", pdfPage: i });
    for (const q of qBySlide.get(i) || []) {
      slides.push({ type: "question", pdfPage: i, questionId: q.id });
    }
  }

  return slides;
}

export function findVirtualIndex(
  slides: VirtualSlide[],
  currentSlide: number,
  activeQuestionId: string | null
): number {
  if (activeQuestionId) {
    const idx = slides.findIndex((s) => s.type === "question" && s.questionId === activeQuestionId);
    if (idx >= 0) return idx;
  }
  const idx = slides.findIndex((s) => s.type === "pdf" && s.pdfPage === currentSlide);
  return idx >= 0 ? idx : 0;
}
