export function PageHeading({ title, description, action, id = 'page-title' }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div>
        <h1 id={id} tabIndex={-1} className="rounded-sm font-display text-4xl leading-tight tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-5xl">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {action}
    </header>
  );
}
