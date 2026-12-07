import { useState } from 'react';
import { ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function RecordField({ field, value, error, saving, onChange, onValidationError }) {
  const { key, label, options, placeholder, help, required = true, validateInput, validateBlur, ...inputProps } = field;
  const id = `record-${key}`;
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  const accessProps = {
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': [help && helpId, error && errorId].filter(Boolean).join(' ') || undefined,
  };

  function changeValue(nextValue) {
    onChange(nextValue, validateInput?.(nextValue));
  }

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {options ? (
        <Select value={options.includes(value) ? value : ''} onValueChange={changeValue} disabled={saving || options.length === 0}>
          <SelectTrigger {...accessProps} aria-required={required}>
            <SelectValue data-slot="select-value" placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
          </SelectContent>
        </Select>
      ) : (
        <Input
          {...inputProps}
          {...accessProps}
          name={key}
          placeholder={placeholder}
          value={value}
          required={required}
          disabled={saving}
          onChange={(event) => changeValue(event.target.value)}
          onBlur={(event) => {
            const message = validateBlur?.(event.currentTarget.value);
            if (message) onValidationError(message);
          }}
        />
      )}
      {help && <p id={helpId} className="text-xs text-muted-foreground">{help}</p>}
      {error && <p id={errorId} role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function RecordForm({
  title, noun, fields, validate, save, onSaved, getName, conflictField, listHref, listLabel,
  disabled = false, initialValues = null, onCancel, onSavingChange,
}) {
  const emptyForm = Object.fromEntries(fields.map(({ key }) => [key, '']));
  const editing = initialValues !== null;
  const [form, setForm] = useState(() => Object.fromEntries(
    fields.map(({ key }) => [key, initialValues?.[key] ?? '']),
  ));
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [savedName, setSavedName] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (saving || disabled) return;

    const { values, errors: validationErrors } = validate(form, event.currentTarget);
    setErrors(validationErrors);
    setRequestError('');
    setSavedName('');
    const firstInvalid = Object.keys(validationErrors)[0];

    if (firstInvalid) {
      event.currentTarget.querySelector(`#record-${firstInvalid}`)?.focus();
      return;
    }

    setSaving(true);
    onSavingChange?.(true);

    try {
      const record = await save(values);
      const name = getName(record);
      if (!editing) {
        setForm(emptyForm);
        setSavedName(name);
      }
      toast.success(editing ? `${noun} updated` : `${noun} created`, { description: name });
      onSaved(record);
    } catch (error) {
      const fieldErrors = {};

      for (const { field, message } of error.details ?? []) {
        if (Object.hasOwn(emptyForm, field)) fieldErrors[field] = message;
      }

      if (error.status === 409 && conflictField && Object.keys(fieldErrors).length === 0) {
        fieldErrors[conflictField] = error.message;
      }
      setErrors(fieldErrors);

      if (Object.keys(fieldErrors).length === 0) {
        setRequestError(error.message);
        toast.error(`Could not ${editing ? 'update' : 'create'} ${noun.toLowerCase()}`, { description: error.message });
      }
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  }

  return (
    <section aria-labelledby={title ? 'record-details' : undefined} className={title ? 'rounded-xl border bg-card p-5 shadow-xs sm:p-7' : undefined}>
      {title && <h2 id="record-details" className="font-display text-2xl tracking-tight">{title}</h2>}
      <form noValidate onSubmit={submit} className="mt-5 grid gap-4">
        {fields.map((field) => (
          <RecordField
            key={field.key}
            field={field}
            value={form[field.key]}
            error={errors[field.key]}
            saving={saving}
            onValidationError={(message) => setErrors((current) => ({ ...current, [field.key]: message }))}
            onChange={(value, inputError) => {
              if (!inputError) setForm((current) => ({ ...current, [field.key]: value }));
              setErrors((current) => {
                if (!inputError && !current[field.key]) return current;
                return { ...current, [field.key]: inputError };
              });
            }}
          />
        ))}

        {requestError && <p role="alert" className="text-sm text-destructive">{requestError}</p>}
        {savedName && (
          <div role="status" className="flex items-center gap-2.5 rounded-lg border bg-muted p-3 text-sm">
            <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <span className="break-words"><strong>{savedName}</strong> was added.</span>
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-2 border-t pt-4">
          {onCancel && <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button>}
          <Button type="submit" disabled={saving || disabled}>
            {saving && <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />}
            {saving ? (editing ? 'Saving...' : 'Creating...') : (editing ? 'Save changes' : `Create ${noun.toLowerCase()}`)}
          </Button>
          {listHref && (
            <Button asChild variant="ghost">
              <a href={listHref}>{listLabel} <ArrowRight aria-hidden="true" /></a>
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
