export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <div className="footer__logo">
            <img src="/logo-full.png" alt="Talim" />
          </div>
          <p className="footer__note">শিখুন, খেলুন, এগিয়ে যান · Demo project</p>
        </div>
        <nav className="footer__links" aria-label="Footer">
          <a href="#courses">Courses</a>
          <a href="#teachers">Teachers</a>
          <a href="#pricing">Pricing</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
