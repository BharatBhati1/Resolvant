"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  updateResearchSchema,
  type UpdateResearchInput,
} from "@/lib/validations/research";

import type { researchProjects } from "@/db/schema/research-projects";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type ResearchProject = typeof researchProjects.$inferSelect;

interface ResearchEditFormProps {
  research: ResearchProject;
}

export function ResearchEditForm({ research }: ResearchEditFormProps) {
  const router = useRouter();

  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<UpdateResearchInput>({
    resolver: zodResolver(updateResearchSchema),
    defaultValues: {
      title: research.title,
      description: research.description ?? "",
      originalQuery: research.originalQuery,
    },
  });

  async function onSubmit(values: UpdateResearchInput) {
    setServerError(null);

    try {
      const response = await fetch(`/api/research/${research.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });

      const result = await response.json();

      if (!response.ok) {
        setServerError(result.error?.message ?? "Failed to update research.");
        return;
      }

      router.push(`/dashboard/research/${research.id}`);
      router.refresh();
    } catch {
      setServerError("Something went wrong. Please try again.");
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

        <Input
          id="title"
          {...register("title")}
          placeholder="Enter research title"
        />

        {errors.title && (
          <p className="text-sm text-destructive">{errors.title.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>

        <Textarea
          id="description"
          {...register("description")}
          placeholder="Describe your research"
          rows={4}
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

        <Textarea
          id="originalQuery"
          {...register("originalQuery")}
          placeholder="Enter your research question"
          rows={5}
        />

        {errors.originalQuery && (
          <p className="text-sm text-destructive">
            {errors.originalQuery.message}
          </p>
        )}
      </div>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancel
        </Button>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
