"use client";

import * as React from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
  wireChild = true,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: React.ReactNode;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
  /** false, wenn das Kind id/aria-Attribute selbst an das fokussierbare Element weitergibt */
  wireChild?: boolean;
}) {
  const errorId = `${htmlFor}-error`;
  const hintId = `${htmlFor}-hint`;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && (
          <span aria-hidden className="text-destructive">
            *
          </span>
        )}
      </Label>
      {wireChild && React.isValidElement<Record<string, unknown>>(children)
        ? React.cloneElement(children, {
            id: htmlFor,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined,
          })
        : children}
      {hint && !error && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export type Option = { value: string; label: string };

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  options,
  error,
  placeholder = "Bitte wählen",
  required,
  className,
  hint,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: Option[];
  error?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  hint?: React.ReactNode;
}) {
  const id = `f-${String(name)}`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field label={label} htmlFor={id} error={error} required={required} className={className} hint={hint} wireChild={false}>
          <Select
            value={field.value === "" || field.value == null ? "__none" : String(field.value)}
            onValueChange={(v) => field.onChange(v === "__none" ? "" : v)}
          >
            <SelectTrigger
              id={id}
              onBlur={field.onBlur}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value || "__none"} value={o.value || "__none"}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    />
  );
}
