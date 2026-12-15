"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  createResearchSchema,
  type CreateResearchInput,
} from "@/lib/validations/research";

export function ResearchForm() {
  const router = useRouter();

  const form = useForm<CreateResearchInput>({
    resolver: zodResolver(createResearchSchema),
    defaultValues: {
      title: "",
      description: "",
      originalQuery: "",
    },
  });

  async function onSubmit(values: CreateResearchInput) {
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message ?? "Failed to create research.");
      }

      router.push(`/dashboard/research/${result.data.id}`);
      router.refresh();
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
      });
    }
  }

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="title" className="text-sm font-medium">
          Research title
        </label>

        <input
          id="title"
          {...register("title")}
          placeholder="e.g. AI in Healthcare"
          maxLength={150}
          aria-invalid={!!errors.title}
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />

        {errors.title && (
          <p className="text-sm text-destructive">{errors.title.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="text-sm font-medium">
          Description <span className="text-muted-foreground">(Optional)</span>
        </label>

        <textarea
          id="description"
          {...register("description")}
          placeholder="Briefly describe what this research is about..."
          maxLength={1000}
          rows={3}
          aria-invalid={!!errors.description}
          className="w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />

        {errors.description && (
          <p className="text-sm text-destructive">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="originalQuery" className="text-sm font-medium">
          Research question
        </label>

        <textarea
          id="originalQuery"
          {...register("originalQuery")}
          placeholder="What would you like to investigate?"
          maxLength={5000}
          rows={5}
          aria-invalid={!!errors.originalQuery}
          className="w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />

        {errors.originalQuery && (
          <p className="text-sm text-destructive">
            {errors.originalQuery.message}
          </p>
        )}

        <p className="text-xs text-muted-foreground">
          Be as specific as possible to get better research results.
        </p>
      </div>

      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard/research"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft />
          Cancel
        </Link>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? "Creating..." : "Create Research"}
        </Button>
      </div>
    </form>
  );
}
