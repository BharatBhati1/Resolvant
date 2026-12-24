"use client";

import { useForm, useWatch } from "react-hook-form";
import type { Control, UseFormSetValue } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import {
  researchPlanSchema,
  type ResearchPlan,
} from "@/server/planning/planning.schema";

interface ResearchPlanEditorProps {
  plan: ResearchPlan;
  isSaving: boolean;
  onSave: (plan: ResearchPlan) => Promise<void>;
  onCancel: () => void;
}

type ArrayField =
  | "topics"
  | "subQuestions"
  | "searchQueries"
  | "inclusionCriteria"
  | "exclusionCriteria"
  | "completionCriteria";

const arrayFields: {
  name: ArrayField;
  label: string;
  placeholder: string;
  maxItems: number;
}[] = [
  {
    name: "topics",
    label: "Research Topics",
    placeholder: "Enter a research topic...",
    maxItems: 10,
  },
  {
    name: "subQuestions",
    label: "Research Subquestions",
    placeholder: "Enter a research subquestion...",
    maxItems: 15,
  },
  {
    name: "searchQueries",
    label: "Search Queries",
    placeholder: "Enter a search query...",
    maxItems: 20,
  },
  {
    name: "inclusionCriteria",
    label: "Inclusion Criteria",
    placeholder: "Enter an inclusion criterion...",
    maxItems: 10,
  },
  {
    name: "exclusionCriteria",
    label: "Exclusion Criteria",
    placeholder: "Enter an exclusion criterion...",
    maxItems: 10,
  },
  {
    name: "completionCriteria",
    label: "Completion Criteria",
    placeholder: "Enter a completion criterion...",
    maxItems: 10,
  },
];

export function ResearchPlanEditor({
  plan,
  isSaving,
  onSave,
  onCancel,
}: ResearchPlanEditorProps) {
  const form = useForm<ResearchPlan>({
    resolver: zodResolver(researchPlanSchema),
    defaultValues: plan,
  });

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = form;

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-7" noValidate>
      <section className="space-y-2">
        <label htmlFor="objective" className="text-sm font-semibold">
          Research Objective
        </label>

        <Textarea
          id="objective"
          rows={5}
          maxLength={2000}
          placeholder="Describe the main objective..."
          aria-invalid={!!errors.objective}
          disabled={isSaving}
          {...register("objective")}
        />

        {errors.objective && (
          <p className="text-sm text-destructive">{errors.objective.message}</p>
        )}

        <p className="text-xs text-muted-foreground">
          Minimum 20 characters. Maximum 2000 characters.
        </p>
      </section>

      {arrayFields.map((field) => (
        <PlanArrayEditor
          key={field.name}
          name={field.name}
          label={field.label}
          placeholder={field.placeholder}
          maxItems={field.maxItems}
          control={control}
          setValue={setValue}
          isSaving={isSaving}
        />
      ))}

      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
        <Button
          type="button"
          variant="outline"
          disabled={isSaving}
          onClick={onCancel}
        >
          <X />
          Cancel
        </Button>

        <Button type="submit" disabled={isSaving}>
          {isSaving ? <Loader2 className="animate-spin" /> : <Save />}

          {isSaving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}

interface PlanArrayEditorProps {
  name: ArrayField;
  label: string;
  placeholder: string;
  maxItems: number;
  control: Control<ResearchPlan>;
  setValue: UseFormSetValue<ResearchPlan>;
  isSaving: boolean;
}

function PlanArrayEditor({
  name,
  label,
  placeholder,
  maxItems,
  control,
  setValue,
  isSaving,
}: PlanArrayEditorProps) {
  const values = useWatch({
    control,
    name,
  }) as string[];

  const items = values ?? [];

  function updateItems(nextItems: string[]) {
    setValue(name, nextItems, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function addItem() {
    if (items.length >= maxItems) return;

    updateItems([...items, ""]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;

    updateItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, value: string) {
    updateItems(items.map((item, i) => (i === index ? value : item)));
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">{label}</h4>

        <span className="text-xs text-muted-foreground">
          {items.length}/{maxItems}
        </span>
      </div>

      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={`${name}-${index}`} className="flex items-start gap-2">
            <Textarea
              rows={2}
              value={item}
              placeholder={placeholder}
              disabled={isSaving}
              onChange={(event) => updateItem(index, event.target.value)}
            />

            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={items.length <= 1 || isSaving}
              aria-label={`Remove ${label} item ${index + 1}`}
              onClick={() => removeItem(index)}
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={items.length >= maxItems || isSaving}
        onClick={addItem}
      >
        <Plus />
        Add item
      </Button>
    </section>
  );
}
