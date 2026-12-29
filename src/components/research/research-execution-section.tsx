// "use client";

// import { useState } from "react";
// import { AlertCircle, Loader2, Play, RefreshCw, Search } from "lucide-react";

// import { Button } from "@/components/ui/button";
// import { ResearchSourcesSection } from "./sources/research-sources-section";

// interface ResearchExecutionSectionProps {
//   researchId: string;
// }

// export function ResearchExecutionSection({
//   researchId,
// }: ResearchExecutionSectionProps) {
//   const [isExecuting, setIsExecuting] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [executionResult, setExecutionResult] = useState<{
//     totalSources: number;
//     extractedSources: number;
//     failedSources: number;
//   } | null>(null);

//   async function executeResearch() {
//     setIsExecuting(true);
//     setError(null);
//     setExecutionResult(null);

//     try {
//       const response = await fetch(`/api/research/${researchId}/execute`, {
//         method: "POST",
//       });

//       const result = await response.json();

//       if (!response.ok || !result.success) {
//         throw new Error(result.error?.message ?? "Failed to execute research.");
//       }

//       setExecutionResult({
//         totalSources: result.data.extraction.totalSources,
//         extractedSources: result.data.extraction.extractedSources,
//         failedSources: result.data.extraction.failedSources,
//       });

//       // Refresh the source section after execution.
//       window.dispatchEvent(new CustomEvent("research-sources-refresh"));
//     } catch (err) {
//       setError(
//         err instanceof Error
//           ? err.message
//           : "Something went wrong while executing research.",
//       );
//     } finally {
//       setIsExecuting(false);
//     }
//   }

//   return (
//     <section className="space-y-6 rounded-xl border p-6">
//       {" "}
//       {/* Execution Header */}{" "}
//       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
//         {" "}
//         <div>
//           {" "}
//           <div className="flex items-center gap-2">
//             {" "}
//             <Search className="size-5 text-muted-foreground" />
//             <h2 className="text-lg font-semibold">Research Execution</h2>
//           </div>
//           <p className="mt-2 text-sm text-muted-foreground">
//             Execute your approved research plan, discover relevant webpages, and
//             extract their content for analysis.
//           </p>
//         </div>
//         <Button
//           onClick={executeResearch}
//           disabled={isExecuting}
//           className="shrink-0"
//         >
//           {isExecuting ? (
//             <>
//               <Loader2 className="animate-spin" />
//               Executing...
//             </>
//           ) : (
//             <>
//               <Play />
//               Execute Research
//             </>
//           )}
//         </Button>
//       </div>
//       {/* Execution Progress */}
//       {isExecuting && (
//         <div className="rounded-lg border bg-muted/30 p-4">
//           <div className="flex items-center gap-3">
//             <Loader2 className="size-5 animate-spin text-primary" />

//             <div>
//               <p className="text-sm font-medium">
//                 Research execution in progress
//               </p>

//               <p className="mt-1 text-xs text-muted-foreground">
//                 Searching for sources and extracting webpage content. Please
//                 wait...
//               </p>
//             </div>
//           </div>
//         </div>
//       )}
//       {/* Execution Error */}
//       {error && (
//         <div
//           role="alert"
//           className="flex items-start gap-3 rounded-lg border border-destructive/30 p-4"
//         >
//           <AlertCircle className="mt-0.5 size-5 text-destructive" />

//           <div>
//             <p className="text-sm font-medium text-destructive">
//               Research execution failed
//             </p>

//             <p className="mt-1 text-sm text-muted-foreground">{error}</p>
//           </div>
//         </div>
//       )}
//       {/* Execution Result */}
//       {executionResult && (
//         <div className="rounded-lg border bg-muted/30 p-4">
//           <div className="flex items-center gap-2">
//             <RefreshCw className="size-4 text-muted-foreground" />

//             <p className="text-sm font-medium">Execution completed</p>
//           </div>

//           <div className="mt-3 grid grid-cols-3 gap-3">
//             <div>
//               <p className="text-2xl font-semibold tabular-nums">
//                 {executionResult.totalSources}
//               </p>

//               <p className="text-xs text-muted-foreground">Processed</p>
//             </div>

//             <div>
//               <p className="text-2xl font-semibold tabular-nums text-green-600">
//                 {executionResult.extractedSources}
//               </p>

//               <p className="text-xs text-muted-foreground">Extracted</p>
//             </div>

//             <div>
//               <p className="text-2xl font-semibold tabular-nums text-destructive">
//                 {executionResult.failedSources}
//               </p>

//               <p className="text-xs text-muted-foreground">Failed</p>
//             </div>
//           </div>
//         </div>
//       )}
//       {/* Research Sources */}
//       <div className="border-t pt-6">
//         <ResearchSourcesSection researchId={researchId} />
//       </div>
//     </section>
//   );
// }

