import React, { useState } from 'react';
import { PackagePlus, PackageCheck } from 'lucide-react';
import { findLinkedProduct, addLinkedProduct } from '../utils/products';
import Tooltip from './Tooltip';

// "Add to My Products" icon button for entries of other lists (lights, plants, livestock).
// `build()` returns the new product (with `source: { type, id }`). Once linked, shows a check instead.
// The mutator re-checks the server copy, so double clicks / two devices never create duplicates.
export default function AddToProductsButton({ products, type, id, build, onMutate, t }) {
  const [busy, setBusy] = useState(false);
  const linked = findLinkedProduct(products || [], type, id);
  if (linked) {
    return (
      <Tooltip label={t.inMyProducts}>
        <span role="img" tabIndex={0} aria-label={t.inMyProducts} className="p-1 text-teal-600 dark:text-teal-400">
          <PackageCheck className="w-4 h-4" />
        </span>
      </Tooltip>
    );
  }
  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    await onMutate('products', addLinkedProduct(build()));
    setBusy(false);
  };
  return (
    <Tooltip label={t.tipAddToProducts}>
      <button type="button" onClick={handleClick} disabled={busy} className="p-1 text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400 disabled:opacity-40" aria-label={t.addToProducts}>
        <PackagePlus className="w-4 h-4" />
      </button>
    </Tooltip>
  );
}
