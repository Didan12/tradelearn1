"use client";
import { type ReactNode, createContext, startTransition, useActionState, useContext, useEffect, useId, useRef } from "react";
import type { FormState } from "@/server/forms";

const Ctx = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/**
 * Wraps a server action. Submitting through onSubmit (rather than `action`) keeps everything the
 * person typed when the server sends errors back. method="post" stops a submit that happens before
 * the page has loaded its script from putting field values in the address bar.
 */
export function Form({ action, children, submit, className = "", resetOnOk, tone = "primary" }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode; submit: string; className?: string; resetOnOk?: boolean; tone?: "primary" | "plain";
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.fields) ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    if (state.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);
  return (
    <Ctx value={{ state, pending }}>
      <form ref={ref} method="post" noValidate className={`grid gap-5 ${className}`}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => dispatch(data));
        }}>
        {children}
        <div className="flex flex-wrap items-center gap-4">
          <button className={`btn ${tone === "primary" ? "btn-primary" : "btn-plain"}`} disabled={pending}>{pending ? "Please wait…" : submit}</button>
          <p role="status" className="text-[15px]">
            {!pending && state.error && <span className="text-down-text">{state.error}</span>}
            {!pending && state.ok && <span className="text-up-text">{state.ok}</span>}
          </p>
        </div>
      </form>
    </Ctx>
  );
}

function useField(name: string, hint?: ReactNode) {
  const id = useId();
  const error = useContext(Ctx).state.fields?.[name];
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return { id, error, props: { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": described } };
}

function Shell({ id, label, hint, error, optional, className, children }: { id: string; label: string; hint?: ReactNode; error?: string; optional?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 ${className ?? ""}`}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">
        {label}{optional && <span className="font-normal text-dim"> (optional)</span>}
      </label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-dim">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-down-text">{error}</p>}
    </div>
  );
}

type Base = { name: string; label: string; hint?: ReactNode; optional?: boolean; className?: string };

export function Input({ name, label, hint, optional, className, ...rest }: Base & Omit<React.ComponentProps<"input">, "name">) {
  const f = useField(name, hint);
  return <Shell id={f.id} {...{ label, hint, optional, className }} error={f.error}><input {...f.props} {...rest} className="field" /></Shell>;
}
export function Textarea({ name, label, hint, optional, className, ...rest }: Base & Omit<React.ComponentProps<"textarea">, "name">) {
  const f = useField(name, hint);
  return <Shell id={f.id} {...{ label, hint, optional, className }} error={f.error}><textarea {...f.props} {...rest} className="field" /></Shell>;
}
export function Select({ name, label, hint, optional, className, options, placeholder, ...rest }: Base & Omit<React.ComponentProps<"select">, "name"> & {
  options: readonly (string | { value: string; label: string })[]; placeholder?: string;
}) {
  const f = useField(name, hint);
  return (
    <Shell id={f.id} {...{ label, hint, optional, className }} error={f.error}>
      <select {...f.props} {...rest} className="field">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Shell>
  );
}
export function Checkbox({ name, children, defaultChecked }: { name: string; children: ReactNode; defaultChecked?: boolean }) {
  const f = useField(name);
  return (
    <div>
      <label className="flex items-start gap-3 text-[15px] text-soft">
        <input type="checkbox" {...f.props} defaultChecked={defaultChecked} className="mt-1 size-4 shrink-0 accent-accent" />
        <span>{children}</span>
      </label>
      {f.error && <p id={`${f.id}-error`} className="mt-1 pl-7 text-sm text-down-text">{f.error}</p>}
    </div>
  );
}
export function CheckGroup({ name, label, options, selected = [] }: { name: string; label: string; options: readonly string[]; selected?: string[] }) {
  const { error, id } = useField(name);
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 text-[15px] font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-edge px-3 text-[15px] has-checked:border-accent has-checked:bg-raised">
            <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="accent-accent" />{o}
          </label>
        ))}
      </div>
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-down-text">{error}</p>}
    </fieldset>
  );
}
