"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const navLinks = [
  { label: "Expertise", href: "#expertise" },
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
];

export default function Navbar() {
  const [activeSection, setActiveSection] = useState("top");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-25% 0px -60% 0px" },
    );
    const sections = document.querySelectorAll("section[id]");
    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="site-navbar"
    >
      <nav className="site-navbar__inner" aria-label="Main navigation">
        <a
          href="#top"
          className="site-navbar__brand"
          onClick={() => setActiveSection("top")}
        >
          ATN / RYAN
        </a>
        <div className="site-navbar__links">
          {navLinks.map((link) => {
            const sectionId = link.href.slice(1);
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={
                  activeSection === sectionId ? "location" : undefined
                }
                onClick={() => setActiveSection(sectionId)}
              >
                {link.label}
              </a>
            );
          })}
          <a
            href="#contact"
            className="site-navbar__contact"
            aria-current={
              activeSection === "contact" ? "location" : undefined
            }
            onClick={() => setActiveSection("contact")}
          >
            Contact
          </a>
        </div>
      </nav>
    </motion.header>
  );
}
