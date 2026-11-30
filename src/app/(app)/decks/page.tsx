import { DeckUpload } from "@/features/deck/deck-upload";

export default function DecksPage() {
  return (
    <main>
      <h1 className="text-3xl font-semibold">Case studies</h1>
      <p className="mt-2 text-sm text-stone-600">
        Upload a PowerPoint of your case studies. Once it&apos;s ready, you can ask
        questions in a new chat.
      </p>
      <DeckUpload />
    </main>
  );
}
