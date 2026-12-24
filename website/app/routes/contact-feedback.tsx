import { ContactEmailLink, FeedbackFormLink } from "../shared/ContactActions";

export default function ContactAndFeedback() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Contact &amp; Feedback | Seeking His Kingdom</title>
      <h1>Contact &amp; Feedback</h1>
      <div className="content-page__panel">
        <h2>Contact</h2>
        <p>For general questions about Seeking His Kingdom, email:</p>
        <ContactEmailLink />
        <section aria-labelledby="feedback-heading">
          <h2 id="feedback-heading">Feedback</h2>
          <p>Use the feedback form to report a problem, suggest an improvement, or tell us about your experience.</p>
          <FeedbackFormLink />
        </section>
      </div>
    </article>
  );
}
