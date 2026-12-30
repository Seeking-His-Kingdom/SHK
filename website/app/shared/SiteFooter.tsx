import { useEffect, useRef, type ReactNode } from "react";
import { ContextualLink } from "./ContextualLink";
import { SocialPlatformIcon } from "./NavigationIcon";
import { aiDisclaimerHref, destinations, feedbackFormUrl, socialLinks } from "./navigation";

const socials = ["youtube", "instagram", "x", "facebook", "tiktok", "discord"] as const;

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
      <div className="site-footer__links">
        <ContextualLink to={destinations.about.path}>{destinations.about.label}</ContextualLink>
        <ExternalLink href={feedbackFormUrl}>Feedback</ExternalLink>
        <ContextualLink to={aiDisclaimerHref}>AI Disclaimer</ContextualLink>
      </div>
      <div className="site-footer__socials" data-icons-only="">
        {socials.map(name => {
          const { label, url } = socialLinks[name];
          const content = (
            <>
              <SocialPlatformIcon name={name} />
              <span>{label}</span>
            </>
          );
          return url ? (
            <ExternalLink key={label} href={url}>{content}</ExternalLink>
          ) : (
            <button key={label} type="button" disabled title={label + " (unavailable)"}>{content}</button>
          );
        })}
      </div>
      <small id="footer-new-tab">Feedback and social links open in a new tab.</small>
    </footer>
  );
}
