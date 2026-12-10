import { createSession } from "../actions";

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 p-6">
      <h1 className="mb-6 text-xl font-semibold">새 훈련 일정 등록</h1>

      {params.error && (
        <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      )}

      <form
        action={createSession}
        className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4"
      >
        <input
          name="title"
          type="text"
          required
          placeholder="타이틀 (예: 400m 인터벌)"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <input
          name="location"
          type="text"
          required
          placeholder="장소"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <input
          name="starts_at"
          type="datetime-local"
          required
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          등록
        </button>
      </form>
    </div>
  );
}
