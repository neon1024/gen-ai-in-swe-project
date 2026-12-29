package com.ubb.genai.events.authoring.integration;

import com.ubb.genai.eventlifecycle.shared.domain.EventState;
import com.ubb.genai.eventlifecycle.shared.domain.LifecycleActivity;
import com.ubb.genai.eventlifecycle.shared.domain.LifecycleEvent;
import com.ubb.genai.eventlifecycle.shared.ports.AuthoringStatePort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * The other direction of {@link LifecycleProjection} (K-7): copies the state that lifecycle owns back to the
 * authoring event with the same id. The version increases, so an edit based on the old state is refused as
 * stale. Remove together with the projection once lifecycle uses the authoring model directly.
 */
@Component
public class LifecycleStateWriteback implements AuthoringStatePort {
  private final JdbcTemplate jdbc;

  public LifecycleStateWriteback(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  @Transactional(propagation = Propagation.MANDATORY)
  public void stateChanged(LifecycleEvent event) {
    // The event row first: authoring writes lock it before the activities too.
    int updated = jdbc.update(
        "update event_authoring.event set state = ?, version = version + 1 where id = ? and state = 'PUBLISHED'",
        event.getState().name(), event.getId());
    if (updated == 0) return; // Drafts and lifecycle-only events have no published authoring row.

    if (event.getState() == EventState.CANCELLED) {
      // By event, to include an activity that the projection has not mirrored yet.
      jdbc.update("update event_authoring.activity set cancelled = true where event_id = ?", event.getId());
      return;
    }
    event.getActivities().stream()
        .filter(LifecycleActivity::isCancelled)
        .forEach(a -> jdbc.update(
            "update event_authoring.activity set cancelled = true where id = ?", a.getId()));
  }
}