"use client";

import { useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Play,
  RefreshCw,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResearchSourcesSection } from "./sources/research-sources-section";

interface ResearchExecutionSectionProps {
  researchId: string;
}

export function ResearchExecutionSection({
  researchId,
}: ResearchExecutionSectionProps) {
  const [isExecuting, setIsExecuting] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [executionResult, setExecutionResult] = useState<{
    totalSources: number;
    extractedSources: number;
    failedSources: number;
  } | null>(null);

  async function executeResearch() {
    setIsExecuting(true);
    setError(null);
    setExecutionResult(null);

    try {
      const response = await fetch(`/api/research/${researchId}/execute`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message ?? "Failed to execute research.");
      }

      setExecutionResult({
        totalSources: result.data.extraction.totalSources,
        extractedSources: result.data.extraction.extractedSources,
        failedSources: result.data.extraction.failedSources,
      });

      window.dispatchEvent(new CustomEvent("research-sources-refresh"));

      // Automatically open the section after execution.
      setIsOpen(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while executing research.",
      );
    } finally {
      setIsExecuting(false);
    }
  }

  return (
    <section className="space-y-6 rounded-xl border-2 hover:shadow-xl/20 transition duration-300">
      {/* Header */}
      {/* <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {" "}
        <div>
          {" "}
          <div className="flex items-center gap-2">
            {" "}
            <Search className="size-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Research Execution</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Execute your approved research plan, discover relevant webpages, and
            extract their content for analysis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsOpen((previous) => !previous)}
            aria-expanded={isOpen}
          >
            {isOpen ? (
              <>
                <ChevronUp />
                Close Section
              </>
            ) : (
              <>
                <ChevronDown />
                Open Section
              </>
            )}
          </Button>

          <Button onClick={executeResearch} disabled={isExecuting}>
            {isExecuting ? (
              <>
                <Loader2 className="animate-spin" />
                Executing...
              </>
            ) : (
              <>
                <Play />
                Execute Research
              </>
            )}
          </Button>
        </div>
      </div> */}
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mx-6 py-8 border-b-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Search className="size-5 shrink-0 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Research Execution</h2>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            Execute your approved research plan, discover relevant webpages, and
            extract their content for analysis.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            size="sm"
            className="h-9"
            onClick={executeResearch}
            disabled={isExecuting}
          >
            {isExecuting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Executing...
              </>
            ) : (
              <>
                <Play className="size-4" />
                Execute Research
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="h-9"
            onClick={() => setIsOpen((previous) => !previous)}
            aria-expanded={isOpen}
          >
            {isOpen ? (
              <>
                <ChevronUp className="size-4" />
                Close
              </>
            ) : (
              <>
                <ChevronDown className="size-4" />
                Open
              </>
            )}
          </Button>
        </div>
      </div>
      {/* Execution Content */}
      {isOpen && (
        <div className="space-y-6">
          {isExecuting && (
            <div className="rounded-lg border bg-muted/30 py-4 px-6 mx-6">
              <div className="flex items-center gap-3">
                <Loader2 className="size-5 animate-spin text-primary" />

                <div>
                  <p className="text-sm font-medium">
                    Research execution in progress
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Searching for sources and extracting webpage content. Please
                    wait...
                  </p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-destructive/30 py-4 px-6"
            >
              <AlertCircle className="mt-0.5 size-5 text-destructive" />

              <div>
                <p className="text-sm font-medium text-destructive">
                  Research execution failed
                </p>

                <p className="mt-1 text-sm text-muted-foreground">{error}</p>
              </div>
            </div>
          )}

          {executionResult && (
            <div className="rounded-lg bg-muted/30 py-4 px-6">
              <div className="flex items-center gap-2">
                <RefreshCw className="size-4 text-muted-foreground" />

                <p className="text-sm font-medium">Execution completed</p>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-2xl font-semibold tabular-nums">
                    {executionResult.totalSources}
                  </p>
                  <p className="text-xs text-muted-foreground">Processed</p>
                </div>

                <div>
                  <p className="text-2xl font-semibold tabular-nums text-green-600">
                    {executionResult.extractedSources}
                  </p>
                  <p className="text-xs text-muted-foreground">Extracted</p>
                </div>

                <div>
                  <p className="text-2xl font-semibold tabular-nums text-destructive">
                    {executionResult.failedSources}
                  </p>
                  <p className="text-xs text-muted-foreground">Failed</p>
                </div>
              </div>
            </div>
          )}

          <div className="">
            <ResearchSourcesSection researchId={researchId} />
          </div>
        </div>
      )}
    </section>
  );
}
