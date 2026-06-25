import React from "react";
import "./Navbar.css";

export default function Navbar({
  currentPage,
  onNavigate,
  unreadCount = 0,
  sections = [],
  onConnectGmail,
}) {
  return (
    <header className="navbar">
      <div className="navbar-brand">
        <div className="brand-mark">EA</div>
        <div>
          <div className="navbar-title">Email Agent</div>
          <div className="navbar-subtitle">Command center for the email automation stack</div>
        </div>
      </div>

      <nav className="navbar-links" aria-label="Primary">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className={currentPage === section.id ? "active" : ""}
            onClick={() => onNavigate(section.id)}
          >
            <span>{section.label}</span>
            {section.id === "inbox" && unreadCount > 0 ? <span className="badge">{unreadCount}</span> : null}
          </button>
        ))}
      </nav>

      <div className="navbar-actions">
        <button type="button" className="connect-btn" onClick={onConnectGmail}>
          Connect Gmail
        </button>
      </div>
    </header>
  );
}
