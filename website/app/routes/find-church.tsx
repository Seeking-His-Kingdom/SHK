import { PageHeading } from "../shared/PageHeading";

export default function FindAChurch() {
  return (
    <article className="content-page" data-content-width="narrow">
      <title>Find a Church | Seeking His Kingdom</title>
      <PageHeading share>Find a Church</PageHeading>
      <div className="content-page__panel">
        <p>
          Being rooted in a local church community is extremely important for your life and walk
          with Jesus. A healthy church family can help you grow, stay accountable, and walk through
          life’s joys and suffering with you.
        </p>

        <section aria-labelledby="find-church-directories">
          <h2 id="find-church-directories">U.S. Church Directories</h2>
          <ul>
            <li><a href="https://www.faithstreet.com/locations" target="_blank" rel="noopener noreferrer" title="Opens in a new tab">FaithStreet <span aria-hidden="true">↗</span></a></li>
            <li><a href="https://www.churchfinder.com/christian-churches-united-states" target="_blank" rel="noopener noreferrer" title="Opens in a new tab">ChurchFinder <span aria-hidden="true">↗</span></a></li>
          </ul>
          <p>Use these directories as a starting point. Check the church’s own website for service times before visiting.</p>
        </section>

        <section aria-labelledby="find-church-questions">
          <h2 id="find-church-questions">Questions to Consider When Visiting</h2>
          <ul>
            <li>Does the church faithfully preach and teach the Bible?</li>
            <li>Is the gospel clearly presented and central to the church’s teaching and mission?</li>
            <li>Is there a sense of community and fellowship among members?</li>
            <li>Is there accountability and transparency in church leadership?</li>
          </ul>
        </section>
      </div>
    </article>
  );
}
