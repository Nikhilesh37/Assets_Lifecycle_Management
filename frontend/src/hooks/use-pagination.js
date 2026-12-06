import { useEffect, useState } from 'react';

const pageSize = 10;

export function usePagination(items) {
  const [requestedPage, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const offset = (page - 1) * pageSize;
  const end = Math.min(offset + pageSize, items.length);

  useEffect(() => {
    // A row can leave the filtered list after a lifecycle action.
    if (requestedPage > pageCount) setPage(pageCount);
  }, [requestedPage, pageCount]);

  return {
    page,
    pageCount,
    start: items.length ? offset + 1 : 0,
    end,
    rows: items.slice(offset, end),
    setPage,
  };
}
