import SocialLinks from "./SocialLinks";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p>© {new Date().getFullYear()} Aryanto Tri Nashrullah</p>
        <p className="site-footer__credit">
          Drone art by{" "}
          <a
            href="https://gumroad.com/darkwing"
            target="_blank"
            rel="noreferrer"
          >
            Alex Martynov
          </a>
          {" · "}
          <a
            href="https://www.svgrepo.com/page/licensing/#CC%20Attribution"
            target="_blank"
            rel="noreferrer"
          >
            CC BY, recolored and animated
          </a>
        </p>
        <SocialLinks className="contact-socials" />
      </div>
    </footer>
  );
}
