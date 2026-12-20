import { useEffect, useRef, type ReactNode } from "react";
import { NavLink } from "react-router";
import { destinations } from "./navigation";

const socials = [
  {
    label: "YouTube",
    url: "https://www.youtube.com/@Seeking-His-Kingdom",
    icon: <><rect x="1" y="4" width="22" height="16" rx="5" /><path fill="var(--color-header)" d="M10 8v8l6-4z" /></>,
  },
  {
    label: "Instagram",
    url: "https://instagram.com/seekinghiskingdom",
    icon: <>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="2" width="20" height="20" rx="6" />
        <circle cx="12" cy="12" r="4.5" />
      </g>
      <circle cx="18" cy="6" r="1.25" />
    </>,
  },
  {
    label: "X/Twitter",
    url: "https://x.com/seeking_his",
    icon: <path fillRule="evenodd" d="M2 2h6.5l5.1 7L20 2h2.3l-7.7 8.4L23 22h-6.5l-5.6-7.7L4 22H1.6l8.2-9.1zm3.3 1.7 12 16.6h2.4L7.6 3.7z" />,
  },
  {
    label: "Facebook",
    url: "https://www.facebook.com/groups/seekinghiskingdom",
    icon: <path d="M14 23V13h3.4l.6-4h-4V6.6C14 5.4 14.6 5 16 5h2V1.4C17 1.2 16 1 14.6 1 11 1 9.5 3.2 9.5 6.5V9H6v4h3.5v10z" />,
  },
];

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-describedby="footer-new-tab">
      {children}
    </a>
  );
}

export function SiteFooter() {
  const footer = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = footer.current;
    const verse = element?.querySelector("blockquote");
    const links = element?.querySelector(".site-footer__socials");
    if (!element || !verse || !links) return;

    // Measure the full rows before choosing either compact layout.
    const fit = () => {
      verse.removeAttribute("data-wrap");
      links.removeAttribute("data-icons-only");
      const wrap = verse.scrollWidth > verse.clientWidth;
      const compact = links.scrollWidth > links.clientWidth;
      verse.toggleAttribute("data-wrap", wrap);
      links.toggleAttribute("data-icons-only", compact);
    };

    const observer = new ResizeObserver(fit);
    observer.observe(element);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, []);

  return (
    <footer ref={footer} className="site-footer">
      <blockquote data-wrap="">
        <span>&ldquo;But rather seek ye the kingdom of God;</span>{" "}
        <span>and all these things shall be added unto you.&rdquo;</span>
        <cite>Luke 12:31 (KJV)</cite>
      </blockquote>
      <p><strong>Work in progress:</strong> SHK is a free and non-commercial collection of study tools and resources.</p>
      <div className="site-footer__links">
        <NavLink to={destinations.about.path}>{destinations.about.label}</NavLink>
        <NavLink to="/community/social-media">All Social Media</NavLink>
        <ExternalLink href="https://forms.gle/UBscseB8BNC2V3W4A">Feedback</ExternalLink>
        <NavLink to="/about/legal">AI Disclaimer</NavLink>
      </div>
      <div className="site-footer__socials" data-icons-only="">
        {socials.map(({ label, url, icon }) => (
          <ExternalLink key={label} href={url}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">{icon}</svg>
            <span>{label}</span>
          </ExternalLink>
        ))}
        <button type="button" disabled title="Discord (unavailable)">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path fillRule="evenodd" d="M5 4.5Q7 3.5 9.4 3l.6 1.3q2-.3 4 0l.6-1.3Q17 3.5 19 4.5q4.1 6 4 13.1-2.6 2-5.8 2.9l-1.3-2.1 2.2-1.1-.6-.5q-5.5 2.6-11 0l-.6.5 2.2 1.1-1.3 2.1Q3.6 19.6 1 17.6.9 10.5 5 4.5ZM10.4 12a2 2.3 0 1 0-4 0 2 2.3 0 1 0 4 0Zm7.2 0a2 2.3 0 1 0-4 0 2 2.3 0 1 0 4 0Z" />
          </svg>
          <span>Discord</span>
        </button>
      </div>
      <small id="footer-new-tab">Feedback and social links open in a new tab.</small>
    </footer>
  );
}
