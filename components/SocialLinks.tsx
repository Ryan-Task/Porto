type SocialName = "GitHub" | "LinkedIn" | "Instagram";

type SocialLink = {
  label: SocialName;
  href: string;
};

const socialLinks: SocialLink[] = [
  { label: "GitHub", href: "https://github.com/Ryan-Task" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/aryanto-tri-nashrullah-a588a2415",
  },
  { label: "Instagram", href: "https://www.instagram.com/bluw.yan/" },
];

function SocialIcon({ name }: { name: SocialName }) {
  if (name === "GitHub") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="social-icon--github"
        aria-hidden="true"
      >
        <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.68-3.76-1.32-3.76-1.32-.51-1.3-1.24-1.65-1.24-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.71 2.62 1.22 3.26.93.1-.73.39-1.22.71-1.5-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.21 1.16-2.99-.12-.29-.5-1.42.11-2.95 0 0 .95-.3 3.06 1.14a10.7 10.7 0 0 1 5.57 0c2.12-1.44 3.06-1.14 3.06-1.14.61 1.53.23 2.66.11 2.95.72.78 1.16 1.77 1.16 2.99 0 4.29-2.62 5.23-5.11 5.51.4.35.76 1.02.76 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
      </svg>
    );
  }

  if (name === "LinkedIn") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5.4 8.7h3v9.7h-3zM6.9 7.3a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5ZM10 8.7h2.9V10h.04c.4-.76 1.38-1.56 2.84-1.56 3.04 0 3.6 2 3.6 4.6v5.36h-3v-4.75c0-1.13-.02-2.58-1.57-2.58-1.58 0-1.82 1.23-1.82 2.5v4.83h-3z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="social-icon--instagram"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.7" cy="6.8" r="1" className="social-icon__dot" />
    </svg>
  );
}

export default function SocialLinks({
  className,
}: {
  className: string;
}) {
  return (
    <div className={`social-links ${className}`}>
      {socialLinks.map((social) => (
        <a
          key={social.label}
          href={social.href}
          target="_blank"
          rel="noreferrer"
          aria-label={social.label}
        >
          <SocialIcon name={social.label} />
          <span>{social.label}</span>
        </a>
      ))}
    </div>
  );
}
