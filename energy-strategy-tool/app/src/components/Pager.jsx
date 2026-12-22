import React from 'react';
import { UnverifiedTag } from './Field.jsx';

// Previous and Next under a paged table. `page` counts from 0.
export default function Pager({ label, page, pages, pageSize, setPage }) {
  return (
    <nav className="pager" aria-label={label}>
      <button type="button" className="chip-btn" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page + 1} of {pages}</span>
      <button type="button" className="chip-btn" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
      <UnverifiedTag path="view.table.pageSize" compact text={`${pageSize} rows per page · unverified`} />
    </nav>
  );
}
