package com.ubb.genai.eventlifecycle.shared.ports;

import java.util.Optional;
import java.util.UUID;

/** Event-team role lookups. */
public interface EventTeamDirectory {

    Optional<EventRole> roleOf(UUID eventId, UUID userId);
}
