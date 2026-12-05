import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <h1 className="max-w-xs text-5xl font-bold leading-10 tracking-tight text-black dark:text-zinc-50">
            Relevant
          </h1>
          <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-300">
            AI-powered research and intelligence platform that transforms
            complex questions into evidence-backed insights and structured
            reports.
          </p>
        </div>
      </main>
    </div>
  );
}
