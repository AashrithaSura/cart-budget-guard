export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <p className="site-footer__logo">
            aangan<span aria-hidden="true">.</span>
          </p>
          <p className="site-footer__tagline">
            Small-batch things for home, desk and daily rituals. Chosen for everyday use, priced
            without theatre.
          </p>
        </div>
        <div className="site-footer__notes">
          <p>
            <strong>Cart Budget Guard</strong> is a spending-awareness tool. It never blocks
            checkout and never changes your limit for you.
          </p>
          <p className="site-footer__fine">
            Prices include GST. Estimates are confirmed at checkout. Prototype storefront — no
            payments are processed.
          </p>
          <p className="site-footer__fine">© 2026 Aangan. Made for considered shopping.</p>
        </div>
      </div>
    </footer>
  );
}
