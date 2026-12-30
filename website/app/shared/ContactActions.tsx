import type { ComponentProps } from "react";
import { NavigationIcon } from "./NavigationIcon";
import { ContextualLink } from "./ContextualLink";
import { contactEmail, feedbackFormUrl, privacyNoticeHref } from "./navigation";

export function ContactEmailLink() {
  return (
    <a className="contact-action" href={"mailto:" + contactEmail}>
      <NavigationIcon name="mail" />
      <span>{contactEmail}</span>
    </a>
  );
}

export function FormLink({ href, icon, label }: {
  href: string;
  icon: ComponentProps<typeof NavigationIcon>["name"];
  label: string;
}) {
  return (
    <a className="contact-action" href={href} target="_blank" rel="noopener noreferrer" title="Opens in a new tab">
      <NavigationIcon name={icon} />
      <span>{label}</span>
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export function FeedbackFormLink() {
  return <FormLink href={feedbackFormUrl} icon="page" label="Open feedback form" />;
}

export function FormPrivacyNotice() {
  return <p>Forms open in Google Forms. See our <ContextualLink to={privacyNoticeHref}>Privacy Notice</ContextualLink>.</p>;
}
