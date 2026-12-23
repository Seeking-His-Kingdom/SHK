import { ContentPage } from "../shared/ContentPage";

export default function Beliefs() {
  return (
    <ContentPage
      heading="Beliefs"
      intro={
        <div className="content-page__panel">
          <strong>Bible:</strong> Yes.<br />
          <strong>Jesus:</strong> Yes.
        </div>
      }
    />
  );
}
