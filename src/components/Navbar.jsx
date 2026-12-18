import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';
import ChristmasLights from './ChristmasLights.jsx';
import { navigation } from '../navigation.js';
import { setScrollLocked } from '../lib/smoothScroll.js';
import './Navbar.css';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState(null); // expanded group in the phone menu
  const [scrolled, setScrolled] = useState(false);
  // Desktop dropdown that was just used: kept shut until the pointer leaves it.
  const [dismissed, setDismissed] = useState(null);
  const { pathname } = useLocation();

  function closeMenu() {
    setMenuOpen(false);
    setOpenSection(null);
  }

  // Close the menu after any link inside it is clicked. On desktop the
  // dropdown also closes at once: the clicked link loses focus and the
  // dropdown stays shut until the pointer leaves that menu item.
  function handleNavClick(event) {
    const link = event.target.closest('a');
    if (!link) return;
    closeMenu();
    const item = link.closest('.nav-item');
    if (item?.dataset.label) setDismissed(item.dataset.label);
    link.blur();
  }

  // Header shadow once the page is scrolled. (The reading-progress bar lives
  // in Interactions.jsx.) React skips the re-render when the value is unchanged.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the phone menu when the page changes (including Back/Forward).
  // Done during render, as React recommends for resetting state on a change.
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
    setOpenSection(null);
  }

  // Also close it when the screen widens to the desktop layout, where the phone menu
  // is hidden; otherwise the page would stay locked and unable to scroll.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1081px)');
    const onChange = (event) => {
      if (event.matches) {
        setMenuOpen(false);
        setOpenSection(null);
      }
    };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  // While the phone menu is open: stop the page behind it scrolling, close on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      setOpenSection(null);
    };
    document.body.style.overflow = 'hidden';
    setScrollLocked(true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      setScrollLocked(false);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      {/* Twinkling fairy lights below the navbar (1st December to 6th January) */}
      <ChristmasLights />

      <div className="container header-inner">
        {/* Father Christmas hat on the emblem (1st December to 6th January) */}
        <Logo hat />

        <nav
          id="main-nav"
          data-lenis-prevent
          className={`main-nav ${menuOpen ? 'nav-open' : ''}`}
          aria-label="Main navigation"
          onClick={handleNavClick}
        >
          <div className="nav-panel-head">
            <span className="nav-panel-title">Menu</span>
          </div>

          <ul className="nav-list">
            {navigation.map((item, index) => {
              const inSection = item.path !== '/' && pathname.startsWith(item.path);
              const expanded = openSection === item.label;

              return (
                <li
                  className={`nav-item ${item.children ? 'has-dropdown' : ''} ${expanded ? 'is-expanded' : ''} ${dismissed === item.label ? 'is-dismissed' : ''}`}
                  key={item.label}
                  data-label={item.label}
                  style={{ '--i': index }}
                  onMouseLeave={() => {
                    if (dismissed === item.label) setDismissed(null);
                  }}
                >
                  <div className="nav-row">
                    <NavLink
                      to={item.children ? item.children[0].path : item.path}
                      end={item.path === '/'}
                      className={`nav-link ${inSection ? 'active' : ''}`}
                    >
                      {item.label}
                      {item.children && <span className="caret" aria-hidden="true" />}
                    </NavLink>

                    {item.children && (
                      <button
                        type="button"
                        className="nav-expand"
                        aria-label={`Show ${item.label} pages`}
                        aria-expanded={expanded}
                        onClick={() => setOpenSection(expanded ? null : item.label)}
                      >
                        <span className="caret" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {item.children && (
                    <div className="dropdown">
                      <div className="dropdown-inner">
                        {item.children.map((child) => (
                          <NavLink key={child.path} to={child.path} className="dropdown-link">
                            <span className="dropdown-icon">
                              <Icon name={child.icon} size={20} />
                            </span>
                            <span>
                              <strong>{child.label}</strong>
                              <small>{child.note}</small>
                            </span>
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <Link to="/contact" className="nav-cta">
            <Icon name="mail" size={18} />
            Engage
          </Link>
        </nav>

        <button
          className={`menu-toggle ${menuOpen ? 'is-open' : ''}`}
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
        >
          <span className="bars" />
        </button>
      </div>

      {/* Dimmed backdrop behind the phone menu */}
      <div
        className={`nav-backdrop ${menuOpen ? 'is-visible' : ''}`}
        onClick={closeMenu}
       aria-hidden="true"
      />

    </header>
  );
}
