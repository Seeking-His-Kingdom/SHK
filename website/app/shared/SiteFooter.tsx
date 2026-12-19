import type { ReactNode } from "react";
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
  return (
    <footer className="site-footer">
      <blockquote>
        &ldquo;But rather seek ye the kingdom of God; and all these things shall be added unto you.&rdquo;
        <cite>Luke 12:31 (KJV)</cite>
      </blockquote>
      <p><strong>Work in progress:</strong> SHK is a free and non-commercial collection of study tools and resources.</p>
      <p>Please note that AI is used for initial development (AI disclaimer).</p>
      <div className="site-footer__links">
        <NavLink to={destinations.about.path}>{destinations.about.label}</NavLink>
        <ExternalLink href="https://forms.gle/UBscseB8BNC2V3W4A">Feedback</ExternalLink>
      </div>
      <div className="site-footer__socials">
        {socials.map(({ label, url, icon }) => (
          <ExternalLink key={label} href={url}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">{icon}</svg>
            {label}
          </ExternalLink>
        ))}
      </div>
      <small id="footer-new-tab">Feedback and social links open in a new tab.</small>
    </footer>
  );
}
