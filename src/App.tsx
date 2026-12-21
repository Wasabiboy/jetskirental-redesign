import { useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { BookingFlow } from './components/BookingFlow';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { useCatalog } from './hooks/useCatalog';
import { AdminPage } from './pages/AdminPage';
import { BookPage } from './pages/BookPage';
import { BookingLookupPage } from './pages/BookingLookupPage';
import { GiftCardsPage } from './pages/GiftCardsPage';
import { HomePage } from './pages/HomePage';

export default function App() {
  const { catalog } = useCatalog();
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingTierId, setBookingTierId] = useState<number | undefined>();
  const navigate = useNavigate();

  function openBooking(tierId?: number) {
    setBookingTierId(tierId);
    setBookingOpen(true);
  }

  return (
    <>
      <Header
        onBook={() => {
          openBooking();
        }}
      />
      <Routes>
        <Route path="/" element={<HomePage catalog={catalog} onBook={openBooking} />} />
        <Route path="/book" element={<BookPage catalog={catalog} />} />
        <Route path="/gift-cards" element={<GiftCardsPage />} />
        <Route path="/booking" element={<BookingLookupPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
      {bookingOpen && (
        <BookingFlow
          catalog={catalog}
          initialTierId={bookingTierId}
          onClose={() => {
            setBookingOpen(false);
            navigate('/');
          }}
        />
      )}
    </>
  );
}
