import { BookingFlow } from '../components/BookingFlow';
import type { CatalogResponse } from '../lib/api';

export function BookPage({ catalog }: { catalog: CatalogResponse }) {
  return (
    <div className="page">
      <div className="wrap">
        <BookingFlow catalog={catalog} embedded />
      </div>
    </div>
  );
}
