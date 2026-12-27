export function AboutEngineering() {
  return (
    <div className="engineering-profile">
      <div className="engineering-heading">
        <h2>What I’ve shipped</h2>
      </div>
      <div className="engineering-grid">
        <section className="engineering-card">
          <h3>41 AI agents in a healthcare platform</h3>
          <p>
            At Carbonrepro, I led five frontend developers and built a morning
            digest that emails doctors a briefing on their patients and
            schedule.
          </p>
        </section>
        <section className="engineering-card">
          <h3>Client workflows with human approval</h3>
          <p>
            At DevForest AI, I worked with clients to decide which tasks their
            agents could handle automatically and which decisions needed a
            person’s approval. I built and deployed those workflows inside their
            applications.
          </p>
        </section>
      </div>
    </div>
  );
}
