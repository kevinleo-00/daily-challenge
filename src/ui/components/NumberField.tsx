import { useState } from 'react';

/**
 * A text field for a whole number of 0 or more. Every valid keystroke commits,
 * so a value survives the app being closed mid-edit. Invalid text stays local
 * and snaps back on blur; an empty field commits 0.
 */
export function NumberField({
  value,
  onCommit,
  label,
  placeholder = '0',
  autoFocus = false,
}: {
  value: number;
  onCommit: (n: number) => void;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === 0 ? '' : String(value));
  return (
    <input
      className="number-field"
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      autoComplete="off"
      enterKeyHint="done"
      aria-label={label}
      placeholder={placeholder}
      autoFocus={autoFocus}
      value={shown}
      onFocus={(e) => {
        setDraft(shown);
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const text = e.currentTarget.value;
        setDraft(text);
        const trimmed = text.trim();
        if (trimmed === '') onCommit(0);
        else if (/^\d+$/.test(trimmed)) onCommit(Number(trimmed));
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
